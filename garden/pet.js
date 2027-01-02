/* 함께 사는 강아지와 고양이. 모습을 빚고, 걷고 쉬고 노는 몸짓과 하루를 맡는다. 식구가 있을 때만 불러온다 */
(function () {
// 이름마다 키(어깨 높이), 몸길이, 다리, 굵기, 머리, 주둥이(길이, 폭), 귀, 꼬리, 눈, 털
const DOG = { leg: 0.56, r: 0.25, head: 0.33, snout: [0.3, 0.15], eye: "#1c1412", fur: 0 }, CAT = { cat: 1, h: 0.19, long: 1.12, leg: 0.5, r: 0.235, head: 0.36, snout: [0.1, 0.16], ear: "cat", tail: "cat", fur: 0 };
const BREED = {
  jindo: { ...DOG, h: 0.31, long: 1.02, ear: "up", tail: "curl" }, shiba: { ...DOG, h: 0.265, long: 1.02, r: 0.27, head: 0.37, snout: [0.25, 0.17], ear: "up", tail: "curl" },
  corgi: { ...DOG, h: 0.215, long: 1.62, leg: 0.36, r: 0.34, head: 0.46, snout: [0.34, 0.19], ear: "big", tail: "stub" }, golden: { ...DOG, h: 0.35, long: 1.14, r: 0.275, head: 0.33, snout: [0.33, 0.17], ear: "drop", tail: "plume", fur: 0.012 },
  beagle: { ...DOG, h: 0.25, long: 1.16, leg: 0.52, r: 0.27, head: 0.37, snout: [0.32, 0.17], ear: "long", tail: "flag" }, dachs: { ...DOG, h: 0.175, long: 2.0, leg: 0.34, r: 0.33, head: 0.46, snout: [0.5, 0.17], ear: "long", tail: "whip" },
  poodle: { ...DOG, h: 0.225, long: 0.98, leg: 0.55, r: 0.28, head: 0.38, snout: [0.3, 0.12], ear: "puff", tail: "pom", fur: 0.03 }, maltese: { ...DOG, h: 0.18, long: 1.14, leg: 0.42, r: 0.33, head: 0.47, snout: [0.2, 0.17], ear: "silk", tail: "over", fur: 0.016 },
  cheese: { ...CAT, eye: "#c98a2b" }, tabby: { ...CAT, eye: "#9aa63c" }, calico: { ...CAT, eye: "#c79a35" }, tuxedo: { ...CAT, eye: "#b8b13e" }, snow: { ...CAT, eye: "#5f9cc4" }, siamese: { ...CAT, r: 0.21, head: 0.34, eye: "#4b8fcf" }, russian: { ...CAT, r: 0.215, eye: "#6fa052" },
  persian: { ...CAT, h: 0.185, leg: 0.42, r: 0.3, head: 0.42, snout: [0.05, 0.17], eye: "#c77f2a", tail: "fluff", fur: 0.022 },
};
// 나이: 몸 크기, 머리 비율, 다리, 주둥이, 눈, 걸음, 기운
const AGES = [{ k: 0.56, head: 1.36, leg: 0.84, nose: 0.68, eye: 1.28, pace: 0.8, pep: 1.3 }, { k: 0.8, head: 1.13, leg: 1.04, nose: 0.9, eye: 1.1, pace: 1.12, pep: 1.15 }, { k: 1, head: 1, leg: 1, nose: 1, eye: 1, pace: 1, pep: 0.8 }, { k: 0.98, head: 1, leg: 0.95, nose: 1, eye: 0.94, pace: 0.62, pep: 0.32 }];

window.makePets = function (kit, D, Y) {
const { T3, V, C, tex, canvas, clamp, footTex } = kit, TAU = Math.PI * 2, R = Math.random, rr = (a, b) => a + (b - a) * R(), mix = (a, b, t) => a + (b - a) * t, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), soft = (r, dt) => 1 - Math.exp(-r * dt), step = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }, noise = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), u = f(x - i), v = f(y - j), w = f(z - k), q = (a, b, c) => hash(i + a, j + b, k + c); return mix(mix(mix(q(0, 0, 0), q(1, 0, 0), u), mix(q(0, 1, 0), q(1, 1, 0), u), v), mix(mix(q(0, 0, 1), q(1, 0, 1), u), mix(q(0, 1, 1), q(1, 1, 1), u), v), w); };

/* ── 털빛 ── part: body head leg paw ear tail. n은 겉면 방향, p는 몸 안에서의 자리 */
const col = {}, ink = (h) => col[h] || (col[h] = C(h)), tmp = C("#fff"), blend = (a, b, t) => tmp.copy(ink(a)).lerp(ink(b), clamp(t, 0, 1));
const under = (part, p, n) => part === "body" ? step(0.15, -0.5, n.y) * (1 - 0.0 * p.z) : 0, bib = (part, p, n, L) => part === "body" ? step(0.55, 0.95, n.z + p.z / L * 0.5) : 0, muzzle = (part, p, n, s) => part === "head" ? Math.max(step(s.hr * 0.62, s.hr * 0.95, p.z - s.hz) * step(s.hr * 0.3, -s.hr * 0.08, p.y - s.hy), step(0.0, -0.75, n.y) * 0.9) : 0;
const stripes = (part, p, s) => { const w = noise(p.x * 9, p.y * 9, p.z * 9) * 1.6, v = part === "tail" ? p.t * 30 : part === "leg" ? p.y * 26 : part === "head" ? p.x / s.hr * 13 : p.z * 23 + Math.abs(p.x) * 5; return step(0.25, 0.8, Math.sin(v + w * 2)) * (part === "head" ? step(s.hr * 0.25, s.hr * 0.6, p.y - s.hy) : 1); };
const COAT = {
  jindo: (k, p, n, s) => blend("#f3e7cf", "#fffaf0", Math.max(under(k, p, n), muzzle(k, p, n, s), k === "leg" || k === "paw" ? 0.7 : 0)).lerp(ink("#e3c795"), k === "ear" ? 0.75 : k === "tail" ? 0.15 : k === "body" ? step(0.5, 1, n.y) * 0.5 : 0),
  shiba: (k, p, n, s) => blend("#cf7d3c", "#fbefdd", k === "paw" ? 0.95 : k === "leg" ? step(0.3, 0.12, p.y) * 0.7 : k === "tail" ? step(0.1, -0.6, n.z * 0.6 + n.y) * 0.9 : k === "ear" ? 0 : Math.max(under(k, p, n), bib(k, p, n, s.L), muzzle(k, p, n, s), k === "head" ? step(0.22, 0.08, Math.hypot((Math.abs(p.x) - s.hr * 0.36), (p.y - s.hy - s.hr * 0.42)) / s.hr) * step(0, 0.4, n.z) : 0)),
  corgi: (k, p, n, s) => blend("#d08a47", "#fffaf1", k === "paw" || k === "leg" ? 1 : k === "ear" || k === "tail" ? 0 : Math.max(under(k, p, n), bib(k, p, n, s.L), muzzle(k, p, n, s), k === "head" ? step(0.17, 0.07, Math.abs(p.x) / s.hr) * step(0, 0.5, n.z) : 0, k === "body" ? step(0.14, 0.03, Math.abs(p.z - s.L * 0.76) / s.L) * 0.95 : 0)),
  golden: (k, p, n) => blend("#d99f55", "#f3d49c", k === "ear" ? 0 : k === "tail" ? step(0.3, -0.6, n.y) : k === "leg" ? 0.55 : Math.max(under(k, p, n), noise(p.x * 14, p.y * 9, p.z * 7) * 0.55)),
  beagle: (k, p, n, s) => { const w = k === "paw" ? 1 : k === "leg" ? step(0.5, 0.36, p.y) : k === "tail" ? step(0.55, 0.75, p.t) : k === "ear" ? 0 : Math.max(under(k, p, n), bib(k, p, n, s.L), muzzle(k, p, n, s), k === "head" ? step(0.16, 0.08, Math.abs(p.x) / s.hr) * step(0, 0.5, n.z) : 0); const c = k === "body" || k === "tail" ? step(-0.1, 0.35, n.y + 0.5 * noise(p.x * 8, p.y * 8, p.z * 8) - 0.25) : 0; return blend("#b9743d", "#2e2522", c).lerp(ink("#fdf8ee"), w); },
  dachs: (k, p, n, s) => blend("#38261f", "#b06a33", k === "paw" ? 1 : k === "leg" ? step(0.24, 0.1, p.y) : k === "ear" || k === "tail" ? 0 : Math.max(k === "body" ? step(0.75, 1.05, n.z + p.z / s.L * 0.4) * step(0.3, -0.2, n.y) : 0, muzzle(k, p, n, s) * 0.95, k === "head" ? step(0.13, 0.06, Math.hypot(Math.abs(p.x) - s.hr * 0.36, p.y - s.hy - s.hr * 0.4) / s.hr) * step(0, 0.4, n.z) : 0)),
  poodle: (k, p) => blend("#a9683f", "#d79a6b", noise(p.x * 26, p.y * 26, p.z * 26)), maltese: (k, p) => blend("#efe9de", "#ffffff", 0.35 + noise(p.x * 20, p.y * 6, p.z * 12)),
  cheese: (k, p, n, s) => blend("#eba95a", "#c9742c", stripes(k, p, s) * 0.85).lerp(ink("#fff8ec"), k === "paw" ? 0.9 : k === "ear" || k === "tail" ? 0 : Math.max(under(k, p, n) * 0.9, bib(k, p, n, s.L), muzzle(k, p, n, s))),
  tabby: (k, p, n, s) => blend("#a59a88", "#3f3a35", stripes(k, p, s)).lerp(ink("#efe6d8"), k === "ear" || k === "tail" ? 0 : k === "paw" ? 0.35 : Math.max(under(k, p, n) * 0.7, muzzle(k, p, n, s) * 0.95)),
  calico: (k, p, n, s) => { const q = p.t ? p.t * 5 : 0, a = noise(p.x * 7 + 3, p.y * 7 + q, p.z * 5 + 8), b = noise(p.x * 6 + 20, p.y * 6 + q, p.z * 5 + 1); if (k === "paw" || k === "leg") return tmp.copy(ink("#fffaf0")); const w = Math.max(under(k, p, n), bib(k, p, n, s.L), muzzle(k, p, n, s)); tmp.copy(ink("#fffaf0")); if (k === "ear") return tmp.copy(ink(p.x > 0 ? "#332b29" : "#dd8a3e")); return tmp.lerp(ink("#dd8a3e"), step(0.5, 0.56, a)).lerp(ink("#332b29"), step(0.56, 0.62, b)).lerp(ink("#fffaf0"), w); },
  tuxedo: (k, p, n, s) => blend("#26252a", "#fdfaf4", k === "paw" ? 1 : k === "leg" ? step(0.2, 0.12, p.y) : k === "ear" || k === "tail" ? 0 : Math.max(k === "body" ? Math.max(step(0.6, 0.9, n.z + p.z / s.L * 0.5), step(-0.35, -0.8, n.y)) : 0, muzzle(k, p, n, s), k === "head" ? step(0.14, 0.05, Math.abs(p.x) / s.hr + Math.max(0, p.y - s.hy) / s.hr * 0.25) * step(0.2, 0.6, n.z) : 0)),
  snow: () => tmp.copy(ink("#fcfaf5")), siamese: (k, p, n, s) => blend("#efe2cb", "#4a372f", k === "paw" ? 1 : k === "ear" ? 0.95 : k === "tail" ? step(0, 0.25, p.t) : k === "leg" ? step(0.42, 0.1, p.y) : k === "head" ? step(s.hr * 1.0, s.hr * 0.3, Math.hypot(p.x, p.y - s.hy + s.hr * 0.1)) * step(0.1, 0.8, n.z) * 0.95 : step(0.4, 1, n.y) * 0.2),
  russian: (k, p, n) => blend("#7b8794", "#9aa5b0", 0.35 + 0.5 * step(0.2, 1, n.y)), persian: (k, p, n) => blend("#f1ddbd", "#fffaf0", 0.25 + 0.6 * Math.max(under(k, p, n), noise(p.x * 16, p.y * 7, p.z * 10))),
};

