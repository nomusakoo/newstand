/* 마당: 나무, 연못과 물고기, 집과 온실이 함께 있는 바깥 정원. scene.js의 화면을 같이 쓴다 */
window.makeYard = function (kit, D) {
const { T3, V, C, mesh, phys, tex, canvas, tube, soilTex, soilBump, woodTex, rnd, rr, reseed, clamp, ease } = kit;
const { rock } = kit;
const nectar = [];
const U = { now: { value: 0 }, wind: { value: 1 }, air: { value: 0 }, snow: { value: 0 }, cut: { value: 0 } };
// 나무를 가까이 볼 때 카메라와 나무 사이의 풀과 꽃은 낮아진다
const yields = (m) => { const was = m.onBeforeCompile, key = was.toString(); m.onBeforeCompile = function (s, r) { was.call(m, s, r); s.uniforms.uCut = U.cut; s.vertexShader = "uniform float uCut;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed *= uCut > 0.0 ? smoothstep(uCut * 0.8, uCut, distance((modelMatrix * instanceMatrix[3]).xz, cameraPosition.xz)) : 1.0;\n#endif"); }; m.customProgramCacheKey = () => key + "|cut"; return m; };
const mix = (a, b, t) => a + (b - a) * t, std = (o) => new T3.MeshStandardMaterial(Object.assign({ roughness: 0.9, envMapIntensity: 0.35 }, o));

// 같은 재질의 조각을 하나로 합쳐 그리는 횟수를 줄인다
function fuse(G) {
  const sets = new Map(); G.updateMatrixWorld(true); const inv = G.matrixWorld.clone().invert(), M = new T3.Matrix4();
  G.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.customDepthMaterial || o.userData.what || o.userData.free || o.renderOrder || o.material.isShaderMaterial) return; const k = o.material.uuid + o.castShadow + o.receiveShadow + !!o.geometry.attributes.color + !!o.geometry.attributes.uv; sets.has(k) ? sets.get(k).push(o) : sets.set(k, [o]); });
  for (const L of sets.values()) {
    if (L.length < 2) continue; const out = { position: [], normal: [], uv: [], color: [] }, ix = []; let n0 = 0;
    for (const o of L) { const g = o.geometry.clone(), N = g.attributes.position.count; M.multiplyMatrices(inv, o.matrixWorld); g.applyMatrix4(M); { const q = g.index ? g.index.array : null, n = q ? q.length : N, a = new Uint32Array(n), flip = M.determinant() < 0; for (let i = 0; i < n; i++) a[i] = n0 + (q ? q[i] : i); if (flip) for (let i = 0; i + 2 < n; i += 3) { const t = a[i]; a[i] = a[i + 1]; a[i + 1] = t; } ix.push(a); n0 += N; } for (const k in out) { const a = g.attributes[k]?.array; if (a) out[k].push(a); } o.geometry.dispose(); g.dispose(); o.parent.remove(o); }
    const g = new T3.BufferGeometry(); for (const k in out) { if (!out[k].length) continue; const a = new Float32Array(out[k].reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of out[k]) { a.set(x, i); i += x.length; } g.setAttribute(k, new T3.BufferAttribute(a, k === "uv" ? 2 : 3)); }
    { const a = new Uint32Array(ix.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of ix) { a.set(x, i); i += x.length; } g.setIndex(new T3.BufferAttribute(a, 1)); }
    const m = mesh(g, L[0].material); m.castShadow = L[0].castShadow; m.receiveShadow = L[0].receiveShadow; G.add(m);
  }
}

