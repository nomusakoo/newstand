/* 내 방에서 키우는 테라리움 셋과 수족관 셋. 화분과 같은 틀(Pot)에 담아 물 주기, 성장, 동기화를 함께 쓴다 */
(function () {
window.TANKS = { mossjar: "land", fernhouse: "land", desert: "land", neon: "water", guppy: "water", betta: "water" };
window.makeTanks = function (kit) {
const { T3, V, C, mesh, phys, tex, canvas, tube, grid, soilBump, woodTex, rock, rnd, rr, clamp } = kit, TAU = Math.PI * 2, O = new T3.Object3D();
const time = { value: 0 };

// 유리: 가장자리와 반짝이는 곳만 또렷하고 나머지는 맑다
function glass(P, tint, a) {
  const m = phys({ color: tint || "#e6f4f0", transparent: true, opacity: a || 0.07, roughness: 0.05, envMapIntensity: 1.1, depthWrite: false }); m.customProgramCacheKey = () => "tank-glass";
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "float rim = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.2);\n diffuseColor.a = clamp(diffuseColor.a + rim * 0.42 + dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(0.3)) * 0.7, 0.0, 0.85);\n#include <opaque_fragment>"); };
  P.mats.push(m); m.userData.c = m.color.clone(); return m;
}
const clear = (o, order) => { o.userData.clear = true; o.renderOrder = order || 4; return o; };
const own = (P, o) => { const m = phys(Object.assign({ envMapIntensity: 0.5 }, o)); m.userData.c = m.color.clone(); m.userData.fixed = true; P.mats.push(m); return m; };
const lathe = (pts, m, n) => mesh(new T3.LatheGeometry(new T3.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], 0)), false, "catmullrom", 0.2).getPoints(60).map((p) => new T3.Vector2(Math.max(0, p.x), p.y)), n || 72), m);
// [x, y, z, sx, sy, sz, rx, ry, rz, 색]
function many(P, geo, mat, L) { const m = new T3.InstancedMesh(geo, mat, L.length); L.forEach((q, i) => { O.position.set(q[0], q[1], q[2]); O.scale.set(q[3], q[4], q[5]); O.rotation.set(q[6] || 0, q[7] || 0, q[8] || 0, "YZX"); O.updateMatrix(); m.setMatrixAt(i, O.matrix); if (q[9]) m.setColorAt(i, q[9]); }); P.in.add(m); return m; }
const hsl = (h, s, l) => new T3.Color().setHSL(h, s, l);
const stone = [0, 1, 2].map((k) => rock(k * 2.7 + 2, 1, 18));
const at = (P, o, x, y, z, ry) => { o.position.set(x, y, z); if (ry) o.rotation.y = ry; P.in.add(o); return o; };
const begin = (P, h) => { P.in = new T3.Group(); P.g.add(P.in); P.foot = h; };

/* ── 흙과 이끼 ── */
// 유리 너머로 보이는 층: 아래부터 자갈, 숯, 모래, 흙
const layers = {}; function layerTex(k) {
  return layers[k] || (layers[k] = (() => { const t = tex(canvas(1024, 128, (g, w, h) => {
    const band = k === "sand" ? [["#8a4f35", 128], ["#c98a5a", 104], ["#ecd3a4", 82], ["#b8694a", 62], ["#e5b981", 44], ["#f1dfba", 22]] : [["#8d8a80", 128], ["#2e2a27", 78], ["#cbb083", 62], ["#3f2b1c", 46]];
    band.forEach(([c, y], n) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); for (let x = 0; x <= w; x += 8) { const a = x / w * TAU; g.lineTo(x, y + (n ? (k === "sand" ? 6 : 3.5) * (Math.sin(a * 2 + n * 2) + 0.6 * Math.sin(a * 5 + n)) : 0)); } g.lineTo(w, 0); g.fill(); });
    for (let i = 0; i < 5200; i++) { const x = rnd() * w, y = rnd() * h; g.globalAlpha = rr(0.1, 0.4); g.fillStyle = rnd() < 0.5 ? "#fff3dc" : "#1c120a"; g.fillRect(x, y, rr(1, 2.4), rr(1, 2)); } g.globalAlpha = 1;
    if (k !== "sand") for (let i = 0; i < 620; i++) { const x = rnd() * w, y = rr(82, 126), r = rr(3, 8); g.fillStyle = ["#a8a499", "#77736a", "#c9c4b5", "#8f7d66"][i % 4]; g.beginPath(); g.ellipse(x, y, r, r * 0.72, rnd() * 3, 0, 7); g.fill(); g.fillStyle = "rgba(255,255,255,.22)"; g.beginPath(); g.ellipse(x - r * 0.2, y - r * 0.25, r * 0.5, r * 0.25, 0, 0, 7); g.fill(); }
  }), true); t.wrapS = T3.RepeatWrapping; return t; })());
}
const floorOf = (P, R, H, mat, sq) => { const s = mesh(grid(26, 64, (d, v) => { const a = v * TAU, k = sq ? 1 / Math.max(Math.abs(Math.cos(a)) / sq[0], Math.abs(Math.sin(a)) / sq[1]) : R, x = Math.cos(a) * d * k, z = Math.sin(a) * d * k; return [x, H(x, z), z]; }), mat), u = s.geometry.attributes.uv, q = s.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i) * 1.2, q.getZ(i) * 1.2); P.in.add(s); return s; };
const spike = new T3.ConeGeometry(0.42, 1.5, 4, 1, true).translate(0, 0.5, 0), UP = V(0, 1, 0), N = V(0, 0, 0), Q = new T3.Quaternion();
// 둥근 덩어리마다 짧은 잎을 빽빽이 세운다
function moss(P, H, spots) {
  const base = P.mat(null, { color: "#55742f", roughness: 1, bumpMap: soilBump, bumpScale: 2, envMapIntensity: 0.2 }), fur = P.mat(null, { color: "#ffffff", roughness: 0.95, envMapIntensity: 0.25 }), per = 420, m = new T3.InstancedMesh(spike, fur, per * spots.length); let n = 0;
  spots.forEach(([x, z, r, h, hue], k) => {
    const y = H(x, z) - 0.02, dome = mesh(new T3.SphereGeometry(1, 28, 12, 0, TAU, 0, Math.PI / 2), base); dome.scale.set(r, h, r * 0.9); at(P, dome, x, y, z);
    for (let i = 0; i < per; i++) { const u = Math.acos(1 - rnd() * 0.97), a = rnd() * TAU, dx = Math.sin(u) * Math.cos(a), dz = Math.sin(u) * Math.sin(a), dy = Math.cos(u), lump = 1 + 0.05 * Math.sin(a * 5 + k) * Math.sin(u * 6); O.position.set(x + dx * r * lump, y + dy * h * lump, z + dz * r * 0.9 * lump); N.set(dx / r, dy / h, dz / r).normalize(); N.x += rr(-0.35, 0.35); N.z += rr(-0.35, 0.35); O.quaternion.copy(Q.setFromUnitVectors(UP, N.normalize())); const s = rr(0.014, 0.025); O.scale.set(s * 0.62, s * rr(0.9, 1.5), s * 0.62); O.updateMatrix(); m.setMatrixAt(n, O.matrix); m.setColorAt(n++, hsl((hue || 0.235) + rr(-0.022, 0.02), rr(0.42, 0.62), 0.16 + 0.2 * dy * rr(0.7, 1.15))); }
  }); P.in.add(m);
}
// 고사리: 휘어 내리는 줄기 양쪽에 점점 작아지는 잎
function fern(P, x, y, z, n, len, hue) {
  const leaf = P.mat(null, { color: "#fff", roughness: 0.55, envMapIntensity: 0.35 }), st = P.mat(null, { color: "#6b6a34", roughness: 0.7 }), geo = grid(5, 2, (t, v) => { const w = Math.sin(Math.PI * Math.pow(Math.min(1, t * 0.95 + 0.04), 0.7)) * 0.19; return [t, 0.02 - 0.16 * t * t, (v - 0.5) * 2 * w]; });
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + rr(-0.25, 0.25), k = i / n, L = len * rr(0.78, 1.08) * (1 - k * 0.3), up = 0.5 + k * 0.45, b = new T3.Group(), t = tube([V(0, 0, 0), V(L * 0.32, L * up * 0.75, 0), V(L * 0.72, L * up * 0.8, 0), V(L, L * up * 0.34, 0)], 0.0075, 0.0025, st); b.add(t); const m = 17, im = new T3.InstancedMesh(geo, leaf, m * 2), c = t.userData.curve;
    for (let j = 0; j < m; j++) { const u = 0.16 + 0.83 * j / (m - 1), p = c.getPointAt(u), d = c.getTangentAt(u), s = L * 0.27 * Math.pow(Math.sin(Math.PI * (0.18 + 0.8 * u)), 0.9) + 0.01; for (const q of [-1, 1]) { O.position.copy(p); O.rotation.set(0, -q * (1.25 - u * 0.5), Math.atan2(d.y, d.x) * 0.5, "YZX"); O.scale.setScalar(s); O.updateMatrix(); im.setMatrixAt(j * 2 + (q > 0 ? 1 : 0), O.matrix); im.setColorAt(j * 2 + (q > 0 ? 1 : 0), hsl((hue || 0.26) + rr(-0.012, 0.012), rr(0.5, 0.66), rr(0.13, 0.19) + 0.05 * u)); } }
    b.add(im); P.put(b, V(x, y, z), a, 0, 0.018, 0.4, P.in);
  }
}
function wood(P, pts, r0, r1, color) { const t = tube(pts, r0, r1, own(P, { color: color || "#7b5b3c", map: woodTex, bumpMap: soilBump, bumpScale: 0.8, roughness: 0.95 })), q = t.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const a = q.getX(i) * 31 + q.getY(i) * 23; q.setXYZ(i, q.getX(i) + 0.006 * Math.sin(a), q.getY(i) + 0.005 * Math.sin(a * 1.7), q.getZ(i) + 0.006 * Math.cos(a * 1.3)); } t.geometry.computeVertexNormals(); P.in.add(t); return t; }
const stones = (P, L, color) => { const m = own(P, { color: "#fff", roughness: 0.88, bumpMap: soilBump, bumpScale: 0.7 }); L.forEach(([x, y, z, r, k, ry, c]) => many(P, stone[k % 3], m, [[x, y, z, r * 1.25, r, r, 0.15, ry, 0.1, C(c || color)]])); };