/* ── 몸 빚기 ── */
const furM = new T3.MeshStandardMaterial({ color: "#fff", vertexColors: true, roughness: 0.92, envMapIntensity: 0.45 }), wetM = new T3.MeshStandardMaterial({ color: "#fff", vertexColors: true, roughness: 0.18, envMapIntensity: 1 });
function build(kind, age) {
  const B = BREED[kind], A = AGES[age], coat = COAT[kind], H = B.h * A.k, leg = B.leg * A.leg, r = B.r * (age === 0 ? 1.06 : age === 3 ? 1.04 : 1), L = B.long * (age === 0 ? 0.88 : 1), hr = B.head * A.head * (B.cat ? 0.84 : 0.88), hip = leg + r * 0.28, S = { L, hr, hy: 0, hz: 0 };
  const bins = {}, N = V(0, 0, 0), P = V(0, 0, 0), grey = ink("#d9d4cc");
  // 조각을 모아 부위마다 한 덩이로. 색은 꼭짓점에 칠한다
  const put = (bin, geo, part, paint, wet) => { geo = geo.index ? geo.toNonIndexed() : geo; const key = bin + (wet ? "*" : ""), q = geo.attributes.position, n = geo.attributes.normal, t = geo.attributes.along, c = new Float32Array(q.count * 3); for (let i = 0; i < q.count; i++) { P.fromBufferAttribute(q, i); N.fromBufferAttribute(n, i); P.t = t ? t.getX(i) : 0; const k = typeof paint === "string" ? tmp.copy(ink(paint)) : coat(part, P, N, S); if (typeof paint !== "string" && age === 3 && part === "head") k.lerp(grey, 0.75 * step(hr * 0.35, hr * 1.0, P.z - S.hz)); c.set([k.r, k.g, k.b], i * 3); } (bins[key] ||= []).push([q.array, n.array, c]); };
  const curl = B.fur, rough = (x, y, z) => curl ? curl * (noise(x * 24, y * (kind === "poodle" ? 24 : 9), z * 24) - 0.5) * 2 : 0;
  const skin = (u, v, f, along) => { const g = kit.grid(u, v, f); if (along) { const q = g.attributes.uv, n = q.count, a = new Float32Array(n); for (let i = 0; i < n; i++) a[i] = q.getX(i); g.setAttribute("along", new T3.BufferAttribute(a, 1)); } return g; };
  const egg = (x, y, z, a, b, c, rx, rz, nu, nv) => { const g = new T3.SphereGeometry(1, nv || 20, nu || 14); const q = g.attributes.position; if (curl) for (let i = 0; i < q.count; i++) { const k = 1 + rough(q.getX(i) * a + x, q.getY(i) * b + y, q.getZ(i) * c + z) / Math.min(a, b, c) * 0.9; q.setXYZ(i, q.getX(i) * k, q.getY(i) * k, q.getZ(i) * k); } g.scale(a, b, c); if (curl) { g.computeVertexNormals(); } if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
  const plainEgg = (x, y, z, a, b, c, rx, rz) => { const g = new T3.SphereGeometry(1, 14, 10); g.scale(a, b, c); if (rx) g.rotateX(rx); if (rz) g.rotateZ(rz); g.translate(x, y, z); return g; };
  // 굽은 길을 따라 굵기가 변하는 살. rad(t)=[가로, 세로]
  const limb = (pts, rad, nu, nv) => { const K = new T3.CatmullRomCurve3(pts), a = V(0, 0, 0), t = V(0, 0, 0), side = V(1, 0, 0), up = V(0, 0, 0); return skin(nu || 14, nv || 14, (u, v) => { const e = clamp(u, 0, 1); K.getPoint(e, a); K.getTangent(e, t); up.crossVectors(t, side).normalize(); const [x, y] = rad(e), w = v * TAU, k = 1 + rough(a.x + Math.cos(w) * x, a.y + Math.sin(w) * y, a.z) / Math.max(0.05, Math.min(x, y)); return [a.x + Math.cos(w) * x * k, a.y + up.y * Math.sin(w) * y * k, a.z + up.z * Math.sin(w) * y * k]; }, true); };
  const cap = (e, a) => Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (a - e) / a), 2))) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (e - 1 + a) / a), 2)));

  // 몸통: 엉덩이가 원점
  const back = -r * 0.62; put("body", limb([V(0, 0.02, back), V(0, 0.035, L * 0.3), V(0, 0.02, L * 0.62), V(0, 0.03, L * 0.86)], (e) => { const c = cap(e, 0.24), w = mix(0.96, 1.08, e) - 0.13 * Math.exp(-Math.pow((e - 0.42) / 0.16, 2)) * (B.cat || kind === "persian" ? 0.5 : 1) * (age === 0 ? -0.5 : 1); return [r * 0.93 * w * c, r * w * c]; }, 26, 24), "body");
  if (curl && !B.cat && kind !== "golden") put("body", egg(0, -r * 0.2, L * 0.7, r * 0.95, r * 0.95, r * 0.7), "body");
  // 머리: 목 밑동이 원점
  const nk = B.cat ? 0.14 : kind === "dachs" ? 0.26 : kind === "corgi" ? 0.22 : kind === "maltese" ? 0.2 : 0.27, hy = S.hy = nk * (age === 0 ? 0.8 : 1) + hr * 0.42, hz = S.hz = B.cat ? 0.17 + hr * 0.1 : 0.16 + hr * 0.12;
  put("head", limb([V(0, -0.08, -0.06), V(0, hy * 0.45, hz * 0.3), V(0, hy, hz)], (e) => { const k = mix(r * 0.86, hr * 0.68, step(0, 1, e)); return [k * 0.9, k]; }, 10, 18), "body"); put("head", egg(0, hy, hz, hr, hr * (B.cat ? 0.9 : 0.94), hr * (B.cat ? 0.9 : 0.97), 0, 0, 20, 26), "head");
  const sl = B.snout[0] * A.nose * 0.62, sw = B.snout[1] * mix(1, A.head, 0.7) * 1.0, sy = hy - hr * (B.cat ? 0.3 : 0.28), tip = hz + hr * 0.8 + sl; 
  if (B.cat) { for (const s of [-1, 1]) put("head", plainEgg(s * sw * 0.42, sy - 0.004, hz + hr * 0.78 + sl * 0.3, sw * 0.55, sw * 0.42, sw * 0.45 + sl * 0.3), "head"); put("head", plainEgg(0, sy - sw * 0.42, hz + hr * 0.72, sw * 0.5, sw * 0.3, sw * 0.4), "head"); }
  else { put("head", limb([V(0, sy + 0.015, hz + hr * 0.35), V(0, sy, hz + hr * 0.85), V(0, sy - sl * 0.07, tip)], (e) => { const c = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (e - 0.8) / 0.2), 2))); return [sw * mix(1.3, 0.72, e) * c, sw * mix(1.12, 0.66, e) * c]; }, 12, 16), "head"); put("head", plainEgg(0, sy - sw * 0.62, hz + hr * 0.7 + sl * 0.34, sw * 0.55, sw * 0.24, sl * 0.52), "head"); }
  const nose = B.cat ? (["tuxedo", "siamese", "russian", "tabby"].includes(kind) ? "#5a3c3c" : "#d98a86") : "#1d1817", nr = B.cat ? 0.026 : sw * 0.34; put("head", plainEgg(0, sy + (B.cat ? sw * 0.24 : sw * 0.24 - sl * 0.07), B.cat ? hz + hr * 0.78 + sl * 0.5 + sw * 0.4 : tip - nr * 0.35, nr * 1.15, nr * 0.8, nr * 0.75), "nose", nose, true);
  // 입매
  for (const s of [-1, 1]) { const z = B.cat ? hz + hr * 0.78 + sl * 0.5 + sw * 0.36 : tip - sw * 0.24, y = sy - (B.cat ? sw * 0.06 : sw * 0.34 + sl * 0.07), w = B.cat ? 0.048 : sw * 0.62; put("head", new T3.TubeGeometry(new T3.CatmullRomCurve3([V(0, y, z), V(s * w * 0.5, y - w * 0.34, z - w * 0.18), V(s * w, y - w * 0.1, z - w * (B.cat ? 0.5 : 0.9))]), 6, 0.0055, 5), "line", "#3a2a26"); }
  // 눈: 고양이는 홍채와 세로 동공. 감을 때 납작해지도록 따로 둔다
  const er = hr * (B.cat ? 0.158 * (age === 0 ? 1.16 : A.eye) : 0.17 * A.eye), ex = hr * (B.cat ? 0.43 : 0.4), ey = hy + hr * (B.cat ? 0.1 : 0.14), ez = hz + Math.sqrt(Math.max(0, 1 - 0.43 * 0.43 - 0.02)) * hr * (B.cat ? 0.9 : 0.92), eyeAt = V(0, ey, 0);
  for (const s of [-1, 1]) { const dark = kind === "dachs" || kind === "tuxedo" || kind === "beagle" ? "#0c0808" : "#140d0c"; if (B.cat) { // 가로로 살짝 긴 눈매, 깊은 홍채 색, 큰 눈동자
 put("eyes", plainEgg(s * ex, 0, ez - er * 0.3, er * 1.16, er * 1.0, er * 0.66), "eye", "#2a1e1a", true); put("eyes", plainEgg(s * ex, -er * 0.03, ez - er * 0.16, er * 0.98, er * 0.84, er * 0.64), "eye", "#" + C(B.eye).lerp(C("#2c2415"), 0.3).getHexString(), true); put("eyes", plainEgg(s * ex, 0, ez + er * 0.14, er * (age === 0 ? 0.62 : 0.5), er * (age === 0 ? 0.68 : 0.7), er * 0.4), "eye", dark, true); } else { if (kind === "dachs" || kind === "poodle") put("eyes", plainEgg(s * ex, 0, ez - er * 0.3, er * 1.2, er * 1.14, er * 0.66), "eye", "#5b3d2b"); put("eyes", plainEgg(s * ex, 0, ez - er * 0.15, er, er * 1.04, er * 0.72), "eye", dark, true); } put("eyes", plainEgg(s * ex - er * 0.3, er * 0.36, ez + er * 0.5, er * 0.25, er * 0.25, er * 0.14), "eye", "#ffffff", true); }
  // 귀
  const leaf = (w, h, d, bend) => { const g = new T3.SphereGeometry(1, 14, 14), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const y = (q.getY(i) + 1) / 2, k = Math.pow(1 - y, 0.62) * 1.25 * step(0, 0.12, y + 0.08); const s = Math.hypot(q.getX(i), q.getZ(i)) || 1; q.setXYZ(i, q.getX(i) / s * k * w, y * h, q.getZ(i) / s * k * d + (bend || 0) * y * y); } g.computeVertexNormals(); return g; };
  const set = (g, x, y, z, rx, ry, rz) => { g.applyMatrix4(new T3.Matrix4().makeRotationFromEuler(new T3.Euler(rx, ry, rz, "YXZ")).setPosition(x, y, z)); return g; };
  for (const s of [-1, 1]) {
    const up = { up: [0.38, 0.62, 0.42], big: [0.46, 0.92, 0.5], cat: [0.42, 0.66, 0.46] }[B.ear]; if (up) { const [w, h, x] = up, rz = -s * (B.ear === "big" ? 0.32 : 0.3); put("head", set(leaf(hr * w, hr * h, hr * 0.13), s * hr * x, hy + hr * 0.64, hz - hr * 0.1, -0.06, s * 0.28, rz), "ear"); put("head", set(leaf(hr * w * 0.62, hr * h * 0.74, hr * 0.06), s * hr * x * 1.0 + s * hr * 0.02, hy + hr * 0.7, hz - hr * 0.1 + hr * 0.1, -0.06, s * 0.28, rz), "inner", kind === "siamese" ? "#6b4a44" : kind === "tuxedo" || kind === "russian" ? "#a98084" : "#eab3a4"); }
    else { const [w, h, d, out] = { drop: [0.15, 0.56, 0.34, 0.16], long: [0.13, 0.74, 0.36, 0.1], puff: [0.28, 0.58, 0.32, 0.12], silk: [0.17, 0.72, 0.34, 0.12] }[B.ear]; put("head", egg(s * hr * 1.0, hy + hr * (B.ear === "puff" ? 0.0 : 0.1) - hr * h * 0.32, hz - hr * 0.12, hr * w, hr * h, hr * d, 0.1, s * out, 14, 16), "ear"); }
  }
  if (kind === "poodle") put("head", egg(0, hy + hr * 0.62, hz - hr * 0.05, hr * 0.84, hr * 0.62, hr * 0.84, 0, 0, 16, 20), "head"); if (kind === "maltese") { for (const s of [-1, 1]) put("head", egg(s * sw * 0.5, sy - sw * 0.35, hz + hr * 0.78 + sl * 0.3, sw * 0.5, sw * 0.9, sw * 0.5), "head"); put("head", plainEgg(0, hy + hr * 0.95, hz + hr * 0.18, hr * 0.13, hr * 0.1, hr * 0.1), "bow", "#d9737c"); for (const s of [-1, 1]) put("head", plainEgg(s * hr * 0.2, hy + hr * 0.98, hz + hr * 0.18, hr * 0.17, hr * 0.12, hr * 0.07, 0, s * 0.35), "bow", "#e58a92"); }
  if (kind === "persian") for (const s of [-1, 1]) put("head", egg(s * hr * 0.6, sy - hr * 0.06, hz + hr * 0.06, hr * 0.46, hr * 0.46, hr * 0.5), "body"); if (kind === "golden" || kind === "persian") put("head", egg(0, -0.02, hz * 0.4, r * 0.74, r * 0.8, r * 0.55), "body");
  if (B.cat) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) put("head", new T3.TubeGeometry(new T3.LineCurve3(V(s * sw * 0.6, sy + 0.006 - i * 0.012, hz + hr * 0.84), V(s * (sw * 0.6 + hr * 0.72), sy + 0.035 - i * 0.034, hz + hr * 0.72)), 1, 0.0028, 3), "line", kind === "snow" || kind === "persian" ? "#cfc6ba" : "#f5f1ea");
  // 목걸이: 누구네 식구인지 보이게
  if (!curl) { const ring = new T3.TorusGeometry(mix(r * 0.86, hr * 0.68, 0.42) * 0.98, 0.017, 7, 28); ring.scale(0.93, 1, 1); ring.rotateX(Math.PI / 2 + 0.42); ring.translate(0, hy * 0.36, hz * 0.24); put("head", ring, "bow", B.cat ? "#7e9bb0" : "#b4514a"); }
  // 다리
  const lr = (B.cat ? 0.066 : kind === "golden" || kind === "beagle" ? 0.088 : ["corgi", "dachs"].includes(kind) ? 0.108 : kind === "maltese" ? 0.12 : 0.078) * (age === 0 ? 1.16 : 1), lx = r * 0.56, paw = (bin) => { put(bin, plainEgg(0, -hip + lr * 0.62, lr * 0.55, lr * 1.12, lr * 0.66, lr * 1.5), "paw"); if (kind === "poodle") put(bin, egg(0, -hip + lr * 2.1, 0, lr * 1.55, lr * 1.5, lr * 1.55, 0, 0, 10, 12), "leg"); };
  const shift = (g, y) => { const q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + y); return g; };
  const shin = (bin, hind) => { const pts = hind ? [V(0, 0.06, 0.03), V(0, -hip * 0.34, 0.05), V(0, -hip * 0.66, -0.05), V(0, -hip + lr * 0.5, 0)] : [V(0, 0.06, 0), V(0, -hip * 0.4, 0), V(0, -hip * 0.72, 0.005), V(0, -hip + lr * 0.5, 0.01)]; const g = limb(pts, (e) => { const k = (hind ? mix(r * 0.6, lr * 0.92, step(0, 0.55, e)) : mix(r * 0.46, lr * 0.95, step(0, 0.5, e))) * cap(e, 0.1); return [k * (e < 0.5 ? 0.78 : 1), k]; }, 14, 12); shift(g, hip); g.computeVertexNormals(); const keep = bins[bin]?.length || 0; put(bin, g, "leg"); const part = bins[bin][keep][0]; for (let i = 1; i < part.length; i += 3) part[i] -= hip; paw(bin); };
  shin("fore"); shin("hind", true);
  // 꼬리: 밑동이 원점
  const T = B.tail, tl = { curl: [[0, 0, 0], [0, 0.17, -0.09], [0, 0.32, -0.02], [0.03, 0.34, 0.13], [0.07, 0.22, 0.17]], stub: [[0, 0, 0], [0, 0.05, -0.05], [0, 0.07, -0.09]], plume: [[0, 0, 0], [0, 0.03, -0.18], [0, 0.03, -0.38], [0, 0.13, -0.56]], flag: [[0, 0, 0], [0, 0.17, -0.1], [0, 0.34, -0.15], [0, 0.5, -0.12]], whip: [[0, 0, 0], [0, 0.03, -0.2], [0, 0.07, -0.42], [0, 0.18, -0.6]], pom: [[0, 0, 0], [0, 0.1, -0.05], [0, 0.22, -0.08]], over: [[0, 0, 0], [0, 0.17, -0.07], [0, 0.26, 0.05], [0.05, 0.17, 0.2]], cat: [[0, 0, 0], [0, 0.05, -0.2], [0, 0.2, -0.38], [0, 0.42, -0.44], [0, 0.6, -0.36]], fluff: [[0, 0, 0], [0, 0.02, -0.18], [0, 0.12, -0.36], [0, 0.3, -0.44]] }[T].map((p) => V(...p).multiplyScalar(age === 0 ? 0.72 : 1)), tr = { curl: 0.085, stub: 0.075, plume: 0.095, flag: 0.052, whip: 0.05, pom: 0.045, over: 0.11, cat: 0.046, fluff: 0.1 }[T];
  put("tail", limb(tl, (e) => { const k = tr * (T === "plume" || T === "fluff" || T === "curl" || T === "over" ? 0.62 + 0.62 * Math.sin(Math.PI * Math.min(1, e * 1.02)) : mix(1.15, 0.72, e)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (e - 0.82) / 0.18), 2))); return [k * 0.95, k]; }, 18, 12), "tail"); if (T === "pom") { const q = tl[2]; put("tail", egg(q.x, q.y + 0.05, q.z, 0.115, 0.115, 0.115, 0, 0, 12, 14), "tail"); }

  const g = new T3.Group(), body = new T3.Group(), head = new T3.Group(), eyes = new T3.Group(), tail = new T3.Group(), fl = [0, 1].map(() => new T3.Group()), hl = [0, 1].map(() => new T3.Group()), geos = [];
  const fill = (G, bin) => { for (const w of ["", "*"]) { const L1 = bins[bin + w]; if (!L1) continue; let geo = L1.geo; if (!geo) { const n = L1.reduce((a, q) => a + q[0].length, 0), at = [new Float32Array(n), new Float32Array(n), new Float32Array(n)]; let o = 0; for (const q of L1) { q.forEach((a, i) => at[i].set(a, o)); o += q[0].length; } geo = L1.geo = new T3.BufferGeometry(); ["position", "normal", "color"].forEach((k, i) => geo.setAttribute(k, new T3.BufferAttribute(at[i], 3))); geos.push(geo); } const m = new T3.Mesh(geo, w ? wetM : furM); m.receiveShadow = true; G.add(m); } };
  fill(body, "body"); fill(head, "head"); fill(eyes, "eyes"); fill(tail, "tail"); fl.forEach((q) => fill(q, "fore")); hl.forEach((q) => fill(q, "hind"));
  const inner = new T3.Group(); inner.scale.setScalar(H); g.add(inner); inner.add(body, ...hl); body.add(head, tail, ...fl); head.add(eyes); eyes.position.copy(eyeAt); head.position.set(0, r * 0.42, L * 0.8 - r * 0.15); tail.position.set(0, r * 0.52, back * 0.72); fl.forEach((q, i) => q.position.set((i ? 1 : -1) * lx, 0, L * 0.72)); hl.forEach((q, i) => q.position.set((i ? 1 : -1) * lx, hip, 0));
  g.rotation.order = "YXZ"; return { g, inner, body, head, eyes, tail, fl, hl, geos, H, L, r, hip, lr, kind, age, cat: !!B.cat, pace: A.pace, pep: A.pep, size: H * (1 + 0.5 * L), tall: H * (hip + r * 0.42 + hy + hr), nod: hy, sit: 0, lie: 0, down: 0, doze: 0, gait: 0, go: 0, blink: 2, joy: 0, lookY: 0, bow: 0, paw: 0, leap: 0, roll: 0, nose: 0.3 };
}