// ---------- 잎과 나무 ----------
const LEAF = {
  oval: (g) => { for (let i = 0; i < 15; i++) leafAt(g, i, () => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(13, -11, 32, 0); g.quadraticCurveTo(13, 11, 0, 0); g.fill(); }); },
  petal: (g) => { for (let i = 0; i < 17; i++) leafAt(g, i, () => { for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * 1.2566); g.beginPath(); g.ellipse(7, 0, 7, 5, 0, 0, 7); g.fill(); g.restore(); } g.save(); g.fillStyle = "#d9a0a8"; g.beginPath(); g.arc(0, 0, 2.4, 0, 7); g.fill(); g.restore(); }); },
  star: (g) => { for (let i = 0; i < 12; i++) leafAt(g, i, () => { for (let k = -2; k <= 2; k++) { g.save(); g.rotate(k * 0.62); const L = 27 - Math.abs(k) * 5; g.beginPath(); g.moveTo(0, -3); g.lineTo(L * 0.55, -4.5); g.lineTo(L, 0); g.lineTo(L * 0.55, 4.5); g.lineTo(0, 3); g.fill(); g.restore(); } }); },
  fan: (g) => { for (let i = 0; i < 13; i++) leafAt(g, i, () => { g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(8, -5, 15, -14); g.quadraticCurveTo(25, -7, 22, 0); g.quadraticCurveTo(25, 7, 15, 14); g.quadraticCurveTo(8, 5, -6, 0); g.fill(); }); },
  needle: (g) => { g.lineWidth = 2.6; g.lineCap = "round"; for (let i = 0; i < 9; i++) { const x = rr(30, 98), y = rr(30, 98); for (let k = 0; k < 17; k++) { const a = rr(0, 6.28), L = rr(20, 32), v = Math.round(rr(150, 255)); g.strokeStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * L, y + Math.sin(a) * L); g.stroke(); } } },
};
function leafAt(g, i, draw) { const a = rr(0, 6.28), d = Math.sqrt(rnd()) * 42, v = Math.round(rr(165, 255)); g.save(); g.translate(64 + Math.cos(a) * d, 64 + Math.sin(a) * d); g.rotate(rr(0, 6.28)); g.fillStyle = `rgb(${v},${v},${v})`; draw(); g.restore(); }
const leafTex = {};
const leafOf = (k) => leafTex[k] || (reseed(91), leafTex[k] = tex(canvas(128, 128, LEAF[k]), true));
// 구름처럼 둥근 잎 덩어리. 법선을 덩어리 바깥으로 맞춰 빛이 부드럽게 돈다
function crownMat(type) {
  const m = new T3.MeshStandardMaterial({ map: leafOf(type), alphaTest: 0.42, vertexColors: true, side: T3.DoubleSide, roughness: 0.85, envMapIntensity: 0.3 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uNow = U.air; s.uniforms.uWind = U.wind;
    s.vertexShader = "uniform float uNow, uWind;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz; transformed += vec3(sin(uNow * 0.55 + wp.x * 0.5 + wp.y * 0.4), 0.3 * sin(uNow * 0.7 + wp.z * 0.9), cos(uNow * 0.43 + wp.z * 0.6)) * 0.03 * uWind * smoothstep(0.2, 2.6, position.y);");
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;")
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * 0.16 * max(0.0, 0.6 - dot(normal, directionalLights[0].direction));\n#endif");
  };
  return m;
}
// blobs: [x, y, z, 반지름, 납작함, 씨앗]. 겉면은 씨앗에 따라 울퉁불퉁하다
const lobe = (x, y, z, k) => 1 + 0.15 * Math.sin(x * 3.1 + k) + 0.12 * Math.sin(y * 3.9 + k * 1.7) + 0.11 * Math.sin(z * 4.6 + x * 2 + k * 2.3);
function crown(type, blobs, cols, size, dense) {
  const p = [], n = [], uv = [], co = [], ix = [], q = V(0, 0, 0), e = V(0, 0, 0), f = V(0, 0, 0), c = new T3.Color(), A = C(cols[0]), B = C(cols[1]); let lo = 99, hi = -99; for (const b of blobs) { lo = Math.min(lo, b[1] - b[3]); hi = Math.max(hi, b[1] + b[3]); }
  for (const [x, y, z, r, sq, sd = 0] of blobs) {
    const tone = rr(0.88, 1.13), warm = rr(-0.16, 0.16);
    const N = Math.round(dense * (0.35 + r * r * 1.5) * (sq < 0.6 ? 0.8 : 1));
    for (let i = 0; i < N; i++) {
      const cy = 1 - 2 * (i + 0.5) / N, a = i * 2.39996 + rr(-0.2, 0.2), s = Math.sqrt(1 - cy * cy), d = r * rr(0.74, 1.08) * lobe(Math.cos(a) * s, cy, Math.sin(a) * s, sd); q.set(Math.cos(a) * s, cy, Math.sin(a) * s); const nx = q.x, ny = q.y * 0.9 + 0.22, nz = q.z;
      const px = x + q.x * d, py = y + q.y * d * sq, pz = z + q.z * d, k = size * rr(0.75, 1.25);
      e.set(rr(-1, 1), rr(-1, 1), rr(-1, 1)).cross(q).normalize(); f.copy(q).cross(e).normalize().addScaledVector(q, rr(-0.5, 0.5)).normalize();
      const at = p.length / 3, h = clamp((py - lo) / (hi - lo), 0, 1); c.copy(A).lerp(B, clamp(h * 0.7 + warm + rr(-0.15, 0.3), 0, 1)).multiplyScalar(mix(0.62, 1.08, clamp(h * 0.7 + (q.y + 1) * 0.2, 0, 1)) * rr(0.88, 1.1) * tone);
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const U0 = (u - 0.5) * k, V0 = (v - 0.5) * k; p.push(px + e.x * U0 + f.x * V0, py + e.y * U0 + f.y * V0, pz + e.z * U0 + f.z * V0); n.push(nx, ny, nz); uv.push(u, v); co.push(c.r, c.g, c.b); }
      ix.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
  }
  const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T3.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new T3.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new T3.Float32BufferAttribute(co, 3)); g.setIndex(ix); return g;
}
const TREE = {
  apple: { leaf: "oval", cols: ["#3f7a2c", "#86b84a"], bark: "#6f5a45", h: 1.5, r: 1.05, n: 8, fruit: { c: "#d42f27", g: "#9fbf4c", r: 0.108, s: 0.92 }, bloom: "#fff1f0" },
  tangerine: { leaf: "oval", cols: ["#1f5f2c", "#4b9138"], bark: "#6b5942", h: 1.15, r: 0.95, n: 7, fruit: { c: "#f58a1d", g: "#7f9f3a", r: 0.1, s: 0.84 }, bloom: "#ffffff" },
  persimmon: { leaf: "oval", cols: ["#5a7a2a", "#c08a35"], bark: "#54473b", h: 1.8, r: 1, n: 8, fruit: { c: "#ee6a1a", g: "#a8b04a", r: 0.115, s: 0.8 }, bloom: "#f7efc4" },
  peach: { leaf: "oval", cols: ["#4c8a37", "#9cc25b"], bark: "#7a5a4a", h: 1.35, r: 1.02, n: 7, fruit: { c: "#f5a08c", g: "#b9c96a", r: 0.112, s: 0.96 }, bloom: "#f7a9bd" },
  cherry: { leaf: "petal", cols: ["#eda3b6", "#fde3e8"], bark: "#5b463f", h: 1.65, r: 1.25, n: 9, petals: "#fbd0da" },
  maple: { leaf: "star", cols: ["#a52a1c", "#ef7a35"], bark: "#5f4f44", h: 1.55, r: 1.15, n: 9, petals: "#dd5a2b" },
  ginkgo: { leaf: "fan", cols: ["#d39a1d", "#ffe066"], bark: "#75664f", h: 2, r: 0.95, n: 9, tall: 1.35, petals: "#f4c93a" },
  pine: { leaf: "needle", cols: ["#21502f", "#5d8f4a"], bark: "#7b5340", h: 1.9, r: 1.05, n: 6, pads: true },
};
const mats = {}, matOf = (k) => mats[k] || (mats[k] = crownMat(k));
const barkTex = tex(canvas(128, 256, (g, w, h) => { reseed(5); g.fillStyle = "#c9c2b8"; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { g.globalAlpha = rr(0.15, 0.5); g.fillStyle = ["#6f665c", "#f2eee8", "#968c80"][i % 3]; g.fillRect(rnd() * w, rnd() * h, rr(1, 4), rr(10, 50)); } g.globalAlpha = 1; }), true);
// 종류마다 다른 자람새. u는 아래 0에서 위 1, rho는 가지가 뻗는 폭, y는 높이, f는 가지가 갈라지는 자리
const HABIT = {
  apple: { f: 0.42, n: 8, rho: (u) => 1.08 - 0.5 * u * u, y: (u) => 0.02 + 0.92 * u, b: [0.27, 0.43], sq: 0.8, lean: 0.24, twin: 0 },
  tangerine: { f: 0.3, n: 9, rho: (u) => Math.sin(0.8 + u * 1.8) * 0.78, y: (u) => -0.42 + 1.3 * u, b: [0.33, 0.45], sq: 0.92, lean: 0.1, twin: 2 },
  persimmon: { f: 0.5, n: 10, rho: (u) => 0.86 - 0.5 * u, y: (u) => -0.3 + 1.8 * u, b: [0.24, 0.4], sq: 0.74, lean: 0.14, twin: 0 },
  peach: { f: 0.3, n: 8, rho: (u) => 0.62 + 0.5 * u, y: (u) => 0.12 + 0.72 * u, b: [0.26, 0.4], sq: 0.72, lean: 0.22, twin: 2 },
  cherry: { f: 0.45, n: 11, rho: (u) => 1.22 - 0.72 * u, y: (u) => 0.02 + 0.72 * u, b: [0.24, 0.4], sq: 0.66, lean: 0.28, twin: 1, droop: 0.34 },
  maple: { f: 0.36, n: 11, rho: (u) => 1.2 - 0.82 * u, y: (u) => Math.round(u * 3.2) / 3.2 * 1.2 - 0.16, b: [0.28, 0.44], sq: 0.44, lean: 0.3, twin: 1 },
  ginkgo: { f: 0.32, n: 13, rho: (u) => 0.72 - 0.6 * u, y: (u) => -0.5 + 2.45 * u, b: [0.24, 0.36], sq: 0.9, lean: 0.07, twin: 0 },
  pine: { f: 0.62, n: 7, rho: (u) => 1.25 - 0.95 * u, y: (u) => -0.5 + 1.25 * u, b: [0.38, 0.56], sq: 0.36, lean: 0.4, twin: 0 },
};
function makeTree(kind, g, n, far) {
  reseed(700 + kind.length * 53 + kind.charCodeAt(1) * 7 + (n || 0) * 131); const K = TREE[kind], B = HABIT[kind], G = new T3.Group(), up = Math.pow(g, 0.75), H = mix(0.42, K.h, up), R = mix(0.3, K.r, up), bark = std({ color: K.bark, map: barkTex, bumpMap: barkTex, bumpScale: 1.5 }), blobs = [], tw = mix(0.03, 0.14, up);
  // 줄기: 한쪽으로 기울었다가 해를 향해 되돌아온다
  const la = rr(0, 6.28), ln = Math.min(B.lean, far ? 0.2 : 1) * H, lx = Math.cos(la) * ln, lz = Math.sin(la) * ln, top = H + R * B.y(0.9), w = () => rr(-0.05, 0.05) * H, pts = [V(0, -0.1, 0), V(lx * 0.3 + w(), top * 0.25, lz * 0.3 + w()), V(lx + w(), top * 0.55, lz + w()), V(lx * 0.72 + w(), top * 0.8, lz * 0.72 + w()), V(lx * 0.9, top, lz * 0.9)], wood = [], trunk = tube(pts, tw * 1.25, tw * 0.3, bark); G.add(trunk);
  const at = (y) => trunk.userData.curve.getPoint(clamp(y / top, 0.02, 1)), fav = la + rr(-0.9, 0.9), N = B.n, grown = Math.max(3, Math.ceil(N * mix(0.4, 1, up))), blob = (x, y, z, r, sq) => blobs.push([x, y, z, r, sq * rr(0.86, 1.14), rr(0, 6.28)]);
  blob(lx * 0.9 + rr(-0.05, 0.05), top + R * 0.12, lz * 0.9, R * B.b[1] * 0.92, B.sq);
  for (let i = 0; i < N; i++) {
    const u = ((i * 5) % N + rr(0.25, 0.75)) / N, a = i * 2.4 + rr(-0.5, 0.5), d = R * B.rho(u) * (1 + 0.28 * Math.cos(a - fav)) * rr(0.8, 1.14), y = Math.max(0.34 * H, H + R * (B.y(u) + rr(-0.07, 0.07))), c = at(y), X = c.x + Math.cos(a) * d, Z = c.z + Math.sin(a) * d, br = R * rr(B.b[0], B.b[1]), t = rr(0.5, 0.68), ox = rr(-0.3, 0.3) * R, oz = rr(-0.3, 0.3) * R, r2 = br * rr(0.66, 0.92), skip = i >= grown;
    const y0 = i < B.twin ? 0.02 : clamp(y - d * rr(0.5, 0.85), H * B.f, top * 0.94), q = at(y0), m = V(mix(q.x, X, 0.5) + rr(-0.06, 0.06) * R, mix(q.y, y, i < B.twin ? 0.55 : 0.62) + 0.06 * R, mix(q.z, Z, 0.5) + rr(-0.06, 0.06) * R); if (skip) continue;
    blob(X, y, Z, br, B.sq); if (!far || i % 2) blob(mix(c.x, X, t) + ox, y + R * (kind === "pine" ? 0.1 : rr(-0.02, 0.2)), mix(c.z, Z, t) + oz, r2, B.sq);
    if (B.droop) blob(X + Math.cos(a) * R * 0.13, y - R * B.droop * rr(0.7, 1.2), Z + Math.sin(a) * R * 0.13, br * 0.62, 1.15);
    if (!far) { const e = V(X, y - br * B.sq * 0.25, Z); G.add(tube([q, m, e], tw * (i < B.twin ? 0.72 : 0.46), tw * 0.13, bark)); }
  }
  // 잎 사이로 하늘이 지나치게 비치지 않게 안쪽을 채운다
  const core = std({ color: C(K.cols[0]).multiplyScalar(K.leaf === "petal" ? 0.78 : 0.6), roughness: 1 }); for (const b of blobs) { const m = mesh(new T3.IcosahedronGeometry(b[3] * (far ? 0.42 : 0.6), far ? 0 : 1), core); m.scale.y = b[4]; m.position.set(b[0], b[1], b[2]); G.add(m); }
  const mat = matOf(K.leaf).clone(); mat.onBeforeCompile = matOf(K.leaf).onBeforeCompile; const leaves = mesh(crown(K.leaf, blobs, K.cols, mix(0.26, 0.38, up) * (far ? 2 : 1.08), (far ? 26 : 105) * mix(1.5, 1, up)), mat); G.add(leaves);
  G.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); fuse(G); leaves.customDepthMaterial = new T3.MeshDepthMaterial({ depthPacking: T3.RGBADepthPacking, map: leafOf(K.leaf), alphaTest: 0.42 });
  const P = { g: G, kind, blobs, mat, core, height: 0, R }; for (const b of blobs) P.height = Math.max(P.height, b[1] + b[3] * b[4]); return P;
}
// 열매와 꽃. ripe 0~1
function dress(P, n, ripe) {
  if (P.fruit) { P.g.remove(P.fruit); P.fruit.geometry.dispose(); P.fruit.material.dispose(); P.fruit.dispose(); P.fruit = null; } P.pickT = null; const K = TREE[P.kind]; if (!K.fruit || n <= 0) return; reseed(900 + P.kind.length * 11);
  const bloom = ripe < 0.25, N = bloom ? n * 7 : n, o = new T3.Object3D(), F = K.fruit, im = new T3.InstancedMesh(bloom ? new T3.PlaneGeometry(0.15, 0.15) : new T3.SphereGeometry(F.r, 18, 14), bloom ? new T3.MeshStandardMaterial({ map: blossomTex(), alphaTest: 0.4, side: T3.DoubleSide, color: K.bloom, roughness: 0.9 }) : phys({ color: C(F.g).lerp(C(F.c), ease((ripe - 0.35) / 0.65)), roughness: 0.32, clearcoat: 0.35, envMapIntensity: 0.6 }), N);
  for (let i = 0; i < N; i++) {
    let b, x, y, z, d, a; for (let k = 0; k < 7; k++) { b = P.blobs[Math.floor(rnd() * P.blobs.length)]; a = rr(0, 6.28); y = bloom ? rr(-0.5, 0.95) : rr(-0.65, 0.3); const s = Math.sqrt(1 - y * y); x = Math.cos(a) * s; z = Math.sin(a) * s; d = b[3] * lobe(x, y, z, b[5]) * (bloom ? 1.02 : 1.07); x = b[0] + x * d; y = b[1] + y * d * b[4]; z = b[2] + z * d; if (P.blobs.every((q) => q === b || Math.hypot(q[0] - x, (q[1] - y) / q[4], q[2] - z) > q[3] * 1.02)) break; }
    o.position.set(x, y, z); o.rotation.set(rr(-0.5, 0.5), bloom ? -a + 1.57 : 0, 0); o.scale.setScalar(bloom ? rr(0.7, 1.2) : mix(0.35, 1, clamp((ripe - 0.25) / 0.75, 0, 1)) * rr(0.82, 1.14)); if (!bloom) o.scale.y *= F.s; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  im.castShadow = true; im.frustumCulled = false; P.fruit = im; P.g.add(im);
}
let bloomT = null; const blossomTex = () => bloomT || (bloomT = tex(canvas(64, 64, (g) => { g.translate(32, 32); for (let k = 0; k < 5; k++) { g.save(); g.rotate(k * 1.2566); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(15, 0, 14, 10, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = "#f0c84a"; g.beginPath(); g.arc(0, 0, 6, 0, 7); g.fill(); }), true));

// ---------- 물고기 ----------
const FISH = {
  koi: { base: "#f8f2e8", spots: [["#df4a20", 7, 1]], w: 0.115, h: 0.13, tail: 0.26, big: 0.98 },
  sanke: { base: "#f7f1e6", spots: [["#da4320", 6, 0.9], ["#23252b", 9, 0.42]], w: 0.115, h: 0.13, tail: 0.26, big: 0.98 },
  gold: { base: "#f2b431", spots: [["#ffdc78", 12, 0.5]], w: 0.11, h: 0.125, tail: 0.27, big: 1.02, shine: 0.3 },
  asagi: { base: "#6d8ba6", spots: [["#40607f", 26, 0.3]], belly: "#e07a4a", w: 0.112, h: 0.13, tail: 0.25, big: 0.94 },
  goldfish: { base: "#f46a1c", spots: [["#ffb066", 5, 0.7]], w: 0.16, h: 0.19, tail: 0.42, big: 0.55, fancy: true },
  tancho: { base: "#faf6ee", spots: [], crown: "#d8321f", fin: "#f3ece0", w: 0.115, h: 0.13, tail: 0.26, big: 0.98 },
  platinum: { base: "#eceff0", spots: [["#ffffff", 10, 0.6]], w: 0.113, h: 0.128, tail: 0.27, big: 1.02, shine: 0.45 },
  ink: { base: "#2b3036", spots: [["#15181c", 14, 0.7]], belly: "#8b9298", fin: "#30363d", w: 0.118, h: 0.132, tail: 0.27, big: 1.04, shine: 0.15 },
  butterfly: { base: "#f9f1e2", spots: [["#e8872f", 7, 0.95], ["#2a2c31", 4, 0.3]], fin: "#f7dcc0", w: 0.108, h: 0.125, tail: 0.5, big: 0.9, fancy: true },
  shubunkin: { base: "#e9e3dc", spots: [["#e87336", 7, 0.6], ["#5b7390", 8, 0.45], ["#23252b", 16, 0.16]], fin: "#efe0d6", w: 0.165, h: 0.195, tail: 0.44, big: 0.55, fancy: true },
  moor: { base: "#33302f", spots: [["#1a191b", 9, 0.6]], belly: "#6d5b48", fin: "#2c2a2b", w: 0.17, h: 0.2, tail: 0.46, big: 0.55, fancy: true },
  redmedaka: { base: "#f0823a", spots: [["#f7b071", 5, 0.5]], w: 0.085, h: 0.1, tail: 0.17, big: 0.3 },
  reeves: { turtle: true, shell: ["#5a4a32", "#3a2f20", "#8c7448"], skin: "#4f4a38", line: "#cfc070", tail: 0.2, big: 0.72 },
  slider: { turtle: true, shell: ["#4c5f38", "#2c3a22", "#c2ae4a"], skin: "#4a6137", line: "#e6d257", tail: 0.14, big: 0.66 },
  medaka: { base: "#e8d9a4", spots: [["#a9c3c9", 5, 0.5]], w: 0.085, h: 0.1, tail: 0.17, big: 0.3 },
};
// 거북이: 등딱지를 얹고 네 발을 번갈아 저어 헤엄친다
function makeTurtle(K, n) {
  const G = new T3.Group(), ph = { value: 0 }, amp = { value: 1 }; reseed(700 + K.shell[0].charCodeAt(2) * 7 + (n || 0) * 131); const [a0, b0, c0] = K.shell, TAU = 6.2832;
  const plate = tex(canvas(256, 256, (g) => {
    g.fillStyle = b0; g.fillRect(0, 0, 256, 256); const cell = (x, y, rx, ry, k) => { for (let i = 4; i > 0; i--) { g.fillStyle = i === 4 ? c0 : "#" + C(a0).lerp(C(b0), (4 - i) * 0.24 + rr(0, 0.08)).getHexString(); g.globalAlpha = i === 4 ? 0.55 : 1; g.beginPath(); for (let j = 0; j < k; j++) { const t = (j + 0.5) / k * TAU, r = (i === 4 ? 0.98 : i * 0.3); g[j ? "lineTo" : "moveTo"](x + Math.cos(t) * rx * r, y + Math.sin(t) * ry * r); } g.closePath(); g.fill(); } g.globalAlpha = 1; };
    for (let i = 0; i < 5; i++) cell(44 + i * 42, 128, 25, 32, 6); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) cell(65 + i * 42, 128 + s * 58, 26, 32, 6); for (let i = 0; i < 26; i++) { const t = i / 26 * TAU; cell(128 + Math.cos(t) * 119, 128 + Math.sin(t) * 117, 15, 15, 4); }
  }), true), hide = tex(canvas(128, 64, (g) => { g.fillStyle = K.skin; g.fillRect(0, 0, 128, 64); g.strokeStyle = K.line; g.lineWidth = 2.2; for (let i = 0; i < 7; i++) { g.globalAlpha = rr(0.5, 0.95); g.beginPath(); g.moveTo(0, 5 + i * 9); g.bezierCurveTo(40, 2 + i * 9, 80, 9 + i * 9, 128, 4 + i * 9); g.stroke(); } }), true);
  const top = phys({ map: plate, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3, envMapIntensity: 0.6 }), skin = std({ map: hide, roughness: 0.6, side: T3.DoubleSide }), egg = (x) => 0.3 * (1 + 0.09 * x);
  const dome = mesh(kit.grid(14, 36, (v, u) => { const t = u * TAU, r = Math.sin(v * 1.5708), x = Math.cos(t) * r, z = Math.sin(t) * r; return [x * 0.4 - 0.03, 0.17 * Math.pow(Math.cos(v * 1.5708), 0.8) + 0.008 * Math.cos(z * 19) * (1 - r), z * egg(-x)]; }), top); { const p = dome.geometry.attributes.position, u = dome.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, 0.5 + (p.getX(i) + 0.03) / 0.82, 0.5 + p.getZ(i) / 0.64); } G.add(dome);
  const under = mesh(new T3.SphereGeometry(1, 24, 10), std({ color: C(K.line).lerp(C(K.skin), 0.35), roughness: 0.7 })); under.scale.set(0.37, 0.05, 0.27); under.position.set(-0.03, 0.005, 0); G.add(under);
  const head = new T3.Group(), skull = mesh(new T3.SphereGeometry(1, 20, 14), skin); skull.scale.set(0.095, 0.062, 0.07); skull.position.x = 0.14; const neck = mesh(new T3.CylinderGeometry(0.045, 0.06, 0.16, 14).rotateZ(-1.5708), skin); neck.position.x = 0.05; head.add(skull, neck); const ink = std({ color: "#12140f", roughness: 0.2 }); for (const s of [-1, 1]) { const e = mesh(new T3.SphereGeometry(0.014, 10, 8), ink); e.position.set(0.18, 0.026, s * 0.052); head.add(e); } head.position.set(0.34, 0.035, 0); G.add(head); fuse(head);
  const legs = [[0.22, 0.2, 0.62, 0.24], [0.22, -0.2, -0.62, 0.24], [-0.27, 0.17, 2.35, 0.19], [-0.27, -0.17, -2.35, 0.19]].map(([x, z, a, l]) => { const g = new T3.Group(), m = mesh(kit.grid(9, 8, (t, v) => { const s = (v - 0.5) * 2, w = 0.05 + 0.038 * Math.sin(Math.PI * Math.min(1, t * 0.92)), e = 0.022 * (1 - t * 0.75) * Math.sqrt(Math.max(0, 1 - s * s)); return [t * l, e + (t > 0.9 ? 0.004 * Math.cos(v * 25) : 0), s * w]; }), skin), b = mesh(kit.grid(9, 8, (t, v) => { const s = (v - 0.5) * 2, w = 0.05 + 0.038 * Math.sin(Math.PI * Math.min(1, t * 0.92)); return [t * l, -0.016 * (1 - t * 0.75) * Math.sqrt(Math.max(0, 1 - s * s)), s * w]; }), skin); g.add(m, b); g.position.set(x, 0, z); g.rotation.order = "YXZ"; g.rotation.y = -a; G.add(g); fuse(g); return { g, a, s: Math.sign(z), back: x < 0 }; });
  const tail = mesh(new T3.ConeGeometry(0.022, K.tail, 8).rotateZ(1.5708), skin); tail.position.set(-0.42 - K.tail * 0.35, 0.01, 0); G.add(tail);
  const row = () => { const A = amp.value; legs.forEach((q, i) => { const t = ph.value * 0.8 + (i === 0 || i === 3 ? 0 : Math.PI); q.g.rotation.y = -q.a + q.s * Math.sin(t) * (q.back ? 0.38 : 0.55) * A; q.g.rotation.z = Math.cos(t) * 0.34 * A; }); head.rotation.y = Math.sin(ph.value * 0.23) * 0.3; head.rotation.z = 0.12 + Math.sin(ph.value * 0.17) * 0.1; tail.rotation.y = Math.sin(ph.value * 0.5) * 0.2; }; row();
  return { g: G, ph, amp, K, row };
}
function makeFish(kind, n) {
  if (FISH[kind].turtle) return makeTurtle(FISH[kind], n); const K = FISH[kind], G = new T3.Group(), ph = { value: 0 }, amp = { value: 1 }; reseed(300 + kind.length * 29 + (n || 0) * 173);
  const skin = tex(canvas(256, 128, (g, w, h) => {
    g.fillStyle = K.base; g.fillRect(0, 0, w, h); const k = g.createLinearGradient(0, 0, 0, h); k.addColorStop(0.3, "rgba(255,255,255,0)"); k.addColorStop(0.5, K.belly || "rgba(255,255,255,.55)"); k.addColorStop(0.7, "rgba(255,255,255,0)"); g.fillStyle = k; g.fillRect(0, 0, w, h);
    for (const [c, m, s] of K.spots) { g.fillStyle = c; for (let i = 0; i < m; i++) { const x = rr(14, 225), y = rr(-20, 20); for (const Y of [y, y + h]) { g.beginPath(); for (let j = 0; j <= 12; j++) { const a = j / 12 * 6.283, r = 21 * s * (1 + 0.3 * Math.sin(a * 3 + i) + 0.16 * Math.sin(a * 5 + i * 2)); g[j ? "lineTo" : "moveTo"](x + Math.cos(a) * r * 1.25, Y + Math.sin(a) * r); } g.fill(); } } }
    if (K.crown) { g.fillStyle = K.crown; for (const Y of [0, h]) { g.beginPath(); g.ellipse(40, Y, 17, 15, 0, 0, 7); g.fill(); } }
    g.globalAlpha = 0.16; g.strokeStyle = "#5a3a20"; for (let x = 44; x < 220; x += 9) for (let y = 0; y < h; y += 10) { g.beginPath(); g.arc(x + (y / 10 % 2) * 4.5, y, 5, -1.2, 1.2); g.stroke(); } g.globalAlpha = 1;
    for (const y of [26, h - 26]) { g.fillStyle = "#f4e7b8"; g.beginPath(); g.arc(17, y, 6, 0, 7); g.fill(); g.fillStyle = "#14161a"; g.beginPath(); g.arc(17, y, 4, 0, 7); g.fill(); }
  }), true);
  const bend = (m) => { m.onBeforeCompile = (s) => { s.uniforms.uPh = ph; s.uniforms.uAmp = amp; s.vertexShader = "uniform float uPh, uAmp;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n float bk = clamp(0.5 - position.x, 0.0, 1.5); transformed.z += sin(uPh - bk * 3.6) * uAmp * 0.11 * bk * bk + sin(uPh) * uAmp * 0.012;"); }; return m; };
  const mat = bend(phys({ map: skin, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.25, envMapIntensity: 0.55, metalness: K.shine || 0 })), fin = bend(phys({ color: K.fin ? C(K.fin) : C(K.spots[0][0]).lerp(C(K.base), K.fancy || kind === "gold" ? 0.3 : 0.75), transparent: true, opacity: 0.72, roughness: 0.5, depthWrite: false }));
  const prof = (t) => Math.pow(Math.sin(Math.PI * Math.pow(clamp(t * 0.965 + 0.022, 0, 1), 0.72)), 0.8) * (1 - 0.15 * t) + 0.02;
  G.add(mesh(kit.grid(30, 18, (t, v) => { const a = v * 6.2832, r = prof(t); return [0.5 - t, Math.cos(a) * r * K.h, Math.sin(a) * r * K.w]; }), mat));
  const flap = (x, z, len, wid, a, y, tilt) => { const q = mesh(kit.grid(8, 6, (t, v) => { const s = (v - 0.5) * 2, w = wid * (0.25 + 0.75 * Math.sin(Math.PI * 0.55 * t)) * (1 - 0.25 * t * s * s), X = -t * len * (1 - 0.3 * (1 - s * s) * (tilt ? 1 : 0)), Z = s * w / 2; return [x + X * Math.cos(a) - Z * Math.sin(a), y - t * 0.03, z + X * Math.sin(a) + Z * Math.cos(a)]; }), fin); G.add(q); return q; };
  const T = K.tail; for (const s of K.fancy ? [-0.5, 0.5, -0.16, 0.16] : [-0.34, 0.34]) flap(-0.43, 0, T, T * 0.55, s, K.fancy ? s * 0.06 : 0.01, true);
  for (const s of [-1, 1]) { flap(0.2, s * K.w * 0.8, 0.17, 0.1, -s * 0.95, -0.03); flap(-0.12, s * K.w * 0.66, 0.1, 0.06, -s * 0.7, -0.05); }
  const dors = mesh(kit.grid(10, 4, (t, v) => [0.14 - t * 0.34, K.h * prof(0.36 + t * 0.34) * 0.94 + v * 0.07 * Math.sin(Math.PI * (0.15 + t * 0.8)) * (K.fancy ? 1.6 : 1), 0]), fin); G.add(dors);
  fuse(G); return { g: G, ph, amp, K };
}

