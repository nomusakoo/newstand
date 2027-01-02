/* 나만의 정원: 기록, 물 주기 규칙, 화면 글자와 버튼, 소리, 숨 고르기. 3D 장면은 scene.js */
(function () {
const DAY = 86400000, FULL = 60, MAX_ROOM = 12, MAX_HOUSE = 16, LS = 'ns_garden', LS_UI = 'ns_garden_ui';
const KINDS = {olive: ['올리브나무', 7], pothos: ['스킨답서스', 8], monstera: ['몬스테라', 9], snake: ['산세베리아', 21], rubber: ['고무나무', 10], succulent: ['다육이', 16]};
const TODS = {dawn: '아침', day: '낮', dusk: '저녁', night: '밤'};
const $ = id => document.getElementById(id), body = document.body;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const readLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const last = s => (/[가-힣]$/.test(s) ? (s.charCodeAt(s.length - 1) - 44032) % 28 : 0);
const josa = (s, a, b) => s + (last(s) ? a : b);

/* ── 식물의 규칙 ── */
const moist  = (p, now) => 1 - (now - p.last) / (p.days * DAY);
const wiltOf = m => clamp(-m * 1.4 + (m < 0 ? 0.3 : 0), 0, 1);
// 화분에서는 0~1, 식물원으로 옮긴 뒤에는 1~1.7까지 자란다
function growOf(p, now) {
  const d = !p.count ? 0 : p.grown + Math.min(now - p.last, p.days * DAY) / DAY;
  return p.moved ? 1 + 0.7 * clamp(d / (FULL * 3), 0, 1) : clamp(d / FULL, 0, 1);
}
function seedling(kind, n, more) {
  const now = Date.now(), [name, days] = KINDS[kind];
  return {id: `${kind}-${n}`, kind, name, days, n, gen: 0, last: now - days * DAY, born: now, count: 0, grown: 0, moved: 0, ...more};
}

/* ── 기록 ── */
const num = (v, d) => Number.isFinite(+v) && v !== null && v !== '' ? +v : d;
function clean(p) {
  if (!p || !Object.hasOwn(KINDS, p.kind) || !p.id) return null;
  const now = Date.now(), days = clamp(Math.round(num(p.days, KINDS[p.kind][1])), 1, 60);
  return {id: String(p.id).slice(0, 40), kind: p.kind, name: String(p.name || KINDS[p.kind][0]).slice(0, 14), days, n: num(p.n, 0), gen: num(p.gen, 0), last: Math.min(now, num(p.last, now - days * DAY)), born: Math.min(now, num(p.born, now)), count: num(p.count, 0), grown: Math.max(0, num(p.grown, 0)), moved: num(p.moved, 0)};
}
// Scriptable 기록: 화분은 id별로, 옮겨 심은 식물은 garden에 들어 있다
function fromPhone(o) {
  if (Array.isArray(o)) return o.map(clean).filter(Boolean);
  if (!o || typeof o !== 'object') return [];
  if (Array.isArray(o.room)) return [...o.room, ...(o.house || [])].map(clean).filter(Boolean);
  const pots = Object.entries(o).filter(([id, v]) => /^[a-z]+-\d+$/.test(id) && v && typeof v === 'object').map(([id, v]) => ({...v, id, kind: id.split('-')[0], n: +id.split('-')[1]}));
  return [...pots, ...(Array.isArray(o.garden) ? o.garden : [])].map(clean).filter(Boolean);
}
let fresh = false, plants = [];
function load() {
  const got = readLS(LS, null);
  fresh = !Array.isArray(got);
  plants = fresh ? Object.keys(KINDS).map(k => seedling(k, 0)) : got.map(clean).filter(Boolean);
}
// 처음에는 저장하지 않는다. 다른 기기의 정원을 새 모종으로 덮지 않기 위해서다
function save() { fresh = false; try { localStorage.setItem(LS, JSON.stringify(plants)); } catch (e) { toast('이 기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.'); } try { if (parent !== window) parent.gardenSaved?.(); } catch (e) {} }
const ui = {theme: 'room', sound: 'off', vol: 50, tod: 'auto', hint: 0, ...readLS(LS_UI, {})};
const saveUi = () => { try { localStorage.setItem(LS_UI, JSON.stringify(ui)); } catch (e) {} };
if (ui.theme !== 'house') ui.theme = 'room';

const todNow = () => { if (TODS[ui.tod]) return ui.tod; const h = new Date().getHours(); return h >= 6 && h < 9 ? 'dawn' : h >= 9 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'dusk' : 'night'; };

/* ── 화면 ── */
const D = {sel: -1, theme: ui.theme, tod: todNow(), busy: false, ready: false, rain: false};
let sure = 0, sureDel = 0, noteT = 0;
D.list = () => plants.filter(p => !!p.moved === (D.theme === 'house'));
const at = () => D.list()[D.sel];
const thirsty = p => moist(p, Date.now()) <= 0.12;

function toast(s) { $('toast').textContent = s; $('toast').className = 'on'; clearTimeout(noteT); noteT = setTimeout(() => { $('toast').className = ''; }, 3200); }
const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
const near = ms => { const d = Math.max(0, ms) / DAY; return d < 1 ? '오늘' : Math.ceil(d) + '일 뒤'; };
const daysOf = t => Math.floor((Date.now() - t) / DAY);

function texts() {
  const p = at(), now = Date.now();
  $('water').hidden = $('care').hidden = false; $('move').hidden = true;
  if (!p) {
    const house = D.theme === 'house';
    put('name', house ? '식물원' : '내 방'); put('say', '새 식구를 기다려요');
    put('sub', house ? '화분에서 100%까지 키운 식물을' : '돌보기 버튼을 누르면'); put('more', house ? '이곳에 옮겨 심을 수 있어요' : '새 식물을 들일 수 있어요');
    $('water').hidden = true; $('c').setAttribute('aria-label', house ? '비어 있는 식물원' : '비어 있는 방'); return;
  }
  const m = moist(p, now), since = daysOf(p.last), g = growOf(p, now), full = !p.moved && g >= 0.999;
  put('name', p.name);
  put('say', m < -0.35 ? '많이 목말라요' : m <= 0 ? '목말라요' : m <= 0.12 ? '슬슬 물 줄 때예요' : full ? '화분이 작아졌어요' : m > 0.85 ? '촉촉하고 기분 좋아요' : '잘 자라고 있어요');
  put('sub', (p.count ? (since ? since + '일 전에 물을 줬어요' : '오늘 물을 줬어요') : '아직 첫 물을 기다려요') + ' · ' + p.days + '일마다');
  put('more', p.moved ? `식물원에 온 지 ${daysOf(p.moved) + 1}일 · 함께한 지 ${daysOf(p.born) + 1}일 · 물 ${p.count}번` : `함께한 지 ${daysOf(p.born) + 1}일 · 물 ${p.count}번 · 성장 ${Math.floor(g * 100 + 0.001)}%`);
  put('water', m <= 0.12 ? '물 주기' : '다음 물 주기 ' + near(p.last + p.days * DAY - now));
  $('water').className = 'big ' + (m <= 0.12 ? 'go' : 'glass');
  $('move').hidden = !full; put('move', sure ? '한 번 더 누르기' : '식물원에 옮겨 심기');
  $('water').hidden = full && m > 0.12;
  $('c').setAttribute('aria-label', `${p.name}, ${$('say').textContent}`);
  [...$('dock').querySelectorAll('button')].forEach((b, k) => {
    const q = D.list()[k]; if (!q) return;
    const w = clamp(moist(q, now), 0, 1), bar = b.querySelector('i');
    b.setAttribute('aria-pressed', k === D.sel); b.setAttribute('aria-label', q.name + (thirsty(q) ? ', 물 줄 때' : ''));
    bar.style.width = Math.max(8, w * 100) + '%'; bar.className = w <= 0.12 ? 'dry' : '';
  });
}

function fill() {
  const list = D.list(), dock = $('dock'); dock.textContent = ''; dock.hidden = !list.length;
  list.forEach((p, i) => {
    const b = document.createElement('button'), pic = document.createElement('div'), c = document.createElement('canvas'), em = document.createElement('em'), t = document.createElement('span');
    pic.className = 'pic'; c.width = 150; c.height = 228; c.setAttribute('aria-hidden', 'true'); pic.append(c);
    if (!p.moved) { const im = new Image(); im.src = p.kind + '.webp'; im.alt = ''; pic.append(im); }
    em.append(document.createElement('i')); t.textContent = p.name; b.append(pic, em, t); b.onclick = () => pick(i); dock.append(b);
  });
}
D.thumb = i => $('dock').querySelectorAll('canvas')[i];

function pick(i, jump) {
  const n = D.list().length; i = n ? clamp(i, 0, n - 1) : -1;
  if (i === D.sel && !jump) return;
  D.sel = i; sure = sureDel = 0; texts(); poster();
  if (D.move && i >= 0) D.move(i);
  if (D.glide) D.glide(Math.max(0, i), jump);
  const b = $('dock').children[i], dock = $('dock');
  if (b) dock.scrollTo({left: b.offsetLeft - dock.offsetLeft - (dock.clientWidth - b.offsetWidth) / 2, behavior: jump ? 'auto' : 'smooth'});
}
D.pick = i => pick(i);

function go(theme, i) {
  D.theme = ui.theme = theme; body.classList.toggle('house', theme === 'house');
  document.querySelectorAll('#theme button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === theme));
  D.sel = -1; fill(); if (D.enter) D.enter(); pick(i || 0, true);
}
function light() {
  D.tod = todNow(); body.classList.remove(...Object.keys(TODS)); body.classList.add(D.tod);
  if (!D.ready) $('pic').style.backgroundImage = `url(house-${D.tod}.webp)`;
  if (D.relight) D.relight();
}

/* ── 돌보기 ── */
function water() {
  const p = at(); if (!p || D.busy) return;
  const now = Date.now(), m = moist(p, now);
  if (m > 0.12) { toast('흙이 아직 촉촉해요. 너무 자주 주면 뿌리가 상해요.'); return; }
  if (!D.ready && !D.flat) { D.wait = true; put('water', '물뿌리개 가져오는 중'); return; }
  if (p.count) p.grown += p.days * Math.min(1, 1 - m);
  p.last = now; p.count++; save();
  if (D.flat) { texts(); return; }
  D.pour(D.sel); pourSound(); setTimeout(texts, window.MANUAL ? 0 : 2600);
}
// 다 자란 식물은 식물원 땅으로, 빈 화분에는 새 모종이 들어온다
function transplant() {
  const p = at(); if (!p || p.moved || D.busy || (!D.ready && !D.flat) || growOf(p, Date.now()) < 0.999) return;
  if (plants.filter(x => x.moved).length >= MAX_HOUSE) { toast('식물원이 가득 찼어요.'); return; }
  if (!sure) { sure = 1; texts(); return; }
  sure = 0;
  const now = Date.now(), born = {...p, id: 'g' + now.toString(36), moved: now, grown: 0, days: Math.round(p.days * 1.5)};
  plants.push(born); Object.assign(p, {born: now, last: now - p.days * DAY, count: 0, grown: 0, gen: (p.gen || 0) + 1}); save();
  const done = () => { go('house', D.list().length); pick(plants.filter(x => x.moved).length - 1, true); if (D.land) D.land(); saveUi(); toast(josa(born.name, '을', '를') + ' 식물원에 옮겨 심었어요'); };
  D.lift ? D.lift(done) : done();
}
D.stroke = () => { const p = at(); if (p && !ui.stroked) { ui.stroked = 1; saveUi(); toast('잎을 쓰다듬었어요'); } };

/* ── 돌보기 창 ── */
function careBox() {
  const p = at(); $('care-one').hidden = !p; $('care-h').textContent = p ? p.name + ' 돌보기' : '식물 돌보기';
  if (!p) return;
  if (document.activeElement !== $('c-name')) $('c-name').value = p.name;
  $('c-days').textContent = p.days + '일마다'; $('c-less').disabled = p.days <= 1; $('c-more').disabled = p.days >= 60;
  $('c-del').textContent = sureDel ? '정말 보낼까요? 한 번 더 누르세요' : '이 식물 보내기';
}
$('kinds').innerHTML = Object.entries(KINDS).map(([k, [name]]) => `<button data-k="${k}"><img src="${k}.webp" alt="" loading="lazy">${name}</button>`).join('');
$('c-name').oninput = e => { const p = at(); if (!p) return; p.name = e.target.value.trim().slice(0, 14) || KINDS[p.kind][0]; $('care-h').textContent = p.name + ' 돌보기'; $('dock').children[D.sel].querySelector('span').textContent = p.name; texts(); };
$('c-name').onchange = () => { const p = at(); if (p) { $('c-name').value = p.name; save(); } };
const interval = d => { const p = at(); if (!p) return; p.days = clamp(p.days + d, 1, 60); save(); careBox(); texts(); };
$('c-less').onclick = () => interval(-1); $('c-more').onclick = () => interval(1);
$('c-del').onclick = () => {
  const p = at(); if (!p) return; if (!sureDel) { sureDel = 1; careBox(); return; }
  const i = D.sel; plants = plants.filter(x => x !== p); save(); $('care-box').close(); go(D.theme, i); toast(josa(p.name, '을', '를') + ' 보냈어요');
};
$('kinds').onclick = e => {
  const k = e.target.closest('button')?.dataset.k; if (!k || D.busy) return;
  const pots = plants.filter(p => !p.moved); if (pots.length >= MAX_ROOM) { $('care-box').close(); toast(`화분은 ${MAX_ROOM}개까지 둘 수 있어요.`); return; }
  let n = 0; while (plants.some(p => p.id === `${k}-${n}`)) n++;
  const same = plants.some(p => p.name === KINDS[k][0]), p = seedling(k, n); if (same) p.name = `${KINDS[k][0]} ${n + 1}`;
  plants.push(p); save(); $('care-box').close(); go('room', D.theme === 'room' ? D.list().length : pots.length); saveUi(); toast(josa(p.name, '이', '가') + ' 새로 왔어요');
};
$('c-in').onclick = () => $('c-file').click();
$('c-file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let got = []; try { got = fromPhone(JSON.parse(await f.text())); } catch (err) {}
  $('care-box').close();
  if (!got.length) { toast('정원 기록이 들어 있지 않은 파일이에요.'); return; }
  plants = got; save(); go(D.theme, 0); toast(`식물 ${got.length}개의 기록을 불러왔어요`);
};

/* ── 소리 ── */
const SOUNDS = {off: '끄기', rain: '빗소리', forest: '숲과 새', night: '풀벌레', wave: '파도'};
let ac = null, out = null, room = null, bed = null, chirpT = 0;
function audio() {
  if (ac) return ac;
  ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  const len = ac.sampleRate * 2.2, ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  room = ac.createConvolver(); room.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.35; room.connect(wet); wet.connect(out);
  return ac;
}
let hiss = null;
function noise() {
  if (!hiss) {
    const n = ac.sampleRate * 6; hiss = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = hiss.getChannelData(c); let a = 0, b = 0, e = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; e = 0.57 * e + w * 1.0526; d[i] = (a + b + e + w * 0.1848) * 0.11; } for (let i = 0, k = ac.sampleRate / 4; i < k; i++) d[n - k + i | 0] = d[n - k + i | 0] * (1 - i / k) + d[i] * (i / k); }
  }
  const s = ac.createBufferSource(); s.buffer = hiss; s.loop = true; s.loopStart = 0.25; s.playbackRate.value = 0.9 + Math.random() * 0.2; return s;
}
function layer(type, freq, q, gain, lfo) {
  const s = noise(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; s.connect(f); f.connect(g); g.connect(bed); s.start(0, Math.random() * 5);
  if (lfo) { const o = ac.createOscillator(), d = ac.createGain(); o.frequency.value = lfo[0]; d.gain.value = gain * lfo[1]; o.connect(d); d.connect(g.gain); o.start(); bed.parts.push(o); if (lfo[2]) { const h = ac.createGain(); h.gain.value = lfo[2]; o.connect(h); h.connect(f.frequency); } }
  bed.parts.push(s);
}
function tone(f0, f1, t, dur, vol, pan, type) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g);
  let end = g; if (ac.createStereoPanner) { end = ac.createStereoPanner(); end.pan.value = pan; g.connect(end); } end.connect(bed); end.connect(room); o.start(t); o.stop(t + dur + 0.05);
}
const CHIRP = {
  rain: () => { for (let i = 0; i < 5; i++) { const f = 900 + Math.random() * 1900; tone(f, f * 0.6, ac.currentTime + Math.random() * 0.9, 0.05, 0.012 + Math.random() * 0.02, Math.random() * 1.6 - 0.8); } return 900; },
  forest: () => {
    const t = ac.currentTime + 0.05, pan = Math.random() * 1.6 - 0.8, v = 0.03 + Math.random() * 0.035, k = Math.random();
    if (k < 0.4) { const f = 2600 + Math.random() * 900; for (let i = 0, n = 3 + Math.random() * 4 | 0; i < n; i++) tone(f * (1 + 0.06 * (i % 2)), f * 1.35, t + i * 0.17, 0.11, v, pan); }
    else if (k < 0.75) { const f = 3300 + Math.random() * 700; tone(f, f * 0.72, t, 0.24, v, pan); tone(f * 0.8, f * 0.95, t + 0.3, 0.3, v, pan); }
    else { const f = 2000 + Math.random() * 400; for (let i = 0; i < 9; i++) tone(f * 1.2, f, t + i * 0.075, 0.06, v * 0.8, pan); }
    return 2200 + Math.random() * 5200;
  },
  night: () => { const t = ac.currentTime + 0.05; for (const [f, pan, gap, v] of [[4150, -0.6, 0.62, 0.016], [4620, 0.55, 0.81, 0.011]]) for (let c = 0; c * gap < 3; c++) for (let i = 0; i < 4; i++) tone(f, f * 1.01, t + c * gap + i * 0.043, 0.036, v, pan); return 2900; },
};
function playSound() {
  clearTimeout(chirpT); D.rain = ui.sound === 'rain'; if (D.wake) D.wake();
  const old = bed; bed = null;
  if (old) { old.gain.setTargetAtTime(0, ac.currentTime, 0.5); setTimeout(() => { old.parts.forEach(x => { try { x.stop(); } catch (e) {} }); old.disconnect(); }, 2500); }
  if (ui.sound === 'off' || !SOUNDS[ui.sound]) { if (out) out.gain.setTargetAtTime(0, ac.currentTime, 0.4); return; }
  audio(); ac.resume(); bed = ac.createGain(); bed.parts = []; bed.gain.value = 0; bed.connect(out); bed.gain.setTargetAtTime(1, ac.currentTime, 0.9); loud();
  if (ui.sound === 'rain') { layer('bandpass', 1500, 0.35, 0.95, [0.07, 0.16]); layer('highpass', 4200, 0.3, 0.2); layer('lowpass', 260, 0.4, 0.5); }
  if (ui.sound === 'forest') { layer('bandpass', 480, 0.5, 0.42, [0.09, 0.7, 130]); layer('highpass', 3200, 0.2, 0.05, [0.13, 0.8]); }
  if (ui.sound === 'night') { layer('lowpass', 420, 0.3, 0.3, [0.06, 0.5]); }
  if (ui.sound === 'wave') { layer('lowpass', 620, 0.3, 0.75, [0.105, 0.85, 260]); layer('highpass', 2400, 0.2, 0.13, [0.105, 0.98]); layer('lowpass', 190, 0.3, 0.5, [0.071, 0.5]); }
  const chirp = CHIRP[ui.sound], run = () => { if (!bed) return; const wait = ac.state === 'running' && !document.hidden ? chirp() : 1500; chirpT = setTimeout(run, wait); }; if (chirp) chirpT = setTimeout(run, 900);
}
const loud = () => { if (out) out.gain.setTargetAtTime(ui.sound === 'off' ? 0 : Math.pow(ui.vol / 100, 1.6) * 0.9, ac.currentTime, 0.25); };
function pourSound() {
  if (!bed) return; const s = noise(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 0.8; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(0.5, t + 1.1, 0.15); g.gain.setTargetAtTime(0, t + 3.1, 0.18); s.connect(f); f.connect(g); g.connect(out); s.start(); s.stop(t + 4.5);
}
function moodBox() {
  $('sounds').innerHTML = Object.entries(SOUNDS).map(([k, t]) => `<button data-s="${k}" aria-pressed="${ui.sound === k}">${t}</button>`).join('');
  $('tods').innerHTML = Object.entries({auto: '자동', ...TODS}).map(([k, t]) => `<button data-l="${k}" aria-pressed="${ui.tod === k}">${t}</button>`).join('');
  $('vol').value = ui.vol; $('vol-row').hidden = ui.sound === 'off';
}
const refocus = (box, sel) => { moodBox(); box.querySelector(sel)?.focus({preventScroll: true}); };
$('sounds').onclick = e => { const s = e.target.dataset.s; if (!s) return; ui.sound = s; saveUi(); playSound(); refocus($('sounds'), `[data-s="${s}"]`); };
$('tods').onclick = e => { const l = e.target.dataset.l; if (!l) return; ui.tod = l; saveUi(); light(); refocus($('tods'), `[data-l="${l}"]`); };
$('vol').oninput = e => { ui.vol = +e.target.value; loud(); }; $('vol').onchange = saveUi;

/* ── 숨 고르기: 4초 들이마시고 6초 내쉰다 ── */
const IN = 4000, OUT = 6000;
let breathAt = 0, breathRaf = 0, mins = 1;
const swell = t => { t %= IN + OUT; const k = t < IN ? t / IN : 1 - (t - IN) / OUT; return k * k * (3 - 2 * k); };
function breathe() {
  const t = performance.now() - breathAt, rest = mins * 60000 - t, c = t % (IN + OUT), k = swell(t);
  if (t < 0) { put('cue', '편하게 앉아 보세요'); put('left', '곧 시작해요'); }
  else if (rest <= 0) { calm(false); toast('수고했어요. 천천히 돌아오세요.'); return; }
  else { put('cue', c < IN ? '들이마셔요' : '내쉬어요'); const s = Math.ceil(rest / 1000); put('left', (s >= 60 ? Math.floor(s / 60) + '분 ' : '') + (s % 60 ? s % 60 + '초 ' : '') + '남음'); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('ring').style.transform = `scale(${0.62 + 0.38 * k})`; }
  breathRaf = requestAnimationFrame(breathe);
}
function calm(on) {
  cancelAnimationFrame(breathRaf); body.classList.toggle('breathing', on); D.breath = on ? () => swell(Math.max(0, performance.now() - breathAt)) : null; $('ring').style.transform = '';
  $('mins').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === mins));
  if (on) { if (D.home) D.home(); breathAt = performance.now() + 2500; breathe(); } else { idle(); $('calm').focus({preventScroll: true}); }
}
$('calm').onclick = () => { calm(true); $('stop').focus({preventScroll: true}); }; $('stop').onclick = () => calm(false);
$('mins').onclick = e => { const m = +e.target.dataset.m; if (m) { mins = m; calm(true); } };

