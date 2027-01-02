/* 오락기: 게임을 고르고, 하고, 기록을 남긴다. garden.js가 처음 켤 때 부른다 */
window.makeArcade = function (D, U) {
'use strict';
const {$, T} = U, LIST = (window.GARDEN_GAMES || []).filter(q => /^[a-z0-9-]{1,24}$/.test(q.id)), LS = 'ns_garden_play', lang = () => Math.max(0, ['ko', 'en', 'ja'].indexOf(document.documentElement.lang)), say = a => Array.isArray(a) ? a[lang()] || a[0] : a || '';
window.GAMES = window.GAMES || {};
const best = () => U.read1(LS) || {}, better = (q, a, b) => b === undefined || (q.low ? a < b : a > b), show = (q, n) => n.toLocaleString('en-US') + say(q.unit);
let cur = null, run = null, raf = 0, drawn = 0;
const el = (t, text, c) => { const q = document.createElement(t); if (text !== undefined) q.textContent = text; if (c) q.className = c; q.dataset.raw = ''; return q; };

/* ── 목록과 기록판 ── */
function list() {
  const B = best(); $('arc-none').hidden = !!LIST.length; if (!LIST.length) $('arc-rank').hidden = true;
  $('arc-list').replaceChildren(...LIST.map(q => { const li = document.createElement('li'), b = document.createElement('button'), i = document.createElement('i'); i.style.backgroundImage = `url(games/${q.id}.webp)`; b.append(i, el('b', say(q.name)), el('span', say(q.say)), el('em', B[q.id] === undefined ? '' : show(q, B[q.id]))); b.onclick = () => play(q); li.append(b); return li; }));
}
const askPlay = (q, body) => U.ask('play', {v: U.visitor(), game: q.id, low: q.low ? 1 : 0, ...body});
function table(q, r) {
  $('arc-rank').hidden = false; $('arc-rank').querySelector('h3').textContent = say(q.name); const own = best()[q.id], L = r?.list || [];
  $('arc-top').replaceChildren(...L.map((x, i) => { const li = el('li', undefined, x.mine ? 'me' : ''); li.append(el('span', String(i + 1)), el('span', x.name || T('손님')), el('b', show(q, x.score))); if (!U.guest) { const d = document.createElement('button'); d.textContent = '지우기'; d.onclick = async () => { d.disabled = true; try { table(q, await askPlay(q, {key: U.key(), del: x.id})); } catch (e) { d.disabled = false; } }; li.append(d); } return li; }));
  $('arc-say').textContent = r ? L.length ? '' : '아직 기록이 없어요. 첫 기록을 남겨 보세요.' : own === undefined ? '' : '지금은 이 기기의 내 기록만 보여요.';
}
async function rank(q) { if (!U.online()) { table(q, null); return null; } try { const r = await askPlay(q, {}); if (cur === q) table(q, r); return r; } catch (e) { table(q, null); return null; } }

/* ── 게임 화면 ── 하는 동안 뒤의 정원은 쉬게 한다 */
const C = $('stage-c'), g = C.getContext('2d'), pad = {x: 0, y: 0, down: false, hit: false, px: 0, py: 0}, keys = new Set();
const api = {g, pad, w: 0, h: 0, get lang() { return lang(); }, tone: U.tone, score(n) { const t = Number(n).toLocaleString('en-US'); if ($('stage-p').textContent !== t) $('stage-p').textContent = t; }, over(n) { over(Math.round(Number(n)) || 0); }};
function fit() { const k = Math.min(2, devicePixelRatio || 1); api.w = innerWidth; api.h = innerHeight; C.width = Math.round(api.w * k); C.height = Math.round(api.h * k); g.setTransform(k, 0, 0, k, 0, 0); run?.resize?.(); }
function tick(t) { raf = requestAnimationFrame(tick); const dt = Math.min(0.05, (t - drawn) / 1000 || 0); drawn = t; if (!run || document.hidden) return; pad.x = (keys.has('ArrowRight') || keys.has('KeyD') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('KeyA') ? 1 : 0); pad.y = (keys.has('ArrowDown') || keys.has('KeyS') ? 1 : 0) - (keys.has('ArrowUp') || keys.has('KeyW') ? 1 : 0); run.frame(dt, t / 1000); pad.hit = false; }
async function play(q) {
  cur = q; try { if (!window.GAMES[q.id]) await U.script(`games/${q.id}.js`); } catch (e) { table(q, null); $('arc-say').textContent = '게임을 불러오지 못했어요. 잠시 뒤 다시 눌러 주세요.'; return; }
  $('arcade').close(); $('stage').hidden = false; $('stage-end').hidden = true; $('stage-n').dataset.raw = ''; $('stage-n').textContent = say(q.name); D.paused = true; begin(); $('stage-x').focus({preventScroll: true});
}
function begin() { stop(); api.score(0); pad.down = pad.hit = false; fit(); $('stage-end').hidden = true; run = window.GAMES[cur.id](api); drawn = performance.now(); raf = requestAnimationFrame(tick); }
function stop() { cancelAnimationFrame(raf); raf = 0; try { run?.stop?.(); } catch (e) {} run = null; }
async function over(n) {
  if (!run) return; stop(); const q = cur, B = best(), first = better(q, n, B[q.id]); if (first) U.keep1(LS, {...B, [q.id]: n}); $('stage-s').dataset.raw = ''; $('stage-s').textContent = show(q, n); $('stage-end').hidden = false; $('stage-say').textContent = first ? '내 가장 좋은 기록이에요' : '';
  if (!U.online()) return; try { const r = await askPlay(q, {score: n, name: U.name()}); if (cur === q && !run && r.rank) $('stage-say').textContent = first ? `내 가장 좋은 기록이에요. 지금 ${r.rank}등` : `내 순위는 ${r.rank}등이에요`; } catch (e) {}
}
function leave() { stop(); $('stage').hidden = true; D.paused = false; D.wake(); open(cur); }
$('stage-x').onclick = $('stage-out').onclick = leave; $('stage-again').onclick = begin;
const at = e => { pad.px = e.clientX; pad.py = e.clientY; };
C.addEventListener('pointerdown', e => { at(e); pad.down = pad.hit = true; C.setPointerCapture(e.pointerId); }); C.addEventListener('pointermove', at); for (const t of ['pointerup', 'pointercancel']) C.addEventListener(t, e => { at(e); pad.down = false; });
addEventListener('keydown', e => { if ($('stage').hidden) return; if (e.code === 'Escape') { e.preventDefault(); leave(); return; } if (!run) return; if (/^(Arrow|Space|Key[WASD])/.test(e.code)) { e.preventDefault(); e.stopPropagation(); } if (!e.repeat && e.code === 'Space') pad.down = pad.hit = true; keys.add(e.code); }, true);
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space') pad.down = false; }, true); addEventListener('blur', () => keys.clear()); addEventListener('resize', () => { if (!$('stage').hidden) fit(); });
function open(q) { list(); if (!$('arcade').open) U.box(); cur = q || LIST[0] || null; if (cur) rank(cur); }
return {open: () => open()};
};