// ---------- 마당 ----------
const S = new T3.Scene(), cam = new T3.PerspectiveCamera(30, 1, 0.5, 140), grp = new T3.Group(); S.add(grp); S.environment = kit.env;
const RX = 3.35, RZ = 2.5, PX = 0.7, PZ = 1.0, wob = (a) => 1 + 0.07 * Math.sin(a * 2 + 0.6) + 0.055 * Math.sin(a * 3 + 2), rim = (a, k) => [PX + Math.cos(a) * RX * wob(a) * k, PZ + Math.sin(a) * RZ * wob(a) * k];
const depthAt = (x, z) => { const u = (x - PX) / RX, v = (z - PZ) / RZ, a = Math.atan2(v, u); return Math.hypot(u, v) / wob(a); };
const SPOTS = [[-5.7, -2.2], [6.1, -2.3], [-5.6, 2.3], [6.0, 2.4], [-3.6, 5.5], [3.9, 5.6], [0.35, -4.5], [0.3, -8.6]];
const HOME = [-2.9, -6.6], GLASS = [3.4, -6.5];
const sun = new T3.DirectionalLight("#fff", 3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -11, near: 1, far: 44 }); S.add(sun, sun.target); sun.target.position.set(0, 0, -1);
const hemi = new T3.HemisphereLight("#fff", "#5b7a3c", 1); S.add(hemi); S.fog = new T3.Fog("#fff", 20, 60);
const linU = { value: 0 };   // 창문에 비출 그림을 그릴 때만 1
const heaven = window.SKYLORE.make({ T3, V, U, lin: linU }), sky = heaven.dome; S.add(heaven.group);
// 먼 알프스: 체르마트 리펠베르크에서 둘러본 실제 산세를 한 장에 그려 두른다. 마테호른은 연못 너머 남쪽에 선다
const alpT = new T3.Texture(); alpT.wrapS = T3.RepeatWrapping; alpT.anisotropy = 8; { const im = new Image(); im.onload = () => { alpT.image = im; alpT.needsUpdate = true; kit.r.initTexture(alpT); alps.visible = true; dirty = true; window.GARDEN.wake(); }; im.src = "light/alps.webp"; }
const alpG = new T3.BufferGeometry(), alpU = { map: { value: alpT }, tint: { value: V(1, 1, 1) }, rim: { value: V(0, 0, 0) }, low: { value: V(0, 0, 0) }, gray: { value: 0 }, mist: { value: 0 }, lin: linU, snow: U.snow };
{ const P = [], UV = [], I = [], n = 96, lo = -5, hi = 17, rows = 5, up = 0.92; for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const a = i / n * 6.28319, e = lo + (hi - lo) * j / rows, t = Math.tan(e * up * Math.PI / 180); P.push(-Math.sin(a), t, Math.cos(a)); UV.push(i / n + (264.5 - 3) / 360, j / rows); } for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const k = j * (n + 1) + i; I.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1); } alpG.setAttribute("position", new T3.Float32BufferAttribute(P, 3)); alpG.setAttribute("uv", new T3.Float32BufferAttribute(UV, 2)); alpG.setIndex(I); }
const alps = mesh(alpG, new T3.ShaderMaterial({ side: T3.DoubleSide, transparent: true, depthWrite: false, fog: false, toneMapped: false, uniforms: alpU, vertexShader: "varying vec2 q; void main() { q = uv; gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix) * position * 90.0, 1.0); gl_Position.z = gl_Position.w * 0.99998; }", fragmentShader: "uniform sampler2D map; uniform vec3 tint, rim, low; uniform float gray, mist, snow, lin; varying vec2 q; void main() { vec4 t = texture2D(map, q); vec3 c = t.rgb; float l = dot(c, vec3(0.3, 0.55, 0.15)), hi = smoothstep(0.3, 0.75, q.y); c = mix(c, vec3(0.86, 0.9, 0.96) * (0.55 + 0.6 * l), snow * 0.8 * (1.0 - hi * 0.4)); c = c * tint + rim * smoothstep(0.5, 0.95, l) * hi; c = mix(c, low, 0.05 + 0.2 * (1.0 - smoothstep(0.12, 0.5, q.y))); vec3 g = vec3(dot(low, vec3(0.3, 0.55, 0.15))) * vec3(0.95, 0.99, 1.03); c = mix(c, g, clamp(gray * 0.5 + mist * 0.75, 0.0, 0.96)); gl_FragColor = vec4(mix(c, pow(max(c, 0.0), vec3(2.2)) * 1.1, lin), t.a); }" })); alps.frustumCulled = false; alps.renderOrder = -20; alps.visible = false; S.add(alps);

// 땅: 연못 자리를 뚫은 잔디
const ring = (k, n) => Array.from({ length: n }, (_, i) => rim(i / n * 6.28319, k));
const grassTex = tex(canvas(512, 512, (g, w, h) => { reseed(21); g.fillStyle = "#70993f"; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.globalAlpha = 0.1; g.fillStyle = i % 2 ? "#a3c25e" : "#4f8236"; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(20, 80), rr(20, 70), 0, 0, 7); g.fill(); } g.lineWidth = 1.5; for (let i = 0; i < 9000; i++) { g.globalAlpha = rr(0.15, 0.55); g.strokeStyle = ["#4f8733", "#93bb54", "#68983f", "#b6cf74"][i % 4]; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rr(-3, 3), y - rr(3, 9)); g.stroke(); } g.globalAlpha = 1; }), true); grassTex.repeat.set(0.16, 0.16);
const shape = new T3.Shape(); for (let i = 0; i <= 48; i++) { const a = i / 48 * 6.28319; shape[i ? "lineTo" : "moveTo"](Math.cos(a) * 62, Math.sin(a) * 62); } shape.holes.push(new T3.Path(ring(1.02, 72).map(([x, z]) => new T3.Vector2(x, -z)).reverse()));
const lawn = std({ map: grassTex, roughness: 1, envMapIntensity: 0.15 }); lawn.onBeforeCompile = (s) => {
  s.vertexShader = "varying vec2 vG;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vG = position.xz;");
  s.fragmentShader = "varying vec2 vG;\n" + s.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n float gq = sin(vG.x * 0.43 + 1.9 * sin(vG.y * 0.31)) * sin(vG.y * 0.52 + 1.3 + 1.6 * sin(vG.x * 0.27)) * 0.6 + 0.4 * sin(vG.x * 1.3 + 2.0 * sin(vG.y * 0.9)) * sin(vG.y * 1.1 + vG.x * 0.4); diffuseColor.rgb *= mix(vec3(0.80, 0.90, 0.80), vec3(1.14, 1.07, 0.96), smoothstep(-0.8, 0.8, gq));");
};
const ground = mesh(new T3.ShapeGeometry(shape).rotateX(-Math.PI / 2), lawn); ground.receiveShadow = true; grp.add(ground);
// 연못 바닥과 물
const NF = 12, fshade = Array.from({ length: NF }, () => new T3.Vector4(0, 0, 0, 0)), shadeMap = { value: null }, castAt = { value: new T3.Matrix4() }, hasCast = { value: 0 };
const CAST = "uniform sampler2D shadeMap; uniform mat4 castAt; uniform float hasCast; float lightAt(vec3 w) { if (hasCast < 0.5) return 1.0; vec4 q = castAt * vec4(w, 1.0); q.xyz /= q.w; float s = 0.0; for (int i = 0; i < 8; i++) { float f = float(i), r = sqrt((f + 0.5) / 8.0) * 0.0035, a = f * 2.39996; float d = dot(texture2D(shadeMap, q.xy + vec2(cos(a), sin(a)) * r), vec4(255.0 / 256.0 / vec3(16777216.0, 65536.0, 256.0), 255.0 / 256.0)); s += step(q.z - 0.003, d); } return s / 8.0; } ";
const bot = { fs: { value: fshade }, shadeMap, castAt, hasCast, now: U.now, lit: { value: V(1, 1, 1) } }, bottom = mesh(kit.grid(72, 14, (u, v) => { const k = 1.04 * (1 - Math.pow(v, 1.5)), [x, z] = rim(-u * 6.28319, k); return [x, mix(-0.62, 0.02, Math.pow(clamp((k - 0.8) / 0.24, 0, 1), 1.6)) + 0.04 * (k - 0.8), z]; }), new T3.ShaderMaterial({ side: T3.DoubleSide, uniforms: bot, toneMapped: false, vertexShader: "varying vec3 w; void main() { w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }", fragmentShader: CAST + "uniform vec4 fs[12]; uniform float now; uniform vec3 lit; varying vec3 w; vec2 h2(vec2 p) { return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5); } void main() { vec2 p = w.xz * 3.4, g = floor(p), f = fract(p); float m = 9.0, id = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(float(x), float(y)), r = o + h2(g + o) * 0.85 - f; float d = dot(r, r); if (d < m) { m = d; id = h2(g + o).x; } } vec3 c = mix(vec3(0.20, 0.34, 0.31), vec3(0.42, 0.50, 0.42), id) * (1.05 - m * 0.95); c = mix(c, vec3(0.50, 0.47, 0.37) * (1.0 - m * 0.5), smoothstep(-0.42, 0.0, w.y) * 0.75); float k = 0.0; vec2 q = w.xz * 1.5; for (int i = 0; i < 3; i++) { float t = now * 0.28 + float(i) * 2.1; q += vec2(sin(q.y * 1.7 + t), cos(q.x * 1.6 - t)) * 0.55; k += pow(1.0 - abs(sin(q.x + q.y)), 7.0); } float sh = 1.0; for (int i = 0; i < 12; i++) { vec4 f = fs[i]; if (f.w < 0.01) continue; vec2 d = w.xz - f.xy; float cs = cos(f.z), sn = sin(f.z); vec2 e = vec2(d.x * cs - d.y * sn, d.x * sn + d.y * cs) / (f.w * vec2(0.62, 0.17)); sh *= 1.0 - 0.5 * exp(-dot(e, e) * 1.3); } float v = lightAt(vec3(w.x, -0.05, w.z)); gl_FragColor = vec4((c * mix(0.62, 1.0, v) + vec3(0.30, 0.36, 0.26) * k * 0.42 * v) * sh * lit, 1.0); }" })); grp.add(bottom);
const RN = 14, rings = Array.from({ length: RN }, () => new T3.Vector4(0, 0, -99, 0)); let ringAt = 0; const ripple = (x, z, a) => { rings[ringAt++ % RN].set(x, z, U.now.value, a); };
const wat = { now: U.now, rings: { value: rings }, sky: { value: V(1, 1, 1) }, hue: { value: V(0, 0, 0) }, sunD: { value: V(0, 1, 0) }, sunC: { value: V(1, 1, 1) }, rain: { value: 0 }, chop: { value: 1 }, calm: { value: 1 } };
const surf = mesh(new T3.ShapeGeometry((() => { const s = new T3.Shape(); ring(1.01, 72).forEach(([x, z], i) => s[i ? "lineTo" : "moveTo"](x, -z)); return s; })()).rotateX(-Math.PI / 2), new T3.ShaderMaterial({ uniforms: wat, transparent: true, depthWrite: false, toneMapped: false, vertexShader: "varying vec3 w; void main() { w = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0); }", fragmentShader: `uniform float now, rain, calm, chop; uniform vec4 rings[${RN}]; uniform vec3 sky, hue, sunD, sunC; varying vec3 w;
float h(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }
void main() {
  vec2 p = w.xz, s = vec2(0.0); float t = now * mix(0.15, 0.55, calm);
  s += vec2(cos(p.x * 2.3 + p.y * 1.1 + t * 0.9), cos(p.y * 2.7 - p.x * 0.8 + t * 0.7)) * 0.032 + vec2(cos(p.x * 5.1 - p.y * 3.2 - t * 1.3), cos(p.y * 6.3 + p.x * 2.4 + t * 1.5)) * 0.02 + vec2(cos(p.x * 11.0 + p.y * 7.0 + t * 2.1), cos(p.y * 13.0 - p.x * 6.0 - t * 1.9)) * 0.011; s *= chop;
  float edge = 0.0;
  for (int i = 0; i < ${RN}; i++) { vec4 r = rings[i]; float a = now - r.z; if (a > 0.0 && a < 6.0) { vec2 d = p - r.xy; float l = length(d) + 0.001, k = l - a * 0.42, e = exp(-k * k * 42.0) * exp(-a * 0.7) * r.w; s += d / l * sin(k * 26.0) * e * 0.5; edge += e; } }
  if (rain > 0.01) for (int j = 0; j < 2; j++) { vec2 g = p * (2.6 + float(j)), c = floor(g); float ph = h(c + float(j) * 7.0), a = fract(now * 0.9 + ph); vec2 d = fract(g) - 0.5 - (vec2(h(c + 3.0), h(c + 9.0)) - 0.5) * 0.5; float l = length(d) + 0.001, k = l - a * 0.45; s += d / l * sin(k * 60.0) * exp(-k * k * 300.0) * (1.0 - a) * 0.5 * rain; }
  vec3 n = normalize(vec3(-s.x, 1.0, -s.y)), v = normalize(cameraPosition - w), r = reflect(-v, n);
  float f = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 4.0), g = pow(max(dot(r, sunD), 0.0), 260.0) + 0.12 * pow(max(dot(r, sunD), 0.0), 24.0);
  vec3 c = mix(hue, sky, clamp(f * 1.15 + (s.x + s.y) * 0.8, 0.0, 1.0)) + sunC * g + vec3(edge * 0.1);
  gl_FragColor = vec4(c, clamp(0.24 + f * 0.75 + g + edge * 0.12, 0.0, 0.96));
}` })); surf.position.y = -0.09; surf.renderOrder = 5; grp.add(surf);