const GROW = {
  mossjar(P, g) {
    begin(P, 0.5); const H = (x, z) => 0.05 + 0.13 * Math.exp(-((x + 0.16) ** 2 + (z + 0.16) ** 2) * 9) + 0.02 * Math.sin(x * 9) * Math.cos(z * 8) - 0.05 * (x * x + z * z);
    at(P, lathe([[0, -0.46], [0.5, -0.46], [0.57, -0.4], [0.625, -0.22], [0.638, 0.02]], own(P, { map: layerTex("earth"), roughness: 0.95 })), 0, 0, 0); floorOf(P, 0.638, H, P.soil);
    const gl = glass(P); clear(at(P, lathe([[0, -0.49], [0.5, -0.49], [0.59, -0.42], [0.65, -0.2], [0.665, 0.08], [0.64, 0.4], [0.55, 0.68], [0.44, 0.86], [0.425, 0.95], [0.455, 1.0]], gl, 96), 0, 0, 0)); clear(at(P, mesh(new T3.TorusGeometry(0.455, 0.018, 14, 96).rotateX(Math.PI / 2), gl), 0, 1.0, 0));
    const n = 6 + Math.round(5 * g), spots = [[-0.18, -0.14, 0.2, 0.13], [0.24, 0.1, 0.16, 0.1, 0.25], [-0.3, 0.2, 0.13, 0.085], [0.05, 0.34, 0.11, 0.07, 0.22], [0.34, -0.2, 0.14, 0.09], [-0.42, -0.04, 0.11, 0.08, 0.25], [0.06, -0.38, 0.15, 0.1, 0.24], [0.44, 0.16, 0.09, 0.065], [-0.12, 0.47, 0.085, 0.05, 0.25], [0.3, 0.38, 0.09, 0.06]].slice(0, n).map((q) => { const k = 1 + 0.25 * g; return [q[0], q[1], q[2] * k, q[3] * k, q[4]]; }); moss(P, H, spots);
    stones(P, [[0.03, 0.09, 0.08, 0.1, 0, 0.6], [0.12, 0.06, 0.19, 0.05, 1, 2], [-0.1, 0.07, 0.27, 0.042, 2, 1], [0.42, 0.05, -0.02, 0.05, 1, 0.3]], "#8f9089");
    wood(P, [V(-0.36, 0.1, 0.06), V(-0.12, 0.25, -0.04), V(0.12, 0.3, -0.18), V(0.33, 0.48, -0.22)], 0.036, 0.011, "#8a6a49"); wood(P, [V(0.04, 0.28, -0.13), V(0.02, 0.42, -0.2), V(-0.08, 0.53, -0.24)], 0.016, 0.006, "#8a6a49");
    fern(P, -0.2, H(-0.2, -0.3) + 0.02, -0.3, Math.round(7 + 5 * g), 0.36 + 0.2 * g, 0.255); if (g > 0.4) fern(P, 0.3, H(0.3, -0.06) + 0.04, -0.06, 7, 0.18 + 0.09 * g, 0.28);
    if (g > 0.25) { const cap = own(P, { color: "#c9583a", roughness: 0.45, clearcoat: 0.4 }), stem = own(P, { color: "#f1e6d2" }); [[0.17, 0.27, 1], [0.215, 0.235, 0.68], [0.13, 0.225, 0.55]].slice(0, 1 + Math.round(2 * g)).forEach(([x, z, k]) => { const y = H(x, z); at(P, mesh(new T3.CylinderGeometry(0.008 * k, 0.012 * k, 0.1 * k, 12), stem), x, y + 0.05 * k, z); const c = mesh(new T3.SphereGeometry(0.038 * k, 24, 12, 0, TAU, 0, 1.75), cap); c.scale.y = 0.72; at(P, c, x, y + 0.09 * k, z); }); }
    P.rim = 1.02; P.soilAt = 0.1; P.span = [0.5, 0.5];
  },
  fernhouse(P, g) {
    begin(P, 0.28); const W = 0.74, D = 0.48, T = 0.78, R = 1.2, H = (x, z) => 0.05 + 0.06 * Math.sin(x * 4 + 1) * Math.cos(z * 5) + 0.06 * Math.exp(-((x - 0.3) ** 2 + (z + 0.2) ** 2) * 10);
    const oak = own(P, { map: woodTex, color: "#d6c6ae", roughness: 0.55 }), box = (w, h, d, x, y, z, m) => at(P, mesh(new T3.BoxGeometry(w, h, d), m || oak), x, y, z); box(W * 2 + 0.12, 0.05, D * 2 + 0.12, 0, -0.25, 0); for (const s of [-1, 1]) { box(W * 2 + 0.06, 0.25, 0.035, 0, -0.11, s * (D + 0.012)); box(0.035, 0.25, D * 2 + 0.05, s * (W + 0.012), -0.11, 0); }
    floorOf(P, 0, H, P.soil, [W - 0.01, D - 0.01]);
    const brass = own(P, { color: "#b98f4b", metalness: 0.85, roughness: 0.32, envMapIntensity: 1 }), gl = glass(P), rod = (a, b, r) => { const d = V(...b).sub(V(...a)), m = mesh(new T3.CylinderGeometry(r || 0.012, r || 0.012, d.length(), 8), brass); m.quaternion.setFromUnitVectors(UP, d.clone().normalize()); m.position.copy(V(...a)).addScaledVector(d, 0.5); P.in.add(m); }, pane = (a, b, c, d) => clear(at(P, mesh(grid(1, 1, (u, v) => { const p = V(...a).lerp(V(...b), u), q = V(...d).lerp(V(...c), u); return p.lerp(q, v).toArray(); }), gl), 0, 0, 0));
    for (const s of [-1, 1]) { for (const z of [-D, D]) rod([s * W, 0, z], [s * W, T, z]); rod([s * W, T, -D], [s * W, T, D]); rod([-W, T, s * D], [W, T, s * D]); rod([-W, 0.02, s * D], [W, 0.02, s * D]); rod([s * W, 0.02, -D], [s * W, 0.02, D]); rod([s * W, T, -D], [s * W, R, 0]); rod([s * W, T, D], [s * W, R, 0]); rod([0, 0, s * D], [0, T, s * D], 0.008); rod([s * W, 0, 0], [s * W, R, 0], 0.008); pane([-W, 0, s * D], [W, 0, s * D], [W, T, s * D], [-W, T, s * D]); pane([s * W, 0, -D], [s * W, 0, D], [s * W, T, D], [s * W, T, -D]); pane([s * W, T, -D], [s * W, T, D], [s * W, R, 0], [s * W, R, 0]); }
    rod([-W, R, 0], [W, R, 0], 0.015); pane([-W, T, -D], [W, T, -D], [W, R, 0], [-W, R, 0]); rod([0, T, -D], [0, R, 0], 0.008); pane([-W, T, D], [0, T, D], [0, R, 0], [-W, R, 0]); rod([0, T, D], [0, R, 0], 0.01);
    // 물을 줄 수 있게 지붕 한 칸을 열어 둔다
    const oz = 0.5, oy = R + 0.12; rod([0.015, R, 0], [0.015, oy, oz], 0.009); rod([W, R, 0], [W, oy, oz], 0.009); rod([0.015, oy, oz], [W, oy, oz], 0.009); pane([0.015, R, 0], [W, R, 0], [W, oy, oz], [0.015, oy, oz]); rod([W, T + 0.06, D - 0.07], [W, oy - 0.02, oz - 0.06], 0.006);
    fern(P, -0.28, H(-0.28, -0.08), -0.08, Math.round(9 + 8 * g), 0.42 + 0.1 * g, 0.27); fern(P, 0.32, H(0.32, -0.1), -0.1, Math.round(8 + 6 * g), 0.34 + 0.1 * g, 0.245); if (g > 0.3) fern(P, 0.08, H(0.08, 0.2), 0.2, 8, 0.2 + 0.12 * g, 0.285);
    moss(P, H, [[-0.06, -0.26, 0.15, 0.07], [-0.55, 0.26, 0.13, 0.07, 0.25], [0.58, 0.2, 0.12, 0.07, 0.22], [0.22, 0.34, 0.1, 0.05]].slice(0, 2 + Math.round(2 * g)));
    // 분홍 잎맥의 피토니아
    const fit = P.mat(null, { map: veinT(), roughness: 0.5 }), lg = grid(8, 6, (t, v) => { const w = Math.pow(Math.sin(Math.PI * Math.pow(t * 0.97 + 0.015, 0.8)), 0.8) * 0.36; return [t, 0.05 * Math.abs(v - 0.5) * 2 - 0.22 * t * t, (v - 0.5) * 2 * w]; }), L = []; [[-0.16, 0.24, 1], [0.44, 0.22, 0.9], [-0.58, -0.02, 0.8]].forEach(([x, z, k]) => { const n = Math.round((9 + 11 * g) * k); for (let i = 0; i < n; i++) { const q = i / n, s = (0.075 + 0.045 * g) * rr(0.8, 1.15), r = 0.012 + 0.07 * (1 - q); L.push([x + Math.cos(i * 2.4) * r, H(x, z) + 0.03 + q * 0.11, z - Math.sin(i * 2.4) * r, s, s, s, 0, i * 2.4, 0.25 + q * 0.6]); } }); many(P, lg, fit, L);
    stones(P, [[-0.02, 0.05, 0.05, 0.075, 1, 0.5], [0.12, 0.05, 0.02, 0.05, 2, 1.4], [-0.3, 0.04, 0.33, 0.055, 0, 2], [0.62, 0.06, -0.08, 0.06, 1, 1]], "#a09c90");
    P.rim = 1.3; P.soilAt = 0.08; P.span = [0.72, 0.5];
  },
  desert(P, g) {
    begin(P, 0.42); const H = (x, z) => 0.03 + 0.07 * Math.exp(-((x + 0.24) ** 2 + (z + 0.2) ** 2) * 6) + 0.006 * Math.sin((x * 0.8 + z) * 34 + 2 * Math.sin(x * 6)), sand = own(P, { color: "#ecd2a2", roughness: 1, bumpMap: soilBump, bumpScale: 0.6, envMapIntensity: 0.3 });
    at(P, lathe([[0, -0.37], [0.44, -0.37], [0.6, -0.27], [0.7, -0.1], [0.728, 0.03]], own(P, { map: layerTex("sand"), roughness: 0.95 })), 0, 0, 0); floorOf(P, 0.728, H, sand);
    const gl = glass(P); clear(at(P, lathe([[0, -0.41], [0.45, -0.41], [0.63, -0.29], [0.73, -0.1], [0.765, 0.12], [0.75, 0.32], [0.7, 0.46]], gl, 96), 0, 0, 0)); clear(at(P, mesh(new T3.TorusGeometry(0.7, 0.016, 14, 96).rotateX(Math.PI / 2), gl), 0, 0.46, 0));
    const skin = (c) => P.mat(null, { color: c, roughness: 0.62, envMapIntensity: 0.35 }), thorn = own(P, { color: "#fff6df", roughness: 0.6 }), needle = new T3.ConeGeometry(0.05, 1, 4, 1, true).translate(0, 0.5, 0), thorns = [], bloom = own(P, { color: "#f08aa4", roughness: 0.5 });
    const spine = (p, n, k, len) => { for (let j = 0; j < k; j++) { N.copy(n).add(V(rr(-0.8, 0.8), rr(-0.5, 0.8), rr(-0.8, 0.8))).normalize(); thorns.push([p.clone(), N.clone(), len * rr(0.7, 1.2)]); } };
    const ball = (x, z, r, ribs, c) => { const y = H(x, z) + r * 0.72; at(P, mesh(grid(30, 96, (t, v) => { const a = v * TAU, u = t * Math.PI, k = r * (1 + 0.1 * Math.cos(a * ribs)) * Math.sin(u); return [Math.cos(a) * k, Math.cos(u) * r * 0.9 - (t < 0.12 ? (0.12 - t) * r * 0.9 : 0), Math.sin(a) * k]; }), skin(c)), x, y, z); for (let i = 0; i < ribs; i++) for (let j = 1; j < 7; j++) { const a = i / ribs * TAU, u = 0.2 + j * 0.27, n = V(Math.cos(a) * Math.sin(u), Math.cos(u) * 0.9, Math.sin(a) * Math.sin(u)); spine(n.clone().multiplyScalar(r * 1.09).add(V(x, y, z)), n, 4, r * 0.24); } if (g > 0.6) { for (let i = 0; i < 9; i++) { const q = mesh(new T3.SphereGeometry(1, 10, 8), bloom); q.scale.set(0.3 * r, 0.06 * r, 0.12 * r); q.rotation.set(0, i * 0.7, 0.75); at(P, q, x + Math.cos(i * 0.7) * r * 0.2, y + r * 0.95, z - Math.sin(i * 0.7) * r * 0.2); } } };
    const col = (x, z, r, h, c) => { const y = H(x, z) - 0.02, lean = rr(-0.04, 0.04); at(P, mesh(grid(34, 80, (t, v) => { const a = v * TAU, top = t > 0.82 ? Math.sqrt(Math.max(0, 1 - ((t - 0.82) / 0.18) ** 2)) : 1, k = r * (1 + 0.14 * Math.cos(a * 9)) * top * (0.86 + 0.14 * Math.sin(t * 3)); return [Math.cos(a) * k + lean * t * t, t * h, Math.sin(a) * k]; }), skin(c)), x, y, z); for (let i = 0; i < 9; i++) for (let j = 1; j < h / 0.055; j++) { const t = j * 0.055 / h, a = i / 9 * TAU, n = V(Math.cos(a), 0.15, Math.sin(a)); if (t < 0.88) spine(V(x + Math.cos(a) * r * 1.13 + lean * t * t, y + t * h, z + Math.sin(a) * r * 1.13), n, 3, 0.035); } };
    col(-0.26, -0.18, 0.095, 0.42 + 0.42 * g, "#5f8a5c"); if (g > 0.25) col(-0.07, -0.34, 0.07, 0.25 + 0.3 * g, "#6c9560"); if (g > 0.6) col(-0.44, -0.1, 0.06, 0.16 + 0.16 * g, "#5f8a5c"); ball(0.27, 0.05, 0.13 + 0.07 * g, 13, "#6f9b62"); if (g > 0.35) ball(-0.1, 0.33, 0.07 + 0.045 * g, 11, "#7ba06a"); if (g > 0.7) ball(0.06, 0.13, 0.065, 11, "#86a870");
    const im = new T3.InstancedMesh(needle, thorn, thorns.length); thorns.forEach(([p, n, l], i) => { O.position.copy(p); O.quaternion.setFromUnitVectors(UP, n); O.scale.set(l * 0.55, l, l * 0.55); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }); P.in.add(im);
    // 부채선인장
    const pad = skin("#82a877"), pads = [[0, 0, 0, 0.13, 0], [0.05, 0.2, 0, 0.11, -0.4], [-0.08, 0.19, 0.01, 0.09, 0.5], [0.13, 0.36, 0, 0.08, -0.7]].slice(0, 1 + Math.round(3 * g)); pads.forEach(([x, y, z, r, a]) => { const q = mesh(new T3.SphereGeometry(1, 28, 20), pad); q.scale.set(r * 0.82, r * 1.15, r * 0.24); q.rotation.set(0, 0.5, a); at(P, q, 0.42 + x, H(0.42, -0.24) + 0.1 + y, -0.24 + z); });
    stones(P, [[0.02, 0.05, -0.06, 0.1, 0, 0.4, "#b57a58"], [0.1, 0.04, 0.42, 0.07, 1, 1.2, "#c99470"], [-0.42, 0.04, 0.24, 0.11, 2, 0.3, "#a86a4b"], [-0.3, 0.03, 0.4, 0.045, 1, 2, "#d3b08a"], [0.55, 0.04, 0.12, 0.05, 0, 1, "#c99470"]], "#b57a58"); wood(P, [V(0.1, 0.05, 0.27), V(0.28, 0.1, 0.33), V(0.46, 0.07, 0.28), V(0.56, 0.13, 0.25)], 0.022, 0.008, "#d5c3a8");
    const grit = []; for (let i = 0; i < 190; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 0.68, x = Math.cos(a) * d, z = Math.sin(a) * d, r = rr(0.005, 0.017); grit.push([x, H(x, z) + r * 0.2, z, r, r * 0.7, r, rnd() * 6, rnd() * 6, 0, hsl(rr(0.05, 0.11), rr(0.2, 0.45), rr(0.45, 0.8))]); } many(P, stone[0], own(P, { color: "#fff", roughness: 0.9 }), grit);
    P.rim = 0.48 + (g > 0.2 ? 0.25 * g : 0); P.soilAt = 0.05; P.span = [0.5, 0.5];
  },
  neon(P, g) { aquarium(P, g, { style: "neon", n: 6 + Math.round(8 * g), size: 0.135 + 0.035 * g, sand: "#e3d2ac", back: ["#1d6f78", "#0b2f42"], W: 0.92, D: 0.44, Hh: 1.02 }, (H) => {
    wood(P, [V(-0.62, 0.02, 0.08), V(-0.3, 0.22, -0.02), V(0.02, 0.36, -0.1), V(0.34, 0.66, -0.16)], 0.052, 0.014, "#6d4c30"); wood(P, [V(-0.18, 0.28, -0.04), V(-0.12, 0.46, -0.16), V(-0.28, 0.66, -0.2)], 0.024, 0.008, "#6d4c30"); wood(P, [V(0.05, 0.37, -0.1), V(0.22, 0.34, 0.04), V(0.44, 0.24, 0.1)], 0.022, 0.008, "#6d4c30");
    stones(P, [[-0.44, 0.06, 0.16, 0.12, 0, 0.5], [0.5, 0.06, 0.04, 0.14, 1, 1], [0.3, 0.03, 0.2, 0.06, 2, 2], [-0.24, 0.03, 0.24, 0.05, 1, 0]], "#6f7675");
    ribbon(P, H, -0.7, -0.2, 0.17, Math.round(20 + 26 * g), 0.45 + 0.35 * g, 0.03, 0.27); ribbon(P, H, 0.7, -0.22, 0.17, Math.round(18 + 24 * g), 0.4 + 0.36 * g, 0.032, 0.25); ribbon(P, H, 0.16, -0.3, 0.14, Math.round(8 + 14 * g), 0.3 + 0.25 * g, 0.026, 0.3); stemmy(P, H, -0.38, -0.28, Math.round(4 + 6 * g), 0.28 + 0.24 * g, 0.02); stemmy(P, H, 0.46, -0.28, Math.round(3 + 5 * g), 0.22 + 0.24 * g, 0.24); carpet(P, H, g, 0.86, 0.38); }); },
  guppy(P, g) { const sh = P.shoal || { ages: [99, 99, 99, 99], size: 1 }, Z = [[0.62, 0.38, 0.82], [0.8, 0.44, 0.98], [1, 0.5, 1.1]][sh.size], kx = Z[0] / 0.8; aquarium(P, g, { style: "guppy", n: sh.ages.length, ages: sh.ages, size: 0.165, sand: "#5b5148", back: ["#3f8f86", "#174a52"], W: Z[0], D: Z[1], Hh: Z[2] }, (H) => {
    stones(P, [[-0.3, 0.16, -0.12, 0.2, 0, 0.3], [-0.06, 0.1, -0.02, 0.13, 1, 1.5], [-0.5 * Math.min(1, kx), 0.07, 0.06, 0.11, 2, 0.9], [0.1, 0.04, 0.16, 0.06, 0, 2], [-0.24, 0.04, 0.2, 0.055, 1, 0.2]], "#59666c");
    stemmy(P, H, 0.46 * kx, -0.2, Math.round(7 + 9 * g), 0.4 + 0.36 * g, 0.24); stemmy(P, H, 0.16 * kx, -0.28, Math.round(5 + 7 * g), 0.3 + 0.28 * g, 0.97); stemmy(P, H, -0.62 * kx, -0.24, Math.round(5 + 7 * g), 0.36 + 0.3 * g, 0.29); ribbon(P, H, 0.62 * kx, 0.08, 0.1, Math.round(8 + 10 * g), 0.22 + 0.2 * g, 0.04, 0.23); carpet(P, H, g * 0.7, Z[0] - 0.06, Z[1] - 0.06); }); },
  betta(P, g) { aquarium(P, g, { style: "betta", n: 1, size: 0.34 + 0.09 * g, sand: "#f0ece2", round: 0.62, Hh: 0.9 }, (H) => {
    wood(P, [V(-0.34, 0.02, -0.1), V(-0.12, 0.2, -0.16), V(0.1, 0.4, -0.2), V(0.18, 0.62, -0.22)], 0.034, 0.01, "#7d5b3c"); stones(P, [[0.24, 0.05, 0.02, 0.1, 1, 0.4], [0.34, 0.03, 0.16, 0.05, 0, 1], [-0.2, 0.03, 0.22, 0.045, 2, 1]], "#8f9698");
    ribbon(P, H, -0.24, -0.24, 0.14, Math.round(10 + 14 * g), 0.34 + 0.26 * g, 0.045, 0.27); broad(P, H, 0.16, -0.08, Math.round(5 + 7 * g), 0.16 + 0.07 * g); float(P, Math.round(5 + 9 * g)); }); },
};
let veinM = null; const veinT = () => veinM || (veinM = tex(canvas(128, 128, (g) => { g.fillStyle = "#3f6b35"; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#f3a3b4"; g.lineCap = "round"; g.lineWidth = 5; g.beginPath(); g.moveTo(0, 64); g.lineTo(128, 64); g.stroke(); g.lineWidth = 2.6; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(8 + i * 13, 64); g.quadraticCurveTo(20 + i * 13, 64 + s * 26, 34 + i * 13, 64 + s * 62); g.stroke(); } g.lineWidth = 1; for (let i = 0; i < 60; i++) { const x = rnd() * 128, y = rnd() * 128; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-9, 9), y + rr(-9, 9)); g.stroke(); } }), true));

/* ── 물속 ── */
// 물풀은 아래를 붙잡고 위로 갈수록 크게 흔들린다
function weed(P, color) { const m = P.mat(null, { color: color || "#fff", roughness: 0.6, envMapIntensity: 0.3 }); m.customProgramCacheKey = () => "tank-weed"; m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.vertexShader = "uniform float uT;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n float wy = uv.x, wp = instanceMatrix[3].x * 7.0 + instanceMatrix[3].z * 5.0; transformed.x += (sin(uT * 0.9 + wp - wy * 2.2) * 0.1 + sin(uT * 0.53 + wp * 1.7) * 0.05) * wy * wy; transformed.z += sin(uT * 0.7 + wp * 1.3 - wy * 1.8) * 0.06 * wy * wy;"); }; return m; }
function ribbon(P, H, cx, cz, r, n, h, w, hue) { const geo = grid(14, 2, (t, v) => { const k = Math.pow(Math.max(0, 1 - Math.pow(t, 5)), 0.6) * (0.75 + 0.5 * Math.sin(t * 2.6)); return [0.16 * t * t, t, (v - 0.5) * k + 0.0001]; }), L = []; for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * r, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.55, q = h * rr(0.55, 1.1); L.push([x, H(x, z) - 0.01, z, q, q, w * rr(0.8, 1.3), 0, rnd() * 6, rr(-0.14, 0.14), hsl(hue + rr(-0.02, 0.02), rr(0.55, 0.75), rr(0.13, 0.25))]); } many(P, geo, weed(P), L); }
function stemmy(P, H, cx, cz, n, h, hue) { const geo = grid(5, 2, (t, v) => { const w = Math.sin(Math.PI * Math.pow(t * 0.94 + 0.03, 0.75)) * 0.3; return [t, 0.12 * t - 0.25 * t * t, (v - 0.5) * 2 * w]; }), L = []; for (let i = 0; i < n; i++) { const a = i * 2.4, d = Math.sqrt(i / n) * 0.13, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d * 0.6, q = h * rr(0.7, 1.1), lx = rr(-0.05, 0.05), m = Math.round(q / 0.034); for (let j = 0; j < m; j++) { const t = j / m, s = 0.062 * (0.75 + 0.5 * Math.sin(t * 2.6)) * rr(0.85, 1.1); for (const k of [0, 1]) L.push([x + lx * t, H(x, z) + t * q + 0.02, z, s, s, s, 0, j * 1.57 + k * Math.PI + i, 0.35 + 0.5 * t * t, hsl((hue + rr(-0.015, 0.015) + 1) % 1, rr(0.45, 0.65), 0.11 + 0.15 * t + rr(-0.02, 0.02))]); } } const m = P.mat(null, { color: "#fff", roughness: 0.55, envMapIntensity: 0.3 }); many(P, geo, m, L); }
function carpet(P, H, g, W, D) { const L = [], n = Math.round(260 + 900 * g), geo = grid(3, 1, (t, v) => [0.25 * t * t, t, (v - 0.5) * 0.34 * (1 - t * 0.8)]); for (let i = 0; i < n; i++) { const x = rr(-W, W), z = D - Math.pow(rnd(), 1.4) * D * 1.1; if (Math.sin(x * 5 + 1) + Math.sin(z * 9 + x * 3) < 0.9 - 1.5 * g) continue; const s = rr(0.03, 0.065); L.push([x, H(x, z) - 0.004, z, s, s, s, 0, rnd() * 6, rr(-0.3, 0.3), hsl(rr(0.24, 0.29), rr(0.55, 0.72), rr(0.15, 0.26))]); } if (L.length) many(P, geo, weed(P), L); }
function broad(P, H, cx, cz, n, s) { const leaf = P.mat(null, { color: "#3f7a42", roughness: 0.4, clearcoat: 0.3 }), st = P.mat(null, { color: "#6d8f49" }); for (let i = 0; i < n; i++) { const a = i * 2.4, k = i / n, h = s * (0.6 + k * 1.3), b = new T3.Group(); b.add(tube([V(0, 0, 0), V(s * 0.3, h * 0.7, 0), V(s * 0.6 * (1.2 - k), h, 0)], 0.007, 0.005, st)); const f = mesh(grid(12, 8, (t, v) => { const w = Math.pow(Math.sin(Math.PI * Math.pow(t * 0.97 + 0.015, 0.72)), 0.75) * s * 0.42; return [t * s * 1.15, -0.25 * s * t * t + 0.06 * s * Math.abs(v - 0.5), (v - 0.5) * 2 * w]; }), leaf); f.position.set(s * 0.6 * (1.2 - k), h, 0); f.rotation.z = 0.1 + k * 0.5; b.add(f); P.put(b, V(cx, H(cx, cz), cz), a, 0, 0.03, 0.2, P.in); } }
// 물 위에 뜬 개구리밥
function float(P, n) { const m = P.mat(null, { color: "#fff", roughness: 0.4, clearcoat: 0.3 }), geo = grid(3, 20, (t, v) => { const a = 0.25 + v * 5.8; return [Math.cos(a) * t, 0.05 * t * t, Math.sin(a) * t]; }), L = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + 1, d = 0.16 + 0.34 * Math.sqrt(i / n), s = rr(0.04, 0.075); L.push([Math.cos(a) * d, P.water + 0.004, Math.sin(a) * d, s, s, s, 0, rnd() * 6, 0, hsl(rr(0.24, 0.29), 0.5, rr(0.3, 0.42))]); } many(P, geo, m, L); }

