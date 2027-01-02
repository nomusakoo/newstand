// 함께 걷기: 같은 초대 링크를 가진 사람들과 위치를 주고받는다. garden.js가 필요할 때만 부른다
window.makeLive = (D, S) => {
  const {$, put, toast, josa, guest, ui} = S, WHERE = ['yard', 'room', 'house'], people = new Map();
  let ws = null, tries = 0, retry = 0, heard = 0, sent = '', away = 0, left = false, full = false;
  const cfg = () => guest ? guest.live : S.live?.on ? S.live : null, name = p => p.name || (p.host ? '주인' : '손님');
  const say = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  const show = id => { const w = D.walker, p = people.get(id); if (w && p) w.peer(id, {me: {top: p.me[0], hat: p.me[1]}, name: name(p)}, p.at && {place: WHERE[p.at[0]], x: p.at[1], z: p.at[2], head: p.at[3], sit: p.at[4]}); };
  function count() {
    const n = [...people.values()].filter(p => p.at).length; D.walker?.hostHere([...people.values()].some(p => p.host && p.at)); $('wave').hidden = !n;
    $('w-with').hidden = !people.size; put('w-with', `함께 ${people.size + 1}명`); D.wake?.();
  }
  const clear = () => { for (const id of people.keys()) D.walker?.peer(id, null); people.clear(); count(); };
  function onMessage(m) {
    const p = people.get(m.id);
    if (m.t === 'all') { clear(); tries = 0; sent = ''; for (const q of m.list) { people.set(q.id, q); show(q.id); } if (!guest && m.list.length) D.liveGarden(); tick(); }
    else if (m.t === 'in') { people.set(m.id, m); show(m.id); toast(m.host ? josa(name(m), '이', '가') + ' 왔어요' : josa(name(m) === '손님' ? '손님' : name(m) + '님', '이', '가') + ' 놀러 왔어요'); if (!guest) D.liveGarden(); }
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
    s.onopen = () => { heard = Date.now(); say({t: 'hi', key: c.key, me: [ui.me.top, ui.me.hat], name: ui.me.name}); };
    s.onmessage = e => { if (ws !== s) return; heard = Date.now(); if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } onMessage(m); };
    s.onclose = e => { if (ws !== s) return; ws = null; clear(); if (e.code === 4001) { full = true; toast('정원에 사람이 가득 찼어요. 혼자 둘러볼 수 있어요'); return; } if (!left) retry = setTimeout(open, Math.min(30000, 1000 * 2 ** tries++)); };
  }
  function close() { clearTimeout(retry); const s = ws; ws = null; if (s) s.close(1000); clear(); }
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
    restart() { close(); tries = 0; full = false; open(); }, me() { say({t: 'me', me: [ui.me.top, ui.me.hat], name: ui.me.name}); }, wave() { say({t: 'wave'}); D.walker?.hello('me'); D.wake?.(); },
    feed(x, z) { say({t: 'feed', x, z}); }, garden(code) { if (people.size && code.length < 23000) say({t: 'garden', code}); }, walked() { for (const id of people.keys()) show(id); count(); tick(); }, get people() { return people.size; }, get on() { return ws?.readyState === 1; },
  };
};