const inst = (geo, mat, list, shadow, into) => { const m = new T3.InstancedMesh(geo, mat, list.length), o = new T3.Object3D(), c = new T3.Color(); list.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[6] || 0, q[4] || 0, q[7] || 0, "YXZ"); const s = q[3]; Array.isArray(s) ? o.scale.set(s[0], s[1], s[2]) : o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (q[5]) m.setColorAt(i, c.set(q[5])); }); m.castShadow = !!shadow; m.receiveShadow = true; if (list.length) { m.computeBoundingSphere(); m.boundingSphere.radius += 0.4; } else m.frustumCulled = false; (into || grp).add(m); return m; };
const onDeck = (x, z) => x > -3.6 && x < -1.55 && z > 0.25 && z < 2.25;
reseed(33); const stoneM = std({ color: "#fff", bumpMap: soilBump, bumpScale: 0.8, roughness: 0.92 }), greys = ["#a8a69a", "#8f8e85", "#bdb9ab", "#9b978a"];
// 크고 작은 돌을 섞어 두른다
const boulders = []; { const L = [[], [], []]; let a = 0, i = 0; while (a < 6.2) { const big = rnd() < 0.16, k = big ? rr(1.5, 2.1) : rr(0.55, 1.25), [x, z] = rim(a, rr(1.01, 1.07) + (big ? 0.03 : 0)); if (!onDeck(x, z)) { if (big) boulders.push([x, z, 0.2 * k]); } if (!onDeck(x, z)) L[i % 3].push([x, big ? 0.03 : 0.01, z, [k * rr(0.9, 1.25), k * rr(0.55, 0.85), k * rr(0.8, 1.1)], rnd() * 6, greys[Math.floor(rnd() * 4)]]); if (rnd() < 0.3) { const [u, v] = rim(a + rr(-0.05, 0.05), rr(1.13, 1.2)); if (!onDeck(u, v)) L[(i + 1) % 3].push([u, -0.01, v, rr(0.3, 0.6), rnd() * 6, greys[Math.floor(rnd() * 4)]]); } a += 0.062 * k + 0.045; i++; } L.forEach((q, k) => inst(rock(k * 2.1 + 1, 0.22), stoneM, q, true)); }
// 디딤돌: 집에서 연못, 온실까지
const walk = [], steps = (pts, n) => { const c = new T3.CatmullRomCurve3(pts.map((p) => V(p[0], 0, p[1]))); for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); walk.push([p.x + rr(-0.13, 0.13), 0.005, p.z + rr(-0.13, 0.13), [rr(0.85, 1.15), 1, rr(0.7, 0.95)], rnd() * 6, greys[i % 4]]); } };
steps([[HOME[0] + 0.12, HOME[1] + 2.45], [-2.85, -3.0], [-3.7, -1.2], [-3.95, 0.9]], 8); steps([[-2.1, -2.9], [-0.4, -2.55], [1.9, -2.9], [GLASS[0], GLASS[1] + 2.1]], 8); steps([[-3.95, 1.6], [-3.3, 3.4], [-1.6, 4.7], [0.9, 5.2]], 8);
const slabs = []; for (let k = 0; k < 3; k++) { const q = new T3.Shape(); for (let i = 0; i <= 26; i++) { const a = i / 26 * 6.28319, d = 0.32 * (1 + 0.13 * Math.sin(a * 2 + k * 2) + 0.1 * Math.sin(a * 3 + k * 4) + 0.05 * Math.sin(a * 5 + k)); q[i ? "lineTo" : "moveTo"](Math.cos(a) * d, Math.sin(a) * d); } inst(new T3.ExtrudeGeometry(q, { depth: 0.03, bevelSize: 0.03, bevelThickness: 0.025, bevelSegments: 2 }).rotateX(-Math.PI / 2), stoneM, walk.filter((_, i) => i % 3 === k).map((p) => { const s = [p[3][0] * rr(0.72, 1.2), 1, p[3][2] * rr(0.85, 1.25)]; slabs.push([p[0], p[2], s[0], s[2], p[4], k]); return [p[0], 0.0, p[2], s, p[4], p[5]]; })); }
// 발밑 높이: 마루, 디딤돌(가장자리는 비스듬히), 잔디
const groundAt = (x, z) => { if (x > -3.4 && x < -1.7 && z > 0.45 && z < 2.07) return 0.2; for (const [u, v, a, b, r, k] of slabs) { const dx = x - u, dz = z - v; if (dx * dx + dz * dz > 0.5) continue; const c = Math.cos(r), s = Math.sin(r), X = (dx * c - dz * s) / a, Z = (dx * s + dz * c) / b, t = Math.atan2(-Z, X), d = 0.35 * (1 + 0.13 * Math.sin(t * 2 + k * 2) + 0.1 * Math.sin(t * 3 + k * 4) + 0.05 * Math.sin(t * 5 + k)) - Math.hypot(X, Z); if (d > 0) return 0.055 * Math.min(1, d / 0.035); } return 0; };
// 풀, 꽃, 덤불
const clear = (x, z, r) => depthAt(x, z) > 1.12 && SPOTS.every((p) => Math.hypot(p[0] - x, p[1] - z) > r) && (Math.abs(x - HOME[0]) > 2.3 || Math.abs(z - HOME[1] - 0.3) > 2) && (Math.abs(x - GLASS[0]) > 2.05 || Math.abs(z - GLASS[1] - 0.2) > 1.75) && walk.every((p) => Math.hypot(p[0] - x, p[2] - z) > 0.42);
// 잎을 한 장씩 휘어 만든다. 아래는 그늘지고 끝은 밝다
const sprig = (job) => {
  const P = [], N = [], K = [], I = [], api = {
    // 뿌리에서 한쪽으로 휘어 오르는 잎
    leaf(x, z, a, h, lean, w, o) { o = o || {}; const n = o.seg || 3, c0 = C(o.low || "#8a8a80"), c1 = C(o.high || "#ffffff"), ca = Math.cos(a), sa = Math.sin(a), b = P.length / 3, y0 = o.y || 0, c = new T3.Color(); for (let i = 0; i <= n; i++) { const t = i / n, d = lean * Math.pow(t, 1.8), y = y0 + h * (t - (o.droop || 0) * t * t), half = w * (i === n ? 0 : o.belly ? Math.sin(Math.PI * (0.16 + 0.84 * t)) : Math.pow(1 - t, 0.55)) / 2, tw = (o.twist || 0) * t, sx = -Math.sin(a + tw), sz = Math.cos(a + tw); c.copy(c0).lerp(c1, Math.pow(t, 0.7)); for (const s of i === n ? [0] : [-1, 1]) { P.push(x + ca * d + sx * half * s, y, z + sa * d + sz * half * s); const nx = -ca * 0.5 + sx * s * 0.35, nz = -sa * 0.5 + sz * s * 0.35, l = Math.hypot(nx, 0.85, nz); N.push(nx / l, 0.85 / l, nz / l); K.push(c.r, c.g, c.b); } if (i) { const q = b + (i - 1) * 2; I.push(q, q + 1, q + 2); if (i < n) I.push(q + 1, q + 3, q + 2); } } },
    // 가운데에서 옆으로 펼친 꽃잎. up은 오므린 정도
    petal(a, len, w, up, o) { o = o || {}; const c0 = C(o.low || "#d8d0c4"), c1 = C(o.high || "#ffffff"), ca = Math.cos(a), sa = Math.sin(a), b = P.length / 3, y0 = o.y || 0, r0 = o.r || 0.008, S = o.small ? [[0, 0.3], [0.6, 1], [1, 0.45]] : [[0, 0.3], [0.5, 1], [0.86, 0.8], [1, o.notch ? 0.5 : 0.25]], c = new T3.Color(); S.forEach(([t, k], i) => { const th = up + (o.curl || 0) * t, d = r0 + len * t * Math.cos(th), y = y0 + len * t * Math.sin(th); c.copy(c0).lerp(c1, Math.min(1, t * 1.6)); for (const s of [-1, 1]) { const q = w * k / 2 * s; P.push(ca * d - sa * q, y + Math.abs(s) * (o.cup || 0.1) * w * k, sa * d + ca * q); const nx = -ca * Math.sin(th) * 0.8 + -sa * -s * 0.25, nz = -sa * Math.sin(th) * 0.8 + ca * -s * 0.25, ny = Math.max(0.3, Math.cos(th)), l = Math.hypot(nx, ny, nz); N.push(nx / l, ny / l, nz / l); K.push(c.r, c.g, c.b); } if (i) { const q = b + (i - 1) * 2; I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }); },
    // 둥근 줄기, 이삭: [높이, 반지름, x, z]들을 잇는다
    rod(L, col, n) { n = n || 4; const b = P.length / 3, c = C(col); for (const [y, r, x, z] of L) for (let i = 0; i < n; i++) { const a = i / n * 6.2832, u = Math.cos(a), v = Math.sin(a); P.push((x || 0) + u * r, y, (z || 0) + v * r); N.push(u * 0.9, 0.43, v * 0.9); K.push(c.r, c.g, c.b); } for (let k = 1; k < L.length; k++) for (let i = 0; i < n; i++) { const q = b + (k - 1) * n, u = (i + 1) % n; I.push(q + i, q + n + i, q + u, q + u, q + n + i, q + n + u); } },
  }; job(api); const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T3.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T3.Float32BufferAttribute(K, 3)); g.setIndex(I); return g;
};
const tuftOf = (seed, n, seg, wide) => { reseed(seed); return sprig((q) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + rr(-0.5, 0.5), d = rr(0.005, 0.045), h = rr(0.13, 0.31) * (i % 4 ? 1 : 1.12); q.leaf(Math.cos(a) * d, Math.sin(a) * d, a + rr(-0.4, 0.4), h, rr(0.03, 0.15), wide * rr(0.8, 1.25), { seg, droop: rr(0, 0.22), twist: rr(-0.7, 0.7), low: "#7c8270", high: i % 5 ? "#ffffff" : "#fff3cf" }); } }); };
const turf = [tuftOf(811, 8, 3, 0.019), tuftOf(812, 10, 3, 0.016)], cross = tuftOf(813, 7, 2, 0.022);
reseed(61); const tufts = []; while (tufts.length < 800) { const a = rnd() * 6.283, d = 2.5 + Math.pow(rnd(), 0.7) * 13, X = Math.cos(a) * d, Z = Math.sin(a) * d, n = 2 + Math.floor(rnd() * rnd() * 11), k = rr(0.45, 1.15), c = ["#86b14c", "#9cc35a", "#b3cf72", "#7ba548"][Math.floor(rnd() * 4)]; for (let i = 0; i < n; i++) { const x = X + rr(-0.4, 0.4), z = Z + rr(-0.3, 0.3); if (clear(x, z, 0.55)) tufts.push([x, 0, z, [k * rr(0.7, 1.2), k * rr(0.6, 1.4), k * rr(0.7, 1.2)], rnd() * 6, c]); } }
// 연못가와 바위 곁의 키 큰 풀
const reeds = [], tails = []; for (const [a, n] of [[0.35, 9], [1.9, 7], [5.35, 11], [4.2, 6]]) for (let i = 0; i < n; i++) { const [x, z] = rim(a + rr(-0.13, 0.13), rr(1.12, 1.24)), k = rr(0.7, 1.25); reeds.push([x, 0, z, [k, k * rr(0.85, 1.15), k], rnd() * 6, ["#7fa04a", "#98ac58", "#86aa50"][i % 3], rr(-0.06, 0.06)]); if (i % 3 === 0) tails.push([x, 0, z, k * rr(0.95, 1.15), rnd() * 6, "#ffffff", rr(-0.05, 0.05)]); }
const tuftM = std({ color: "#fff", vertexColors: true, side: T3.DoubleSide, roughness: 1, envMapIntensity: 0.1 }); tuftM.onBeforeCompile = (s) => { s.uniforms.uNow = U.air; s.uniforms.uWind = U.wind; s.vertexShader = "uniform float uNow, uWind;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed.x += (sin(uNow * 1.7 + instanceMatrix[3].x * 1.3 + instanceMatrix[3].z * 0.9) + 0.5) * 0.035 * uWind * position.y * 3.3;\n#endif"); s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); }; yields(tuftM); tuftM.userData.dust = 0.55; // 가는 잎에는 눈이 살짝만 얹힌다
turf.forEach((g, k) => inst(g, tuftM, tufts.filter((_, i) => i % 2 === k)));
// 물가의 갈대 잎과 부들 이삭
reseed(821); inst(sprig((q) => { for (let i = 0; i < 12; i++) { const a = i * 2.4 + rr(-0.4, 0.4), d = rr(0.01, 0.07); q.leaf(Math.cos(a) * d, Math.sin(a) * d, a, rr(0.42, 0.86), rr(0.08, 0.34), rr(0.016, 0.026), { seg: 5, droop: rr(0, 0.25), twist: rr(-0.9, 0.9), low: "#737a5c", high: "#fffbe0" }); } }), tuftM, reeds, true);
inst(sprig((q) => { for (const [x, z, h] of [[0.03, 0.01, 0.92], [-0.05, 0.03, 0.74]]) { q.rod([[0, 0.006, x * 0.4, z * 0.4], [h * 0.5, 0.005, x * 0.8, z], [h, 0.003, x * 1.5, z * 1.3]], "#8a9a55"); const X = x * 1.25, Z = z * 1.15, y = h * 0.74; q.rod([[y, 0.004, X, Z], [y + 0.012, 0.016, X, Z], [y + 0.11, 0.017, X * 1.05, Z], [y + 0.125, 0.004, X * 1.07, Z]], "#6d4527", 8); } }), tuftM, tails, true);
const beds = [[-6.6, 0.4, 0.9], [-1.6, -5.4, 0.8], [1.6, -5.6, 0.8], [6.9, 0.3, 0.9], [-5.4, 4.6, 0.8], [1.2, 7.4, 1.1], [6.5, 4.6, 0.7], [-1.4, 7.0, 0.8], [-6.3, -4.2, 0.9], [6.9, -4.4, 0.8]], blooms = [], stems = [], spikes = [];
beds.forEach(([x, z, r], k) => { const dir = rnd() * 3.14, n = Math.round(rr(20, 50)), tall = k % 3 === 1; for (let i = 0; i < n; i++) { const u = rr(-1, 1) * rr(0.3, 1) * r * 1.5, v = rr(-0.45, 0.45) * r + 0.3 * Math.sin(u * 2.4 + k), h = tall ? rr(0.3, 0.62) : rr(0.1, 0.34), X = x + Math.cos(dir) * u - Math.sin(dir) * v, Z = z + Math.sin(dir) * u + Math.cos(dir) * v; if (!clear(X, Z, 0.5)) continue; stems.push([X, 0, Z, [1, h / 0.3, 1], rnd() * 6, ["#6f9c45", "#5f8f3a", "#7ba650"][i % 3]]); if (tall && i % 4) spikes.push([X, h, Z, [1, rr(0.7, 1.3), 1], rnd() * 6, [["#8c7ad0", "#a594e0"], ["#c987b8", "#e0a9cf"]][k % 2][i % 2], rr(-0.06, 0.06)]); else blooms.push([X, h, Z, rr(0.6, 1.4), rnd() * 6, [["#ffffff", "#ffe9a8"], ["#f7a8c0", "#fff0f4"], ["#b79be8", "#e6dbff"], ["#ffcf4d", "#fff3c4"], ["#ff9466", "#ffe0cf"]][(k + (i % 7 === 0 ? 1 : 0)) % 5][i % 2], 0.38 + rr(-0.35, 0.35), rr(-0.2, 0.2), (k * 2 + (i % 9 === 0 ? 1 : 0)) % 3]); } });
blooms.forEach((q) => nectar.push([q[0], q[1] + 0.02, q[2]])); spikes.forEach((q) => nectar.push([q[0], q[1] + 0.1 * q[3][1], q[2]]));
// 잎과 꽃잎은 뒷면도 앞면처럼 밝힌다
const thin = (m) => { m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", "float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;"); }; return m; };
const bloomM = yields(thin(std({ color: "#fff", vertexColors: true, side: T3.DoubleSide, roughness: 0.75, envMapIntensity: 0.3 }))), stemM = yields(thin(std({ color: "#fff", vertexColors: true, side: T3.DoubleSide, roughness: 0.9, envMapIntensity: 0.2 })));
bloomM.userData.dust = stemM.userData.dust = 0.45;
// 작은 꽃이 돌려 가며 붙는 이삭꽃
reseed(831); inst(sprig((q) => { q.rod([[-0.1, 0.006], [0.15, 0.002]], "#7f9a62"); for (let i = 0; i < 24; i++) { const t = i / 23, a = i * 2.4, k = mix(1, 0.4, t); q.petal(a + rr(-0.2, 0.2), 0.04 * k, 0.036 * k, rr(0.25, 0.75), { y: -0.09 + t * 0.235, r: 0.004, low: "#a79cc0", cup: 0.25, small: 1 }); } }), bloomM, spikes);
// 데이지, 코스모스, 양귀비
[sprig((q) => { for (let i = 0; i < 13; i++) q.petal(i / 13 * 6.2832 + rr(-0.05, 0.05), rr(0.062, 0.072), 0.024, rr(0.08, 0.2), { r: 0.014, curl: -0.25, low: "#e6dfd0", cup: 0.12, small: 1 }); }),
 sprig((q) => { for (let i = 0; i < 8; i++) q.petal(i / 8 * 6.2832 + rr(-0.04, 0.04), rr(0.068, 0.078), 0.05, rr(0.12, 0.26), { r: 0.008, curl: -0.2, low: "#d9b7c4", cup: 0.1, notch: 1 }); }),
 sprig((q) => { for (let i = 0; i < 6; i++) q.petal(i / 6 * 6.2832, i % 2 ? 0.07 : 0.064, 0.072, i % 2 ? 0.75 : 0.95, { r: 0.006, curl: 0.35, low: "#c9a98f", cup: 0.18, notch: 1 }); })].forEach((g, k) => { const L = blooms.filter((q) => q[8] === k); inst(g, bloomM, L); inst(new T3.SphereGeometry([0.018, 0.012, 0.012][k], 7, 4).scale(1, 0.6, 1).translate(0, [0.006, 0.006, 0.014][k], 0), yields(std({ color: "#fff", roughness: 0.95, envMapIntensity: 0.2 })), L.map((q) => [...q.slice(0, 5), ["#e3a72c", "#e8b93c", "#4c4a2a"][k], q[6], q[7]])); });
reseed(841); inst(sprig((q) => { q.rod([[0, 0.0062], [0.1, 0.0055, 0.008], [0.2, 0.005, 0.008], [0.3, 0.004]], "#ffffff"); q.leaf(0, 0, 0.6, 0.15, 0.1, 0.028, { y: 0.02, seg: 4, belly: 1, droop: 0.35, low: "#b9c2a8" }); q.leaf(0, 0, 3.5, 0.13, 0.085, 0.024, { y: 0.07, seg: 4, belly: 1, droop: 0.35, low: "#b9c2a8" }); q.leaf(0, 0, 5.1, 0.1, 0.09, 0.02, { y: 0.01, seg: 3, belly: 1, droop: 0.4, low: "#b9c2a8" }); }), stemM, stems);
const bushOf = (k, leaf, cols, size, tall, n) => { reseed(71 + k * 17); const L = []; for (let i = 0; i < n; i++) { const a = i * 2.4 + rr(-0.6, 0.6), d = i ? rr(0.22, 0.52) : 0, b = rr(0.2, 0.36) * (i ? 1 : 1.25); L.push([Math.cos(a) * d * 1.25, b * 0.62 + (i ? rr(0, 0.12) : 0.14) * tall, Math.sin(a) * d, b, rr(0.75, 1) * tall, rr(0, 6)]); } return [crown(leaf, L, cols, size * 1.25, 72), matOf(leaf)]; };
const shrubs = [bushOf(0, "oval", ["#3c7430", "#84b052"], 0.3, 1, 6), bushOf(1, "fan", ["#4f7d3a", "#a8c56a"], 0.28, 1.35, 5), bushOf(2, "petal", ["#6c83c9", "#c9cff5"], 0.26, 0.9, 7), bushOf(3, "petal", ["#c77f9f", "#f8dbe4"], 0.25, 0.85, 5), bushOf(4, "oval", ["#58702f", "#b3b765"], 0.24, 0.8, 7)];
const solid = [[5.1, -0.55, 0.5], [5.65, -0.15, 0.22], [-7.3, 0.9, 0.5], [-2.9, 7.5, 0.34], [-3.5, 7.9, 0.2]]; { const L = shrubs.map(() => []); reseed(77); for (const [x, z, k, s] of [[-6.0, -6.7, 0, 1.25], [-5.75, -5.2, 2, 0.85], [-0.35, -7.0, 1, 0.9], [1.15, -7.1, 0, 0.9], [6.3, -6.9, 1, 1.35], [6.0, -5.3, 3, 0.8], [-7.9, -1.9, 4, 1.15], [-7.3, -1.1, 2, 0.95], [8.1, -3.1, 0, 1.3], [7.5, -2.2, 4, 0.8], [-8.0, 4.0, 1, 1.15], [-7.2, 4.9, 3, 0.85], [8.3, 3.8, 2, 1.05], [7.9, 4.9, 0, 0.95], [-1.3, 8.9, 4, 1.05], [-0.3, 9.3, 0, 0.85], [6.7, 7.9, 3, 0.95], [-6.4, 7.7, 0, 1.2], [-5.6, 8.5, 4, 0.8]]) solid.push([x, z, s * 0.42]) && L[k].push([x, -0.02, z, [s * rr(0.85, 1.25), s * rr(0.8, 1.2), s * rr(0.85, 1.2)], rnd() * 6]); L.forEach((q, k) => inst(shrubs[k][0], shrubs[k][1], q, true)); for (const k of [2, 3]) nectar.push(...window.flowerTops(shrubs[k][0], L[k], 9)); }
inst(rock(4.4, 0.5), stoneM, [[5.1, 0, -0.55, [1.15, 0.8, 0.9], 0.4, "#a29f92"], [5.65, -0.02, -0.15, [0.6, 0.45, 0.55], 2, "#b4b0a3"], [-7.3, 0, 0.9, [1.2, 0.7, 0.85], 1.1, "#98958a"], [-2.9, 0, 7.5, [0.8, 0.5, 0.7], 2.6, "#aba79a"], [-3.5, 0, 7.9, [0.45, 0.35, 0.5], 0.6, "#9b978a"]], true);
// 연잎과 연꽃
const padT = tex(canvas(128, 128, (g) => { const k = g.createRadialGradient(64, 64, 0, 64, 64, 64); k.addColorStop(0, "#f4ffd8"); k.addColorStop(0.2, "#cfe6b0"); k.addColorStop(0.85, "#a9c890"); k.addColorStop(1, "#7d9a62"); g.fillStyle = k; g.fillRect(0, 0, 128, 128); g.strokeStyle = "#eaf7cf"; g.lineWidth = 1.6; for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); g.stroke(); } }), true); padT.repeat.set(1.85, 1.85); padT.offset.set(0.5, 0.5);
reseed(52); const pads = [[2.9, 0.1], [3.15, 0.55], [2.6, 0.5], [-1.2, 2.3], [-0.8, 2.65], [1.7, -0.75], [3.0, 2.0]].map(([x, z]) => [x, -0.07, z, rr(0.75, 1.25), rnd() * 6, rnd() > 0.5 ? "#4d8c45" : "#6aa352"]), padShape = new T3.Shape(); padShape.moveTo(0, 0); padShape.absarc(0, 0, 0.27, 0.22, 6.06); const padM = inst(new T3.ShapeGeometry(padShape, 20).rotateX(-Math.PI / 2), std({ side: T3.DoubleSide, roughness: 0.5, map: padT }), pads, true); padM.renderOrder = 6;
for (const [x, z, c] of [[2.9, 0.12, "#f6a6c1"], [-1.15, 2.35, "#fff3f6"]]) { const q = new T3.Group(), m = phys({ color: c, roughness: 0.6, side: T3.DoubleSide, envMapIntensity: 0.4 }), pet = kit.blade(0.2, 0.1, { droop: -0.5, fold: 0.3, wave: 0 }); for (let i = 0; i < 16; i++) { const o = mesh(pet, m); o.rotation.order = "YZX"; o.rotation.set(0, i * 2.4, 0.15 + i * 0.055); o.scale.setScalar(1 - i * 0.02); q.add(o); } const y = mesh(new T3.SphereGeometry(0.03, 10, 8), std({ color: "#f3c33c" })); y.position.y = 0.05; q.add(y); q.position.set(x, -0.06, z); q.renderOrder = 7; grp.add(q); }
// 나무 마루, 긴 의자, 석등
const plank = std({ map: woodTex, color: "#d8b48c", roughness: 0.75 }), box = (w, h, d, x, y, z, m, p) => { const b = mesh(new T3.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = b.receiveShadow = true; (p || grp).add(b); return b; };
for (let i = 0; i < 7; i++) box(1.7, 0.06, 0.21, -2.55, 0.17, 0.55 + i * 0.235, plank); for (const [x, z] of [[-3.25, 0.5], [-3.25, 2.0], [-1.85, 0.5], [-1.85, 2.0]]) box(0.1, x < -3 ? 0.24 : 0.8, 0.1, x, x < -3 ? 0.04 : -0.25, z, plank);
const seat = new T3.Group(); seat.position.set(0.1, 0, 6.2); seat.rotation.y = 3.3; for (const z of [-0.13, 0.02, 0.17]) box(1.5, 0.05, 0.13, 0, 0.42, z, plank, seat); for (const y of [0.62, 0.78]) box(1.5, 0.1, 0.04, 0, y, -0.24, plank, seat); for (const x of [-0.62, 0.62]) { box(0.07, 0.42, 0.42, x, 0.21, 0, plank, seat); box(0.07, 0.5, 0.05, x, 0.62, -0.24, plank, seat); } grp.add(seat);
const glowM = new T3.MeshBasicMaterial({ color: "#ffd48a", toneMapped: false }), lampM = new T3.MeshStandardMaterial({ color: "#fff6e2", emissive: "#ffb95a", emissiveIntensity: 0, roughness: 0.6 }), granite = std({ color: "#b3b0a6", bumpMap: soilBump, bumpScale: 1 }), lantern = new T3.Group(); lantern.position.set(4.35, 0, 0.5); box(0.5, 0.12, 0.5, 0, 0.06, 0, granite, lantern); const post = mesh(new T3.CylinderGeometry(0.09, 0.12, 0.6, 8), granite); post.position.y = 0.42; lantern.add(post); box(0.42, 0.08, 0.42, 0, 0.75, 0, granite, lantern); box(0.25, 0.26, 0.25, 0, 0.92, 0, lampM, lantern); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(0.05, 0.28, 0.05, x * 0.14, 0.92, z * 0.14, granite, lantern); const cap = mesh(new T3.ConeGeometry(0.42, 0.24, 4), granite); cap.rotation.y = 0.785; cap.position.y = 1.18; lantern.add(cap); lantern.traverse((o) => { o.castShadow = o.receiveShadow = true; }); grp.add(lantern);
// 집: 눌러서 내 방으로
const pick = [], spotOf = (o, what) => { o.userData.what = what; pick.push(o); return o; }, ghostM = new T3.MeshBasicMaterial({ visible: false }), ghost = (geo, x, y, z, what) => { const m = mesh(geo, ghostM); m.position.set(x, y, z); S.add(m); return spotOf(m, what); };
const homes = window.makeHomes(kit, { crown, matOf, inst, std, box, stoneM, plank, fuse }), { home, gh } = homes; home.position.set(HOME[0], 0, HOME[1]); grp.add(home); ghost(new T3.BoxGeometry(3.9, 3, 3.1), HOME[0] - 0.05, 1.5, HOME[1] + 0.15, "room");
// 온실: 눌러서 식물원으로
gh.position.set(GLASS[0], 0, GLASS[1]); grp.add(gh); ghost(new T3.BoxGeometry(3.7, 2.8, 2.9), GLASS[0], 1.4, GLASS[1] + 0.1, "house");
// 먼 숲과 언덕
{ const A = [["apple", ["#4a7c3c", "#8db465"], 8], ["persimmon", ["#5a8a45", "#a5c274"], 7], ["ginkgo", ["#6b8f3f", "#b9c870"], 6], ["cherry", ["#3f7040", "#7aa864"], 7], ["pine", ["#2f5f3c", "#6a945a"], 8]], keep = {};
  A.forEach(([k, cols, n], i) => { const was = TREE[k].cols, leaf = TREE[k].leaf; TREE[k].cols = cols; if (leaf === "petal") TREE[k].leaf = "oval"; const P = makeTree(k, 1, i + 3, true); TREE[k].cols = was; TREE[k].leaf = leaf; reseed(40 + i); const at = []; for (let j = 0, t = 0; j < n && t < 200; t++) { const a = ((j * 5 + i) / 38 + rr(-0.03, 0.03)) * 6.283, front = Math.sin(a) > 0.2, d = front ? rr(25, 32) : 12.3 + Math.pow(rnd(), 1.3) * 10, s = rr(1, 1.95); at.push([Math.cos(a) * d, -0.05, Math.sin(a) * d - 1, [s * rr(0.9, 1.15), s * rr(0.85, 1.2), s], rnd() * 6]); j++; } P.g.children.forEach((m) => { m.updateMatrix(); inst(m.geometry.clone().applyMatrix4(m.matrix), m.material, at); }); });
  // 숲 가장자리의 덤불이 줄기 밑동을 가려 준다
  reseed(58); const L = shrubs.map(() => []); for (let i = 0; i < 24; i++) { const a = -0.15 - i / 23 * 2.85 + rr(-0.07, 0.07), d = rr(11.2, 15.5), s = rr(1, 2.3); L[[0, 1, 4, 0, 2][i % 5]].push([Math.cos(a) * d, -0.05, Math.sin(a) * d - 0.6, [s * rr(0.9, 1.4), s * rr(0.7, 1.1), s], rnd() * 6]); } L.forEach((q, k) => q.length && inst(shrubs[k][0], shrubs[k][1], q));
  const hill = std({ color: "#7fa35a", roughness: 1, envMapIntensity: 0.1 }); for (let i = 0; i < 13; i++) { const a = -0.2 - i / 12 * 2.75 + rr(-0.06, 0.06), d = rr(38, 50), m = mesh(new T3.SphereGeometry(1, 28, 16), hill); m.scale.set(rr(11, 17), rr(1.8, 3), rr(9, 12)); m.position.set(Math.cos(a) * d, -1.2, Math.sin(a) * d); grp.add(m); }
  for (let i = 0; i < 9; i++) { const a = 0.15 + i / 8 * 2.85 + rr(-0.06, 0.06), d = rr(46, 54), m = mesh(new T3.SphereGeometry(1, 28, 16), hill); m.scale.set(rr(12, 18), rr(1.6, 2.4), rr(8, 11)); m.position.set(Math.cos(a) * d, -1.2, Math.sin(a) * d); m.rotation.y = -a + Math.PI / 2; grp.add(m); } }

for (const q of [home, gh, seat, lantern, grp]) fuse(q);

// 빈자리: 흙 둘레와 더하기 표시
const soilM = std({ map: soilTex, bumpMap: soilBump, roughness: 1 }), plusT = tex(canvas(64, 64, (g) => { g.fillStyle = "#ffffffe6"; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.strokeStyle = "#2c7338"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(32, 19); g.lineTo(32, 45); g.moveTo(19, 32); g.lineTo(45, 32); g.stroke(); }), true);
const plots = SPOTS.map(([x, z], i) => { const q = new T3.Group(); q.position.set(x, 0, z); const d = mesh(rock(i * 1.7 + 0.5, 0.52), soilM); d.scale.set(1.05 + 0.12 * Math.sin(i * 2), 0.13, 0.95 + 0.12 * Math.cos(i * 3)); d.position.y = -0.028; d.receiveShadow = true; q.add(d); const sp = new T3.Sprite(new T3.SpriteMaterial({ map: plusT, depthWrite: false, toneMapped: false, fog: false, opacity: 0.66 })); sp.position.y = 0.5; sp.scale.setScalar(0.5); q.add(sp); grp.add(q); ghost(new T3.CylinderGeometry(0.75, 0.75, 0.9, 12), x, 0.4, z, "spot:" + i); return { g: q, plus: sp }; });

// ---------- 빛 ----------
const AIR = {
  dawn: { top: "#a9c6dc", low: "#fbe3c8", glow: "#ffc98a", sun: "#ffd9a2", k: 3, at: [-11, 7, 7], hemi: ["#ffe9d6", "#6f7d45", 1.15], water: "#4b7d78", ex: 1.02, bot: "#e2d2b8" },
  day: { top: "#79b5e2", low: "#dcedf2", glow: "#332c18", sun: "#fff3d9", k: 3.5, at: [-8, 14, 8], hemi: ["#e9f5ff", "#7c9a4c", 1.12], water: "#3f8583", ex: 1.04, bot: "#ffffff" },
  dusk: { top: "#4b4680", low: "#f0a074", glow: "#ff8a4a", sun: "#ff9f63", k: 2.5, at: [-12, 6, 4], hemi: ["#c9a7c9", "#57523a", 1], water: "#3c5868", ex: 0.96, bot: "#b98f84", lamp: 1.3 },
  night: { top: "#0a1226", low: "#22344c", glow: "#0c1420", sun: "#9fb8f2", k: 1.05, at: [7, 13, 6], hemi: ["#5671a5", "#1d2a24", 0.95], water: "#142c3c", ex: 1.05, bot: "#40586c", lamp: 2.6 },
};
const lampA = new T3.PointLight("#ffb765", 0, 7, 1.6), lampB = new T3.PointLight("#ffc27a", 0, 6, 1.6); lampA.position.set(4.35, 1.1, 0.9); lampB.position.set(HOME[0] + 0.5, 1.1, HOME[1] + 2.1); S.add(lampA, lampB);
const raw = (v, h) => { const n = parseInt(h.slice(1), 16); v.set((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
const fpos = new Float32Array(90 * 3), fgeo = new T3.BufferGeometry(); fgeo.setAttribute("position", new T3.BufferAttribute(fpos, 3)); reseed(4); const fseed = Array.from({ length: 90 }, () => [rr(-7, 7), rr(0.3, 2.6), rr(-6, 7), rr(0, 6), rr(0.2, 0.7)]), fire = new T3.Points(fgeo, new T3.PointsMaterial({ color: "#ffe08a", size: 0.13, transparent: true, depthWrite: false, toneMapped: false, fog: false, blending: T3.AdditiveBlending, map: kit.dot })); fire.frustumCulled = false; S.add(fire);
const rainG = new T3.BufferGeometry(), rainP = new Float32Array(420 * 6); rainG.setAttribute("position", new T3.BufferAttribute(rainP, 3)); const rainS = Array.from({ length: 420 }, () => [rr(-9, 9), rnd() * 9, rr(-9, 9)]), rainL = new T3.LineSegments(rainG, new T3.LineBasicMaterial({ color: "#dfeaf2", transparent: true, opacity: 0.34, depthWrite: false, toneMapped: false, fog: false })); rainL.frustumCulled = false; rainL.visible = false; S.add(rainL);
let dirty = true, dark = false; const fogC = new T3.Color(), skyW = V(1, 1, 1);
// 눈: 위를 보는 면에 쌓인다. 눈 오는 날에만 재질을 바꿔 평소에는 부담이 없다
function snowy() {
  S.traverse((o) => {
    const m = o.material; if (!m || Array.isArray(m) || m.userData.snowy || !m.isMeshStandardMaterial || m.transparent) return; m.userData.snowy = true; const was = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.onBeforeCompile = function (s, r) {
      was.call(m, s, r); s.uniforms.uSnow = U.snow; s.uniforms.uDust = { value: m.userData.dust || 0.94 };
      s.vertexShader = "varying vec3 vSnowP;\n" + s.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\n vec4 snowP = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\n snowP = instanceMatrix * snowP;\n#endif\n vSnowP = (modelMatrix * snowP).xyz;");
      s.fragmentShader = "uniform float uSnow, uDust; varying vec3 vSnowP;\nfloat snowH(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }\nfloat snowF(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(snowH(i), snowH(i + vec2(1, 0)), f.x), mix(snowH(i + vec2(0, 1)), snowH(i + vec2(1, 1)), f.x), f.y); }\n" + s.fragmentShader.replace("#include <lights_physical_fragment>", `vec3 snowN = inverseTransformDirection(normal, viewMatrix); vec2 snowU = vSnowP.xz + vSnowP.y * 0.7; float snowQ = snowF(snowU * 0.55) * 0.45 + snowF(snowU * 1.9 + 7.0) * 0.25 + snowF(snowU * 9.0) * 0.3;
 float snowK = smoothstep(0.12, 0.62, snowN.y + (snowQ - 0.5) * 0.5) * smoothstep(snowQ - 0.5, snowQ + 0.42, uSnow * 1.5) * smoothstep(-0.05, 0.0, vSnowP.y);
 vec2 ghP = abs(vSnowP.xz - vec2(${GLASS[0].toFixed(2)}, ${GLASS[1].toFixed(2)})); if ((ghP.x < 1.76 && ghP.y < 0.7 && vSnowP.y < 1.86 - ghP.y * 0.8) || (length(ghP) < 1.06 && vSnowP.y < 2.5 - length(ghP) * 0.6)) snowK = 0.0; vec2 inP = vSnowP.xz - vec2(${HOME[0].toFixed(2)}, ${HOME[1].toFixed(2)}); if (inP.x > -0.4 && inP.x < 1.7 && inP.y > 0.5 && vSnowP.y < 1.45) snowK *= smoothstep(1.35, 1.75, inP.y);
 diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.79, 0.87), snowK * uDust);\n#include <lights_physical_fragment>`);
    };
    m.customProgramCacheKey = () => key + "|snow"; m.needsUpdate = true;
  });
}
const FN = 900, flakeP = new Float32Array(FN * 3), flakeS = Array.from({ length: FN }, () => [rnd() * 26, rnd() * 11, rnd() * 26, rnd() * 6.28, rr(0.7, 1.3)]), flakeG = new T3.BufferGeometry(); flakeG.setAttribute("position", new T3.BufferAttribute(flakeP, 3));
const flakes = new T3.Points(flakeG, new T3.PointsMaterial({ color: "#ffffff", size: 0.16, map: kit.dot, transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, fog: false })); flakes.frustumCulled = false; flakes.visible = false; S.add(flakes);
// 센 바람에 날려 가는 잎
const GN = 44, gale = new T3.InstancedMesh(new T3.PlaneGeometry(0.2, 0.1), new T3.MeshStandardMaterial({ side: T3.DoubleSide, roughness: 0.9 }), GN), galeS = Array.from({ length: GN }, (_, i) => { gale.setColorAt(i, C(["#a9b85a", "#c9a24a", "#8fae4e", "#d9b96a"][i % 4])); return [rnd() * 24, rr(0.2, 3), rr(-7, 7), rnd() * 6.28, rr(0.7, 1.4)]; }); gale.frustumCulled = false; gale.visible = false; S.add(gale);
const air = { wind: 0, gray: 0, fog: 0, rain: 0, fall: 0, set: false };
// 해의 높이에 맞춰 낮, 노을, 밤의 빛을 이어 섞는다. 그림자는 낮에는 해, 밤에는 달을 따른다
let A1 = AIR.day; const hexOf = (a, b, t) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), m = (k) => Math.round(mix(x >> k & 255, y >> k & 255, t)); return "#" + (1 << 24 | m(16) << 16 | m(8) << 8 | m(0)).toString(16).slice(1); }, easy = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
function airNow() {
  const q = heaven.place(D.skyTime ? D.skyTime() : Date.now()), h = q.sunH, low = q.sun[0] > 0 ? AIR.dawn : AIR.dusk, [a, b, t] = h > 4 ? [low, AIR.day, easy((h - 4) / 13)] : [AIR.night, low, easy((h + 9) / 8)], A = {}; for (const k of ["top", "low", "glow", "sun", "water", "bot"]) A[k] = hexOf(a[k], b[k], t); A.k = mix(a.k, b.k, t); A.ex = mix(a.ex, b.ex, t); A.hemi = [hexOf(a.hemi[0], b.hemi[0], t), hexOf(a.hemi[1], b.hemi[1], t), mix(a.hemi[2], b.hemi[2], t)]; A.lamp = AIR[D.tod].lamp || 0;
  const moonlit = clamp((q.moonH - 4) / 8, 0, 1) * q.lit, v = h > -4 ? q.sun : q.moonH > 6 && q.lit > 0.06 ? q.moon : [0.42, 0.8, 0.43], y = Math.max(v[1], 0.34), f = Math.sqrt(1 - y * y) / (Math.hypot(v[0], v[2]) || 1); A.at = [v[0] * f * 16, y * 16, v[2] * f * 16]; if (h < -4) A.k *= mix(0.78, 1.28, moonlit); heaven.tone(easy((-h - 2.5) / 7.5), new T3.Vector3(...[16, 8, 0].map((k) => (parseInt(hexOf("#ff9a5c", "#fff6e2", easy((h - 1) / 14)).slice(1), 16) >> k & 255) / 255))); return A1 = A;
}
function relight(soft) {
  const old = sun.position.clone().normalize(), A = airNow(), q = sky.material.uniforms; kit.glow(S, D.tod); if (soft) { const v = V(...A.at).normalize(); if (v.dot(old) > 0.9997) A.at = old.multiplyScalar(16).toArray(); } raw(q.top.value, A.top); raw(q.low.value, A.low); raw(q.glow.value, A.glow); fogC.set(A.low); sun.color.set(A.sun); sun.position.set(...A.at); hemi.color.set(A.hemi[0]); hemi.groundColor.set(A.hemi[1]); dark = !!A.lamp;
  raw(wat.sky.value, A.top); wat.sky.value.lerp((raw(wat.hue.value, A.low), wat.hue.value.clone()), 0.35); skyW.copy(wat.sky.value); raw(wat.hue.value, A.water); raw(wat.sunC.value, A.sun); wat.sunD.value.set(...A.at).normalize(); sunD.set(A.at[0] / A.at[1], 1, A.at[2] / A.at[1]); raw(bot.lit.value, A.bot);
  lampM.emissiveIntensity = A.lamp || 0; homes.night(A.lamp || 0); lampA.intensity = (A.lamp || 0) * 2.4; lampB.intensity = (A.lamp || 0) * 0.75; lampA.visible = lampB.visible = !!A.lamp; fire.visible = dark && !(D.wx.temp < 12); kit.r.toneMappingExposure = A.ex; const swung = sun.position.clone().normalize().dot(soft ? old.normalize() : V(0, -1, 0)) < 0.99999; if (swung) dirty = true;
  { const T0 = { day: [[1, 1, 1], [0, 0, 0]], dawn: [[1.02, 0.9, 0.82], [0.2, 0.08, 0.02]], dusk: [[0.72, 0.5, 0.56], [0.5, 0.2, 0.06]], night: [[0.17, 0.23, 0.38], [0.05, 0.07, 0.12]] }, h = heaven.now.sunH, lo = heaven.now.sun[0] > 0 ? T0.dawn : T0.dusk, [a, b, t] = h > 4 ? [lo, T0.day, easy((h - 4) / 13)] : [T0.night, lo, easy((h + 9) / 8)], T = [0, 1].map((i) => a[i].map((x, k) => mix(x, b[i][k], t))); alpU.tint.value.set(...T[0]); alpU.rim.value.set(...T[1]); raw(alpU.low.value, A.low); }
  return swung;
}

// 나비와 흩날리는 꽃잎
const flock = kit.flock(S, { D, spots: () => nectar, roam: () => { const a = Math.random() * 6.283, d = 1.5 + Math.random() * 5.5; return [Math.cos(a) * d, 0, Math.sin(a) * d + 0.4]; }, size: () => (Y.who ? 1 : 1.5), fly: 5, bee: 7, low: 0.6, high: 1.9 });
const PN = 34, petal = new T3.InstancedMesh(new T3.PlaneGeometry(0.075, 0.055), new T3.MeshStandardMaterial({ side: T3.DoubleSide, roughness: 0.9 }), PN), petalS = Array.from({ length: PN }, () => [rr(-1, 1), rnd(), rr(-1, 1), rr(0, 6)]); petal.frustumCulled = false; S.add(petal);

// ---------- 내 나무와 물고기 ----------
const FOODS = 90; let walking = false, trees = [], fish = [], sheds = [], foods = [], showers = [], mode = "yard", focus = -1;
const lookOf = (p) => { const now = Date.now(), f = D.fruit(p, now); return { g: Math.round(growOf(p, now) * 40) / 40, n: f.n, ripe: f.n ? Math.round(f.ripe * 12) / 12 : 0, w: wiltOf(moist(p, now)) }; };
const freeT = (P) => { grp.remove(P.g); P.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); P.mat.dispose(); P.core.dispose(); };
function plant(p, old) { const L = lookOf(p), P = makeTree(p.kind, L.g, (p.n || 0) + p.spot * 7); P.id = p.id; P.look = L; P.g.position.set(SPOTS[p.spot][0], 0.06, SPOTS[p.spot][1]); P.g.rotation.y = (p.spot * 1.7) % 6.28; dress(P, L.n, L.ripe); tint(P, L.w); P.spot = p.spot; P.born = old ? -9 : U.now.value; grp.add(P.g); P.hit = spotOf(mesh(new T3.SphereGeometry(P.R * 1.15, 10, 8), ghostM), "tree:" + p.id); P.hit.position.set(SPOTS[p.spot][0], P.height * 0.62, SPOTS[p.spot][1]); P.hit.scale.y = Math.max(1, P.height * 0.55 / P.R); P.hit.updateMatrixWorld(); return P; }
function tint(P, w) { P.wilt = w; P.mat.color.setRGB(1 + w * 0.25, 1 - w * 0.08, 1 - w * 0.42); P.g.scale.y = 1 - w * 0.05; }
// 기록이 바뀐 것만 다시 만든다
function sync(first) {
  const list = D.trees(), keep = new Map(trees.map((P) => [P.id, P]));
  trees = list.map((p) => { const P = keep.get(p.id), L = lookOf(p); keep.delete(p.id); if (P && P.look.g === L.g && P.spot === p.spot && P.kind === p.kind) { if (P.look.n !== L.n || P.look.ripe !== L.ripe) dress(P, L.n, L.ripe); if (!P.cure) tint(P, L.w); P.look = L; return P; } if (P) { freeT(P); pick.splice(pick.indexOf(P.hit), 1); } return plant(p, first || P); });
  for (const P of keep.values()) { freeT(P); pick.splice(pick.indexOf(P.hit), 1); }
  plots.forEach((q, i) => { const used = list.some((p) => p.spot === i); q.plus.visible = !used && mode === "yard" && !walking; q.used = used; });
  const had = new Map(fish.map((F) => [F.id, F])); fish = D.fishes().map((p, i) => { let F = had.get(p.id); had.delete(p.id); if (!F) { F = makeFish(p.kind, p.n || 0); const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.6; Object.assign(F, { id: p.id, x: PX + Math.cos(a) * RX * d, z: PZ + Math.sin(a) * RZ * d, y: -0.3, a: rnd() * 6.28, v: 0.3, t: 0, tx: PX, tz: PZ, s: 0.01 }); F.g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); S.add(F.g); } F.size = F.K.big * mix(0.36, 1, D.fishGrow(p)); if (first) F.s = F.size; return F; });
  for (const F of had.values()) { S.remove(F.g); F.g.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); } }); }
  sheds = trees.filter((P) => TREE[P.kind].petals && P.look.g > 0.2); dirty = true;
}