/* ── 몸짓 ── */
function pose(B, dt, now, speed, calm) {
  const want = B.act || "stand", s = soft(4.5, dt), to = (k, v, r) => { B[k] += (v - B[k]) * (r ? soft(r, dt) : s); }; to("sit", want === "sit" ? 1 : 0); to("lie", want === "lie" || want === "sleep" ? 1 : 0, 3); to("down", want === "sniff" || want === "eat" ? 1 : want === "greet" ? (B.nose || 0.3) : 0, 3.5); to("bow", want === "bow" ? 1 : 0, 6); to("paw", want === "paw" ? 1 : 0, 7); to("leap", want === "leap" ? 1 : 0, 9); to("roll", want === "roll" ? 1 : 0, 3.4); to("doze", want === "sleep" ? 1 : 0, 2); to("joy", B.glad > 0 ? 1 : 0, 5); if (B.glad > 0) B.glad -= dt;
  const k = clamp(speed / (B.H * 2.1), 0, 1), run = step(B.H * 4.2, B.H * 7.5, speed), q = k * (1 - B.sit) * (1 - B.lie); B.gait += speed * dt / B.H * mix(3.9, 2.9, run); const a = B.gait, amp = mix(0.5, 0.78, run) * q, t = now + B.seed;
  // 걸을 때는 대각선, 달릴 때는 앞뒤로 모은다
  const f = B.fl.map((_, i) => Math.sin(a + (i ? Math.PI : 0) * (1 - run) + run * i * 0.45) * amp), h = B.hl.map((_, i) => Math.sin(a + (i ? 0 : Math.PI) * (1 - run) + run * (2.5 + i * 0.45)) * amp);
  const low = B.r * (B.cat ? 0.86 : 0.9), hipY = mix(mix(B.hip, B.lr * 0.9 + B.r * 0.72, B.sit), low, B.lie), th = Math.asin(clamp((B.hip - hipY) / (B.L * 0.72), -0.9, 0.9)) * B.sit * (1 - B.lie), bob = (Math.abs(Math.sin(a)) * 0.022 + run * 0.06 * Math.max(0, Math.sin(a))) * q, br = calm ? 0 : Math.sin(t * mix(2.1, 1.2, B.doze)) * 0.012;
  B.body.position.y = hipY + bob + (calm ? 0 : B.joy * (1 - B.lie) * (1 - B.sit) * Math.abs(Math.sin(t * 9)) * 0.03); B.body.rotation.x = -th + run * q * Math.sin(a + 0.6) * 0.09; B.body.rotation.z = calm ? 0 : B.joy * Math.sin(t * 13) * 0.025; B.body.scale.set(1 + br, 1 + br, 1);
  // 앞을 낮추고 엉덩이를 든 놀자는 인사, 앞발로 톡톡, 깡충, 뒹굴기
  const dip = Math.asin(clamp(B.hip * 0.5 / (B.L * 0.72), 0, 0.6)) * B.bow, beat = Math.max(0, Math.sin(t * 8)), air = B.leap * (calm ? 0 : Math.abs(Math.sin(t * 5.2))), up = B.roll * 2.25 * (B.seed > 20 ? 1 : -1); B.body.rotation.x += dip - air * 0.34; B.inner.rotation.z = up + (calm ? 0 : B.roll * Math.sin(t * 5) * 0.16); B.inner.position.y = B.H * (air * 0.2 + (1 - Math.cos(up)) * low * 1.04);
  B.fl.forEach((g, i) => { g.rotation.x = mix(f[i] + th, -1.42, B.lie) - dip - 1.05 * B.bow - air * 0.7 - (i === (B.seed * 7 & 1) ? B.paw * (0.75 + 0.6 * beat) : 0) + B.roll * (0.55 + 0.3 * Math.sin(t * 7 + i * 2)); g.rotation.z = (i ? 1 : -1) * 0.05 * B.lie; g.position.y = (B.lr * 1.1 - low) * B.lie; }); B.hl.forEach((g, i) => { g.position.y = mix(hipY, B.lr + 0.02, Math.max(B.sit * 0.72, B.lie * 0.6)); g.rotation.x = mix(mix(h[i], -1.38, B.sit), -1.44, B.lie); g.rotation.z = (i ? 1 : -1) * 0.16 * Math.max(B.sit, B.lie); });
  const idle = (1 - q) * (1 - B.doze) * (calm ? 0 : 1); B.head.rotation.x = th * 0.92 - dip * 1.1 + air * 0.2 + B.down * (B.cat ? 1.2 : 1.05) + B.doze * 0.62 - run * q * 0.12 + idle * Math.sin(t * 0.41) * 0.07 - B.joy * 0.16 + (B.down > 0.5 && !calm ? Math.sin(t * 7) * 0.05 : 0); B.head.rotation.y = mix(idle * Math.sin(t * 0.29) * 0.42 * (1 - B.down), B.lookY, B.seen || 0) * (1 - B.doze) + B.doze * 0.3; B.head.rotation.z = idle * Math.sin(t * 0.17 + 1) * 0.09 + (B.seen || 0) * 0.1 * Math.sin(t * 0.5);
  const wag = calm ? 0 : B.cat ? Math.sin(t * 1.1) * 0.28 : Math.sin(t * mix(7, 15, B.joy)) * (0.1 + 0.38 * Math.max(B.joy, k * 0.6, (B.seen || 0) * 0.5)) * (1 - B.doze); B.tail.rotation.y = wag; B.tail.rotation.x = -dip * 1.2 + (B.cat ? 0.12 * Math.sin(t * 0.7) - B.lie * 0.9 - B.sit * 0.85 + B.joy * 0.35 : th - B.lie * 0.5 - B.doze * 0.2); B.tail.rotation.z = B.cat ? 0.9 * B.lie : 0;
  B.blink -= dt; if (B.blink < -0.14) B.blink = rr(2.4, 6); B.eyes.scale.y = Math.max(0.07, (1 - B.doze) * (B.blink < 0 ? 0.1 : 1) * (1 - 0.12 * B.joy)); B.inner.scale.setScalar(B.H);
}