/* ── 물고기 ── */
const LOOK = {
  neon: { h: 0.145, w: 0.075, body: (t, u) => u > 0.05 && u < 0.62 && t > 0.1 && t < 0.86 ? "#35c9f2" : u <= 0.05 && t > 0.44 ? "#ee3b35" : u > 0.5 ? "#5b6b4a" : "#dfe8e4", tail: [0.24, 0.17, 0.5], fin: "#d9e8ea", tip: "#d9e8ea", dorsal: [0.12, 0.13, 0.1], anal: [0.1, 0.18, 0.09] },
  guppy: { h: 0.125, w: 0.08, body: (t, u) => t > 0.62 ? "#ff8a2b" : t > 0.5 ? "#2f4f8f" : u > 0.45 ? "#8f9a86" : "#dcdcc8", tail: [0.52, 0.34, 0.08], fin: "#ff7a24", tip: "#3a5fc4", dorsal: [0.05, 0.2, 0.17], anal: [0.02, 0.08, 0.07] },
  betta: { h: 0.14, w: 0.085, body: (t, u) => t < 0.16 ? "#33304f" : u > 0.2 ? "#2b3f9f" : "#4a58c0", tail: [0.66, 0.52, 0.04], fin: "#3450c8", tip: "#b8375f", dorsal: [0.02, 0.34, 0.32], anal: [0.16, 0.62, 0.36] },
};
const made = {}; function fishGeo(k) {
  if (made[k]) return made[k]; const S = LOOK[k], p = [], c = [], ix = [], put = (nu, nv, f, col) => { const b = p.length / 3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { p.push(...f(i / nu, j / nv)); const q = C(col(i / nu, j / nv)); c.push(q.r ** 1.25 * 0.6, q.g ** 1.25 * 0.6, q.b ** 1.25 * 0.6); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = b + i * (nv + 1) + j, d = a + nv + 1; ix.push(a, a + 1, d, d, a + 1, d + 1); } };
  const prof = (t) => Math.pow(Math.sin(Math.PI * Math.pow(clamp(t * 0.93 + 0.025, 0, 1), 0.66)), 0.85) + 0.02;
  put(30, 22, (t, v) => { const a = v * TAU, r = prof(t); return [0.5 - t, Math.cos(a) * r * S.h, Math.sin(a) * r * S.w]; }, (t, v) => S.body(t, Math.cos(v * TAU)));
  const mix = (t) => C(S.fin).lerp(C(S.tip), t * t), [L, W, F] = S.tail;
  put(10, 16, (t, v) => { const s = (v - 0.5) * 2; return [-0.46 - t * L * (1 - F * 0.9 * (1 - s * s) * (F > 0.3 ? 1 : 0) - (F < 0.3 ? 0.14 * s * s : 0)) + (F < 0.3 ? 0.012 * Math.sin(s * 14) * t : 0), s * (0.025 + W * Math.pow(t, 0.7)), 0.02 * Math.sin(s * 9 + t * 4) * t * (F < 0.3 ? 1 : 0)]; }, (t, v) => mix(t * (0.8 + 0.3 * Math.sin(v * 40))));
  const fin = (x0, len, h, up) => put(8, 10, (t, v) => { const x = x0 - v * len, b = prof(0.5 - x) * S.h * 0.9; return [x - t * h * 0.55, up * (b + t * h * Math.pow(Math.sin(Math.PI * Math.min(1, v * 0.82 + 0.13)), 0.6)), 0.015 * Math.sin(v * 12 + t * 3) * t]; }, (t) => mix(t)); fin(...S.dorsal, 1); fin(...S.anal, -1);
  for (const s of [-1, 1]) { put(4, 5, (t, v) => [0.17 - t * 0.14, -0.035 - t * 0.035 + (v - 0.5) * 0.07 * (0.4 + t), s * (S.w * 0.85 + t * 0.07)], () => mix(0.2)); put(6, 10, (t, v) => { const a = v * TAU, u = t * 1.5; return [0.375 + Math.cos(a) * Math.sin(u) * 0.027, 0.022 + Math.sin(a) * Math.sin(u) * 0.027, s * (S.w * 0.6 + Math.cos(u) * 0.012)]; }, (t) => t < 0.66 ? "#0d0f12" : "#e9e3c8"); }
  const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T3.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); return (made[k] = g);
}
function school(P, o, box) {
  const geo = fishGeo(o.style).clone(), n = o.n, ph = new Float32Array(n), m = own(P, { color: "#fff", vertexColors: true, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.6 }), F = []; const long = o.style === "betta" ? 1.5 : o.style === "guppy" ? 1.2 : 1;
  for (let i = 0; i < n; i++) { ph[i] = rnd() * 6; F.push({ k: o.ages ? (0.3 + 0.66 * Math.pow(clamp(o.ages[i] / 90, 0, 1), 0.7)) * rr(0.94, 1.08) : rr(0.86, 1.1), a: rnd() * TAU, b: rnd() * TAU, c: rnd() * TAU, s: rr(0.85, 1.2), e: rr(0.5, 1) }); }
  geo.setAttribute("ph", new T3.InstancedBufferAttribute(ph, 1)); m.customProgramCacheKey = () => "tank-fish";
  m.onBeforeCompile = (s) => { s.uniforms.uT = time; s.vertexShader = "uniform float uT; attribute float ph;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n float bk = clamp(0.42 - position.x, 0.0, 1.6); transformed.z += sin(uT * ${(7 / long).toFixed(2)} + ph - bk * 4.2) * ${(0.085 * long).toFixed(3)} * bk * bk + sin(uT * 2.1 + ph + position.y * 9.0) * 0.03 * smoothstep(0.1, 0.45, abs(position.y));`); };
  const im = new T3.InstancedMesh(geo, m, n); im.frustumCulled = false; P.in.add(im); im.userData.clear = true; const A = V(0, 0, 0), B = V(0, 0, 0), mid = (box.lo + box.hi) / 2, half = (box.hi - box.lo) / 2;
  const spot = (q, i, t, v, food) => {
    if (o.style === "neon") v.set(0.62 * Math.sin(t * 0.19) + 0.2 * Math.sin(t * 0.31 * q.s + q.a), 0.3 * Math.sin(t * 0.13 + 1) + 0.55 * Math.sin(q.b + t * 0.07), 0.4 * Math.sin(t * 0.27 + 2) + 0.5 * Math.sin(q.c + t * 0.11 * q.s));
    else if (o.style === "guppy") v.set(0.85 * Math.sin(t * 0.17 * q.s + q.a) * (0.8 + 0.2 * Math.sin(q.c)), 0.25 + 0.6 * Math.sin(t * 0.13 * q.s + q.b), 0.85 * Math.cos(t * 0.17 * q.s + q.a) * Math.cos(q.c * 0.3));
    else v.set(0.72 * Math.sin(t * 0.16), 0.5 * Math.sin(t * 0.11 + 1), 0.6 * Math.cos(t * 0.16));
    // 배고프면 수면 가까이로 모이고, 밥이 내려오면 그쪽으로 간다
    const hungry = 0.6 * clamp(P.wilt * 2, 0, 1); v.y += (0.78 * q.e - v.y) * hungry; if (food > 0) { v.x += (0.35 * Math.sin(q.a * 3 + t * 0.4) - v.x) * food; v.y += (0.55 + 0.4 * Math.sin(q.b * 2) - v.y) * food; v.z += (0.5 * Math.sin(q.c * 2 + t * 0.3) - v.z) * food; }
    return v.set(v.x * box.x, mid + v.y * half, v.z * box.z);
  };
  P.swim = (t, s) => { const w = (x) => clamp((x - 1) / 1.6, 0, 1) * clamp((9 - x) / 3, 0, 1), sm = (x) => x * x * (3 - 2 * x); F.forEach((q, i) => { spot(q, i, t, A, sm(w(s))); spot(q, i, t + 0.12, B, sm(w(s + 0.12))); B.sub(A); O.position.copy(A); O.rotation.set(0, Math.atan2(-B.z, B.x), clamp(Math.atan2(B.y, Math.hypot(B.x, B.z)), -0.35, 0.35), "YZX"); O.scale.setScalar(o.size * q.k); O.updateMatrix(); im.setMatrixAt(i, O.matrix); }); im.instanceMatrix.needsUpdate = true; };
}

function aquarium(P, g, o, plant) {
  const B = 0.2, R = o.round, W = o.W || R, D = o.D || R, top = o.Hh, wy = (P.water = top - 0.1), H = (x, z) => 0.03 + 0.035 * Math.sin(x * 3.1 + 1) + 0.03 * Math.sin(z * 5 + x * 2) - 0.06 * z; begin(P, B + 0.05);
  const grav = own(P, { color: o.sand, roughness: 0.95, bumpMap: soilBump, bumpScale: 1, envMapIntensity: 0.35 }), gl = glass(P, "#dff2ee"), wet = phys({ color: "#7fc4bf", transparent: true, opacity: 0.1, roughness: 0.1, depthWrite: false, envMapIntensity: 0.3 }); P.mats.push(wet); wet.userData.c = wet.color.clone(); const dark = own(P, { color: "#2c3230", roughness: 0.45, metalness: 0.3 }), oak = own(P, { map: woodTex, color: "#d6c6ae", roughness: 0.5 });
  if (R) {
    at(P, lathe([[0, -B + 0.02], [R * 0.72, -B + 0.02], [R * 0.9, -0.08], [R * 0.955, 0.04]], grav), 0, 0, 0); floorOf(P, R * 0.955, (x, z) => H(x, z) * 0.5 + 0.02, grav); const wall = (k) => [[0, -B], [R * 0.74, -B], [R * 0.93, -0.1], [R * k, 0.22], [R * k, 0.5], [R * 0.93, 0.76], [R * 0.86, top]];
    clear(at(P, lathe(wall(1), gl, 96), 0, 0, 0)); clear(at(P, mesh(new T3.TorusGeometry(R * 0.86, 0.015, 14, 96).rotateX(Math.PI / 2), gl), 0, top, 0)); clear(at(P, lathe([[0, -0.1], [R * 0.9, -0.08], [R * 0.975, 0.22], [R * 0.975, 0.5], [R * 0.91, 0.76], [R * 0.9, wy]], wet, 64), 0, 0, 0), 2); P.surf = at(P, mesh(grid(8, 56, (d, v) => [Math.cos(v * TAU) * d * R * 0.9, 0, Math.sin(v * TAU) * d * R * 0.9]), surfM(P)), 0, wy, 0); const disc = mesh(new T3.CylinderGeometry(R * 0.86, R * 0.86, 0.045, 64), oak); at(P, disc, 0, -B - 0.025, 0);
  } else {
    at(P, mesh(new T3.BoxGeometry(W * 2 + 0.06, 0.05, D * 2 + 0.06), oak), 0, -B - 0.025, 0); at(P, mesh(new T3.BoxGeometry(W * 2 - 0.02, B, D * 2 - 0.02), grav), 0, -B / 2 - 0.01, 0); floorOf(P, 0, H, grav, [W - 0.01, D - 0.01]);
    const bt = tex(canvas(16, 128, (q) => { const k = q.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, o.back[0]); k.addColorStop(1, o.back[1]); q.fillStyle = k; q.fillRect(0, 0, 16, 128); }), true), bm = own(P, { map: bt, roughness: 0.9, envMapIntensity: 0.25, emissive: "#fff", emissiveMap: bt, emissiveIntensity: 0.28 }); at(P, mesh(new T3.PlaneGeometry(W * 2 - 0.012, top + B - 0.02), bm), 0, (top - B) / 2, -D + 0.006); P.maps = [bt];
    const box = (w, h, d, m, order) => clear(mesh(new T3.BoxGeometry(w, h, d), m), order); const pane = at(P, box(W * 2, top + B, D * 2, gl, 4), 0, (top - B) / 2, 0), side = [...pane.geometry.index.array]; pane.geometry.setIndex(side.slice(0, 12).concat(side.slice(24)));
    for (const x of [-1, 1]) for (const z of [-1, 1]) clear(at(P, mesh(new T3.CylinderGeometry(0.007, 0.007, top + B, 6), gl), x * W, (top - B) / 2, z * D)); at(P, box(W * 2 - 0.02, wy - 0.02, D * 2 - 0.02, wet, 2), 0, wy / 2, 0); P.surf = at(P, mesh(grid(30, 12, (u, v) => [(u - 0.5) * (W * 2 - 0.02), 0, (v - 0.5) * (D * 2 - 0.02)]), surfM(P)), 0, wy, 0);
    // 얇은 등과 물속으로 드는 빛줄기
    const led = own(P, { color: "#fff", emissive: "#f4fff8", emissiveIntensity: 1.5 }); at(P, mesh(new T3.BoxGeometry(W * 1.7, 0.035, 0.16), dark), 0, top + 0.14, -0.04); at(P, mesh(new T3.BoxGeometry(W * 1.62, 0.008, 0.11), led), 0, top + 0.12, -0.04); for (const s of [-1, 1]) at(P, mesh(new T3.CylinderGeometry(0.01, 0.01, 0.15, 10), dark), s * W * 0.8, top + 0.07, -D + 0.03), at(P, mesh(new T3.BoxGeometry(0.02, 0.016, D - 0.03), dark), s * W * 0.8, top + 0.14, -D / 2);
    const rt = rayT(), rm = new T3.MeshBasicMaterial({ map: rt, color: "#dffff4", transparent: true, opacity: 0.13, depthWrite: false, blending: T3.AdditiveBlending, side: T3.DoubleSide, toneMapped: false }); rm.userData.c = rm.color.clone(); P.mats.push(rm); for (let i = 0; i < 5; i++) { const q = mesh(new T3.PlaneGeometry(0.3, wy), rm); q.rotation.z = (i - 2) * 0.07; clear(at(P, q, (i - 2) * W * 0.36, wy / 2, -0.12 + 0.07 * (i % 3)), 3); }
  }
  P.surf.userData.clear = true; P.surf.renderOrder = 3; plant(R ? (x, z) => H(x, z) * 0.5 + 0.02 : H); school(P, o, R ? { x: R * 0.55, z: R * 0.45, lo: 0.2, hi: wy - 0.12 } : { x: W - 0.2, z: D - 0.13, lo: 0.16, hi: wy - 0.08 });
  // 공기 방울과 밥
  const nb = R ? 0 : 16, bm = own(P, { color: "#f2fffb", transparent: true, opacity: 0.55, roughness: 0.05, envMapIntensity: 1.2, depthWrite: false }), bub = nb ? new T3.InstancedMesh(new T3.SphereGeometry(1, 10, 8), bm, nb) : null; if (bub) { clear(bub, 3); bub.frustumCulled = false; P.in.add(bub); }
  const nf = 30, fm = own(P, { color: "#d9683a", roughness: 0.8 }), flake = new T3.InstancedMesh(new T3.CylinderGeometry(1, 1, 0.3, 6), fm, nf), fl = []; flake.frustumCulled = false; flake.visible = false; flake.userData.clear = true; P.in.add(flake); for (let i = 0; i < nf; i++) fl.push([rr(-0.34, 0.34) * (R ? 0.7 : 1), rr(-0.2, 0.2), rr(0, 1.3), rr(0.007, 0.012), rnd() * 6]);
  const sq = P.surf.geometry.attributes.position; let calmT = null;
  P.fed = -99; P.water0 = wet; P.live = (now, wind) => {
    const t = wind <= 0.1 ? (calmT ??= now) : now, s = now - P.fed; time.value = t % 3600; P.swim(t, s); if (wind > 0.1) { for (let i = 0; i < sq.count; i++) { const x = sq.getX(i), z = sq.getZ(i); sq.setY(i, 0.005 * Math.sin(x * 9 + t * 1.3) + 0.004 * Math.sin(z * 13 - t * 1.1 + x * 4)); } sq.needsUpdate = true; }
    if (bub) { for (let i = 0; i < nb; i++) { const k = (t * 0.16 + i / nb * 1.37) % 1, r = (0.006 + 0.006 * ((i * 7) % 5) / 5) * (0.7 + 0.5 * k); O.position.set(W * 0.82 + 0.018 * Math.sin(k * 19 + i), 0.06 + k * (wy - 0.08), -D * 0.55 + 0.014 * Math.cos(k * 15 + i * 2)); O.rotation.set(0, 0, 0); O.scale.setScalar(r); O.updateMatrix(); bub.setMatrixAt(i, O.matrix); } bub.instanceMatrix.needsUpdate = true; }
    flake.visible = s > 0.2 && s < 9.5; if (flake.visible) { for (let i = 0; i < nf; i++) { const q = fl[i], u = s - 0.3 - q[2], fall = 0.38, gone = clamp((5.2 + q[2] * 1.6 - u) / 0.4, 0, 1); let y = top + 0.55 - 1.6 * Math.max(0, u) ** 2 * 1.9; if (u > fall || y < wy) y = wy - 0.11 * Math.max(0, u - 1.1 - q[2]) ; O.position.set(q[0] + 0.03 * Math.sin(u * 1.3 + q[4]), y, q[1] + 0.02 * Math.cos(u * 1.1 + q[4])); O.rotation.set(u * 0.9 + q[4], q[4], 0); O.scale.setScalar(u > 0 ? q[3] * gone + 1e-5 : 1e-5); O.updateMatrix(); flake.setMatrixAt(i, O.matrix); } flake.instanceMatrix.needsUpdate = true; }
  };
  P.rim = top + (R ? 0.02 : 0.17); P.soilAt = wy; P.span = [W * 0.95, D * 0.95];
}
function surfM(P) { const m = phys({ color: "#cdeee8", transparent: true, opacity: 0.2, roughness: 0.06, envMapIntensity: 1, depthWrite: false }); m.userData.c = m.color.clone(); P.mats.push(m); return m; }
let rayM = null; const rayT = () => rayM || (rayM = tex(canvas(64, 128, (g) => { for (let x = 0; x < 64; x++) { const a = Math.pow(Math.sin(x / 63 * Math.PI), 2), k = g.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, `rgba(255,255,255,${a})`); k.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = k; g.fillRect(x, 0, 1, 128); } }), true));

// 화분 틀에 얹는 공통 동작
function dress(P) {
  const proto = Object.getPrototypeOf(P), water = window.TANKS[P.kind] === "water"; P.tank = window.TANKS[P.kind];
  P.setWet = (w) => P.soil.color.setRGB(0.66, 0.62, 0.56).multiplyScalar(1.1 - 0.45 * w);
  P.setWilt = (w) => { P.wilt = w; if (water) { const k = P.water0; k.color.copy(k.userData.c).lerp(C("#9a9a4a"), w * 0.7); k.opacity = 0.1 + 0.16 * w; return; } for (const m of P.mats) if (!m.userData.fixed && m.customProgramCacheKey?.() !== "tank-glass") m.color.copy(m.userData.c).lerp(new T3.Color(1.5, 1.05, 0.55).multiply(m.userData.c), w * 0.7); };
  P.update = (now, wind, grow) => { proto.update.call(P, now, wind, grow); P.live?.(now, wind); };
}
return { GROW, dress };
};
})();