// ---------- 시점 ----------
const vel = { yaw: 0, tip: 0, dist: 0, x: 0, y: 0, z: 0 }, view = { yaw: -0.14, tip: 0.6, dist: 24, x: 0, y: 0.6, z: 0 }, want = { ...view }; let box0 = { w: 1, h: 1, a: 0, b: 1 }, base = 24, spin = 0, moved = false;
const aim = (o, v) => { o.position.set(v.x + Math.sin(v.yaw) * Math.cos(v.tip) * v.dist, v.y + Math.sin(v.tip) * v.dist, v.z + Math.cos(v.yaw) * Math.cos(v.tip) * v.dist); o.lookAt(v.x, v.y, v.z); };
// 정해 둔 점들이 글자와 버튼 사이에 모두 들어오는 가장 가까운 거리
function frameIt(pts, v) {
  const t = cam.clone(); t.clearViewOffset(); const sy = (box0.b - box0.a) / box0.h, sx = Math.min(1, (box0.w - 16) / box0.w), q = V(0, 0, 0); let lo = 3, hi = 90;
  for (let i = 0; i < 20; i++) { const d = (lo + hi) / 2; aim(t, { ...v, dist: d }); t.updateMatrixWorld(); const ok = pts.every((p) => { q.set(...p).project(t); return q.z < 1 && Math.abs(q.x) <= sx && Math.abs(q.y) <= sy; }); if (ok) hi = d; else lo = d; } return hi;
}
const ALL = [[-5.5, 0, 4], [-4.3, 0, 6.6], [4.6, 0, 6.6], [6.6, 0, 3.4], [-6, 2.4, -2], [6.6, 2.4, -2.4], [-4.9, 3, -7], [5.2, 3, -7]];
// 앞을 가리는 나무와 집을 피해 바라볼 방향을 고른다
function clearYaw(P) {
  const [x, z] = SPOTS[P.spot], near = [...trees.filter((q) => q !== P).map((q) => [...SPOTS[q.spot], q.R]), [HOME[0], HOME[1], 2], [GLASS[0], GLASS[1], 1.9]]; let best = 0, low = 1e9;
  for (let a = -2; a <= 2.01; a += 0.2) { let c = Math.abs(a) * 0.35; for (const [u, v, r] of near) { const f = (u - x) * Math.sin(a) + (v - z) * Math.cos(a), side = Math.abs((u - x) * Math.cos(a) - (v - z) * Math.sin(a)); if (f > 0) c += Math.max(0, r + P.R - side) * 2.2; } if (c < low) { low = c; best = a; } }
  return best;
}
function setView(how) {
  const wide = box0.w > box0.h * 1.05; let v = { ...want }, pts;
  if (mode === "pond") { v.tip = wide ? 0.92 : 1.05; if (focus >= 0 && fish[focus]) { const F = fish[focus]; v.x = F.x; v.z = F.z; v.y = -0.2; v.dist = frameIt([[F.x - 1.2, 0, F.z - 0.9], [F.x + 1.2, 0, F.z + 0.9]], v); } else { Object.assign(v, { x: PX, y: 0, z: PZ, yaw: wide ? 0.08 : 0.1 }); v.dist = frameIt(ring(1.08, 12).map(([x, z]) => [x, 0, z]), v); } }
  else if (focus >= 0 && trees[focus]) { const P = trees[focus], [x, z] = SPOTS[P.spot], R = P.R + 0.35; Object.assign(v, { x, z, y: P.height * 0.5, tip: 0.26, yaw: clearYaw(P) }); const cx = Math.cos(v.yaw), sz = Math.sin(v.yaw); v.dist = frameIt([[x - R * cx, 0, z + R * sz], [x + R * cx, 0, z - R * sz], [x, P.height + 0.25, z], [x + 0.7 * sz, 0, z + 0.7 * cx]], v); }
  else { Object.assign(v, { x: 0.1, y: 0.5, z: -0.5, yaw: -0.14, tip: wide ? 0.39 : 0.6 }); v.dist = frameIt(ALL, v); }
  base = v.dist; Object.assign(want, v); moved = false; spin = 0; if (how === "now") { view.yaw = Math.atan2(Math.sin(view.yaw), Math.cos(view.yaw)); Object.assign(view, want); for (const key in vel) vel[key] = 0; } else want.yaw = view.yaw + Math.atan2(Math.sin(v.yaw - view.yaw), Math.cos(v.yaw - view.yaw)); D.wake();
}
const Y = { scene: S, cam, SPOTS: SPOTS.length };
let shift = 0; const shiftTo = () => box0.h / 2 - (box0.a + box0.b) / 2, setShift = () => cam.setViewOffset(box0.w, box0.h, 0, shift, box0.w, box0.h);
Y.resize = (f, hard) => { box0 = { w: f.w, h: f.h, a: f.a, b: f.b }; cam.aspect = f.w / f.h; cam.fov = f.w > f.h ? 30 : 38; if (hard) shift = shiftTo(); setShift(); cam.updateProjectionMatrix(); if (!moved) setView(hard ? "now" : ""); };
Y.enter = (theme, now) => { mode = theme; focus = -1; foods = []; sync(now); relight(); setView(now ? "now" : ""); };
Y.sync = () => sync(false); Y.spotAt = (x, y, z) => { const q = V(x, y, z).project(cam); return [(q.x + 1) / 2 * box0.w, (1 - q.y) / 2 * box0.h]; }; Y.where = () => fish.map((F) => depthAt(F.x, F.z)); Y.relight = relight;
Y.focus = (i) => { focus = i; setView(); };
Y.home = () => { setView(); }; Y.away = () => moved;
Y.drag = (dx, dy) => { spin = dx * 0.006; want.yaw -= spin; view.yaw -= spin; want.tip = clamp(want.tip + dy * 0.004, mode === "pond" ? 0.4 : 0.19, 1.45); moved = true; };
Y.zoom = (k) => { want.dist = clamp(want.dist / k, base * 0.35, base * 1.5); moved = true; };
Y.pan = (dx, dy) => { const u = want.dist / box0.h * 0.6, c = Math.cos(want.yaw), s = Math.sin(want.yaw); want.x = clamp(want.x - (dx * c + dy * s) * u, -6.5, 6.5); want.z = clamp(want.z - (-dx * s + dy * c) * u, -7.5, 7.5); moved = true; };
const ray = new T3.Raycaster(), pt = new T3.Vector2(), hit = V(0, 0, 0), flatP = new T3.Plane(V(0, 1, 0), 0.09);
Y.tap = (px, py) => {
  pt.set(px / box0.w * 2 - 1, 1 - py / box0.h * 2); ray.setFromCamera(pt, cam); const pet = mode === "yard" && D.herd?.hit(ray.ray); if (pet) { D.onPet(pet.id); return; } const got = mode === "pond" ? null : ray.intersectObjects(pick, false).find((h) => !h.object.userData.what.startsWith("spot:") || !plots[+h.object.userData.what.slice(5)].used); const w = ray.ray.intersectPlane(flatP, hit) && depthAt(hit.x, hit.z) < 0.98 ? [hit.x, hit.z] : null;
  if (mode === "pond") { if (w) { let best = -1, bd = 0.45; fish.forEach((F, i) => { const d = Math.hypot(F.x - w[0], F.z - w[1]); if (d < bd * Math.max(0.5, F.size)) { bd = d; best = i; } }); ripple(w[0], w[1], 0.8); D.onPond(w[0], w[1], best); } return; }
  if (got && (!w || got.distance < ray.ray.origin.distanceTo(hit))) { const [k, v] = got.object.userData.what.split(":"); if (k === "tree") { const i = trees.findIndex((P) => P.id === v); if (i === focus) { trees[i].rustle = U.now.value; D.stroke(); } else D.pick(i); } else if (k === "spot") D.onSpot(+v); else D.visit(k); return; }
  if (w) D.visit("pond"); else if (focus >= 0) D.pick(-1);
};
// 밥: 떨어진 자리로 물고기가 모여든다
Y.feed = (x, z) => {
  if (x == null && focus >= 0 && fish[focus]) { x = fish[focus].x; z = fish[focus].z; } if (x == null) { const a = rnd() * 6.28, d = 0.25 + 0.4 * rnd(); [x, z] = rim(a, d); }
  const puff = [[0, 0]]; for (let i = 0, a = rnd() * 6.28; i < 3; i++, a += rr(1.6, 2.6)) puff.push([Math.cos(a) * rr(0.45, 1.05), Math.sin(a) * rr(0.4, 0.9)]);
  puff.forEach(([u, v], k) => { for (let i = 0; i < (k ? 7 : 9) && foods.length < FOODS; i++) { const a = rnd() * 6.28, d = Math.abs(rnd() + rnd() - 1) * 0.6 + 0.04; let fx = x + u + Math.cos(a) * d, fz = z + v + Math.sin(a) * d; const q = depthAt(fx, fz); if (q > 0.88) { const e = rr(0.6, 0.86) / q; fx = PX + (fx - PX) * e; fz = PZ + (fz - PZ) * e; } foods.push({ x: fx, z: fz, y: 0.55 + rnd() * 0.5 + k * 0.16, v: 0, t: 0, s: rr(0.6, 1.15), c: rnd() }); } }); D.wake();
};
Y.shower = (ids) => { ids.forEach((id, i) => { const P = trees.find((q) => q.id === id), t = U.now.value + i * 0.45; if (P) { P.cure = { t, w: P.wilt }; showers.push({ P, t }); } }); D.wake(); };
Y.harvest = (id) => { const P = trees.find((q) => q.id === id); if (P?.fruit) P.pickT = U.now.value; };
Y.shadowDirty = () => { const d = dirty; dirty = false; return d; };
Y.idle = () => !(foods.length || showers.length || Math.abs(want.dist - view.dist) > 0.02 || Math.abs(want.yaw - view.yaw) > 0.003 || Math.abs(want.x - view.x) + Math.abs(want.z - view.z) > 0.02);