/* ── 그림자 ── 해의 반대쪽 바닥에 눕힌다 */
const shadeM = new T3.MeshBasicMaterial({ color: "#0d1710", transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false, fog: false, side: T3.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: T3.NotEqualStencilFunc, stencilZPass: T3.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), footM = new T3.MeshBasicMaterial({ map: footTex, color: "#101a10", transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), flat = new T3.Matrix4(); furM.userData.snowy = wetM.userData.snowy = true; // 몸에는 눈이 쌓이지 않는다
function shadeOf(B) {
  const g = new T3.Group(), L = []; B.g.traverse((o) => { if (!o.isMesh || o.material !== furM) return; const q = new T3.Mesh(o.geometry, shadeM); q.matrixAutoUpdate = false; q.frustumCulled = false; q.renderOrder = 3; g.add(q); L.push([o, q]); });
  const foot = new T3.Mesh(new T3.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), footM); foot.renderOrder = 2; foot.scale.set(B.H * B.r * 4.4, 1, B.H * (B.L + 0.7)); g.add(foot);
  g.cast = (S, floor) => { const a = S.x / S.y, b = S.z / S.y, y = floor; flat.set(1, -a, 0, a * y, 0, 0, 0, y + 0.01, 0, -b, 1, b * y, 0, 0, 0, 1); B.g.updateMatrixWorld(true); for (const [o, q] of L) q.matrix.multiplyMatrices(flat, o.matrixWorld); const c = B.H * B.L * 0.36; foot.position.set(B.g.position.x + Math.sin(B.g.rotation.y) * c, y + 0.008, B.g.position.z + Math.cos(B.g.rotation.y) * c); foot.rotation.y = B.g.rotation.y; }; return g;
}
let heartT = null; const hearts = [], heart = (B) => { heartT = heartT || tex(canvas(64, 64, (g) => { g.fillStyle = "#e8707c"; g.beginPath(); g.moveTo(32, 56); g.bezierCurveTo(4, 36, 6, 10, 20, 10); g.bezierCurveTo(28, 10, 32, 17, 32, 20); g.bezierCurveTo(32, 17, 36, 10, 44, 10); g.bezierCurveTo(58, 10, 60, 36, 32, 56); g.fill(); }), true); for (let i = 0; i < 3; i++) { const s = new T3.Sprite(new T3.SpriteMaterial({ map: heartT, transparent: true, depthWrite: false, toneMapped: false })); hearts.push({ s, B, t: -i * 0.28, x: rr(-0.08, 0.08), z: rr(-0.08, 0.08) }); } };

/* ── 머무는 곳 ── */
const { HOME, GLASS, POND } = Y.parts, round = (p, x, z, r) => { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz) || 1e-4; if (d < r) { p.x = x + dx * r / d; p.z = z + dz * r / d; return 1; } return 0; }, block = (p, x, z, a, b) => { const dx = p.x - x, dz = p.z - z, u = a - Math.abs(dx), v = b - Math.abs(dz); if (u > 0 && v > 0) { if (u < v) p.x += (dx < 0 ? -1 : 1) * u; else p.z += (dz < 0 ? -1 : 1) * v; return 1; } return 0; };
const worlds = { yard: { scene: Y.scene, y: (x, z) => Y.ground(x, z), rest: [[-1.55, -3.1], [1.9, -3.9], [-3.3, 3.6], [3.4, 3.8]], spot: () => { const a = R() * TAU, d = mix(3.4, 6.6, R()); return [Math.cos(a) * d + 0.2, Math.sin(a) * d * 0.95]; }, toSun: () => { sunV.copy(Y.sun.position).normalize(); if (sunV.y < 0.42) { sunV.y = 0.42; sunV.normalize(); } return sunV; },
  push(p, r) { let n = 0; const d = Math.hypot(p.x, p.z + 0.4); if (d > 9.2) { p.x *= 9.2 / d; p.z = (p.z + 0.4) * 9.2 / d - 0.4; n = 1; } for (const q of Y.trees()) n += round(p, q.g.position.x, q.g.position.z, 0.22 + r); for (const q of Y.solid) n += round(p, q[0], q[1], q[2] + r); for (const q of Y.boulders) n += round(p, q[0], q[1], q[2] + r * 0.6); n += round(p, 4.35, 0.5, 0.3 + r) + block(p, HOME[0] - 0.12, HOME[1] + 0.35, 2.06 + r, 1.75 + r) + block(p, GLASS[0], GLASS[1] + 0.2, 1.84 + r, 1.35 + r) + block(p, 0.1, 6.2, 0.74 + r, 0.24 + r); const k = Y.depth(p.x, p.z), lim = 1.16 + r * 0.3; if (k < lim) { p.x = POND[0] + (p.x - POND[0]) * lim / k; p.z = POND[1] + (p.z - POND[1]) * lim / k; n++; } return n; } } }, sunV = V(0, 1, 0), placeAt = (to) => worlds[to] || (D.walking && D.walker && (worlds[to] = D.walker.world(to))) || null;
