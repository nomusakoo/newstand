// 함께 걷기: 같은 초대 링크를 가진 사람들과 위치를 주고받는다. garden.js가 필요할 때만 부른다
window.makeLive = (D, S) => {
  const {$, put, toast, josa, guest, ui} = S, WHERE = ['yard', 'room', 'house'], people = new Map(), T = window.GARDEN_TR || (s => s);
  let ws = null, line = 0, told = 0, tries = 0, retry = 0, heard = 0, sent = '', away = 0, left = false, full = false;
  let myId = '', v2 = false, game = null, gameT = 0, lampT = 0, snapT = 0; const names = new Map();
  const cfg = () => guest ? (S.hush ? null : guest.live) : S.live?.on ? S.live : null, name = p => p.name || (p.host ? '주인' : '손님');
  const say = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  const show = id => { const w = D.walker, p = people.get(id); if (w && p) w.peer(id, {me: S.lookIn(p.me), name: name(p)}, p.at && {place: WHERE[p.at[0]], x: p.at[1], z: p.at[2], head: p.at[3], sit: p.at[4]}); };
  /* ── 대화 ── */
  const QUICK = ['안녕하세요', '반가워요', '정원이 예뻐요', '이리 와 보세요', '같이 앉아요', '잠깐만요', '고마워요', '또 만나요'], FACES = ['👋', '😊', '😂', '🥰', '😮', '😴', '👍', '👏', '🎉', '❤️', '🌸', '🍎', '🐟', '☕'];
  const phrase = t => QUICK.includes(t) ? T(t) : t;   // 준비된 인사말은 받는 사람의 언어로 보인다
  const open1 = id => { for (const k of ['chat', 'funbox']) $(k).hidden = k !== id; document.body.classList.toggle('talking', !!id); if (id === 'chat') { $('talk').classList.remove('new'); $('log').scrollTop = 1e6; } if (!id) scrollTo(0, 0); };
  function write(who, text, mine) { who = T(who); text = phrase(text); const p = document.createElement('p'), b = document.createElement('b'); b.textContent = who; p.className = mine ? 'me' : ''; p.append(b, text); const L = $('log'); L.append(p); while (L.children.length > 40) L.firstChild.remove(); L.scrollTop = 1e6; }
  function talk(raw) { const text = [...raw.replace(/\s+/g, ' ').trim()].slice(0, 60).join(''); if (!text) return; if (ws?.readyState !== 1) { toast('연결이 끊겨 보내지 못했어요'); return; } say({t: 'say', text}); write(ui.me.name || '나', text, true); D.walker?.play.say('me', phrase(text)); }
  $('quick').replaceChildren(...QUICK.map(t => { const b = document.createElement('button'); b.textContent = T(t); b.onclick = () => talk(t); return b; })); $('faces').replaceChildren(...FACES.map(t => { const b = document.createElement('button'); b.textContent = t; b.onclick = () => talk(t); return b; }));
  $('say-form').onsubmit = e => { e.preventDefault(); const i = $('say-text'); talk(i.value); i.value = ''; }; $('talk').onclick = () => open1('chat'); $('fun').onclick = () => open1('funbox'); document.querySelectorAll('[data-shut]').forEach(b => { b.onclick = () => open1(''); });
  /* ── 놀이 ── */
  const here = () => S.walk?.place === 'yard', who = id => id === myId ? (ui.me.name || '나') : names.get(id) || '손님';
  function gameBar() {
    if (!game) return; const n = game.got.filter(Boolean).length, left = Math.max(0, Math.ceil((game.end - Date.now()) / 1000)); $('w-game').hidden = false;
    if (n < game.at.length && left) { put('w-game', `별 ${n}/${game.at.length} · 0:${String(left).padStart(2, '0')}`.replace(/0:(\d{2,})$/, (_, s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`)); return; }
    const t = {}; for (const id of game.got) if (id) t[id] = (t[id] || 0) + 1; const list = Object.entries(t).sort((a, b) => b[1] - a[1]).map(([id, k]) => `${who(id)} ${k}개`).join(', '); put('w-game', (n === game.at.length ? '별을 모두 모았어요! ' : n ? `별 ${n}개를 모았어요. ` : '다음에는 꼭 모아 봐요') + list);
    if (n) for (const id of ['me', ...people.keys()]) D.walker?.play.mood(id, 'cheer'); D.walker?.play.stars(null); game = null; clearInterval(gameT); const was = gameT; setTimeout(() => { if (!game && gameT === was) $('w-game').hidden = true; }, 9000); D.wake?.();
  }
  function setGame(m) { clearInterval(gameT); game = m && {at: m.at, got: m.got, end: Date.now() + m.left}; D.walker?.play.stars(game && game.at, game && game.got); if (!game) { $('w-game').hidden = true; return; } gameT = setInterval(gameBar, 500); gameBar(); }
  function snap() { if (!S.walk || document.querySelector('dialog[open]') || D.rec) return; open1(''); let n = 3; const c = $('count'); c.hidden = false; const step = () => { if (!S.walk) { c.hidden = true; return; } if (n) { c.textContent = n; if (n === 1) for (const id of ['me', ...people.keys()]) D.walker.play.mood(id, 'cheer'); n--; setTimeout(step, 900); } else { c.hidden = true; if (!document.querySelector('dialog[open]')) S.photo(); } }; step(); }
  const lamp = () => { if (!here()) { toast('소원 등불은 정원으로 나가서 날려요'); return; } if (Date.now() - lampT < 1500) return; lampT = Date.now(); tick(); const a = S.walk.here(); say({t: 'lamp'}); D.walker.play.lamp(a.x, a.z); };
  $('funbox').onclick = e => {
    const k = e.target.closest('button')?.dataset; if (!k || !S.walk) return; if (k.m) { say({t: 'move', k: k.m}); D.walker.play.mood('me', k.m); return; }
    if (k.p === 'star') { if (!here()) { toast('별 줍기는 정원으로 나가서 해요'); return; } if (game) { toast('지금 별을 줍고 있어요'); return; } const at = D.walker.play.starSpots(12); if (at.length === 12) { say({t: 'play', at}); open1(''); } else toast('별을 놓을 자리가 모자라요'); }
    else if (k.p === 'lamp') lamp(); else if (k.p === 'snap') { if (Date.now() - snapT < 6000) return; snapT = Date.now(); say({t: 'snap'}); snap(); }
  };
  function count() {
    const n = [...people.values()].filter(p => p.at).length; D.walker?.hostHere([...people.values()].some(p => p.host && p.at)); $('wave').hidden = !n; $('fun').hidden = !n; $('talk').hidden = !(v2 && people.size); $('plays').hidden = !v2; if (!people.size && document.body.classList.contains('talking')) open1('');
    $('w-with').hidden = !people.size && !line; put('w-with', line ? `대기 ${line}번째` : `함께 ${people.size + 1}명`); if (told !== line) { told = line; S.texts(); } D.wake?.();
  }
  const clear = () => { for (const id of people.keys()) D.walker?.peer(id, null); people.clear(); count(); };
  function onMessage(m) {
    const p = people.get(m.id);
    if (m.t !== 'all' && m.id && p) names.set(m.id, name(p)); if (m.t === 'all') { myId = m.id; v2 = m.v >= 2; if (line) { toast('자리가 났어요. 이제 함께 걸어요'); D.live.me(); } line = 0; clear(); setGame(m.play); for (const q of m.list) names.set(q.id, name(q)); tries = 0; sent = ''; for (const q of m.list) { people.set(q.id, q); show(q.id); } if (!guest && m.list.length) D.liveGarden(); tick(); }
    else if (m.t === 'say' && p) { write(name(p), m.text); D.walker?.play.say(m.id, phrase(m.text)); if ($('chat').hidden || !S.walk) { $('talk').classList.add('new'); toast(`${T(name(p))}: ${phrase(m.text)}`); } D.wake?.(); return; }
    else if (m.t === 'wait') { const was = line; line = m.n; if (!was) toast(`지금 ${m.max}명이 함께 있어 자리가 없어요. ${line}번째로 기다리는 중이고, 그동안 혼자 둘러볼 수 있어요`); else if (line < was) toast(`이제 ${line}번째예요`); count(); return; }
    else if (m.t === 'rude') { toast('거친 말은 전해지지 않아요'); return; }
    else if (m.t === 'book') { D.onBook?.(); return; }
    else if (m.t === 'move') { D.walker?.play.mood(m.id, m.k); return; }
    else if (m.t === 'lamp') { if (S.walk) D.walker.play.lamp(m.x, m.z); return; }
    else if (m.t === 'snap') { if (p && S.walk) { toast(josa(name(p), '이', '가') + ' 다 같이 사진을 찍재요'); snap(); } return; }
    else if (m.t === 'play') { setGame(m); toast(`${m.id === myId ? '' : josa(who(m.id), '이', '가') + ' 별을 뿌렸어요. '}정원에 흩어진 별 12개를 모아 보세요`); return; }
    else if (m.t === 'got') { if (game) { game.got[m.i] = m.id; if (S.walk) D.walker.play.caught(m.i); gameBar(); } return; }
    else if (m.t === 'in') { people.set(m.id, m); names.set(m.id, name(m)); show(m.id); toast(m.host ? josa(name(m), '이', '가') + ' 왔어요' : josa(name(m) === '손님' ? '손님' : name(m) + '님', '이', '가') + ' 놀러 왔어요'); if (!guest) D.liveGarden(); }
    else if (m.t === 'out' && p) { D.walker?.peer(m.id, null); people.delete(m.id); }
    else if (m.t === 'at' && p) { const was = !!p.at; p.at = m.at; show(m.id); D.wake?.(); if (was === !!m.at) return; }
    else if (m.t === 'me' && p) { p.me = m.me; p.name = m.name; show(m.id); }
    else if (m.t === 'wave') { D.walker?.hello(m.id); D.wake?.(); return; }
    else if (m.t === 'feed') { if (D.ready && !D.flat) D.feed(m.x, m.z); return; }
    else if (m.t === 'garden') { if (guest) D.liveSee(m.code); return; }
    count();
  }
  function open() {
    clearTimeout(retry); const c = cfg(); if (left || full || ws || !c || document.hidden) return;
    let s; try { s = new WebSocket(`wss://${c.url}/room/${c.room}`); } catch (e) { return; } ws = s; heard = Date.now();
    s.onopen = () => { heard = Date.now(); say({t: 'hi', key: c.key, me: S.lookOut(ui.me), name: ui.me.name}); };
    s.onmessage = e => { if (ws !== s) return; heard = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } onMessage(m); };
    s.onclose = e => { if (ws !== s) return; ws = null; line = 0; clear(); if (e.code === 4001) { full = true; toast('정원도 대기 줄도 가득 찼어요. 혼자 둘러볼 수 있고, 잠시 뒤 다시 열면 들어올 수 있어요'); return; } if (!left) retry = setTimeout(open, Math.min(30000, 1000 * 2 ** tries++)); };
  }
  function close() { clearTimeout(retry); const s = ws; ws = null; line = 0; if (s) s.close(1000); clear(); }
  // 움직인 만큼만, 많아야 1초에 8번 보낸다
  function tick() {
    if (ws?.readyState !== 1) return; const a = S.walk?.here(), at = a ? [WHERE.indexOf(a.place), a.x, a.z, a.head, a.sit].map(v => Math.round(v * 100) / 100) : null, key = JSON.stringify(at);
    if (key !== sent) { sent = key; say({t: 'at', at}); }
  }
  setInterval(tick, 125);
  setInterval(() => { if (!ws || document.hidden) return; if (Date.now() - heard > 45000) { const s = ws; ws = null; s.close(); clear(); open(); } else if (ws.readyState === 1) ws.send('ping'); }, 20000);
  document.addEventListener('visibilitychange', () => { clearTimeout(away); if (document.hidden) away = setTimeout(close, 15000); else { tries = 0; if (ws && Date.now() - heard > 30000) close(); open(); } });
  addEventListener('online', () => { tries = 0; open(); }); addEventListener('pagehide', () => { left = true; close(); }); addEventListener('pageshow', e => { if (e.persisted) { left = false; open(); } });
  D.live = {
    restart() { close(); tries = 0; full = false; open(); }, me() { say({t: 'me', me: S.lookOut(ui.me), name: ui.me.name}); }, wave() { say({t: 'wave'}); D.walker?.hello('me'); D.wake?.(); },
    pick(i) { if (game && !game.got[i]) { tick(); say({t: 'got', i}); } }, shut() { if (!document.body.classList.contains('talking')) return false; open1(''); return true; },
    feed(x, z) { say({t: 'feed', x, z}); }, garden(code) { if (people.size && code.length < 23000) say({t: 'garden', code}); }, walked() { open1(''); if (S.walk && game) D.walker.play.stars(game.at, game.got); for (const id of people.keys()) show(id); count(); tick(); }, get waiting() { return line; }, get people() { return people.size; }, get on() { return ws?.readyState === 1; },
  };
};
