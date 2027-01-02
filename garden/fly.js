/* 철 따라 찾아오는 나비와 벌. 꽃에 내려앉고, 쉬고, 다시 날아오른다 */
(function () {
// 서울의 철: 달마다 얼마나 나오는지(1월부터). 벌이 먼저 나와 늦게까지 남는다
const BUTTERFLY = [0, 0, 0.2, 0.6, 1, 1, 1, 1, 0.9, 0.5, 0, 0], BEE = [0, 0, 0.35, 1, 1, 0.85, 0.7, 0.7, 0.9, 0.6, 0.1, 0];
const KINDS = { spring: ["white", "yellow", "blue", "white", "yellow"], summer: ["tiger", "blue", "white", "orange", "tiger"], autumn: ["orange", "yellow", "white", "orange", "blue"] };
// 달과 기온, 날씨, 시간으로 오늘 나올 몫을 정한다
window.flySeason = function (D) {
  const m = new Date().getMonth(), w = D.wx || {}, t = w.temp, kinds = KINDS[m < 5 ? "spring" : m < 8 ? "summer" : "autumn"];
  if (D.tod === "night" || D.tod === "dusk" || D.rain || w.snow || w.cover > 0.05) return { fly: 0, bee: 0, kinds };
  const warm = (lo) => (Number.isFinite(t) ? Math.max(0, Math.min(1, (t - lo) / 5)) : 1), early = D.tod === "dawn" ? 0.5 : 1;
  return { fly: w.wind > 0.55 ? 0 : BUTTERFLY[m] * warm(11) * early, bee: w.wind > 0.45 ? 0 : BEE[m] * warm(8) * early, kinds };
};
// 벽난로를 피울 철인지
window.chilly = (D) => { const m = new Date().getMonth(), t = D.wx && D.wx.temp; return Number.isFinite(t) ? t < 14 : m < 4 || m > 8; };

window.makeFlock = function (kit) {
const { T3, mesh, tex, canvas, clamp } = kit, TAU = Math.PI * 2, R = Math.random, rr = (a, b) => a + (b - a) * R(), turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), soft = (r, dt) => 1 - Math.exp(-r * dt);

/* ── 모습 ── */
const LOOK = { white: ["#fbf9f0", "#e9e6d4", "#4b4a45"], yellow: ["#f7dc55", "#f0c63a", "#5a4a26"], blue: ["#8fb0ec", "#b9cdf3", "#3d4664"], orange: ["#ec9440", "#d9742c", "#43291a"], tiger: ["#f3e6ae", "#efdc97", "#25211c"] };
const fore = (g) => { g.beginPath(); g.moveTo(2, 60); g.bezierCurveTo(30, 34, 78, 8, 112, 7); g.bezierCurveTo(126, 9, 118, 40, 102, 62); g.bezierCurveTo(80, 72, 34, 70, 2, 66); g.closePath(); };
const hind = (g, tail) => { g.beginPath(); g.moveTo(2, 62); g.bezierCurveTo(34, 62, 72, 62, 90, 70); g.bezierCurveTo(100, 88, 88, 106, 72, 112); if (tail) { g.lineTo(68, 126); g.lineTo(60, 126); g.lineTo(58, 112); } g.bezierCurveTo(44, 120, 16, 104, 2, 72); g.closePath(); };
const mats = {}; function wingOf(kind) {
  if (mats[kind]) return mats[kind]; const [a, b, ink] = LOOK[kind], tail = kind === "tiger";
  const t = tex(canvas(128, 128, (g) => {
    g.clearRect(0, 0, 128, 128); for (const [path, base, hindWing] of [[(q) => hind(q, tail), b, true], [fore, a, false]]) {
      g.save(); path(g); g.fillStyle = base; g.fill(); g.clip(); const k = g.createRadialGradient(0, 64, 4, 0, 64, 62); k.addColorStop(0, "#00000040"); k.addColorStop(1, "#00000000"); g.fillStyle = k; g.fillRect(0, 0, 128, 128);
      g.strokeStyle = ink; g.globalAlpha = kind === "tiger" ? 0.9 : 0.28; g.lineWidth = kind === "tiger" ? 3.4 : 1.3; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(2, 64); hindWing ? g.quadraticCurveTo(44, 74 + i * 4, 96 - i * 13, 76 + i * 9) : g.quadraticCurveTo(56, 44 + i * 4, 118 - i * 3, 8 + i * 11); g.stroke(); } g.globalAlpha = 1;
      const spot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, r, r * 0.85, 0.3, 0, 7); g.fill(); };
      if (kind === "white") { if (!hindWing) { spot(114, 12, 15, ink); spot(82, 36, 5, ink); spot(78, 54, 4.5, ink); } else spot(70, 72, 4, ink); }
      else if (kind === "yellow") { if (!hindWing) { spot(118, 14, 17, ink); spot(108, 40, 9, ink); spot(72, 34, 4, ink); } else spot(58, 86, 6, "#ee9a35"); }
      else if (kind === "orange") { for (const [x, y, r] of hindWing ? [[40, 78, 4], [58, 86, 4.5], [74, 92, 4]] : [[46, 44, 5], [64, 34, 6], [84, 24, 5], [74, 54, 5], [92, 44, 5]]) spot(x, y, r, ink); }
      else if (kind === "tiger") { if (hindWing) { for (const [x, y] of [[84, 84], [74, 97], [60, 104]]) spot(x, y, 5.5, "#6f8fd6"); spot(42, 104, 5, "#dc6a2f"); } else for (const x of [34, 54, 74]) { g.strokeStyle = ink; g.lineWidth = 6; g.beginPath(); g.moveTo(x, 62 - x * 0.62); g.lineTo(x + 8, 62); g.stroke(); } }
      path(g); g.strokeStyle = ink; g.lineWidth = kind === "white" ? 2.5 : kind === "blue" ? 6 : 8; g.globalAlpha = kind === "white" ? 0.5 : 0.95; g.stroke(); g.restore();
    }
  }), true);
  const m = new T3.MeshStandardMaterial({ map: t, alphaTest: 0.45, side: T3.DoubleSide, roughness: 0.75, envMapIntensity: 0.5 }); m.userData.snowy = true; return (mats[kind] = m);
}
const plain = (c, o) => { const m = new T3.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.85, envMapIntensity: 0.4 }, o)); m.userData.snowy = true; return m; };
const wingG = new T3.PlaneGeometry(0.13, 0.13, 3, 1).rotateX(-Math.PI / 2).translate(0.065, 0, 0); { const p = wingG.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.018 * Math.sin(p.getX(i) / 0.13 * 2.4)); wingG.computeVertexNormals(); }
const inkM = plain("#3a2c20"), trunkG = new T3.CapsuleGeometry(0.0062, 0.05, 4, 8).rotateX(Math.PI / 2), feelG = new T3.CylinderGeometry(0.0008, 0.0012, 0.042, 4).translate(0, 0.021, 0);
function butterfly(kind) {
  const g = new T3.Group(), m = wingOf(kind), w = [1, -1].map((s) => { const q = new T3.Group(); q.scale.x = s; q.add(mesh(wingG, m)); g.add(q); return q; }); g.add(mesh(trunkG, inkM)); for (const s of [-1, 1]) { const f = mesh(feelG, inkM); f.position.set(s * 0.003, 0.002, -0.03); f.rotation.set(-1.05, 0, -s * 0.4); g.add(f); } g.rotation.order = "YXZ"; return { g, w };
}
// 벌: 줄무늬 배, 털 난 가슴, 머리. 날개는 나는 동안 흐릿하게 번진다
const band = tex(canvas(8, 64, (g) => { for (let i = 0; i < 64; i++) { g.fillStyle = Math.sin(i * 0.55 + 0.5) > 0.05 ? "#d99a2b" : "#33231a"; g.fillRect(0, i, 8, 1); } }), true), abdM = plain("#ffffff", { map: band, roughness: 0.6 }), fuzzM = plain("#b98436", { roughness: 1 }), headM = plain("#2b211a"), veil = new T3.MeshBasicMaterial({ color: "#eef3f4", transparent: true, opacity: 0.34, depthWrite: false, side: T3.DoubleSide }); veil.userData.snowy = true;
const abdG = new T3.SphereGeometry(0.014, 14, 12).scale(1, 1.55, 0.95).rotateX(Math.PI / 2).translate(0, -0.003, 0.021), thG = new T3.SphereGeometry(0.0125, 12, 10), hdG = new T3.SphereGeometry(0.0085, 10, 8).translate(0, -0.001, -0.016), bwG = new T3.CircleGeometry(0.02, 14).scale(1, 0.42, 1).rotateX(-Math.PI / 2).translate(0.02, 0, 0);
function bee() { const g = new T3.Group(); g.add(mesh(abdG, abdM), mesh(thG, fuzzM), mesh(hdG, headM)); const w = [1, -1].map((s) => { const q = new T3.Group(); q.position.y = 0.011; q.scale.x = s; q.add(mesh(bwG, veil)); g.add(q); return q; }); g.rotation.order = "YXZ"; return { g, w }; }