/* ── 가만히 두면 글자와 버튼이 물러나고 식물만 남는다 ── */
let idleT = 0;
function idle() {
  body.classList.remove('rest'); clearTimeout(idleT);
  idleT = setTimeout(() => { if (!document.querySelector('dialog[open]') && !body.classList.contains('breathing') && !document.querySelector('.hud :focus-visible')) body.classList.add('rest'); }, 25000);
}
for (const t of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(t, idle, {passive: true, capture: true});

/* ── 단추와 글쇠 ── */
$('water').onclick = water; $('move').onclick = transplant; $('reset').onclick = () => D.home && D.home();
document.querySelectorAll('#theme button').forEach(b => { b.onclick = () => { if (D.theme === b.dataset.t || D.busy) return; go(b.dataset.t, 0); saveUi(); }; });
const box = (id, draw) => { draw(); $(id).showModal(); $(id).scrollTop = 0; };
$('mood').onclick = () => box('mood-box', moodBox); $('care').onclick = () => { if (!D.busy) { sureDel = 0; box('care-box', careBox); } };
document.querySelectorAll('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); });
function leave() { try { if (parent !== window && parent.closeGarden) { parent.closeGarden(); return; } } catch (e) {} location.href = '../'; }
$('out').onclick = leave;
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') { if (body.classList.contains('breathing')) calm(false); else if (D.away && D.away()) D.home(); else leave(); return; }
  if (body.classList.contains('breathing') || e.repeat) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (!D.busy) pick(D.sel + (e.key === 'ArrowLeft' ? -1 : 1)); }
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); water(); }
});