const roomy = (W, x, z, r) => { const p = { x, z }; return !W.push(p, r); }, open = (W, a, b, x, z, r) => { const n = Math.ceil(Math.hypot(x - a, z - b) / 0.25); for (let i = 1; i <= n; i++) if (!roomy(W, mix(a, x, i / n), mix(b, z, i / n), r * 0.7)) return false; return true; };
function aim(Q, W, near) { for (let i = 0; i < 26; i++) { const c = near && i < 14 ? [Q.x + rr(-near, near), Q.z + rr(-near, near)] : W.spot(); if (roomy(W, c[0], c[1], Q.R) && (i > 20 || open(W, Q.x, Q.z, c[0], c[1], Q.R))) { Q.tx = c[0]; Q.tz = c[1]; return true; } } return false; }

/* ── 하루 ── */
let pets = [], sig = "";
function drop(Q) { Q.B.g.removeFromParent(); Q.shade.removeFromParent(); Q.B.geos.forEach((g) => g.dispose()); Q.shade.children.at(-1).geometry.dispose(); }
function sync(list) {
  const key = list.map((p) => [p.id, p.kind, p.age, p.with].join()).join("|"); if (key === sig) return; sig = key; const old = pets; pets = list.map((p, i) => { const was = old.find((q) => q.id === p.id); if (was && was.kind === p.kind && was.age === p.age) { if (was.with && !p.with && D.walking && was.at) settle(was); was.with = p.with; was.no = i; return was; } const B = build(p.kind, p.age); B.seed = R() * 40; B.glad = 0; const Q = { id: p.id, kind: p.kind, age: p.age, with: p.with, no: i, B, shade: shadeOf(B), R: Math.max(0.07, B.H * 0.34), x: 0, z: 0, h: R() * TAU, v: 0, t: 0, st: "stand", at: "" }; if (was) Object.assign(Q, { x: was.x, z: was.z, h: was.h, at: was.at }); if (Q.at && placeAt(Q.at)) placeAt(Q.at).scene.add(B.g, Q.shade); return Q; }); for (const q of old) if (!pets.includes(q)) { if (q.duo) part(q.duo); drop(q); }
}
// 비가 오면 방으로 들어가고, 함께 걷는 아이는 사람을 따라 어디든 간다
// 멀리서 내려다볼 때는 눈에 띄도록 크게 그린다
const big = () => D.walking ? 1 : 1.75;
const follow = (Q) => Q.with && walker() && !D.visiting && !(Q.call > 0), walker = () => D.walking && D.walker ? D.walker.here() : null, // 따로 노는 아이도 보고 있는 자리에서 갑자기 사라지지 않는다. 사람이 다른 곳으로 가면 그때 제자리로 돌아간다
homeFor = (Q) => follow(Q) || Q.call > 0 ? D.walker.place : D.walking && Q.at && Q.at === D.walker.place ? Q.at : D.rain ? "room" : "yard";
// 함께 걷다가 따로 놀게 되면 그 자리에 앉았다가, 한동안 가까운 곳에서만 논다
function settle(Q) { if (Q.duo) part(Q.duo); Q.call = 0; Q.near = rr(35, 55); Q.st = R() < 0.6 ? "sit" : "stand"; Q.t = rr(3, 7); Q.tx = Q.x; Q.tz = Q.z; }
function enter(Q, to) {
  Q.at = to; const W = placeAt(to); Q.B.g.removeFromParent(); Q.shade.removeFromParent(); if (!W) return; W.scene.add(Q.B.g, Q.shade); let c; const w = (follow(Q) || Q.call > 0) && walker(); Q.near = 0; Q.wx = Q.wh = Q.y = undefined; Q.ws = 0; Q.tip = 0; if (Q.duo) part(Q.duo); if (w) { const a = w.head + (Q.no % 2 ? -1 : 1), far = Q.call > 0 ? 2.6 : 0.55; c = { x: w.x + Math.sin(a) * far, z: w.z + Math.cos(a) * far }; Q.h = w.head; } else { const r = W.rest[Q.no % W.rest.length]; c = { x: r[0] + rr(-0.3, 0.3), z: r[1] + rr(-0.3, 0.3) }; }
  for (let i = 0; i < 5; i++) W.push(c, Q.R); Q.x = c.x; Q.z = c.z; Q.v = 0; Q.t = 0; Q.st = "stand"; Q.tx = Q.x; Q.tz = Q.z;
}
/* ── 어울리기 ── 다가가 코를 맞대고, 놀자고 엎드리고, 번갈아 쫓고, 투닥거리고, 나란히 잔다 */
const reach = (Q) => Q.B.H * (Q.B.L * 0.44 + 0.36) * big(), mates = (Q, far) => pets.filter((p) => p !== Q && p.at === Q.at && !p.duo && !(p.pat > 0) && p.B.act !== "sleep" && follow(p) === follow(Q) && Math.hypot(p.x - Q.x, p.z - Q.z) < far);
function pair(Q, p, game) { const S = { a: Q, b: p, game, ph: "meet", t: 9, n: 0, lead: Q, age: 0 }; for (const q of [Q, p]) { q.duo = S; q.beat = 0; q.move = "stand"; if (!follow(q)) { q.st = "duo"; q.t = 99; } } }
function part(S, glad) { for (const q of [S.a, S.b]) if (q.duo === S) { q.duo = null; q.again = rr(9, 22); if (q.st === "duo") { q.st = glad ? "sit" : "stand"; q.t = glad ? rr(3, 6) : rr(0.6, 2); } if (glad) q.B.glad = 1.4; } }
const gameFor = (Q, p) => { const pep = (Q.B.pep + p.B.pep) / 2, u = R(), idle = Q.age === 3 || p.age === 3; if (D.tod === "night" || u > (idle ? 0.35 : 0.86)) return "nap"; if (u < 0.16 || idle) return "hello"; return follow(Q) ? "tussle" : u < 0.16 + 0.34 * pep ? "chase" : "tussle"; };
function duet(Q, W, dt, base) {
  const S = Q.duo, p = S.a === Q ? S.b : S.a, lead = S.lead === Q, dx = p.x - Q.x, dz = p.z - Q.z, d = Math.hypot(dx, dz) || 0.01, gap = reach(Q) + reach(p), o = { gx: 0, gz: 0, top: 0, act: "stand", face: Math.atan2(dx, dz) };
  if (!pets.includes(p) || p.duo !== S || p.at !== Q.at || p.pat > 0) { part(S); return o; }
  if (S.a === Q) { S.t -= dt; S.age += dt; if (S.age > 60) { part(S, true); return o; } }
  const go = (x, z, v) => { o.gx = x; o.gz = z; o.top = v; o.face = null; }, next = (ph, t) => { S.ph = ph; S.t = t; };
  if (S.ph === "meet") {
    if (d > gap * 1.08) { if (lead) go(dx, dz, clamp((d - gap) * 1.6, 0.2, base * 1.25)); else if (d < gap * 2.2) Q.B.glad = 0.3; } else if (lead) next("greet", rr(1.6, 2.8)); if (S.t <= 0) part(S);
  } else if (S.ph === "greet") {
    // 키가 다르면 큰 쪽이 고개를 숙인다
    o.act = "greet"; Q.B.nose = clamp(0.22 + (Q.B.tall - p.B.tall) * 2.2, 0, 0.8); Q.B.glad = 0.3;
    if (S.t <= 0) { if (S.game === "hello") part(S, true); else if (S.game === "nap") next("nap", rr(20, 38)); else if (S.game === "chase") next("bow", 1.5); else next("tussle", rr(6, 10)); }
  } else if (S.ph === "bow") {
    if (lead) o.act = "bow"; Q.B.glad = 0.3; if (S.t <= 0) { next("run", rr(3.5, 5.5)); const r = lead ? p : Q; r.tx = r.x; r.tz = r.z; }
  } else if (S.ph === "run") {
    Q.B.glad = 0.3; if (lead) { if (d > gap * 0.9) go(dx, dz, base * 1.95); else if (S.t < 2.5) S.t = 0; } else { if (Math.hypot(Q.tx - Q.x, Q.tz - Q.z) < 0.35) aim(Q, W, 2.4); go(Q.tx - Q.x, Q.tz - Q.z, d < gap * 1.5 ? base * 2.1 : base * 1.5); }
    if (S.t <= 0) { S.lead = p === S.lead ? Q : p; if (++S.n > 2) part(S, true); else if (d < gap * 3) next("bow", 1.3); else next("meet", 8), S.game = R() < 0.5 ? "tussle" : "hello"; }
  } else if (S.ph === "tussle") {
    if (d > gap * 1.15) go(dx, dz, 0.35); else if (d < gap * 0.82) { o.gx = -dx; o.gz = -dz; o.back = 0.14; }
    Q.beat -= dt; if (Q.beat <= 0) { const u = R(), down = p.move === "roll"; Q.move = down ? (u < 0.7 ? "paw" : "greet") : u < 0.36 ? "paw" : u < 0.58 ? "leap" : u < 0.74 ? "bow" : u < 0.9 && Q.age < 3 ? "roll" : "stand"; Q.beat = Q.move === "roll" ? rr(2, 3.2) : Q.move === "leap" ? 1.2 : rr(0.8, 1.7); } if (!o.top) o.act = Q.move; Q.B.nose = 0.45; Q.B.glad = 0.3; if (S.t <= 0) { Q.move = p.move = "stand"; part(S, true); }
  } else if (S.ph === "nap") {
    // 먼저 누운 아이 옆에 나란히 붙어 눕는다
    if (!lead) { o.face = null; o.act = S.age > 9 ? "sleep" : "lie"; } else { const s = S.side || (S.side = Math.sin(Q.h - p.h) >= 0 ? 1 : -1), w = (Q.R + p.R) * 1.02 * big(), x = p.x + Math.cos(p.h) * w * s - Q.x, z = p.z - Math.sin(p.h) * w * s - Q.z, e = Math.hypot(x, z); if (e > 0.07 && !Q.laid && S.t > 4) go(x, z, clamp(e * 1.4, 0.16, base)); else { Q.laid = true; o.face = p.h; o.act = Math.abs(turnTo(Q.h, p.h)) < 0.4 ? (S.age > 15 ? "sleep" : "lie") : "stand"; } }
    if (S.t <= 0) { Q.laid = p.laid = false; part(S); }
  }
  return o;
}
function decide(Q, W) {
  const night = D.tod === "night", pep = Q.B.pep * (night ? 0.3 : 1), u = R(), pals = Q.again > 0 ? [] : mates(Q, 4.6).filter((p) => !(p.again > 6) && open(W, Q.x, Q.z, p.x, p.z, Q.R));
  if (pals.length && R() < (night ? 0.2 : 0.5)) { const p = pals[Math.floor(R() * pals.length)]; pair(Q, p, gameFor(Q, p)); return; }
  if (Q.st !== "go" && u < 0.34 + 0.24 * pep && aim(Q, W, Q.near > 0 ? 1.3 : R() < 0.55 ? 1.8 : 0)) { Q.st = "go"; Q.fast = R() < 0.16 * pep ? 1 : 0; Q.t = 14; return; }
  const rest = Q.B.cat ? 0.5 : 0.36, v = R(); Q.st = v < 0.2 ? "sniff" : v < 0.2 + 0.28 * (night ? 0.3 : 1) ? "sit" : v < 0.5 + (1 - rest) * 0.3 * (night ? 0.2 : 1) ? "stand" : R() < (night ? 0.85 : Q.age === 3 || Q.B.cat ? 0.5 : 0.22) ? "sleep" : "lie"; Q.t = { sniff: rr(2, 4.5), sit: rr(5, 11), stand: rr(1.5, 4), lie: rr(9, 20), sleep: rr(22, 48) }[Q.st];
}
function live(Q, dt, now, calm) {
  const to = homeFor(Q); if (to !== Q.at || !Q.B.g.parent && placeAt(to)) enter(Q, to); const W = placeAt(Q.at); if (!W) return; const B = Q.B, w = D.walking ? walker() : null, near = w && w.place === Q.at ? Math.hypot(w.x - Q.x, w.z - Q.z) : 99, base = B.H * 2.1 * B.pace + 0.12; let gx = 0, gz = 0, top = 0, act = "stand", face = null, back = 0; Q.t -= dt; if (Q.again > 0) Q.again -= dt; if (Q.near > 0) Q.near -= dt;
  if (Q.pat > 0) { Q.pat -= dt; act = Q.B.lie > 0.5 ? "lie" : "sit"; }
  else if (Q.call > 0 && w) {
    // 부르면 어디서든 달려와 앞에 앉는다
    Q.call -= dt; const a = w.head + [0.35, -0.35, 1.1, -1.1][Q.no % 4], x = w.x + Math.sin(a) * 0.85 - Q.x, z = w.z + Math.cos(a) * 0.85 - Q.z, d = Math.hypot(x, z); Q.came = Q.came ? d < 0.5 : d < 0.16; if (near > 8) enter(Q, Q.at);
    if (!Q.came) { gx = x; gz = z; top = clamp(d * 1.5, 0.3, Math.max(base * 2.1, 1.5)); } else { act = "sit"; face = Math.atan2(w.x - Q.x, w.z - Q.z); B.glad = Math.max(B.glad, 0.4); } if (Q.call <= 0) { Q.came = false; if (!Q.with) settle(Q); }
  } else if (follow(Q) && w) {
    // 눈에 보이도록 비스듬한 앞에서 나란히 걷는다. 멈추면 곁에 앉고, 오래 머물면 눕는다.
    // 사람의 걸음과 방향을 느긋하게 따라잡아, 몸을 휙 돌려도 달려오지 않는다
    const ws = dt > 0 && Q.wx !== undefined ? Math.min(Math.hypot(w.x - Q.wx, w.z - Q.wz) / dt, 2.6) : 0; Q.wx = w.x; Q.wz = w.z; Q.ws = (Q.ws || 0) + (ws - (Q.ws || 0)) * soft(ws < (Q.ws || 0) ? 4 : 1.8, dt); Q.wh = Q.wh === undefined ? w.head : Q.wh + turnTo(Q.wh, w.head) * soft(1.3, dt);
    const slot = Q.wh + [0.78, -0.78, 1.5, -1.5][Q.no % 4], d0 = 0.72 - 0.1 * (Q.no >> 1), x = w.x + Math.sin(slot) * d0, z = w.z + Math.cos(slot) * d0, d = Math.hypot(x - Q.x, z - Q.z); Q.moving = Q.moving ? d > 0.16 : d > (Q.duo ? 1.5 : 0.55); if (near > 7 || (Q.lost = near > 2.6 && Q.v < 0.12 ? (Q.lost || 0) + dt : 0) > 2.5) { Q.lost = 0; enter(Q, Q.at); }
    if (Q.moving) { Q.still = 0; gx = x - Q.x; gz = z - Q.z; top = clamp(Q.ws * 0.8 + d * 0.55, Math.min(base * 0.5, 0.3), Math.max(clamp(base, 0.7, 0.95), Q.ws + (near > 2.6 ? 0.45 : near > 1.5 ? 0.24 : 0.06))); } else { Q.still = (Q.still || 0) + dt; act = Q.still > 16 ? "lie" : Q.still > 1.6 ? "sit" : "stand"; }
    // 산책하다 멈추면 저희끼리 잠깐 논다
    if (Q.duo && (Q.moving || Q.ws > 0.35)) part(Q.duo); else if (Q.duo) { const o = duet(Q, W, dt, base); gx = o.gx; gz = o.gz; top = o.top; act = o.act; face = o.face; back = o.back || 0; Q.still = 2; } else if (Q.still > 5 && !(Q.again > 0) && R() < dt * 0.25) { const L = mates(Q, 2.2).filter((p) => p.still > 3); if (L[0]) pair(Q, L[0], gameFor(Q, L[0])); }
  } else if (Q.duo) { const o = duet(Q, W, dt, base); gx = o.gx; gz = o.gz; top = o.top; act = o.act; face = o.face; back = o.back || 0;
  } else if (Q.st === "go") { gx = Q.tx - Q.x; gz = Q.tz - Q.z; const d = Math.hypot(gx, gz); top = Math.min(base * (Q.fast ? 2.5 : 1), d * 2.2 + 0.05); if (d < 0.12 || Q.t <= 0) { Q.st = "stand"; Q.t = rr(0.6, 2.5); } }
  else { act = Q.st; if (Q.t <= 0) decide(Q, W); }
  if (calm && !follow(Q)) top = Math.min(top, base);
  // 서로 겹치지 않게 비켜 간다
  for (const p of pets) if (p !== Q && p.at === Q.at) { const dx = Q.x - p.x, dz = Q.z - p.z, d = Math.hypot(dx, dz) || 0.01, m = (Q.R + p.R) * (Q.duo && Q.duo === p.duo ? 0.95 : 1.7) * big(); if (d < m) { Q.x += dx / d * (m - d) * soft(3, dt); Q.z += dz / d * (m - d) * soft(3, dt); } } if (w && near < 0.3) { Q.x += (Q.x - w.x) * soft(3, dt); Q.z += (Q.z - w.z) * soft(3, dt); }
  const len = Math.hypot(gx, gz); if (len > 0.02 && top) { const goal = Math.atan2(gx, gz), df = turnTo(Q.h, goal); const ease = follow(Q) && w; Q.h += clamp(df * (ease ? 3.2 : 5), ease ? -2.8 : -4.2, ease ? 2.8 : 4.2) * dt; Q.v += (top * clamp(Math.cos(df) * 1.15, 0.12, 1) - Q.v) * soft(ease ? 2.4 : 4.5, dt); } else { Q.v += (-back - Q.v) * soft(7, dt); if (face != null && Q.v < 0.3) Q.h += clamp(turnTo(Q.h, face) * 4, -3, 3) * dt; } if (B.lie > 0.35 || B.sit > 0.55 || B.roll > 0.3) Q.v *= 0.2;
  const ox = Q.x, oz = Q.z; Q.x += Math.sin(Q.h) * Q.v * dt; Q.z += Math.cos(Q.h) * Q.v * dt; W.push(Q, Q.R); if (!Number.isFinite(Q.x + Q.z)) enter(Q, Q.at); const sp = Math.hypot(Q.x - ox, Q.z - oz) / Math.max(dt, 1e-3); if (Q.st === "go" && top > 0.1 && sp < top * 0.2) { if ((Q.jam = (Q.jam || 0) + dt) > 0.9) { Q.jam = 0; Q.st = "stand"; Q.t = rr(0.5, 2); } } else Q.jam = 0;
  // 가까이 온 사람을 바라본다
  const see = near < 1.7 && !Q.duo && act !== "sleep" && Q.v < 0.3, want = see ? clamp(turnTo(Q.h, Math.atan2(w.x - Q.x, w.z - Q.z)), -1.1, 1.1) : 0; B.seen = (B.seen || 0) + ((see ? 1 : 0) - (B.seen || 0)) * soft(3, dt); B.lookY += (want - B.lookY) * soft(4, dt); B.act = act; pose(B, dt, now, Math.min(sp, 3.4), calm);
  // 앞발과 뒷발이 딛는 높이를 따로 재어 몸을 기울인다
  const k = big(), half = B.H * B.L * 0.36 * k, hx = Math.sin(Q.h) * half, hz = Math.cos(Q.h) * half, yf = W.y ? W.y(Q.x + hx, Q.z + hz) : 0, yb = W.y ? W.y(Q.x - hx, Q.z - hz) : 0, set = Q.y === undefined ? 1 : soft(11, dt); Q.y = (Q.y || 0) + ((yf + yb) / 2 - (Q.y || 0)) * set; Q.tip = (Q.tip || 0) + (Math.atan2(yf - yb, half * 2) - (Q.tip || 0)) * set;
  B.g.position.set(Q.x, Q.y + Math.abs(Math.sin(Q.tip)) * B.r * B.H * 0.15, Q.z); B.g.rotation.y = Q.h; B.g.rotation.x = -Q.tip; B.g.scale.setScalar(k); B.g.position.x -= hx; B.g.position.z -= hz; B.g.position.y -= Math.sin(Q.tip) * half; Q.shade.cast(W.toSun(), Q.y);
}
const ball = new T3.Sphere(), find = (id) => pets.find((q) => q.id === id), here = () => D.walking && D.walker ? D.walker.place : "yard";
const api = {
  build, pose, worlds, sync, pair(a, b, game) { const p = find(a), q = find(b); for (const r of [p, q]) if (r.duo) part(r.duo); pair(p, q, game); }, get list() { return pets; },
  frame(now, dt, calm) { if (!pets.length) return; const d = Math.min(dt, 0.1), on = here(), dim = D.tod === "night" ? 0.35 : 1 - 0.55 * Y.air.gray; shadeM.opacity = 0.28 * dim; for (const Q of pets) if (homeFor(Q) === on || Q.at === on) live(Q, d, now, calm); else Q.at = ""; for (let i = hearts.length - 1; i >= 0; i--) { const q = hearts[i]; q.t += d; if (q.t > 1.7 || !q.B.g.parent) { q.s.removeFromParent(); q.s.material.dispose(); hearts.splice(i, 1); continue; } q.s.visible = q.t > 0; if (!q.s.parent) q.B.g.parent.add(q.s); const e = clamp(q.t / 1.7, 0, 1); q.s.position.set(q.B.g.position.x + Math.sin(q.B.g.rotation.y) * q.B.H * q.B.L * 0.8 + q.x + Math.sin(q.t * 3) * 0.02, q.B.g.position.y + q.B.tall + 0.05 + e * 0.3, q.B.g.position.z + Math.cos(q.B.g.rotation.y) * q.B.H * q.B.L * 0.8 + q.z); q.s.scale.setScalar(0.1 * step(0, 0.15, e) * (1 - step(0.7, 1, e))); } },
  pat(id, eat) { const Q = find(id); if (!Q) return false; if (Q.duo) part(Q.duo); if (Q.st === "sleep" || Q.st === "go") { Q.st = "sit"; Q.t = 5; } Q.pat = 3; Q.B.glad = 3.2; if (Q.B.g.parent) heart(Q.B); D.wake(); return true; },
  // 걷는 사람 곁으로 모두 부른다. 답(같이 놀기, 따로 놀기)을 고르면 바로 그대로 한다
  call(sec) { if (!walker()) return 0; for (const Q of pets) { if (Q.duo) part(Q.duo); Q.came = false; Q.call = sec ?? 16; Q.st = "stand"; Q.pat = 0; Q.B.glad = 1.2; } D.wake(); return pets.length; },
  answer() { for (const Q of pets) if (Q.call > 0) { Q.call = 0; Q.came = false; if (!Q.with) settle(Q); } D.wake(); },
  // 걷는 사람 곁의 아이
  near(x, z, r) { let b = null, m = r; for (const Q of pets) if (Q.at === here()) { const d = Math.hypot(Q.x - x, Q.z - z); if (d < m) { m = d; b = Q; } } return b; },
  hit(ray) { let b = null, m = 1e9; for (const Q of pets) { if (Q.at !== here() || !Q.B.g.parent) continue; ball.center.set(Q.x, (Q.y || 0) + Q.B.tall * 0.45 * big(), Q.z); ball.radius = Math.max(Q.B.size * 0.55 * big(), ray.origin.distanceTo(ball.center) * 0.016); if (ray.intersectsSphere(ball)) { const d = ray.origin.distanceTo(ball.center); if (d < m) { m = d; b = Q; } } } return b && { id: b.id, d: m, x: b.x, z: b.z }; },
  at(id) { const Q = find(id); return Q && { place: Q.at, x: Q.x, z: Q.z, st: Q.B.act, v: Q.v, duo: Q.duo ? Q.duo.ph : "" }; },
};
return api;
};
window.PET_KINDS = Object.keys(BREED);
})();
