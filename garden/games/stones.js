/* 돌탑 쌓기: 좌우로 오가는 돌을 눌러서 내려놓는다. 어긋난 만큼 깎이고, 딱 맞추면 조금 넓어진다 */
window.GAMES.stones = (api) => {
'use strict';
const {g, pad} = api, R = Math.random, TAU = Math.PI * 2, mixc = (a, b, t) => a.map((x, i) => Math.round(x + (b[i] - x) * t)), rgb = (a) => `rgb(${a})`;
// 쌓을수록 낮에서 노을, 밤으로 하늘이 바뀐다
const SKY = [[[74, 138, 176], [236, 230, 204]], [[196, 120, 110], [252, 214, 166]], [[120, 98, 160], [240, 160, 140]], [[24, 30, 72], [84, 78, 140]], [[8, 12, 34], [30, 74, 92]]], ROCK = [[168, 160, 148], [142, 150, 148], [186, 172, 150], [126, 128, 136], [158, 142, 130]];
const H = 30, spots = Array.from({length: 70}, () => [R(), R(), 0.5 + R(), R() * 6]); let S = [], F = [], P = [], W = [], cam = 0, dir = 1, n = 0, sweet = 0, t = 0, live, size = 0, fall = null;
const base = () => api.h * 0.74, unit = () => Math.min(210, api.w * 0.5), seedOf = () => R() * 1000;
function shape(q, x, y, w, h, s, c, dim) { // 물살에 닳은 납작한 강돌. 돌마다 불룩한 쪽이 다르다
  const e = Math.min(h * 0.95, w * 0.3), a1 = 0.36 + 0.2 * Math.sin(s * 1.7), a2 = 0.5 + 0.2 * Math.sin(s * 2.9), L0 = x - w / 2, R0 = x + w / 2, up = Math.sin(s * 4.1) * 1.5; q.beginPath(); q.moveTo(L0, y - h * a1); q.bezierCurveTo(L0 + e * 0.05, y - h * 0.82, L0 + e * 0.6, y - h - up, L0 + e * 1.3, y - h); q.lineTo(R0 - e * 1.3, y - h); q.bezierCurveTo(R0 - e * 0.5, y - h + up, R0 - e * 0.04, y - h * 0.9, R0, y - h * a2); q.bezierCurveTo(R0 - e * 0.02, y - h * 0.12, R0 - e * 0.5, y, R0 - e * 1.1, y); q.lineTo(L0 + e * 1.1, y); q.bezierCurveTo(L0 + e * 0.5, y, L0, y - h * 0.1, L0, y - h * a1); q.closePath();
  const a = q.createLinearGradient(x, y - h, x, y); a.addColorStop(0, rgb(mixc(mixc(c, [255, 250, 236], 0.5), [44, 52, 96], dim))); a.addColorStop(0.5, rgb(mixc(c, [34, 40, 80], dim))); a.addColorStop(1, rgb(mixc(mixc(c, [46, 42, 54], 0.62), [14, 18, 46], dim))); q.fillStyle = a; q.fill();
  const al = q.globalAlpha; q.save(); q.clip(); for (let i = 0; i < 9; i++) { const u = Math.sin(s * 5.7 + i * 3.9), v = 0.5 + 0.4 * Math.sin(s * 3.1 + i * 2.3); q.globalAlpha = al * (i % 3 ? 0.2 : 0.3); q.fillStyle = i % 3 ? '#33303c' : '#fffaf0'; q.beginPath(); q.ellipse(x + u * w * 0.46, y - h * v, 1.4 + (i % 4) * 0.5, 1 + (i % 2) * 0.4, u, 0, TAU); q.fill(); } if (s % 3 < 1) { q.globalAlpha = al * 0.3; q.strokeStyle = '#fffaf0'; q.lineWidth = 2; q.beginPath(); q.moveTo(x + w * 0.1, y - h); q.quadraticCurveTo(x + w * 0.14, y - h * 0.5, x + w * 0.24, y); q.stroke(); } q.restore();
}
const tint = () => ROCK[Math.floor(R() * ROCK.length)];
function spawn() { const q = S[S.length - 1]; dir = -dir; live = {x: dir > 0 ? -size * 0.2 : api.w + size * 0.2, w: q.w, s: seedOf(), c: tint()}; }
function begin() { size = unit(); S = [{x: api.w / 2, w: size, s: seedOf(), c: tint()}]; spawn(); } begin(); let lastW = api.w;
return {resize() { const d = (api.w - lastW) / 2; for (const q of S) q.x += d; if (live) live.x += d; lastW = api.w; },
frame(dt) {
  const {w, h} = api; t += dt; const k = Math.min(3.999, n / 14), a = SKY[Math.floor(k)], b = SKY[Math.floor(k) + 1], top = mixc(a[0], b[0], k % 1), low = mixc(a[1], b[1], k % 1), dim = Math.max(0, Math.min(0.55, (k - 1.6) * 0.3)), sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, rgb(top)); sky.addColorStop(1, rgb(low)); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  if (k > 1.5) { g.fillStyle = '#fff'; for (const [x, y, r, p] of spots) { g.globalAlpha = Math.min(1, (k - 1.5) * 0.8) * (0.5 + 0.35 * Math.sin(t * 1.3 + p)); g.beginPath(); g.arc(x * w, y * h * 0.8, r, 0, TAU); g.fill(); } g.globalAlpha = 1; }
  g.fillStyle = k > 2 ? '#fdf3da' : '#fff6dc'; g.globalAlpha = 0.9; g.beginPath(); g.arc(w * 0.78, h * (0.2 + 0.05 * Math.sin(k)), 26, 0, TAU); g.fill(); g.globalAlpha = 1;
  const goal = Math.max(0, (S.length - 5) * H); cam += (goal - cam) * (1 - Math.exp(-dt * 5)); for (const [y, p, kx, far] of [[0.66, 0.1, 0.007, 0.5], [0.76, 0.22, 0.011, 0.25]]) { g.fillStyle = rgb(mixc(mixc([92, 120, 112], low, far), [18, 24, 56], dim)); g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w + 10; x += 10) g.lineTo(x, h * y + cam * p + Math.sin(x * kx + y * 20) * 22 + Math.sin(x * kx * 2.7) * 9); g.lineTo(w, h); g.fill(); }
  const gy = base() + cam; if (gy < h + 40) { g.fillStyle = rgb(mixc([112, 142, 92], [20, 30, 54], dim)); g.beginPath(); g.ellipse(w / 2, gy + h * 0.5, w * 0.95, h * 0.5 + 4, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(20,24,30,.22)'; g.beginPath(); g.ellipse(w / 2, gy + 2, S[0].w * 0.58, 8, 0, 0, TAU); g.fill(); }
  const Y = (i) => base() + cam - i * H; for (let i = Math.max(0, S.length - 24); i < S.length; i++) { const q = S[i], sq = i === S.length - 1 && q.t !== undefined ? Math.max(0, 1 - (q.t += dt) * 7) : 0; if (Y(i) < h + H) shape(g, q.x, Y(i), q.w * (1 + sq * 0.02), H * (1 - sq * 0.12), q.s, q.c, dim); }
  if (live) {
    const q = S[S.length - 1], v = (w * 0.34 + 110) * (1 + Math.min(1.1, n * 0.022)); live.x += dir * v * dt; if (live.x > w - live.w * 0.3 && dir > 0) dir = -1; else if (live.x < live.w * 0.3 && dir < 0) dir = 1; const y = Y(S.length) - 16; g.globalAlpha = 0.16; g.fillStyle = '#1c1c28'; g.beginPath(); g.ellipse(live.x, Y(S.length) + 1, live.w * 0.42, 3, 0, 0, TAU); g.fill(); g.globalAlpha = 1; shape(g, live.x, y, live.w, H, live.s, live.c, dim);
    if (pad.hit) {
      const off = live.x - q.x, over = Math.abs(off); if (over < Math.max(5, q.w * 0.035)) { sweet++; live.x = q.x; if (sweet >= 3) live.w = Math.min(size, live.w + size * 0.05); S.push({...live, t: 0}); n++; W.push({s: sweet > 1 ? '×' + sweet : '◎', y: Y(S.length - 1) - 46, x: q.x, t: 0}); for (let i = 0; i < 14; i++) P.push({x: q.x + (R() - 0.5) * live.w, y: Y(S.length - 1), vx: (R() - 0.5) * 160, vy: -R() * 120, t: 0}); api.tone([392, 440, 494, 587, 659, 784, 880, 988][Math.min(7, sweet - 1)], 0.3); api.score(n); spawn(); }
      else if (over < (q.w + live.w) / 2 - 8 && q.w - over > 12) { sweet = 0; const nw = q.w - over, x = q.x + off / 2, cut = { x: live.x + Math.sign(off) * (live.w / 2 - over / 2), y: Y(S.length), w: Math.max(10, over), s: live.s, c: live.c, vx: Math.sign(off) * 70, vy: -30, a: 0, va: Math.sign(off) * 2.4 }; F.push(cut); S.push({x, w: nw, s: live.s, c: live.c, t: 0}); n++; api.tone(262, 0.12); api.score(n); spawn(); }
      else { F.push({x: live.x, y: Y(S.length), w: live.w, s: live.s, c: live.c, vx: Math.sign(off) * 50, vy: 0, a: 0, va: Math.sign(off) * 1.6}); live = null; fall = 0; api.tone(147, 0.5); }
    }
  }
  for (const q of F) { q.vy += 900 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a += q.va * dt; g.save(); g.translate(q.x, q.y - H / 2); g.rotate(q.a); shape(g, 0, H / 2, q.w, H, q.s, q.c, dim); g.restore(); } F = F.filter(q => q.y < h + 80);
  g.fillStyle = '#fff3cf'; for (const q of P) { q.t += dt * 1.8; q.vy += 200 * dt; q.x += q.vx * dt; q.y += q.vy * dt; g.globalAlpha = Math.max(0, 1 - q.t); g.beginPath(); g.arc(q.x, q.y, 2, 0, TAU); g.fill(); } P = P.filter(q => q.t < 1); g.textAlign = 'center'; for (const q of W) { q.t += dt * 1.2; g.globalAlpha = Math.max(0, 1 - q.t); g.font = '600 28px system-ui, sans-serif'; g.fillText(q.s, q.x, q.y - q.t * 30); } W = W.filter(q => q.t < 1); g.globalAlpha = 1;
  if (fall !== null && (fall += dt) > 0.9) api.over(n);
}};
};