/* ── 3D가 준비되기 전, 또는 3D를 쓸 수 없을 때의 그림 ── */
D.fit = function () {
  const w = innerWidth, h = innerHeight, wide = w > 760, a = wide ? 76 : Math.round($('head').getBoundingClientRect().bottom), b = Math.round($('acts').getBoundingClientRect().top);
  if (!w || !h) return null;
  const unit = Math.max(40, Math.min((b - a - 30) / 3.15, w / 3.05)), slack = Math.max(0, (b - a - 30) - unit * 3.15);
  return {w, h, unit, lookY: -0.34 + (b - 24 - slack * 0.4 - h / 2) / unit};
};
function poster() {
  const im = $('poster'), p = at(), f = D.fit(); if (D.ready || !f) return;
  if (!p || (p.moved && !D.flat)) { im.style.display = 'none'; return; }
  const H = 2.893 * f.unit; im.src = p.kind + '.webp';
  im.style.cssText = `display:block;height:${H}px;left:${f.w / 2 - H * 300 / 456 / 2}px;top:${f.h / 2 + f.lookY * f.unit - H * 0.9286}px;` + (wiltOf(moist(p, Date.now())) > 0.2 ? 'filter:saturate(.7) sepia(.25);' : '');
}
D.started = () => {
  $('poster').style.display = 'none'; texts();
  if (D.wait) { D.wait = false; water(); }
  else if (!ui.hint && at()) { ui.hint = 1; saveUi(); setTimeout(() => toast(matchMedia('(pointer: fine)').matches ? '끌어서 돌리고, 휠이나 트랙패드로 확대해 보세요' : '밀어서 돌리고, 두 손가락으로 확대해 보세요'), 900); }
};
function flat() { if (D.ready) return; D.flat = true; $('c').style.display = 'none'; if (D.wait) { D.wait = false; water(); } texts(); poster(); toast('이 기기에서는 3D를 쓸 수 없어 그림으로 보여 드려요.'); }
addEventListener('resize', () => { poster(); if (D.resized) D.resized(); });