/* ── 움직임 ── */
// o: spots() 앉을 꽃들, roam() 떠돌 자리, size, fly/bee 가장 많을 때의 수, low/high 나는 높이
return function flock(scene, o) {
  const L = []; let key = "", first = true;
  const make = (bug, kind) => { const B = bug ? bee() : butterfly(kind); B.g.traverse((q) => { q.castShadow = q.receiveShadow = false; }); scene.add(B.g); return Object.assign(B, { bug, kind, p: B.g.position, v: new T3.Vector3(), to: new T3.Vector3(), yaw: R() * TAU, bank: 0, pitch: 0.2, ph: R() * TAU, seed: R() * 90, mode: "go", land: false, t: rr(4, 9), wing: 0.4, beat: 1, run: 0, size: 0, left: 0 }); };
  const spots = () => o.spots() || [];
  // 다음 갈 곳. 나비는 이 꽃 저 꽃 멀리, 벌은 가까운 꽃을 차례로 들른다
  function plan(b) {
    const S = spots(), i = S.length; b.land = false; let s = null;
    if (i && (b.bug || R() < 0.62)) { if (b.bug && b.left > 0) { b.left--; let best = 9; for (let k = 0; k < 14; k++) { const q = S[Math.floor(R() * i)], d = Math.hypot(q[0] - b.p.x, q[2] - b.p.z); if (d > 0.07 && d < best) { best = d; s = q; } } } else { s = S[Math.floor(R() * i)]; for (let k = 0; k < 4 && !b.bug; k++) { const q = S[Math.floor(R() * i)]; if (Math.hypot(q[0] - b.p.x, q[2] - b.p.z) < Math.hypot(s[0] - b.p.x, s[2] - b.p.z)) s = q; } if (b.bug) b.left = 4 + Math.floor(R() * 6); } }
    if (s) { b.land = true; b.to.set(s[0], s[1] + 0.012 * o.size(), s[2]); } else { const q = o.roam(); b.to.set(q[0], rr(o.low, o.high), q[2]); } b.mode = "go"; b.t = b.land ? 14 : rr(3, 7);
  }
  function rise(b) { b.mode = "go"; b.v.set(rr(-0.25, 0.25), b.bug ? 0.35 : 0.6, rr(-0.25, 0.25)); b.beat = 1; b.run = rr(0.7, 1.3); plan(b); }
  const gone = (b) => { scene.remove(b.g); L.splice(L.indexOf(b), 1); };
  function set(now) {
    const s = window.flySeason(o.D), n = Math.round(s.fly * o.fly), m = Math.round(s.bee * o.bee), k = [n, m, s.kinds].join(); if (k === key) return; key = k;
    for (const [bug, want] of [[false, n], [true, m]]) { const have = L.filter((b) => b.bug === bug && b.mode !== "out"); for (const b of have.slice(want)) { b.mode = "out"; b.t = 3.5; b.to.set(b.p.x + rr(-5, 5), b.p.y + 3, b.p.z + rr(-5, 5)); } for (let i = have.length; i < want; i++) { const b = make(bug, s.kinds[i % 5]), S = spots(), q = S.length && R() < 0.6 ? S[Math.floor(R() * S.length)] : o.roam(); b.p.set(q[0], first ? rr(o.low, o.high) : o.high + 1, q[2]); if (first) b.size = 1; L.push(b); plan(b); } } first = false;
  }
  function fly(b, now, dt) {
    const dx = b.to.x - b.p.x, dy = b.to.y - b.p.y, dz = b.to.z - b.p.z, far = Math.hypot(dx, dz), d = Math.hypot(far, dy), S = b.seed, near = b.land ? clamp(d / 0.5, 0, 1) : 1; b.t -= dt;
    if (b.mode === "out") { b.size -= dt / 3; if (b.t < 0 || b.size <= 0) return gone(b); } else if (b.size < 1) b.size = Math.min(1, b.size + dt / 1.5);
    if (b.mode === "go" && ((!b.land && d < 0.35) || b.t < 0)) plan(b);
    const top = b.bug ? 1.15 : 0.62, pace = top * (b.land ? 0.12 + 0.88 * near : 1) * (b.bug ? 1 : 0.8 + 0.3 * Math.sin(now * 0.9 + S)), ux = dx / (far || 1), uz = dz / (far || 1);
    // 나비는 좌우로 너울거리고, 벌은 거의 곧게 가다가 꽃 앞에서 맴돈다
    const sw = (b.bug ? 0.16 : 0.62) * near * (Math.sin(now * 2.3 + S) + 0.6 * Math.sin(now * 4.1 + S * 1.7)), cruise = b.land ? Math.min(0.45, far * 0.35) : 0, gx = ux * pace * Math.min(1, far * 4) - uz * sw * top, gz = uz * pace * Math.min(1, far * 4) + ux * sw * top; let gy = clamp((dy + cruise) * 1.5, -0.4, 0.55);
    if (b.bug) { gy += 0.06 * Math.sin(now * 7 + S); b.ph += dt * TAU * 11; b.w.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * 0.55 * Math.sin(b.ph); w.rotation.y = 0; }); }
    else {
      b.run -= dt; if (b.run < 0) { b.beat = b.beat ? 0 : 1; b.run = b.beat ? rr(0.7, 1.7) : rr(0.18, 0.45); if (b.land && d < 0.6) { b.beat = 1; b.run = 0.5; } }
      b.ph += dt * TAU * (b.beat ? 5.2 + 1.3 * Math.sin(now * 1.3 + S) : 0); const f = Math.sin(b.ph), want = b.beat ? 0.32 + 0.92 * f : 0.34; b.wing += (want - b.wing) * (b.beat ? 1 : soft(9, dt)); gy += b.beat ? 0.05 - 0.34 * Math.cos(b.ph) * near : -0.2; b.w[0].rotation.z = b.wing; b.w[1].rotation.z = -b.wing;
    }
    const a = soft(b.bug ? 5 : 3, dt); b.v.x += (gx - b.v.x) * a; b.v.z += (gz - b.v.z) * a; b.v.y += (gy - b.v.y) * soft(6, dt); b.p.addScaledVector(b.v, dt); if (b.p.y < 0.07) b.p.y = 0.07;
    const sp = Math.hypot(b.v.x, b.v.z); let turn = 0; if (sp > 0.05) { turn = clamp(turnTo(b.yaw, Math.atan2(-b.v.x, -b.v.z)), -2.4, 2.4) * soft(b.bug ? 6 : 3.4, dt); turn = clamp(turn, -(b.bug ? 7 : 4) * dt, (b.bug ? 7 : 4) * dt); b.yaw += turn; } b.bank += (clamp(turn / Math.max(dt, 1e-3) * 0.16, -0.5, 0.5) - b.bank) * soft(5, dt); b.pitch += ((b.bug ? 0.12 : 0.34) - sp * 0.16 - b.pitch) * soft(4, dt);
    if (b.mode === "go" && b.land && d < (b.bug ? 0.035 : 0.17)) { b.mode = "sit"; b.t = b.bug ? rr(1.4, 4) : rr(4, 13); b.v.set(0, 0, 0); b.spin = rr(-0.25, 0.25); b.from = b.wing; b.at = now; }
  }
  function sit(b, now, dt, who) {
    b.t -= dt; b.p.lerp(b.to, soft(b.bug ? 8 : 3.6, dt)); b.pitch += ((b.bug ? 0.3 : 0.1) - b.pitch) * soft(4, dt); b.bank += -b.bank * soft(5, dt); const k = now - b.at;
    if (b.bug) { b.yaw += Math.sin(now * 1.9 + b.seed) * 0.9 * dt; b.w.forEach((w, i) => { w.rotation.z = 0.12 * (i ? -1 : 1); w.rotation.y = (i ? 1 : -1) * 1.05; }); b.p.y += Math.sin(now * 9 + b.seed) * 0.0004; }
    else { b.yaw += b.spin * dt * Math.max(0, Math.sin(now * 0.7 + b.seed)); if (k < 0.55) { b.ph += dt * TAU * 5; b.wing = 0.42 + 0.7 * Math.sin(b.ph); b.from = b.wing; } const rest = 0.86 + 0.5 * Math.sin(k * (0.85 + 0.25 * Math.sin(b.seed)) + 1.2), m = clamp((k - 0.55) / 0.6, 0, 1); if (k >= 0.55) b.wing = b.from + (rest - b.from) * m * m * (3 - 2 * m); b.w[0].rotation.z = b.wing; b.w[1].rotation.z = -b.wing; }
    const scared = who && Math.hypot(who[0] - b.p.x, who[1] - b.p.z) < (b.bug ? 0.35 : 0.75) && k > 0.6; if (b.t < 0 || scared || b.mode === "out") rise(b);
  }
  return {
    list: L, off() { for (const b of L.slice()) gone(b); key = ""; first = true; },
    frame(now, dt, calm, who) {
      if (calm) { if (L.length) this.off(); return; } set(now); const n = Math.max(1, Math.ceil(dt / 0.034)), h = dt / n, k = o.size();
      for (const b of L.slice()) { for (let i = 0; i < n; i++) b.mode === "sit" ? sit(b, now - dt + h * (i + 1), h, who) : fly(b, now - dt + h * (i + 1), h); b.g.rotation.set(b.pitch, b.yaw, b.bank); b.g.scale.setScalar(Math.max(0.001, b.size) * k * (b.bug ? 1.05 : 1)); }
    }
  };
};
};
// 덤불 꽃의 윗자리: 모양에서 높은 쪽 점을 골라 놓인 자리로 옮긴다
window.flowerTops = function (geo, rows, n) {
  geo.computeBoundingBox(); const p = geo.attributes.position, hi = geo.boundingBox.max.y, up = [], out = []; for (let i = 0; i < p.count; i += 3) if (p.getY(i) > hi * 0.72) up.push([p.getX(i), p.getY(i), p.getZ(i)]);
  for (const [x, y, z, s, a] of rows) { const S = Array.isArray(s) ? s : [s, s, s], c = Math.cos(a || 0), q = Math.sin(a || 0); for (let k = 0; k < n && up.length; k++) { const u = up[Math.floor((k + 0.5) * up.length / n)], X = u[0] * S[0], Z = u[2] * S[2]; out.push([x + X * c + Z * q, y + u[1] * S[1], z - X * q + Z * c]); } } return out;
};
})();