const foodM = new T3.InstancedMesh(new T3.SphereGeometry(0.0125, 7, 5), std({ color: "#b98046", roughness: 0.9 }), FOODS); foodM.frustumCulled = false; foodM.renderOrder = 8; S.add(foodM);
const DN = 90, dropM = new T3.InstancedMesh(new T3.SphereGeometry(0.022, 6, 5), phys({ color: "#9fd0f5", roughness: 0.1, transparent: true, opacity: 0.85 }), DN * SPOTS.length), dropS = Array.from({ length: DN }, () => [rr(0, 6.28), Math.sqrt(rnd()), rnd()]); dropM.frustumCulled = false; S.add(dropM);
const puffs = [], cloudOf = (i) => puffs[i] || (puffs[i] = cloudM.clone()), cloudM = std({ color: "#ffffff", roughness: 1, transparent: true, emissive: "#ffffff", emissiveIntensity: 0.12 }), clouds = SPOTS.map(() => { const q = new T3.Group(); for (const [x, y, r] of [[0, 0, 0.36], [-0.34, -0.05, 0.26], [0.36, -0.04, 0.28], [0.12, 0.17, 0.27], [-0.17, 0.12, 0.24]]) { const m = mesh(new T3.SphereGeometry(r, 20, 14), cloudM); m.position.set(x, y, 0); m.scale.y = 0.8; q.add(m); } q.visible = false; S.add(q); return q; });
const o = new T3.Object3D(), ZERO = new T3.Matrix4().makeScale(0, 0, 0);
function swim(F, i, dt, now) {
  F.t -= dt; let fx = null, near = 99; for (const f of foods) if (f.y <= 0) { const d = Math.hypot(f.x - F.x, f.z - F.z); if (d < near) { near = d; fx = f; } }
  if (!fx && F.t <= 0) { F.t = rr(7, 16); const a = rnd() * 6.28, d = Math.sqrt(rnd()) * 0.72; F.tx = PX + Math.cos(a) * RX * d; F.tz = PZ + Math.sin(a) * RZ * d; F.go = rr(0.07, 0.2); F.dy = F.K.turtle ? (rnd() < 0.4 ? -0.1 : rr(-0.34, -0.16)) : rr(-0.42, -0.2); if (F.K.turtle) { F.go *= 0.62; if (F.dy === -0.1) { F.tx = F.x; F.tz = F.z; } } }
  const tx = fx ? fx.x : F.tx, tz = fx ? fx.z : F.tz; let vx = tx - F.x, vz = tz - F.z; const d = Math.hypot(vx, vz) + 0.001; vx /= d; vz /= d;
  fish.forEach((G, j) => { if (j === i) return; const ex = F.x - G.x, ez = F.z - G.z, e = Math.hypot(ex, ez) + 0.001, r = (F.s + G.s) * 0.4; if (e < r) { vx += ex / e * (r - e) * 3; vz += ez / e * (r - e) * 3; } });
  const k = depthAt(F.x + Math.cos(F.a) * F.s * 0.5, F.z - Math.sin(F.a) * F.s * 0.5); if (k > 0.74) { const q = (k - 0.74) * 9; vx += (PX - F.x) / RX * q; vz += (PZ - F.z) / RZ * q; }
  const goal = Math.atan2(-vz, vx), diff = Math.atan2(Math.sin(goal - F.a), Math.cos(goal - F.a)), fast = fx ? 0.62 : d < 0.5 ? 0.05 : F.go || 0.14, tr = fx ? 2 : 0.7; F.w = (F.w || 0) + (clamp(diff * 1.6, -tr, tr) - (F.w || 0)) * (1 - Math.pow(0.06, dt)); const turn = F.w * dt; F.a += turn; F.v += (fast * (0.55 + 0.45 * Math.cos(diff)) * mix(0.7, 1.1, F.s) - F.v) * (1 - Math.pow(0.1, dt * (fx ? 3 : 1)));
  F.x += Math.cos(F.a) * F.v * dt; F.z -= Math.sin(F.a) * F.v * dt; const o1 = depthAt(F.x, F.z); if (o1 > 0.88) { F.x = PX + (F.x - PX) * 0.88 / o1; F.z = PZ + (F.z - PZ) * 0.88 / o1; }
  F.y += ((fx && near < 0.8 ? -0.13 : F.dy || -0.3) - F.y) * (1 - Math.pow(0.15, dt)); F.s += (F.size - F.s) * (1 - Math.pow(0.3, dt)); F.ph.value += dt * (1.3 + F.v * 8.5) / Math.max(0.6, F.s); F.amp.value = clamp(0.34 + F.v * 1.1 + Math.abs(F.w) * 0.25, 0.3, 1.2); F.row?.();
  F.g.position.set(F.x, F.y, F.z); F.g.rotation.y = F.a; if (i < NF) fshade[i].set(F.x - sunD.x * (F.y + 0.6), F.z - sunD.z * (F.y + 0.6), F.a, F.s); F.g.scale.setScalar(F.s);
  if (fx && near < 0.12 + F.s * 0.42) { foods.splice(foods.indexOf(fx), 1); ripple(fx.x, fx.z, 0.5); F.v *= 0.5; if (D.onEat) D.onEat(); }
}
let lastDrop = 0; const sunD = V(0, 1, 0);
Y.frame = (now, dt, calm, inside) => {
  U.now.value = now; const k = 1 - Math.pow(0.0025, dt), W = D.wx, slow = air.set ? 1 - Math.pow(0.35, dt) : 1, wet = D.rain ? W.rain || 0.8 : 0;
  for (const [key, v] of [["wind", W.wind], ["gray", Math.max(clamp((W.cloud - 0.35) / 0.6, 0, 1), D.rain ? 0.8 : 0)], ["fog", Math.max(W.fog, W.snow * 0.45, wet * 0.3)], ["rain", wet]]) air[key] += (v - air[key]) * slow;
  const blow = air.wind * (0.75 + 0.25 * Math.sin(now * 0.37) * Math.sin(now * 0.23 + 1)); U.wind.value = calm ? 0.1 : 1 + blow * 3.2; U.air.value += dt * (1 + air.wind * 1.9); air.fall += dt;
  if (W.cover > 0 || U.snow.value > 0) { snowy(); const d = W.cover - U.snow.value; U.snow.value = air.set ? U.snow.value + clamp(d, -dt * 0.05, dt * 0.04) : W.cover; } air.set = true;
  if (mode === "pond" && focus >= 0 && fish[focus] && !moved) { want.x = fish[focus].x; want.z = fish[focus].z; }
  if (!D.touching && Math.abs(spin) > 0.0002) { want.yaw -= spin * dt * 60; spin *= Math.pow(0.94, dt * 60); }
  { const w = 2 / (moved ? 0.22 : 0.62), e = Math.exp(-w * dt); for (const key in view) { const d = view[key] - want[key], q = (vel[key] + w * d) * dt; vel[key] = (vel[key] - w * q) * e; view[key] = want[key] + (d + q) * e; } } if (Math.abs(shiftTo() - shift) > 0.3) { shift += (shiftTo() - shift) * k; setShift(); } const soft = D.breath ? D.breath() : 0; aim(cam, { ...view, yaw: view.yaw + (calm || moved ? 0 : Math.sin(now * 0.06) * 0.03), dist: view.dist * (1 - soft * 0.035) }); S.fog.near = view.dist + 7; S.fog.far = view.dist + 44;
  const far = view.dist > 13; rainL.visible = D.rain; rainG.setDrawRange(0, 2 * Math.round(420 * mix(0.3, 1, air.rain))); wat.rain.value += ((D.rain ? mix(0.5, 1, wet) : 0) - wat.rain.value) * k; wat.calm.value = calm ? 0 : 1; wat.chop.value = calm ? 0.1 : 1 + air.wind * 1.1; const A = A1, g = air.gray; sun.intensity = A.k * (1 - 0.62 * g); hemi.intensity = A.hemi[2] * (1 - 0.1 * g + 0.12 * U.snow.value);
  sky.material.uniforms.gray.value = alpU.gray.value = g; alpU.mist.value = Math.min(1, air.fog + air.rain * 0.45); { const c = S.fog.color.copy(fogC), l = (c.r * 0.3 + c.g * 0.55 + c.b * 0.15) * (1 - 0.1 * g); c.lerp(tmpC.setRGB(l * 0.95, l * 0.99, l * 1.03), g * 0.85); const q = skyW.x * 0.3 + skyW.y * 0.55 + skyW.z * 0.15; wat.sky.value.set(mix(skyW.x, q * 0.95, g * 0.8), mix(skyW.y, q, g * 0.8), mix(skyW.z, q * 1.04, g * 0.8)); wat.sunD.value.set(...A.at).normalize(); raw(wat.sunC.value, A.sun); wat.sunC.value.multiplyScalar(1 - 0.85 * g); } S.fog.near -= air.fog * 9; S.fog.far -= air.fog * 24;
  { const W0 = D.walking && D.walker, den = W0 && W0.place === "room"; if (den) lookV.set(0, 0, 1); else (W0 ? W0.cam : cam).getWorldDirection(lookV); heaven.frame(now, dt, calm, lookV, { always: !!D.aurora }); const e = heaven.aurora; if (e > 0.003 || tinted) { tinted = e > 0.003; hemi.color.set(A.hemi[0]).lerp(tmpC.setRGB(0.1, 0.62, 0.4), 0.2 * e); wat.sky.value.x += 0.02 * e; wat.sky.value.y += 0.16 * e; wat.sky.value.z += 0.1 * e; } heaven.px.value = Math.min(2, kit.r.getPixelRatio()); }
  if (inside) return;
  U.cut.value = focus >= 0 && mode === "yard" && !walking ? view.dist * 0.86 : 0; stemM.color.setRGB(1 - 0.35 * U.snow.value, 1 - 0.5 * U.snow.value, 1 - 0.2 * U.snow.value);
  flakes.visible = W.snow > 0; if (flakes.visible) { const n = Math.round(FN * mix(0.3, 1, W.snow)), t = calm ? air.fall * 0.3 : air.fall, dx = U.air.value * (0.12 + air.wind * 1.1); flakeG.setDrawRange(0, n); for (let i = 0; i < n; i++) { const q = flakeS[i]; flakeP[i * 3] = ((q[0] + dx * q[4] + Math.sin(t * 0.7 + q[3]) * 0.35) % 26 + 26) % 26 - 13; flakeP[i * 3 + 1] = 11 - (q[1] + t * 0.85 * q[4]) % 11; flakeP[i * 3 + 2] = (q[2] + Math.cos(t * 0.5 + q[3]) * 0.3 + 26) % 26 - 13; } flakeG.attributes.position.needsUpdate = true; }
  gale.visible = !calm && air.wind > 0.3; if (gale.visible) { const n = Math.round(GN * clamp((air.wind - 0.2) * 1.5, 0, 1)); gale.count = n; for (let i = 0; i < n; i++) { const q = galeS[i], x = (q[0] + U.air.value * 1.5 * q[4]) % 24 - 12; o.position.set(x, q[1] + Math.sin(U.air.value * 0.9 * q[4] + q[3]) * 0.5 + 0.35, q[2] + Math.sin(U.air.value * 0.5 + q[3]) * 0.8); o.rotation.set(U.air.value * 1.3 * q[4] + q[3], U.air.value * 0.9 + q[3], q[3]); o.scale.setScalar(clamp((12 - Math.abs(x)) * 0.5, 0, 1)); o.updateMatrix(); gale.setMatrixAt(i, o.matrix); } gale.instanceMatrix.needsUpdate = true; }
  if (D.rain) { rainS.forEach((r, i) => { const y = 9 - ((now * 9 + r[1] * 1) % 9), sl = 0.09 + air.wind * 0.62, x = r[0] - y * sl + 3 * sl; rainP.set([x, y, r[2], x - 0.34 * sl, y + 0.34, r[2]], i * 6); }); rainG.attributes.position.needsUpdate = true; }
  if (fire.visible) { fseed.forEach((q, i) => { const on = D.rain || W.snow ? 0 : Math.sin(now * q[4] * 2 + q[3] * 3) > -0.3; fpos.set([q[0] + Math.sin(now * q[4] + q[3]) * 0.6, on ? q[1] + Math.sin(now * q[4] * 1.3 + q[3] * 2) * 0.3 : -5, q[2] + Math.cos(now * q[4] * 0.8 + q[3]) * 0.6], i * 3); }); fgeo.attributes.position.needsUpdate = true; }
  flock.frame(now, dt, calm, Y.who);
  homes.frame(now, air.wind, calm);
  plots.forEach((q, i) => { if (q.plus.visible) { q.plus.position.y = 0.4; q.plus.scale.setScalar(clamp(view.dist * 0.022, 0.34, 0.8)); } });
  trees.forEach((P) => {
    const b = now - P.born; if (b < 2.4) { const q = 1 - Math.pow(1 - b / 2.4, 3); P.g.scale.setScalar(0.35 + 0.65 * q); } else if (P.born > 0) { P.born = -9; tint(P, P.wilt); dirty = true; }
    if (P.cure) { const q = ease((now - P.cure.t - 1.8) / 3); tint(P, P.cure.w * (1 - q)); if (q >= 1) { P.cure = null; sync(false); } }
    const r = now - (P.rustle ?? -99); P.g.rotation.z = calm ? 0 : (r < 7 ? Math.sin(r * 1.9) * 0.02 * Math.exp(-r * 0.75) : 0) + blow * 0.016 * (Math.sin(U.air.value * 0.62 + P.spot * 1.3) + 0.35 * Math.sin(U.air.value * 1.37 + P.spot));
    if (P.pickT != null && P.fruit) { const q = ease((now - P.pickT) / 1.3); P.fruit.material.transparent = true; P.fruit.material.opacity = clamp(1 - q, 0, 1); P.fruit.position.y = q * -0.12; if (q >= 1) { P.pickT = null; sync(false); } }
  });
  // 화분 물 주기 대신 작은 비구름이 지나간다
  showers = showers.filter((s) => now - s.t < 6); let di = 0; clouds.forEach((c, i) => { const s = showers[i]; c.visible = !!s; if (!s) return; const e = ease((now - s.t) / 1.3) * (1 - ease((now - s.t - 4.4) / 1.5)), top = s.P.height + 0.75; c.position.set(s.P.g.position.x + (1 - e) * 0.5, top, s.P.g.position.z); c.scale.setScalar((0.55 + 0.45 * e) * mix(0.75, 1.5, s.P.R / 1.25)); c.visible = e > 0.02; c.traverse((m) => { if (m.isMesh) m.material = cloudOf(i); }); cloudOf(i).opacity = e * 0.94; for (let j = 0; j < DN; j++) { const q = dropS[j], t = (now - s.t) * 1.15 - 1.1 - q[2], u = ((t % 1) + 1) % 1; if (t < 0 || now - s.t > 4.5) { dropM.setMatrixAt(di++, ZERO); continue; } o.position.set(s.P.g.position.x + Math.cos(q[0]) * q[1] * s.P.R * 0.75, (top - 0.2) * (1 - u * u), s.P.g.position.z + Math.sin(q[0]) * q[1] * s.P.R * 0.75); o.rotation.set(0, 0, 0); o.scale.set(1, 2.4, 1); o.updateMatrix(); dropM.setMatrixAt(di++, o.matrix); } }); dropM.visible = di > 0; if (di) { for (; di < DN * SPOTS.length; di++) dropM.setMatrixAt(di, ZERO); dropM.instanceMatrix.needsUpdate = true; }
  for (const f of foods) { if (f.y > 0) { f.v += 7 * dt; f.y -= f.v * dt; if (f.y <= 0) { f.y = -0.001; if (f.c < 0.3) ripple(f.x, f.z, 0.28); } } else { f.t += dt; f.x += Math.sin(now * 0.5 + f.z * 3) * 0.02 * dt; } } foods = foods.filter((f) => f.t < 40); for (let i = 0; i < FOODS; i++) { const f = foods[i]; if (!f) { foodM.setMatrixAt(i, ZERO); continue; } o.position.set(f.x, f.y > 0 ? f.y : -0.075, f.z); o.rotation.set(0, 0, 0); o.scale.set(f.s, f.s * 0.75, f.s); o.updateMatrix(); foodM.setMatrixAt(i, o.matrix); } foodM.instanceMatrix.needsUpdate = true;
  const n = dt > 0.05 ? 2 : 1; for (let j = 0; j < n; j++) fish.forEach((F, i) => swim(F, i, dt / n, now)); if (now - lastDrop > 9 && !calm) { lastDrop = now; const F = fish[Math.floor(rnd() * fish.length)]; if (F && F.y > -0.28) ripple(F.x, F.z, 0.35); }
  for (let i = fish.length; i < NF; i++) fshade[i].w = 0; if (sun.shadow.map) { shadeMap.value = sun.shadow.map.texture; hasCast.value = 1; } castAt.value = sun.shadow.matrix;
  petal.visible = sheds.length > 0 && !calm; if (petal.visible) { for (let i = 0; i < PN; i++) { const P = sheds[i % sheds.length], q = petalS[i], u = (U.air.value * 0.035 * (0.8 + q[3] * 0.06) + q[1]) % 1, h = P.height * 0.85 * (1 - u); o.position.set(P.g.position.x + q[0] * P.R * 0.9 + u * (1.5 + air.wind * 4.5) + Math.sin(now * 0.6 + q[3]) * 0.28, h + 0.06, P.g.position.z + q[2] * P.R * 0.9 + Math.cos(now + q[3]) * 0.15); o.rotation.set(now * 0.55 + q[3], now * 0.4 + q[3] * 2, q[3]); o.scale.setScalar(u > 0.94 ? (1 - u) * 16 : 1); o.updateMatrix(); petal.setMatrixAt(i, o.matrix); petal.setColorAt(i, colOf(TREE[P.kind].petals)); } petal.instanceMatrix.needsUpdate = true; petal.instanceColor.needsUpdate = true; }
};
let tinted = false; const lookV = V(0, 0, 1); Y.heaven = heaven; Y.drift = () => relight(true); const tmpC = new T3.Color(), cols = {}, colOf = (h) => cols[h] || (cols[h] = C(h)); Y.air = air; Y.sun = sun; Y.hemi = hemi; Y.snow = U.snow; Y.sky = sky; Y.lin = linU; Y.bare = (on) => plots.forEach((q) => { q.plus.material.visible = !on; }); Y.ground = groundAt; Y.boulders = boulders; Y.depth = depthAt; Y.solid = solid; Y.trees = () => trees; Y.touch = () => { dirty = true; }; Y.strolling = (on) => { walking = on; sync(false); };
Y.parts = { crown, matOf, inst, shrubs, cross, tuftM, fuse, std, clear, HOME, GLASS, POND: [PX, PZ], makeTree, makeFish, dress, TREE, FISH, S, doors: homes.doors, rocker: homes.rocker };
return Y;
};