// 다른 기기나 다른 창에서 바뀐 기록
window.gardenPull = function () {
  const now = JSON.stringify(readLS(LS, null)); if (now === 'null' || now === JSON.stringify(plants)) return;
  if (D.busy || document.querySelector('dialog[open]')) { setTimeout(window.gardenPull, 3000); return; }
  const id = at()?.id; load(); go(D.theme, Math.max(0, D.list().findIndex(p => p.id === id)));
};
addEventListener('storage', e => { if (e.key === LS) window.gardenPull(); });
// 시간이 흐르면 글자와 빛을 맞춘다
setInterval(() => { if (document.hidden) return; if (!D.busy) texts(); if (todNow() !== D.tod) light(); }, 30000);

Object.assign(window, {GARDEN: D, moist, wiltOf, growOf, gardenState: () => JSON.parse(JSON.stringify({theme: D.theme, sel: D.sel, plants})), water, transplant, fromPhone});

for (const [k, v] of new URLSearchParams(location.hash.slice(1))) if (/^p[tb]$/.test(k)) body.style.setProperty('--' + k, (parseFloat(v) || 0) + 'px');
load(); light(); go(D.theme, Math.max(0, D.list().findIndex(thirsty))); idle();
// 전에 켜 둔 소리는 첫 손길과 함께 다시 켠다
if (ui.sound !== 'off') { const on = () => { if (!bed) playSound(); }; addEventListener('pointerup', on, {once: true}); addEventListener('keyup', on, {once: true}); }
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
requestAnimationFrame(() => setTimeout(() => script('three.min.js').then(() => script('scene.js')).then(() => window.startScene(D)).catch(e => { console.warn('[정원] 3D를 열지 못했습니다:', e); flat(); }), 30));
})();
