/* 정원의 3D 장면. 식물 모양은 "나만의 정원" 앱에서 가져왔다 */
(function () {
const T3 = THREE, V = (x, y, z) => new T3.Vector3(x, y, z), C = (h) => new T3.Color(h);
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const rr = (a, b) => a + (b - a) * rnd();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---------- 무늬 ----------
function canvas(w, h, draw) { const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d"), w, h); return c; }
function tex(c, srgb) { const t = new T3.CanvasTexture(c); if (srgb) t.colorSpace = T3.SRGBColorSpace; t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; return t; }
function speckle(g, w, h, n, cols, a, b) { for (let i = 0; i < n; i++) { g.globalAlpha = rr(0.25, 0.9); g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, rr(a, b), rr(a, b) * 0.75, rnd() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
const soilTex = tex(canvas(256, 256, (g, w, h) => { g.fillStyle = "#6a4733"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ["#3d281c", "#4d3324", "#7d573f", "#8f674b", "#5c3e2c"], 0.8, 5); speckle(g, w, h, 45, ["#b08c6c", "#c7a888"], 0.8, 2.2); }), true);
const soilBump = tex(canvas(256, 256, (g, w, h) => { g.fillStyle = "#777"; g.fillRect(0, 0, w, h); speckle(g, w, h, 1500, ["#222", "#444", "#aaa", "#ddd"], 0.8, 5.5); }));
function leafMap(base, edge, vein, bump) {
  return tex(canvas(512, 256, (g, w, h) => {
    const k = g.createLinearGradient(0, 0, 0, h);
    k.addColorStop(0, bump ? "#8a8a8a" : edge); k.addColorStop(0.5, bump ? "#6a6a6a" : base); k.addColorStop(1, bump ? "#8a8a8a" : edge);
    g.fillStyle = k; g.fillRect(0, 0, w, h);
    if (!bump) { g.globalAlpha = 0.12; speckle(g, w, h, 900, [edge, vein], 1, 5); }
    g.strokeStyle = bump ? "#fff" : vein; g.lineCap = "round";
    for (let i = 0; i < 11; i++) for (const s of [-1, 1]) {
      const x = 14 + i * 43;
      g.globalAlpha = bump ? 0.7 : 0.5; g.lineWidth = bump ? 5 : 2.6;
      g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + 38, h / 2 + s * 46, x + 82, h / 2 + s * 122); g.stroke();
      g.globalAlpha = bump ? 0.35 : 0.22; g.lineWidth = 1.4;
      for (let j = 1; j < 5; j++) { g.beginPath(); g.moveTo(x + 14 * j, h / 2 + s * 22 * j); g.lineTo(x + 14 * j + 30, h / 2 + s * (22 * j - 4)); g.stroke(); }
    }
    g.globalAlpha = bump ? 1 : 0.85; g.lineWidth = bump ? 10 : 7; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); g.globalAlpha = 1;
  }), !bump);
}
function palmMap(base, edge, vein, bump) {
  return tex(canvas(512, 512, (g, w, h) => {
    const k = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    k.addColorStop(0, bump ? "#777" : base); k.addColorStop(1, bump ? "#8a8a8a" : edge); g.fillStyle = k; g.fillRect(0, 0, w, h);
    if (!bump) { g.globalAlpha = 0.15; speckle(g, w, h, 1500, [edge, vein], 1, 5); }
    g.strokeStyle = bump ? "#fff" : vein; g.lineCap = "round"; const ox = 90, oy = h / 2;
    for (const a of [0, 0.62, -0.62, 1.3, -1.3, 2, -2]) {
      const L = Math.abs(a) > 1.5 ? 190 : 380; g.globalAlpha = 0.8; g.lineWidth = bump ? 9 : 5; g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox + Math.cos(a) * L, oy + Math.sin(a) * L); g.stroke();
      g.globalAlpha = 0.45; g.lineWidth = bump ? 4 : 2; for (let j = 1; j < 7; j++) for (const s of [-1, 1]) { const px = ox + Math.cos(a) * L * j / 7, py = oy + Math.sin(a) * L * j / 7; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a + s * 0.8) * 62, py + Math.sin(a + s * 0.8) * 62); g.stroke(); }
    }
    g.globalAlpha = 1;
  }), !bump);
}
// 코팅이나 투명한 두께가 없는 재질은 모습이 같은 가벼운 셰이더로 그린다. 걸어 다니는 공간의 화분은 옅은 코팅도 뺀다
let lod = 1; const RICH = ["clearcoat", "sheen", "transmission", "iridescence", "specularIntensity", "specularColor", "ior", "anisotropy"];
const phys = (o) => {
  o = Object.assign({ roughness: 0.55, side: T3.DoubleSide }, o); if (lod < 1 && o.clearcoat <= 0.2) { o.clearcoat = 0; o.roughness *= 0.94; } if (RICH.some((k) => o[k])) return new T3.MeshPhysicalMaterial(o);
  for (const k of ["clearcoat", "clearcoatRoughness", "clearcoatMap", "sheen", "sheenColor", "sheenRoughness", "transmission", "thickness", "ior", "specularIntensity", "specularColor", "iridescence", "anisotropy"]) delete o[k]; return new T3.MeshStandardMaterial(o);
};
const veinB = leafMap("", "", "", true), palmB = palmMap("", "", "", true);
// 잎 뒤로 비친 햇빛과, 무늬로 오려 낸 잎의 매끈한 가장자리
function leafy(m) {
  if (m.alphaMap) Object.assign(m, { alphaTest: 0.5, alphaToCoverage: true, blending: T3.CustomBlending, blendSrc: T3.OneFactor, blendDst: T3.ZeroFactor, blendSrcAlpha: T3.OneFactor, blendDstAlpha: T3.OneMinusSrcAlphaFactor });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader
      .replace("#include <alphatest_fragment>", "#ifdef USE_ALPHATEST\n diffuseColor.a = clamp((diffuseColor.a - 0.5) / max(fwidth(diffuseColor.a), 0.0001) + 0.5, 0.0, 1.0); if (diffuseColor.a <= 0.0) discard;\n#endif")
      .replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n float thru = max(0.0, dot(-normal, directionalLights[0].direction)); reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(0.34, 0.4, 0.1) * (0.25 + 0.75 * thru) * step(0.0001, thru);\n#endif");
  };
  return m;
}
const leafMat = (b, e, v) => phys({ map: leafMap(b, e, v), bumpMap: veinB, bumpScale: 1.2, roughness: 0.52, clearcoat: 0.12, clearcoatRoughness: 0.4, envMapIntensity: 0.42 });
const M = {
  stem: phys({ color: "#6a9a45", roughness: 0.5 }),
  soil: new T3.MeshStandardMaterial({ map: soilTex, bumpMap: soilBump, bumpScale: 2, roughness: 0.97 }),
};
const mesh = (g, m) => new T3.Mesh(g, m);
// ---------- 모양 ----------
// 걸어 다니는 공간에서는 화분이 작게 보이므로 같은 모양을 더 적은 조각으로 만든다
const part = (n) => n > 9 ? Math.round(n * lod) : n;
function grid(nu, nv, f) {
  nu = part(nu); nv = part(nv);
  const p = [], uv = [], ix = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); p.push(q[0], q[1], q[2]); uv.push(i / nu, j / nv); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; ix.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T3.BufferGeometry();
  g.setAttribute("position", new T3.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new T3.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// +x로 뻗는 잎. droop 처짐, fold 접힘, wave 물결
function blade(len, wid, o) {
  o = Object.assign({ droop: 0.35, fold: 0.22, wave: 0.02, peak: 0.8, lobes: 0 }, o); const ph = rnd() * 6;
  return grid(o.nu || 26, o.nv || 10, (t, v) => {
    const s = v * 2 - 1; let w = Math.pow(Math.sin(Math.PI * Math.pow(t, o.peak)), 0.9) * wid / 2 + 0.006 * (1 - t);
    if (o.lobes) w *= 0.66 + 0.34 * Math.abs(Math.sin(t * Math.PI * o.lobes));
    const wob = Math.sin(t * 17 + ph + s * 2) * o.wave * Math.abs(s) * len;
    return [len * t * (1 - o.droop * 0.18 * t), len * (0.22 * t - o.droop * t * t) + Math.abs(s) * w * o.fold * 2 + wob, s * w];
  });
}
function tube(pts, r0, r1, mat, along, round) {
  const c = new T3.CatmullRomCurve3(pts), n = along || part(40), S = round || (lod < 1 ? 7 : 10), g = new T3.TubeGeometry(c, n, 1, S), p = g.attributes.position;
  for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n), r = r0 + (r1 - r0) * i / n; for (let j = 0; j <= S; j++) { const k = i * (S + 1) + j; p.setXYZ(k, q.x + (p.getX(k) - q.x) * r, q.y + (p.getY(k) - q.y) * r, q.z + (p.getZ(k) - q.z) * r); } }
  const m = new T3.Mesh(g, mat || M.stem); m.userData.curve = c; return m;
}


// ---------- 잎 무늬 ----------
function face(draw, mask) { const o = { map: tex(canvas(512, 512, draw), true) }; if (mask) o.alphaMap = tex(canvas(512, 512, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h); mask(g, w, h); })); return o; }
function heart(g, c, wide) { g.fillStyle = c; g.beginPath(); g.moveTo(74, 256); g.bezierCurveTo(-26, 256 - 120 * wide, 60, 256 - 262 * wide, 210, 256 - 236 * wide); g.bezierCurveTo(350, 256 - 205 * wide, 430, 256 - 90 * wide, 506, 256); g.bezierCurveTo(430, 256 + 90 * wide, 350, 256 + 205 * wide, 210, 256 + 236 * wide); g.bezierCurveTo(60, 256 + 262 * wide, -26, 256 + 120 * wide, 74, 256); g.fill(); }
function veins(g, c, n, w, bend) { g.strokeStyle = c; g.lineCap = "round"; for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = 78 + i * 400 / n; g.lineWidth = w; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + bend * 0.45, 256 + s * 90, x + bend, 256 + s * 235); g.stroke(); } g.lineWidth = w * 2.4; g.beginPath(); g.moveTo(60, 256); g.lineTo(505, 256); g.stroke(); }
function wash(g, a, b) { const k = g.createLinearGradient(0, 0, 0, 512); k.addColorStop(0, b); k.addColorStop(0.5, a); k.addColorStop(1, b); g.fillStyle = k; g.fillRect(0, 0, 512, 512); }
const slit = (g) => { g.strokeStyle = g.fillStyle = "#000"; g.lineCap = "round"; for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const x = 128 + i * 66, y = 256 + s * (74 - i * 5); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 26, y + s * 60, x + 40, 256 + s * 300); g.quadraticCurveTo(x + 76, y + s * 80, x + 13, y); g.fill(); g.beginPath(); g.ellipse(x - 6, 256 + s * 42, 15, 6.5, s * 0.8, 0, 7); if (i < 4) g.fill(); } };
const SKIN = {
  pothos: () => face((g) => { wash(g, "#4d9a35", "#3a8429"); g.save(); for (let i = 0; i < 70; i++) { const a = rr(0, 6.28), d = rr(20, 220); g.globalAlpha = rr(0.25, 0.8); g.fillStyle = ["#d6dd7c", "#a9cc58", "#e7e6a0"][i % 3]; g.beginPath(); g.ellipse(230 + Math.cos(a) * d, 256 + Math.sin(a) * d * 0.8, rr(6, 46), rr(3, 10), rr(0.6, 1.3) * (Math.sin(a) > 0 ? 1 : -1), 0, 7); g.fill(); } g.restore(); veins(g, "rgba(190,220,120,.35)", 7, 2.5, 110); }, (g) => heart(g, "#fff", 0.86)),
  monstera: () => face((g) => { wash(g, "#2f7a2c", "#1f5f22"); veins(g, "rgba(170,210,120,.55)", 6, 3.5, 80); }, (g) => { heart(g, "#fff", 1); slit(g); }),
  rubber: () => face((g) => { wash(g, "#255c2b", "#18441f"); veins(g, "rgba(120,170,100,.16)", 20, 1.5, 50); g.strokeStyle = "rgba(170,200,120,.85)"; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 256); g.lineTo(505, 256); g.stroke(); }),
  snake: () => face((g) => { g.fillStyle = "#3d6b40"; g.fillRect(0, 0, 512, 512); for (let x = 0; x < 512; x += 3) { const k = Math.sin(x * 0.11) + Math.sin(x * 0.047 + 2) * 0.8; for (let y = 0; y < 512; y += 16) { const q = k + Math.sin(y * 0.05 + x * 0.06) * 0.5 + rr(-0.35, 0.35); g.globalAlpha = 0.75; g.fillStyle = q > 0.3 ? "#93ae82" : q > -0.3 ? "#567f51" : "#274f2f"; g.fillRect(x, y, 4, 17); } } g.globalAlpha = 1; for (const y of [0, 452]) { g.fillStyle = "#dccf72"; g.fillRect(0, y, 512, 60); } }),
  olive: () => face((g) => { wash(g, "#6f8a58", "#546f45"); g.fillStyle = "#b9c79c"; g.fillRect(0, 246, 512, 20); }),
  succulent: () => face((g) => { const k = g.createLinearGradient(0, 0, 512, 0); k.addColorStop(0, "#b9d6bd"); k.addColorStop(0.62, "#8fbfa9"); k.addColorStop(0.88, "#a9a99a"); k.addColorStop(1, "#d8657a"); g.fillStyle = k; g.fillRect(0, 0, 512, 512); g.globalAlpha = 0.14; speckle(g, 512, 512, 900, ["#fff", "#e9f5ee"], 1, 5); g.globalAlpha = 1; }),
  bark: () => face((g) => { g.fillStyle = "#85735c"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { g.globalAlpha = rr(0.2, 0.6); g.fillStyle = ["#55483a", "#a39178", "#6c5c49"][i % 3]; g.fillRect(rnd() * 512, rnd() * 512, rr(14, 80), rr(1, 4)); } g.globalAlpha = 1; }),
};
const skins = {};
const skin = (k) => skins[k] || (skins[k] = SKIN[k]());

// ---------- 식물 ----------
class Pot {
  constructor() { this.g = new T3.Group(); this.top = new T3.Group(); this.g.add(this.top); this.parts = []; this.mats = []; this.soil = M.soil.clone(); this.wilt = 0; }
  // 마르면 누렇게 변하도록 식물마다 따로 둔 재질
  mat(k, o) { const m = phys(Object.assign({ envMapIntensity: 0.55 }, k ? skin(k) : {}, o)); if (k && k !== "bark") leafy(m); m.userData.c = m.color.clone(); this.mats.push(m); return m; }
  put(obj, at, az, el, sway, sag, parent, pop) { const o = new T3.Group(); o.position.copy(at); o.rotation.order = "YZX"; o.rotation.set(0, az, el); o.add(obj); (parent || this.top).add(o); this.parts.push({ o, az, el, sway, sag, ph: rnd() * 6, pop: pop || 0 }); return o; }
  setWilt(w) { this.wilt = w; for (const m of this.mats) m.color.copy(m.userData.c).lerp(new T3.Color(2, 1.2, 0.55).multiply(m.userData.c), w * 0.62); }
  setWet(w) { this.soil.color.setScalar(1.12 - 0.5 * w); }
  update(now, wind, grow) {
    for (const p of this.parts) { const s = p.pop ? clamp((grow - p.pop) / 0.25, 0.0001, 1) : 1; p.o.scale.setScalar(s); p.o.rotation.z = p.el - this.wilt * p.sag + (Math.sin(now * 0.52 + p.ph) * 0.6 + Math.sin(now * 0.83 + p.ph * 1.9) * 0.25) * p.sway * wind; p.o.rotation.y = p.az + Math.sin(now * 0.39 + p.ph * 1.7) * p.sway * 0.45 * wind; }
    this.top.rotation.z = Math.sin(now * 0.31) * 0.006 * wind;
  }
}
const turn = (pts, mat, n) => { const g = new T3.LatheGeometry(new T3.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], 0)), false, "catmullrom", 0.12).getPoints(90).map((p) => new T3.Vector2(Math.max(0, p.x), p.y)), n || 72); return mesh(g, mat); };
// 화분 턱 바로 아래까지 채운 흙. 굵기가 다른 알갱이와 펄라이트, 종류에 따라 이끼나 마사토를 얹는다
const SOIL_H = (d) => 0.034 + 0.05 * (1 - d * d);
function topsoil(P, e, style) {
  const at = () => { const a = rnd() * 6.2832, d = Math.sqrt(rnd()) * 0.97; return [Math.cos(a) * d * e, Math.sin(a) * d * e, d]; }, o = new T3.Object3D(), c = new T3.Color();
  const lump = (x, z) => 0.007 * Math.sin(x * 23 + 1) * Math.cos(z * 27) + 0.005 * Math.sin(x * 51) * Math.sin(z * 47 + 2);
  const s = mesh(grid(22, 64, (d, a) => { const t = a * 6.2832, x = Math.cos(t) * d * e, z = Math.sin(t) * d * e; return [x, SOIL_H(d) + lump(x, z) * (1 - d * d * d), z]; }), P.soil), u = s.geometry.attributes.uv, p = s.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) * 1.3, p.getZ(i) * 1.3); P.g.add(s);
  const bits = (n, mat, lo, hi, flat, col, lift) => { const m = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 1), mat, n); for (let i = 0; i < n; i++) { const [x, z, d] = at(), r = lo + (hi - lo) * Math.pow(rnd(), 2.2); o.position.set(x * (1 - r), SOIL_H(d) + lump(x, z) + r * lift, z * (1 - r)); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); o.scale.set(r * rr(0.8, 1.3), r * flat, r * rr(0.8, 1.2)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, col(c)); } P.g.add(m); };
  const gravel = style === "sage" || style === "grey";
  bits(gravel ? 90 : 210, P.soil, 0.009, 0.032, 0.75, (c) => c.setScalar(rr(0.55, 1.25)), 0.25);
  if (gravel) bits(230, phys({ roughness: 0.85, envMapIntensity: 0.4 }), 0.016, 0.036, 0.7, (c) => c.setHSL(rr(0.07, 0.12), rr(0.1, 0.28), rr(0.5, 0.82)), 0.4);
  else bits(20, phys({ roughness: 0.95, envMapIntensity: 0.4 }), 0.008, 0.016, 0.9, (c) => c.setHSL(0.11, 0.1, rr(0.8, 0.92)), 0.35);
  // 이끼: 잔 덩어리를 둥글게 모아 포슬포슬하게
  if (style === "clay" || style === "sand") {
    const spots = [[0.7, 0.72, 0.1], [1.25, 0.8, 0.07], [2.6, 0.76, 0.09], [4.3, 0.72, 0.1], [4.85, 0.82, 0.065]], n = 70, m = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 2), phys({ roughness: 1, bumpMap: soilBump, bumpScale: 1.5, envMapIntensity: 0.25 }), n * spots.length); let k = 0;
    for (const [a, d, r] of spots) for (let i = 0; i < n; i++) { const t = rnd() * 6.2832, q = Math.sqrt(rnd()), x = Math.cos(a) * d * e + Math.cos(t) * q * r * 1.25, z = Math.sin(a) * d * e + Math.sin(t) * q * r, g = rr(0.012, 0.024) * (1.15 - q * 0.5); o.position.set(x, SOIL_H(Math.min(1, Math.hypot(x, z) / e)) + 0.02 * (1 - q * q), z); o.rotation.set(rnd() * 6, rnd() * 6, 0); o.scale.set(g, g * 0.85, g); o.updateMatrix(); m.setMatrixAt(k, o.matrix); m.setColorAt(k++, c.setHSL(rr(0.2, 0.25), rr(0.28, 0.42), rr(0.2, 0.34))); }
    P.g.add(m);
  }
}
// 울퉁불퉁한 돌. k에 따라 모양이 다르다
const rock = (k, r, n) => { const g = new T3.SphereGeometry(r, n || 16, Math.round((n || 16) * 0.7)), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i) / r, y = q.getY(i) / r, z = q.getZ(i) / r, f = 1 + 0.17 * Math.sin(x * 2.3 + k) + 0.13 * Math.sin(y * 3.1 + z * 2 + k * 2) + 0.1 * Math.sin(z * 4.2 + x * 1.8 + k * 3); q.setXYZ(i, x * f * r, y * f * r, z * f * r); } g.computeVertexNormals(); return g; };
const pebbles = [0, 1, 2].map((k) => rock(k * 2.1 + 1, 1, 14));
// 손으로 빚은 듯 아주 조금 비뚤게
const byHand = (m, k) => { const q = m.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), y = q.getY(i), z = q.getZ(i), a = Math.atan2(z, x), f = 1 + 0.011 * Math.sin(a * 2 + k) + 0.006 * Math.sin(a * 3 + y * 7 + k * 2); q.setXYZ(i, x * f, y + 0.005 * Math.sin(a * 2 + k * 3) * (y > -0.1 ? 1 : 0), z * f); } return m; };
// 화분 바닥은 y=-h, 흙은 y=0 근처
function vessel(P, r0, r1, h, style) {
  if (P.ground) {
    const R = 0.66, s = mesh(grid(12, 56, (d, a) => { const t = a * 6.2832, k = R * (1 + 0.06 * Math.sin(t * 3 + 1)), x = Math.cos(t) * d * k, z = Math.sin(t) * d * k; return [x, 0.07 * (1 - d * d) - 0.02 * d + 0.01 * Math.sin(x * 19) * Math.cos(z * 23), z]; }), P.soil), u = s.geometry.attributes.uv, q = s.geometry.attributes.position; for (let i = 0; i < u.count; i++) u.setXY(i, q.getX(i) * 0.9, q.getZ(i) * 0.9); P.g.add(s);
    const sm = [phys({ color: "#a9a69a", roughness: 0.85 }), phys({ color: "#8b897f", roughness: 0.9 }), phys({ color: "#c3c0b2", roughness: 0.85 })];
    for (let i = 0; i < 17; i++) rnd(); const keep = seed; for (let a = rnd(), end = a + 6.1, i = 0; a < end; i++) { const k = rnd() < 0.2 ? rr(0.12, 0.17) : rr(0.045, 0.1), d = R * rr(0.96, 1.12), c = mesh(pebbles[i % 3], sm[Math.floor(rnd() * 3)]); if (rnd() > 0.12) { c.scale.set(k * rr(1, 1.4), k * rr(0.55, 0.8), k * rr(0.85, 1.1)); c.rotation.y = rnd() * 6; c.position.set(Math.cos(a) * d, 0.0, Math.sin(a) * d); P.g.add(c); } a += k * 2.1 / R + rr(0, 0.05); } seed = keep;
    if (P.kind === "pothos") { const pillar = mesh(grid(26, 40, (t, v) => { const a = -v * 6.2832, e = 0.36 * (1.12 - 0.22 * t) * (1 + 0.07 * Math.sin(a * 3 + t * 5) + 0.05 * Math.sin(a * 7 + t * 11)); return t > 0.97 ? [0, 1.02, 0] : [Math.cos(a) * e * (t > 0.9 ? 0.86 : 1), t * 1.05 - 0.05, Math.sin(a) * e * (t > 0.9 ? 0.86 : 1)]; }), phys({ color: "#8f9482", roughness: 0.95, bumpMap: soilBump, bumpScale: 2 })); P.g.add(pillar); P.top.position.y = 0.98; }
    return;
  }
  const S = { clay: { color: "#b8623c", roughness: 0.88, bumpMap: soilBump, bumpScale: 0.35 }, white: { color: "#f1eee7", roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3 }, grey: { color: "#9b9a96", roughness: 0.9, bumpMap: soilBump, bumpScale: 0.8 }, ink: { color: "#2d3a40", roughness: 0.4, clearcoat: 0.35 }, sage: { color: "#8da58f", roughness: 0.36, clearcoat: 0.6, clearcoatRoughness: 0.25 }, sand: { color: "#d9c3a2", roughness: 0.75 } }[style];
  const m = phys(Object.assign({ envMapIntensity: 0.8 }, S)), lip = style === "clay", hand = P.no * 2.1 + h * 9; m.color.offsetHSL(0.018 * Math.sin(P.no * 2.4), 0.05 * Math.sin(P.no * 1.7), 0.05 * Math.sin(P.no * 3.1));
  P.g.add(byHand(turn(lip ? [[0, -h], [r0 * 0.96, -h], [r0, -h + 0.03], [r1 * 0.96, -0.2], [r1 * 1.08, -0.19], [r1 * 1.1, -0.16], [r1 * 1.1, 0.05], [r1 * 1.07, 0.08], [r1 * 1.0, 0.07], [r1 * 0.97, -0.1]] : [[0, -h], [r0 * 0.93, -h], [r0, -h + 0.05], [r1, 0.03], [r1 * 0.985, 0.075], [r1 * 0.94, 0.07], [r1 * 0.92, -0.1]], m), hand));
  if (lip || style === "grey") P.g.add(byHand(turn([[0, -h - 0.03], [r0 * 1.24, -h - 0.03], [r0 * 1.38, -h + 0.07], [r0 * 1.32, -h + 0.075], [r0 * 1.2, -h + 0.01], [0, -h + 0.005]], m), hand + 1));
  // 모종의 생김새가 달라지지 않도록 난수 순서를 지킨다
  for (let i = 0; i < 120; i++) rnd(); const keep = seed; topsoil(P, r1 * (lip ? 0.985 : 0.93), style); seed = keep; P.top.position.y = 0.05;
}
// 잎맥 방향으로 휘는 사각 판. 모양은 alphaMap이 잘라 낸다
function plate(len, wid, droop, cup, wob) { const ph = rnd() * 6; return grid(22, 14, (t, v) => { const s = v * 2 - 1; return [len * t * (1 - droop * 0.2 * t) - len * 0.1, -droop * len * t * t + Math.abs(s) * wid * cup + Math.sin(t * 7 + s * 3 + ph) * wob * len, s * wid / 2]; }); }
const GROW = {
  olive(P, g) {
    vessel(P, 0.36, 0.5, 0.86, "clay"); const H = 0.62 + 0.42 * g, bark = P.mat("bark", { roughness: 0.95 }), leaf = P.mat("olive", { roughness: 0.58 }), wood = P.mat(null, { color: "#77745a", roughness: 0.8 });
    const tr = tube([V(0, -0.05, 0), V(0.05, H * 0.3, 0.02), V(-0.04, H * 0.65, -0.02), V(0.02, H, 0)], 0.062 + 0.02 * g, 0.036, bark); P.top.add(tr);
    const n = Math.round(13 + 23 * g), R = 0.4 + 0.24 * g, lg = blade(0.17, 0.037, { droop: 0.12, fold: 0.1, wave: 0, peak: 0.95, nu: 9, nv: 4 }), o = new T3.Object3D(), c = new T3.Color(), fruit = P.mat(null, { color: "#3c2a3f", roughness: 0.25, clearcoat: 0.7 });
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, el = Math.asin(1 - 1.35 * k), L = R * rr(0.82, 1.12), at = V(0.01, H * (1 - 0.22 * k), 0), b = new T3.Group(), pts = [V(0, 0, 0), V(L * 0.5, L * 0.07, 0), V(L, -L * 0.03, 0)], tw = tube(pts, 0.014, 0.004, wood); b.add(tw);
      const N = 24, im = new T3.InstancedMesh(lg, leaf, N); for (let j = 0; j < N; j++) { const t = 0.22 + 0.78 * Math.floor(j / 2) / (N / 2 - 1), q = tw.userData.curve.getPointAt(t); o.position.copy(q); o.rotation.order = "YZX"; o.rotation.set(rr(-0.7, 0.7), (j % 2 ? 1 : -1) * rr(0.6, 1.1), rr(-0.2, 0.75)); if (j > N - 3) o.rotation.set(0, j % 2 ? 0.3 : -0.3, 0.1); o.scale.setScalar(rr(0.75, 1.15)); o.updateMatrix(); im.setMatrixAt(j, o.matrix); im.setColorAt(j, c.setHSL(rr(0.2, 0.27), rr(0.1, 0.3), rr(0.72, 0.98))); } im.castShadow = im.receiveShadow = true; b.add(im);
      if (g > 0.55 && i % 4 === 1) for (let j = 0; j < 2; j++) { const f = mesh(new T3.SphereGeometry(0.03, 18, 14), fruit); f.scale.y = 1.35; f.position.copy(tw.userData.curve.getPointAt(0.45 + j * 0.2)).add(V(0, -0.06, 0.02)); b.add(f); }
      P.put(b, at, i * 2.4, el, 0.035, 0.5);
    }
  },
  pothos(P, g) {
    vessel(P, 0.36, 0.47, 0.66, "white"); const L = P.mat("pothos", { roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.35 }), st = P.mat(null, { color: "#7fa84a", roughness: 0.5 });
    const n = Math.round(10 + 12 * g); for (let i = 0; i < n; i++) { const a = i * 2.4, k = Math.sqrt((i + 0.5) / n), b = new T3.Group(), l = 0.2 + 0.3 * (1 - k * 0.3), h = 0.16 + 0.34 * (1 - k); const s = tube([V(0, 0, 0), V(0.05 + k * 0.12, h * 0.7, 0), V(0.1 + k * 0.28, h, 0)], 0.011, 0.008, st); b.add(s); const f = mesh(plate(l * 0.95, l * 0.82, 0.28, 0.1, 0.02), L); f.position.set(0.1 + k * 0.28, h, 0); f.rotation.z = 0.15 - k * 0.5; b.add(f); P.put(b, V(0, 0, 0), a, 0, 0.03, 0.55); }
    const vines = Math.min(8, Math.round(3 + 5 * g)); for (let i = 0; i < vines; i++) {
      const a = [-1.25, -0.35, -2.1, 0.35, -2.9, -1.7, -0.8, 2.6][i], len = (0.35 + 0.8 * g) * [1, 0.82, 0.9, 0.7, 0.75, 0.62, 0.55, 0.6][i], r = 0.5, b = new T3.Group(), pts = [V(0.16, 0.02, 0), V(r * 0.8, 0.17, 0), V(r + 0.07, 0.05, 0), V(r + 0.1, -len * 0.45, 0.04), V(r + 0.07, -len, -0.05)], t = tube(pts, 0.014, 0.008, st); b.add(t);
      const m = Math.round(4 + len * 6); for (let j = 0; j < m; j++) { const u = 0.3 + 0.7 * j / (m - 1), q = t.userData.curve.getPointAt(u), l = rr(0.25, 0.32) * (1.12 - u * 0.35), f = new T3.Group(), pl = mesh(plate(l, l * 0.84, 0.3, 0.1, 0.02), L); f.position.copy(q); f.rotation.order = "YZX"; f.rotation.set((j % 2 ? 1 : -1) * 0.35, (j % 2 ? 1 : -1) * rr(0.5, 0.95), u > 0.42 ? rr(-0.95, -0.6) : 0.1); f.add(pl); b.add(f); }
      P.put(b, V(0, 0, 0), a, 0, 0.012, 0.05);
    }
  },
  monstera(P, g) {
    vessel(P, 0.4, 0.5, 0.78, "sand"); const L = P.mat("monstera", { roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.4, envMapIntensity: 0.4 }), st = P.mat(null, { color: "#5f9440", roughness: 0.5 }), n = Math.round(5 + 7 * g);
    for (let i = 0; i < n; i++) { const k = i / (n - 1), a = i * 2.4 - 1.2, h = (0.62 + 0.72 * g) * (1.06 - k * 0.62) + (P.ground ? 0.34 : 0), out = 0.16 + 0.42 * k, l = (0.46 + 0.28 * g) * rr(0.88, 1.08), b = new T3.Group(); b.add(tube([V(0.03, -0.03, 0), V(out * 0.35, h * 0.6, 0), V(out, h, 0)], 0.022, 0.014, st)); const f = new T3.Group(), pl = mesh(plate(l, l * 0.98, 0.26, 0.05, 0.016), L); f.position.set(out, h, 0); f.rotation.order = "YZX"; f.rotation.set(rr(-0.3, 0.3), rr(-0.35, 0.35), -0.5 - rr(0, 0.25)); f.add(pl); b.add(f); P.put(b, V(0, 0, 0), a, 0, 0.022, 0.3); }
  },
  snake(P, g) {
    vessel(P, 0.38, 0.42, 0.7, "grey"); const L = P.mat("snake", { roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.4 }), n = Math.round(6 + 8 * g);
    for (let i = 0; i < n; i++) { const a = i * 2.4 + 0.4, k = Math.sqrt(i / n), h = (0.78 + 0.72 * g) * (1.1 - k * 0.5) * rr(0.86, 1.1), w = 0.15 + 0.03 * g, tw = rr(-0.9, 0.9), ph = rnd() * 6; const q = mesh(grid(40, 12, (t, v) => { const s = v * 2 - 1, W = w * (0.62 + 0.6 * Math.sin(Math.PI * Math.min(1, t * 0.72 + 0.12))) * Math.pow(Math.max(0, 1 - Math.pow(t, 7)), 0.6) * 0.72, r = tw * t, x = s * W, d = 0.3 * W * s * s; return [h * t, Math.cos(r) * d - Math.sin(r) * x + Math.sin(t * 3 + ph) * 0.02, Math.sin(r) * d + Math.cos(r) * x]; }), L); P.put(q, V(Math.cos(a) * k * 0.2, -0.03, -Math.sin(a) * k * 0.2), a + 0.2, 1.5 - k * 0.24, 0.006, 0.2); }
  },
  rubber(P, g) {
    vessel(P, 0.37, 0.46, 0.8, "ink"); const L = P.mat("rubber", { roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.42 }), st = P.mat(null, { color: "#6d5a42", roughness: 0.8 }), red = P.mat(null, { color: "#a8432f", roughness: 0.4 }), H = 0.62 + 0.6 * g, n = Math.round(9 + 11 * g), t = tube([V(0, -0.05, 0), V(0.03, H * 0.4, 0), V(-0.01, H, 0)], 0.042, 0.024, st); P.top.add(t);
    for (let i = 0; i < n; i++) { const k = i / (n - 1), q = t.userData.curve.getPointAt(0.16 + 0.83 * k), l = (0.5 + 0.1 * g) * (1.05 - k * 0.3), b = new T3.Group(); b.add(tube([V(0, 0, 0), V(0.05, 0.03, 0), V(0.11, 0.05, 0)], 0.013, 0.011, red)); const f = mesh(blade(l, l * 0.6, { droop: 0.55, fold: 0.1, wave: 0.006, peak: 0.95 }), L); f.position.set(0.1, 0.05, 0); b.add(f); P.put(b, q, i * 2.4 + 0.3, 0.34 + k * 0.62, 0.02, 0.6); }
    const bud = mesh(new T3.ConeGeometry(0.022, 0.24, 16), red); bud.position.set(-0.01, H + 0.1, 0); P.top.add(bud);
  },
  succulent(P, g) {
    vessel(P, 0.36, 0.52, 0.46, "sage"); const L = P.mat("succulent", { roughness: 0.5, clearcoat: 0.12, sheen: 0.5, sheenColor: C("#e8fff4"), sheenRoughness: 0.5 }), rose = (x, z, S, n) => { const b = new T3.Group(); b.position.set(x, 0.05, z); P.top.add(b);
      for (let i = 0; i < n; i++) { const k = i / n, l = S * (1 - 0.72 * k), w = l * 0.5, q = mesh(grid(20, 20, (t, v) => { const a = v * 6.2832, e = Math.pow(Math.sin(Math.PI * Math.pow(t * 0.985 + 0.007, 1.75)), 0.62) * w * 0.52 + 0.01 * (1 - t), cs = Math.cos(a), sn = Math.sin(a); return [l * t, l * 0.24 * t * t + sn * e * (sn > 0 ? 0.2 : 0.42) + cs * cs * e * 0.12, cs * e]; }), L); P.put(q, V(0, 0.05 * S + k * 0.17 * S, 0), i * 2.4, 0.08 + k * 1.2, 0.004, 0.14, b); } };
    rose(0, 0, 0.4 + 0.14 * g, Math.round(22 + 16 * g)); if (g > 0.35) rose(0.33, 0.24, 0.17 + 0.05 * g, 16); if (g > 0.6) rose(-0.34, 0.2, 0.17, 15); if (g > 0.85) rose(-0.06, 0.4, 0.13, 13);
  },
};
const FOOT = { olive: 0.86, pothos: 0.66, monstera: 0.78, snake: 0.7, rubber: 0.8, succulent: 0.46 };
const footTex = tex(canvas(128, 128, (g) => { const k = g.createRadialGradient(64, 64, 30, 64, 64, 64); k.addColorStop(0, "rgba(255,255,255,1)"); k.addColorStop(0.35, "rgba(255,255,255,.55)"); k.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = k; g.fillRect(0, 0, 128, 128); }), true);
let tanks = null;
const small = (...a) => { lod = 0.55; try { return makePot(...a); } finally { lod = 1; } };
// 깊이를 쓰지 않는 유리는 앞뒷면을 한 번에 그린다
const once = (root) => root.traverse((o) => { for (const m of o.material ? [].concat(o.material) : []) if (m.transparent && !m.depthWrite && m.side === T3.DoubleSide) m.forceSinglePass = true; });
function makePot(kind, g, n, ground, shoal) {
  if (window.TANKS[kind]) {
    tanks = tanks || window.makeTanks({ T3, V, C, mesh, phys, tex, canvas, tube, grid, soilBump, woodTex, rock, rnd, rr, clamp }); seed = 300 + kind.length * 37 + kind.charCodeAt(0) + (n || 0) * 211; const P = new Pot(); P.kind = kind; P.no = n || 0; P.shoal = shoal; tanks.dress(P); tanks.GROW[kind](P, clamp(g, 0, 1.2)); P.g.traverse((o) => { if (o.isMesh) { o.castShadow = !o.userData.clear; o.receiveShadow = !o.userData.clear; } });
    const q = mesh(new T3.PlaneGeometry(P.span[0] * 2.9, P.span[1] * 2.9).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ map: footTex, color: "#2b1606", transparent: true, depthWrite: false, toneMapped: false, opacity: 0.5 })); q.position.y = 0.004 - P.foot; P.g.add(q); P.g.position.y = P.foot; P.height = P.foot + P.soilAt; P.tall = P.foot + P.rim; return P;
  }
  seed = 300 + kind.length * 37 + kind.charCodeAt(0) + (n || 0) * 211; const P = new Pot(), lift = kind === "pothos" && !ground ? 0.56 : 0; P.ground = !!ground; P.kind = kind; P.no = n || 0; GROW[kind](P, clamp(g, 0, 1.7));
  if (lift) { const w = phys({ map: woodTex, roughness: 0.55, envMapIntensity: 0.6 }); for (const [y, h, r] of [[-FOOT.pothos - 0.06, 0.07, 0.44]]) { const d = mesh(new T3.CylinderGeometry(r, r, h, 64), w); d.position.y = y; P.g.add(d); } for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.6, l = mesh(new T3.CylinderGeometry(0.032, 0.022, 0.5, 20), w); l.position.set(Math.cos(a) * 0.34, -FOOT.pothos - 0.32, Math.sin(a) * 0.34); l.rotation.set(Math.sin(a) * 0.1, 0, -Math.cos(a) * 0.1); P.g.add(l); } }
  P.g.position.y = ground ? 0 : FOOT[kind] + lift + 0.03; if (ground) P.g.scale.setScalar(1.12); P.g.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } }); P.height = P.g.position.y + (ground && kind === "pothos" ? 1.05 : 0); if (!ground) { const r = { olive: 0.5, pothos: 0.52, monstera: 0.43, snake: 0.52, rubber: 0.4, succulent: 0.39 }[kind], q = mesh(new T3.PlaneGeometry(r * 3.1, r * 3.1).rotateX(-Math.PI / 2), new T3.MeshBasicMaterial({ map: footTex, color: "#2b1606", transparent: true, depthWrite: false, toneMapped: false, opacity: 0.5 })); q.position.y = 0.004 - P.g.position.y; P.g.add(q); }
  P.g.updateMatrixWorld(true); P.tall = new T3.Box3().setFromObject(P.top).max.y; return P;
}
// ---------- 물뿌리개 ----------
function wateringCan() {
  const g = new T3.Group(), m = phys({ color: "#f3f1ec", roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.15 }), b = phys({ color: "#c79a56", roughness: 0.25, metalness: 0.9 });
  g.add(turn([[0, -0.24], [0.25, -0.24], [0.27, -0.2], [0.23, 0.2], [0.2, 0.24], [0.17, 0.235], [0.19, 0.19]], m)); g.add(tube([V(-0.2, -0.13, 0), V(-0.42, -0.02, 0), V(-0.62, 0.27, 0), V(-0.72, 0.33, 0)], 0.045, 0.024, m)); g.add(tube([V(0.17, 0.2, 0), V(0.42, 0.32, 0), V(0.5, 0.02, 0), V(0.24, -0.14, 0)], 0.022, 0.022, b));
  const rose = mesh(new T3.CylinderGeometry(0.07, 0.03, 0.08, 32), b); rose.position.set(-0.755, 0.35, 0); rose.rotation.z = 1.1; g.add(rose); g.traverse((o) => { o.castShadow = true; }); g.visible = false; return g;
}
const woodTex = tex(canvas(1024, 512, (g, w, h) => { g.fillStyle = "#c69c6d"; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const y = rnd() * h; g.globalAlpha = rr(0.06, 0.3); g.strokeStyle = ["#8e6238", "#dcb88a", "#a5784a"][i % 3]; g.lineWidth = rr(0.6, 3.4); g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rr(-9, 9), w * 0.65, y + rr(-9, 9), w, y); g.stroke(); } g.globalAlpha = 1; }), true);
// 넓은 판재 몇 장을 이어 붙인 탁자. 결이 옹이를 돌아 흐른다
const tableTex = () => tex(canvas(2048, 1024, (g, w, h) => {
  const keep = seed; seed = 417; let y0 = 0; const cuts = [0.19, 0.44, 0.61, 0.83, 1];
  cuts.forEach((c, k) => { const y1 = c * h, H = y1 - y0, knots = Array.from({ length: k % 2 ? 2 : 1 }, () => [rnd() * w, y0 + H * rr(0.25, 0.75), rr(9, 20)]); g.save(); g.beginPath(); g.rect(0, y0, w, H); g.clip(); g.fillStyle = ["#caa172", "#c0946a", "#d0a97c", "#c59a6b", "#bd9063"][k]; g.fillRect(0, y0, w, H);
    const f = rr(0, 6), amp = rr(10, 24); for (let y = y0 - 40; y < y1 + 40; y += rr(2.2, 9)) { g.globalAlpha = rr(0.07, 0.26); g.strokeStyle = ["#845a33", "#e0bf94", "#9a7047"][Math.floor(rnd() * 3)]; g.lineWidth = rr(0.6, 2.6); g.beginPath(); for (let x = 0; x <= w; x += 32) { let Y = y + amp * Math.sin(x / w * 6.2832 + f) + amp * 0.4 * Math.sin(x / w * 12.566 + f * 2 + y * 0.01); for (const [kx, ky, R] of knots) for (const o of [-w, 0, w]) { const dx = (x - kx - o) / (R * 5), dy = Y - ky; Y += Math.sign(dy || 1) * R * 1.5 * Math.exp(-dx * dx) * Math.exp(-Math.abs(dy) / (R * 2.6)); } g[x ? "lineTo" : "moveTo"](x, Y); } g.stroke(); }
    for (const [kx, ky, R] of knots) for (let i = 7; i > 0; i--) { g.globalAlpha = 0.2; g.fillStyle = i % 2 ? "#6b4526" : "#8d6038"; g.beginPath(); g.ellipse(kx, ky, R * i / 7 * 1.25, R * i / 7 * 0.72, 0.1, 0, 7); g.fill(); }
    g.globalAlpha = 0.5; g.fillStyle = "#5d3f26"; g.fillRect(0, y0, w, 1.6); g.globalAlpha = 0.25; g.fillStyle = "#f0d8b4"; g.fillRect(0, y0 + 1.6, w, 1.4); g.restore(); y0 = y1; }); g.globalAlpha = 1; seed = keep;
}), true);
// ---------- 무대 ----------
function makeStage(w, h, ratio, cvs) {
  const r = new T3.WebGLRenderer({ antialias: true, alpha: true, canvas: cvs, powerPreference: "high-performance" }); r.setPixelRatio(ratio); r.setSize(w, h, false); r.toneMapping = T3.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = T3.PCFSoftShadowMap; r.setClearColor(0, 0);
  const s = new T3.Scene(), env = new T3.Scene(), box = (c, k, x, y, z, a, b) => { const m = mesh(new T3.PlaneGeometry(a, b), new T3.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: T3.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  env.add(mesh(new T3.SphereGeometry(20, 24, 16), new T3.MeshBasicMaterial({ color: "#a3a9ad", side: T3.BackSide }))); box("#ffffff", 7, -6, 5, 5, 5, 7); box("#e4efff", 3, 7, 3, 2, 3, 8); box("#ffe9c8", 2.5, 0, 5, -8, 9, 3); box("#5a4a3a", 1, 0, -8, 0, 20, 20);
  const pm = new T3.PMREMGenerator(r); s.environment = pm.fromScene(env, 0.03).texture;
  // 실제 하늘과 방을 찍은 사진에서 빛을 가져온다. 사진이 오기 전에는 위의 기본 빛을 쓴다
  const skies = {}, asked = new Map(), glow = (sc, name) => { asked.set(sc, name); const q = skies[name]; if (q && q.tex) { sc.environment = q.tex; return; } if (q) return; const im = new Image(); skies[name] = {}; im.onload = () => {
    const W = 1024, H = 512, c = canvas(W, H, (g) => g.drawImage(im, 0, 0, W, H)), d = c.getContext("2d").getImageData(0, 0, W, H).data, lut = new Uint16Array(256), a = new Uint16Array(W * H * 4); for (let i = 0; i < 256; i++) lut[i] = T3.DataUtils.toHalfFloat(Math.pow(i / 255, 3) * 16);
    for (let y = 0; y < H; y++) for (let x = 0, p = y * W * 4, o = (H - 1 - y) * W * 4; x < W; x++, p += 4, o += 4) { a[o] = lut[d[p]]; a[o + 1] = lut[d[p + 1]]; a[o + 2] = lut[d[p + 2]]; a[o + 3] = 15360; }
    const t = new T3.DataTexture(a, W, H, T3.RGBAFormat, T3.HalfFloatType); t.mapping = T3.EquirectangularReflectionMapping; t.minFilter = t.magFilter = T3.LinearFilter; t.needsUpdate = true; skies[name].tex = pm.fromEquirectangular(t).texture; t.dispose(); for (const [k, v] of asked) if (v === name) k.environment = skies[name].tex; if (GARDEN.wake) GARDEN.wake();
  }; im.onerror = () => { delete skies[name]; }; im.src = "light/" + name + ".webp"; };
  const key = new T3.DirectionalLight("#fff0da", 2.6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.bias = -0.0006; key.shadow.normalBias = 0.018; Object.assign(key.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.2, near: 1, far: 15 }); s.add(key, key.target);
  const rim = new T3.DirectionalLight("#d8e8ff", 1.3); s.add(rim, rim.target);
  const sky = new T3.HemisphereLight("#ffffff", "#6b5a44", 0.5); s.add(sky);
  const sunAt = V(-3.2, 5.8, 4.4), aim = (x) => { key.position.set(x + sunAt.x, sunAt.y, sunAt.z); key.target.position.set(x, 0.9, 0); rim.position.set(x + 4, 3.5, -5); rim.target.position.set(x, 0.8, 0); }; aim(0);
  return { r, s, glow, cam: new T3.PerspectiveCamera(24, w / h, 0.1, 80), key, rim, sky, aim, sunAt };
}

// 시간대별 빛. wall 벽(위, 가운데, 아래), sun 벽에 드는 창빛
const LIGHT = {
  dawn: { at: [-4.3, 2.9, 4.2], key: "#ffe0b0", k: 2.6, rim: "#ffd9d0", sky: 0.45, ex: 1.05, wall: ["#d9d2d2", "#ead9c8", "#d9c3a9"], sun: "#ffdda6", lit: 0.62, lean: 0.62 },
  day: { at: [-3.5, 3.9, 4.5], key: "#fff0da", k: 2.7, rim: "#d8e8ff", sky: 0.55, ex: 1.06, wall: ["#cfd7cf", "#dedbcd", "#d3c6b0"], sun: "#fffaea", lit: 0.62, lean: 0.34 },
  dusk: { at: [4.1, 2.8, 4.3], key: "#ffbb85", k: 2.8, rim: "#b8a0ff", sky: 0.35, ex: 0.95, wall: ["#40394f", "#6e5158", "#5f423d"], sun: "#ff9d62", lit: 0.5, lean: -0.7 },
  night: { at: [-3.3, 3.5, 4.2], key: "#ffd9a8", k: 1.9, rim: "#8fa9ff", sky: 0.3, ex: 0.98, wall: ["#161c26", "#272e38", "#26231f"], sun: "#9dbcf5", lit: 0.17, lean: 0.26, lamp: 0.34 },
};
// 해에서 본 깊이 그림을 벽면에 펴서 흐리게 만든다. 작은 그림에 그려 두 번 번지게 해 거친 점이 없다
const WALL_V = "varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const WALL_A = `
uniform sampler2D shadeMap; uniform mat4 castAt; uniform vec4 area; varying vec2 v;
void main() {
  vec4 q = castAt * vec4(area.xy + v * area.zw, -1.3, 1.0); q.xyz /= q.w; float sum = 0.0;
  for (int i = 0; i < 32; i++) { float f = float(i), r = sqrt((f + 0.5) / 32.0) * 0.013, a = f * 2.39996; vec2 u = q.xy + vec2(cos(a), sin(a)) * r; float d = dot(texture2D(shadeMap, u), vec4(255.0 / 256.0 / vec3(16777216.0, 65536.0, 256.0), 255.0 / 256.0)); sum += u.x < 0.0 || u.x > 1.0 || u.y < 0.0 || u.y > 1.0 ? 1.0 : smoothstep(q.z - 0.008, q.z - 0.002, d); }
  gl_FragColor = vec4(vec3(sum / 32.0), 1.0);
}`, WALL_B = `
uniform sampler2D src; uniform vec2 px; varying vec2 v;
void main() { float s = 0.0, k = 0.0; for (int y = -2; y <= 2; y++) for (int x = -2; x <= 2; x++) { vec2 o = vec2(float(x), float(y)); float w = exp(-dot(o, o) * 0.28); s += texture2D(src, v + o * px).r * w; k += w; } gl_FragColor = vec4(vec3(s / k), 1.0); }`;
function wallShadow(r) {
  const W = 512, H = 320, rt = () => new T3.WebGLRenderTarget(W, H, { depthBuffer: false }), a = rt(), b = rt(), s = new T3.Scene(), cam = new T3.Camera(), area = new T3.Vector4(0, -1.7, 1, 5.4);
  const mk = (f, u) => new T3.ShaderMaterial({ vertexShader: WALL_V, fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false }), A = mk(WALL_A, { shadeMap: { value: null }, castAt: { value: new T3.Matrix4() }, area: { value: area } }), B = mk(WALL_B, { src: { value: a.texture }, px: { value: new T3.Vector2(1.2 / W, 1.2 / H) } });
  const q = mesh(new T3.PlaneGeometry(2, 2), A); q.frustumCulled = false; s.add(q);
  return { map: b.texture, area, draw(light, x, half) { if (!light.map) return false; area.x = x - half - 1; area.z = half * 2 + 2; A.uniforms.shadeMap.value = light.map.texture; A.uniforms.castAt.value.copy(light.matrix); const d = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; q.material = A; r.setRenderTarget(a); r.render(s, cam); q.material = B; r.setRenderTarget(b); r.render(s, cam); r.setRenderTarget(null); r.shadowMap.needsUpdate = d; return true; } };
}
const BACK = `
uniform sampler2D pic; uniform vec2 size; uniform float unit, lookY, shift, now, house, aspect, lit, lean, lamp, rain, calm, near, breath, gray, snow; uniform vec3 w0, w1, w2, sun;
uniform sampler2D soft; uniform vec4 area; uniform float hasCast;
varying vec2 vUv; varying vec3 ray;
float h1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  vec2 p = (vUv - 0.5) * size / unit / near; vec3 c;
  if (house < 0.5) {
    float y = vUv.y; c = mix(w1, w0, smoothstep(0.45, 1.0, y)); c = mix(w2, c, smoothstep(0.0, 0.42, y));
    vec3 w = cameraPosition + ray * ((-1.3 - cameraPosition.z) / ray.z); p = w.xy;
    vec2 su = (p - area.xy) / area.zw; float shade0 = hasCast < 0.5 || su.x < 0.0 || su.x > 1.0 || su.y < 0.0 || su.y > 1.0 ? 1.0 : texture2D(soft, su).r;
    // 위로 갈수록 옅어지는 햇빛 한 겹과 실제 화분 그림자만 둔다
    float light = smoothstep(3.0, 0.9, p.y + (p.x - shift) * lean * 0.45) * (1.0 - 0.82 * max(rain, gray)) * shade0;
    c *= mix(vec3(0.86, 0.835, 0.815), vec3(1.0), shade0); c = mix(c, c * 0.25 + sun * 0.8, light * lit * 0.85);
    c += vec3(1.0, 0.72, 0.4) * lamp * exp(-dot(p - vec2(shift - 1.5, 2.1), p - vec2(shift - 1.5, 2.1)) * 0.24);
    c *= 1.0 - 0.1 * max(rain, gray);
  } else {
    float a = size.x / size.y; vec2 uv = vUv - 0.5; if (a > aspect) uv.y *= aspect / a; else uv.x *= a / aspect;
    uv /= mix(1.04, near, 0.5) * 1.04; uv.x += clamp(shift * 0.004, -0.02, 0.05); uv += 0.5;
    vec3 g = texture2D(pic, uv).rgb; float leaf = smoothstep(0.02, 0.14, g.g - max(g.r, g.b));
    uv += leaf * calm * vec2(sin(now * 0.7 + uv.y * 26.0 + uv.x * 9.0), cos(now * 0.55 + uv.x * 22.0)) * vec2(0.0016, 0.0009); c = texture2D(pic, uv).rgb;
    float beam = 0.0; for (int i = 0; i < 4; i++) { float f = float(i), d = vUv.x * size.x / size.y - vUv.y * 0.55 - 0.05 - f * 0.34 - 0.03 * sin(now * 0.08 * calm + f * 2.0); beam += smoothstep(0.1 + 0.03 * f, 0.0, abs(d)) * (0.55 + 0.45 * sin(now * 0.13 * calm + f * 1.7)); }
    c += sun * beam * lit * 0.17 * smoothstep(0.1, 0.9, vUv.y) * (1.0 - max(rain, gray));
    c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(0.94, 0.98, 1.03), 0.5 * gray * (1.0 - rain)) * (1.0 - 0.14 * gray * (1.0 - rain));
    if (snow > 0.01) { float q = 0.0; for (int i = 0; i < 3; i++) { float f = float(i); vec2 s = vec2(vUv.x * size.x / size.y, vUv.y) * (11.0 + f * 7.0); s.y += now * mix(0.15, 0.55 + 0.15 * f, calm); s.x += sin(now * 0.3 * calm + f * 2.0 + s.y * 0.6) * 0.3; vec2 id = floor(s); float k = h1(id.x * 1.7 + id.y * 57.0 + f * 9.0); q += smoothstep(0.1, 0.03, length(fract(s) - 0.5 - vec2(k - 0.5, h1(k * 91.0) - 0.5) * 0.6)) * step(0.35, k); } c = mix(c, vec3(0.97, 0.98, 1.0), clamp(q, 0.0, 1.0) * 0.75 * snow * (1.0 - leaf) * smoothstep(0.3, 0.6, vUv.y)); }
    if (rain > 0.01) {
      float open = 1.0 - leaf, r = 0.0;
      for (int i = 0; i < 3; i++) { float f = float(i), n = 70.0 + f * 46.0, x = (vUv.x * size.x / size.y + vUv.y * 0.05) * n, k = h1(floor(x) + f * 91.0), y = fract(vUv.y * (1.1 + f * 0.5) + now * (1.5 + k * 0.7) * mix(0.2, 1.0, calm) + k * 7.0); r += smoothstep(0.42, 0.5, fract(x)) * smoothstep(0.58, 0.5, fract(x)) * smoothstep(0.0, 0.02, y) * smoothstep(0.2, 0.02, y) * step(0.45, k); }
      c = mix(c, vec3(dot(c, vec3(0.3, 0.55, 0.15))) * vec3(0.92, 0.97, 1.02), 0.34 * rain) * (1.0 - 0.12 * rain); c += vec3(0.75, 0.85, 0.95) * r * 0.2 * rain * open * smoothstep(0.25, 0.6, vUv.y);
    }
  }
  c *= 1.0 + breath * 0.05;
  c += (h1(dot(gl_FragCoord.xy, vec2(0.0137, 0.713))) - 0.5) / 255.0;
  gl_FragColor = vec4(c, 1.0);
}`;

// ---------- 나비와 빛 점 ----------
// 몇 번 젓고 길게 미끄러진다
const dotTex = tex(canvas(64, 64, (g) => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, "#fff"); k.addColorStop(0.3, "rgba(255,255,255,.6)"); k.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = k; g.fillRect(0, 0, 64, 64); }), true);

// ---------- 내 정원 ----------
const HOUSE_ASPECT = 1.6;
window.startScene = function (D) {
  const el = (id) => document.getElementById(id), cv = el("c"), still = matchMedia("(prefers-reduced-motion: reduce)"), clock = new T3.Clock(), T = () => window.MANUAL ? window.CLOCK || 0 : clock.getElapsedTime(), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  let ratio = Math.min(2, devicePixelRatio || 1); const st = makeStage(innerWidth, innerHeight, ratio, cv);
  st.r.shadowMap.autoUpdate = false;
  const gap = () => (D.theme === "house" ? 2.9 : 2.35), LONG = 64, MID = 24;

  const U = { pic: { value: null }, size: { value: new T3.Vector2(1, 1) }, unit: { value: 100 }, lookY: { value: 1 }, shift: { value: 0 }, now: { value: 0 }, house: { value: 0 }, aspect: { value: HOUSE_ASPECT }, lit: { value: 0 }, lean: { value: 0.4 }, lamp: { value: 0 }, rain: { value: 0 }, calm: { value: 1 }, near: { value: 1 }, breath: { value: 0 }, gray: { value: 0 }, snow: { value: 0 }, soft: { value: null }, area: { value: new T3.Vector4(0, 0, 1, 1) }, hasCast: { value: 0 }, inv: { value: new T3.Matrix4() }, w0: { value: V(1, 1, 1) }, w1: { value: V(1, 1, 1) }, w2: { value: V(1, 1, 1) }, sun: { value: V(1, 1, 1) } };
  const back0 = mesh(new T3.PlaneGeometry(2, 2), new T3.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: "uniform mat4 inv; varying vec2 vUv; varying vec3 ray; void main() { vUv = uv; vec4 f = inv * vec4(position.xy, 1.0, 1.0); ray = f.xyz / f.w - cameraPosition; gl_Position = vec4(position.xy, 1.0, 1.0); }", fragmentShader: BACK })); back0.frustumCulled = false; back0.renderOrder = -1000; st.s.add(back0);
  const pics = {}, raw = (h) => { const n = parseInt(h.slice(1), 16); return V((n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255); };
  const picOf = (tod) => pics[tod] || (pics[tod] = new T3.TextureLoader().load("house-" + tod + ".webp", (t) => { t.generateMipmaps = false; t.minFilter = T3.LinearFilter; t.needsUpdate = true; wake(); }));

  // 내 방: 보는 쪽까지 이어지는 넓은 나무 탁자
  const DEEP = 9.4;
  const tm = tableTex(); tm.repeat.set(LONG / 9, DEEP / 4.6); const room = new T3.Group(), table = mesh(new T3.BoxGeometry(LONG, 0.16, DEEP), phys({ map: tm, roughness: 0.5, envMapIntensity: 0.6, clearcoat: 0.15 })); table.position.set(MID, -0.08, DEEP / 2 - 1.15); table.receiveShadow = true; room.add(table); st.s.add(room);
  // 화분 사이에 놓인 소품. 자리와 각도를 조금씩 흩트린다
  { const shade = new T3.MeshBasicMaterial({ map: footTex, color: "#2b1606", transparent: true, depthWrite: false, toneMapped: false, opacity: 0.34 }), paper = phys({ color: "#efe6d4", roughness: 0.95 }), stoneM = ["#8f8c84", "#b9b3a6", "#6f7473"].map((c) => phys({ color: c, roughness: 0.8, bumpMap: soilBump, bumpScale: 0.3, envMapIntensity: 0.5 })), put = (o, x, y, z, g) => { o.position.set(x, y, z); g.add(o); return o; };
    const book = (w, h, d, c, g, y, a) => { const q = new T3.Group(), m = phys({ color: c, roughness: 0.8, envMapIntensity: 0.5 }); put(mesh(new T3.BoxGeometry(w, 0.014, d), m), 0, 0.007, 0, q); put(mesh(new T3.BoxGeometry(w, 0.014, d), m), 0, h - 0.007, 0, q); put(mesh(new T3.BoxGeometry(0.016, h, d), m), -w / 2 + 0.008, h / 2, 0, q); put(mesh(new T3.BoxGeometry(w - 0.03, h - 0.028, d - 0.03), paper), 0.002, h / 2, 0, q); q.rotation.y = a; put(q, 0, y, 0, g); };
    const THING = [
      (g) => { book(0.5, 0.075, 0.36, "#5d7568", g, 0, 0.2); book(0.43, 0.055, 0.31, "#c9785a", g, 0.075, -0.12); put(mesh(pebbles[1], stoneM[1]), 0.05, 0.158, 0.02, g).scale.set(0.075, 0.036, 0.055); return 0.42; },
      (g) => { [[0.14, 0.055, 0.11, 0], [0.1, 0.045, 0.085, 1], [0.065, 0.036, 0.055, 2]].reduce((y, [a, b, c, k]) => { const m = put(mesh(pebbles[k], stoneM[k]), (k - 1) * 0.012, y + b, 0, g); m.scale.set(a, b, c); m.rotation.y = k * 1.4; return y + b * 1.9; }, 0); return 0.2; },
      (g) => { const m = phys({ color: "#dfe4dc", roughness: 0.35, clearcoat: 0.5, envMapIntensity: 0.7 }); put(byHand(turn([[0, 0], [0.1, 0], [0.11, 0.02], [0.145, 0.13], [0.15, 0.2], [0.14, 0.2], [0.13, 0.12], [0, 0.03]], m), 2), 0, 0, 0, g); const tea = mesh(new T3.CircleGeometry(0.135, 32).rotateX(-1.5708), phys({ color: "#9a6a2c", roughness: 0.08, envMapIntensity: 0.9 })); put(tea, 0, 0.15, 0, g); return 0.22; },
      (g) => { const m = leafy(phys({ color: "#b98a4a", roughness: 0.8, envMapIntensity: 0.3 })); [[0, 0, 0.4], [0.2, 0.11, 2.3], [-0.13, 0.17, 4.1]].forEach(([x, z, a], i) => { const q = mesh(blade(0.2 - i * 0.03, 0.075, { droop: 0.25, fold: 0.25, wave: 0.01 }), m); q.rotation.y = a; put(q, x, 0.022, z, g); }); return 0; },
      (g) => { const clay = phys({ color: "#c07a55", roughness: 0.9, bumpMap: soilBump, bumpScale: 0.3, envMapIntensity: 0.5 }), cup = () => byHand(turn([[0, 0], [0.085, 0], [0.12, 0.15], [0.134, 0.15], [0.136, 0.205], [0.118, 0.205], [0.085, 0.03], [0, 0.03]], clay), 1); put(cup(), 0, 0, 0, g); const c = put(cup(), 0.006, 0.05, 0, g); c.rotation.z = 0.05; const f = put(cup(), 0.31, 0.118, 0.1, g); f.rotation.set(0, 0.7, 1.45); return 0.22; },
    ], ORDER = [0, 3, 1, 4, 2, 3, 1, 0, 3, 2, 4, 1];
    for (let i = 0; i < 24; i++) { const g = new T3.Group(), k = ORDER[i % 12], rad = THING[k](g); if (rad) { const q = mesh(new T3.PlaneGeometry(rad * 2.6, rad * 2.1).rotateX(-1.5708), shade); q.position.y = 0.003; g.add(q); } g.traverse((o) => { if (o.isMesh && o.material !== shade) o.castShadow = o.receiveShadow = true; }); g.position.set((i + 0.5) * 2.35 + 0.16 * Math.sin(i * 2.7), 0, 0.28 + 0.36 * Math.sin(i * 1.9 + 1)); g.rotation.y = 0.5 * Math.sin(i * 3.3); room.add(g); g.userData.slot = i; } }
  // 식물원: 땅에 낮은 경계석을 두른 흙밭, 앞은 판석 바닥, 그리고 온실 창살 그림자
  const bed = new T3.Group(), sm = soilTex.clone(); sm.repeat.set(LONG / 1.6, 1.6); sm.needsUpdate = true; const dirt = mesh(new T3.BoxGeometry(LONG, 0.12, 2.5), phys({ map: sm, color: "#c9c0b4", roughness: 1, bumpMap: soilBump, bumpScale: 1, envMapIntensity: 0.4 })); dirt.position.set(MID, -0.09, 0.05); dirt.receiveShadow = true; bed.add(dirt);
  seed = 12; const bo = new T3.Object3D(), bc = new T3.Color(), bm = phys({ color: "#b6b3a5", roughness: 0.92, bumpMap: soilBump, bumpScale: 0.7, envMapIntensity: 0.4 });
  const rows = [];
  // 화단은 길다. 네 걸음씩 나눠 보이는 칸만 그린다
  const upto = (m, xs) => { const G = new T3.Group(), bins = new Map(), M = new T3.Matrix4(), c = new T3.Color(); xs.forEach((v, i) => { const k = Math.floor(v / 4); bins.has(k) ? bins.get(k).push(i) : bins.set(k, [i]); });
    for (const L of bins.values()) { const q = new T3.InstancedMesh(m.geometry, m.material, L.length); L.forEach((i, j) => { m.getMatrixAt(i, M); q.setMatrixAt(j, M); if (m.instanceColor) { m.getColorAt(i, c); q.setColorAt(j, c); } }); q.castShadow = m.castShadow; q.receiveShadow = m.receiveShadow; q.computeBoundingSphere(); G.add(q); rows.push([q, L.map((i) => xs[i])]); } m.dispose(); return G; };
  const stones = (n, geo, put) => { const m = new T3.InstancedMesh(geo, bm, n), xs = []; for (let i = 0; i < n; i++) { put(i); xs.push(bo.position.x); bo.updateMatrix(); m.setMatrixAt(i, bo.matrix); m.setColorAt(i, bc); } m.receiveShadow = m.castShadow = true; bed.add(upto(m, xs)); };
  const base = mesh(new T3.PlaneGeometry(LONG, DEEP).rotateX(-Math.PI / 2), phys({ color: "#8a9468", bumpMap: soilBump, bumpScale: 1, roughness: 1, envMapIntensity: 0.3 })); base.position.set(MID, -0.066, DEEP / 2 + 1); base.receiveShadow = true; bed.add(base);
  const edge = (x) => 1.3 + 0.1 * Math.sin(x * 0.9) + 0.05 * Math.sin(x * 2.3 + 1);
  { const L = [[], [], []]; for (let x = MID - LONG / 2, i = 0; x < MID + LONG / 2; i++) { const k = rnd() < 0.18 ? rr(0.34, 0.46) : rr(0.13, 0.3); L[i % 3].push([x + k, -0.03, edge(x) + rr(-0.05, 0.05), k, k * rr(0.4, 0.62) + 0.02, Math.min(0.26, k * rr(0.65, 0.95)), rr(-0.4, 0.4)]); if (rnd() < 0.35) L[(i + 1) % 3].push([x + k * rr(0.4, 1.8), -0.04, edge(x) + rr(0.2, 0.3), rr(0.05, 0.1), rr(0.03, 0.06), rr(0.05, 0.09), rnd() * 6]); x += k * 1.86; } L.forEach((q, k) => stones(q.length, pebbles[k], (i) => { const [x, y, z, a, b, c, t] = q[i]; bo.position.set(x, y, z); bo.rotation.set(0, t, 0); bo.scale.set(a, b, c); bc.setHSL(rr(0.08, 0.15), rr(0.04, 0.12), rr(0.62, 0.92)); })); }
  // 모양이 제각각인 판석: 흩어진 점마다 가장 가까운 땅을 나눠 갖는다
  const ROWS = 7, COLS = 46, joints = [];
  { const CW = LONG / COLS, RH = 1.16, at = (i, j) => { const h = (n) => { const q = Math.sin(i * 127.1 + j * 311.7 + n * 74.7) * 43758.5453; return q - Math.floor(q); }; return [MID - LONG / 2 + (i + 0.5 + (j % 2) * 0.5 + (h(1) - 0.5) * 0.78) * CW, 2.12 + (j + (h(2) - 0.5) * 0.66) * RH]; }, p = [], n = [], uv = [], co = [];
    for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const [cx, cz] = at(i, j); let P = [[cx - 2, cz - 2], [cx + 2, cz - 2], [cx + 2, cz + 2], [cx - 2, cz + 2]];
      const clip = (nx, nz, d) => { const O = []; P.forEach((a, k) => { const b = P[(k + 1) % P.length], u = a[0] * nx + a[1] * nz - d, v = b[0] * nx + b[1] * nz - d; if (u <= 0) O.push(a); if (u * v < 0) { const t = u / (u - v); O.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }); P = O; };
      for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { if (!di && !dj) continue; const [ox, oz] = at(i + di, j + dj), L = Math.hypot(ox - cx, oz - cz), nx = (ox - cx) / L, nz = (oz - cz) / L; clip(nx, nz, ((ox + cx) / 2) * nx + ((oz + cz) / 2) * nz - 0.021); } clip(0, -1, -1.56); if (P.length < 3) continue; if (rnd() < 0.8) joints.push(P[Math.floor(rnd() * P.length)]);
      // 모서리를 두 번 깎아 둥글린다
      for (let k = 0; k < 2; k++) P = P.flatMap((a, q) => { const b = P[(q + 1) % P.length]; return [[a[0] * 0.8 + b[0] * 0.2, a[1] * 0.8 + b[1] * 0.2], [a[0] * 0.2 + b[0] * 0.8, a[1] * 0.2 + b[1] * 0.8]]; });
      bc.setHSL(rr(0.07, 0.14), rr(0.06, 0.2), rr(0.6, 0.79)); const mx = P.reduce((a, q) => a + q[0], 0) / P.length, mz = P.reduce((a, q) => a + q[1], 0) / P.length, y = -0.05 + rr(-0.008, 0.008), tx = rr(-0.008, 0.008), tz = rr(-0.008, 0.008), V3 = (q, k, d, ny) => { const X = mx + (q[0] - mx) * k, Z = mz + (q[1] - mz) * k, l = Math.hypot(q[0] - mx, q[1] - mz) || 1; p.push(X, y + (X - mx) * tx + (Z - mz) * tz - d, Z); const s = Math.sqrt(1 - ny * ny); n.push((q[0] - mx) / l * s, ny, (q[1] - mz) / l * s); uv.push(X * 0.45, Z * 0.45); co.push(bc.r, bc.g, bc.b); }, c0 = [mx, mz];
      P.forEach((a, k) => { const b = P[(k + 1) % P.length]; V3(c0, 1, 0, 1); V3(b, 0.96, 0, 1); V3(a, 0.96, 0, 1); V3(a, 0.96, 0, 0.95); V3(b, 0.96, 0, 0.95); V3(b, 1, 0.03, 0.35); V3(a, 0.96, 0, 0.95); V3(b, 1, 0.03, 0.35); V3(a, 1, 0.03, 0.35); }); }
    const g = new T3.BufferGeometry(); g.setAttribute("position", new T3.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new T3.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new T3.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new T3.Float32BufferAttribute(co, 3)); const path = mesh(g, phys({ color: "#cfcabb", vertexColors: true, roughness: 0.92, bumpMap: soilBump, bumpScale: 0.7, envMapIntensity: 0.4 })); path.receiveShadow = true; bed.add(path); }
  // 나무 사이를 채우는 낮은 풀꽃: 옥잠화, 맥문동, 작은 꽃
  const buds = []; { const A = [], B = [], F = [], K = []; for (let x = -7; x < MID + LONG / 2; x += rr(0.16, 0.55)) { const near = Math.abs(((x % 2.9) + 2.9 + 1.45) % 2.9 - 1.45), z = near < 0.95 ? rr(-1, -0.75) : rr(-0.8, 0.75), kind = rnd(), k = rr(0.7, 1.25); if (near < 0.7 && z > -0.78) continue;
      if (kind < 0.38) { const m = 8 + Math.floor(rnd() * 6); for (let i = 0; i < m; i++) A.push([x, z, i * 2.4, rr(0.25, 1.05), k * rr(0.75, 1.15)]); } else if (kind < 0.75) { const m = 14 + Math.floor(rnd() * 12); for (let i = 0; i < m; i++) B.push([x + rr(-0.05, 0.05), z + rr(-0.04, 0.04), rnd() * 6.28, rr(0.6, 1.4), k * rr(0.7, 1.2)]); for (let i = 0; i < 4; i++) K.push([x + rr(-0.12, 0.12), z + rr(-0.08, 0.08), rr(0.28, 0.44) * k]); } else for (let i = 0; i < 9; i++) { const X = x + rr(-0.26, 0.26), Z = z + rr(-0.15, 0.15); F.push([X, Z, rr(0.08, 0.2), rnd() < 0.7]); buds.push([X, F[F.length - 1][2] + 0.016, Z]); for (let j = 0; j < 3; j++) B.push([X, Z, rnd() * 6.28, rr(0.5, 1.2), rr(0.3, 0.5)]); } }
    const thin = blade(0.42, 0.024, { droop: 0.75, fold: 0.15, nu: 6, nv: 2 }), sow = (geo, mat, L, put) => { const m = new T3.InstancedMesh(geo, mat, L.length); L.forEach((q, i) => { bo.rotation.order = "YZX"; put(q); bo.updateMatrix(); m.setMatrixAt(i, bo.matrix); m.setColorAt(i, bc); }); m.castShadow = geo !== thin; m.receiveShadow = true; bed.add(upto(m, L.map((q) => q[0]))); }, leaf = ([x, z, a, t, k]) => { bo.position.set(x, -0.03, z); bo.rotation.set(0, a, t); bo.scale.setScalar(k); bc.setHSL(rr(0.22, 0.29), rr(0.15, 0.35), rr(0.7, 0.98)); };
    sow(blade(0.36, 0.19, { droop: 0.55, fold: 0.18, wave: 0.008, peak: 0.95, nu: 8, nv: 4 }), leafMat("#5d9a4c", "#cfe0a4", "#8fbf74"), A, leaf); sow(thin, leafy(phys({ color: "#56853f", roughness: 0.6, envMapIntensity: 0.4 })), B, leaf);
    sow(new T3.CylinderGeometry(0.004, 0.013, 1, 6).translate(0, 0.5, 0), phys({ color: "#fff", roughness: 0.8 }), K, ([x, z, h]) => { bo.position.set(x, 0, z); bo.rotation.set(0, 0, rr(-0.15, 0.15)); bo.scale.set(1, h, 1); bc.setHSL(rr(0.72, 0.77), 0.5, rr(0.36, 0.5)); }); sow(new T3.SphereGeometry(0.026, 10, 6), phys({ color: "#fff", roughness: 0.8 }), F, ([x, z, h, w]) => { bo.position.set(x, h, z); bo.rotation.set(0, 0, 0); bo.scale.set(1, 0.6, 1); bc.set(w ? "#fdf8ec" : "#f2c65a"); }); }
  // 판석 틈에서 자란 풀
  const mx = [], moss = new T3.InstancedMesh(blade(0.13, 0.016, { droop: 0.4, fold: 0.1, nu: 5, nv: 2 }), leafy(phys({ color: "#6d9a4a", roughness: 0.7, envMapIntensity: 0.4 })), 900); for (let i = 0; i < 900; i++) { const c = Math.floor(i / 9); const J = joints[c * 3 % joints.length]; bo.position.set(J[0] + rr(-0.05, 0.05), -0.06, J[1] + rr(-0.05, 0.05)); bo.rotation.order = "YZX"; bo.rotation.set(0, rnd() * 6.28, rr(0.7, 1.45)); bo.scale.setScalar(rr(0.4, 1)); bo.updateMatrix(); moss.setMatrixAt(i, bo.matrix); mx.push(bo.position.x); } moss.receiveShadow = true; bed.add(upto(moss, mx));
  const tuft = new T3.InstancedMesh(blade(0.2, 0.018, { droop: 0.3, fold: 0.1, nu: 6, nv: 2 }), leafy(phys({ color: "#6f9f45", roughness: 0.7, envMapIntensity: 0.4 })), 1680); for (let i = 0; i < 1680; i++) { const c = Math.floor(i / 14), cx = MID - LONG / 2 + c * 0.53 + Math.sin(c * 7) * 0.2, cz = Math.cos(c * 3.7) > 0.1 ? -0.95 : 1.08; bo.position.set(cx + rr(-0.13, 0.13), -0.03, cz + rr(-0.08, 0.08)); bo.rotation.order = "YZX"; bo.rotation.set(0, rnd() * 6.28, rr(0.8, 1.45)); bo.scale.setScalar(rr(0.5, 1.1)); bo.updateMatrix(); tuft.setMatrixAt(i, bo.matrix); } tuft.receiveShadow = true; bed.add(upto(tuft, Array.from({ length: 1680 }, (_, i) => MID - LONG / 2 + Math.floor(i / 14) * 0.53))); st.s.add(bed);
  const bars = new T3.Group(), ghost = new T3.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); for (let i = -3; i <= 3; i++) { const b = mesh(new T3.BoxGeometry(0.07, 0.07, 9), ghost); b.position.set(i * 1.15, 3.7, 0); bars.add(b); } for (let i = -2; i <= 2; i++) { const b = mesh(new T3.BoxGeometry(9, 0.06, 0.06), ghost); b.position.set(0, 3.7, i * 1.3); bars.add(b); } bars.traverse((o) => { o.castShadow = true; }); bars.rotation.y = 0.35; st.s.add(bars);
  // 햇살 속 먼지, 밤에는 반딧불
  const K = 26, pos = new Float32Array(K * 3), pt = [], pg = new T3.BufferGeometry(); for (let i = 0; i < K; i++) pt.push([rr(-1.8, 1.8), rr(0.1, 3), rr(-0.8, 1.6), rr(0, 6), rr(0.25, 0.7)]); pg.setAttribute("position", new T3.BufferAttribute(pos, 3));
  const mote = new T3.Points(pg, new T3.PointsMaterial({ transparent: true, opacity: 0.8, depthWrite: false, toneMapped: false, map: dotTex })); mote.frustumCulled = false; st.s.add(mote);

  // 바깥 정원(마당과 연못)은 yard.js가 그린다
  const kit = { T3, V, C, mesh, phys, tex, canvas, tube, grid, blade, soilTex, soilBump, woodTex, rock, rnd, rr, clamp, ease, reseed: (n) => { seed = n; }, env: st.s.environment, glow: st.glow, r: st.r, dot: dotTex, makePot, small, once, leafMat, leafy, tableTex, footTex };
  let yard = null; const out = () => D.theme === "yard" || D.theme === "pond", Y = () => { if (!yard) { yard = window.makeYard(kit, D); once(yard.scene); } return yard; };
  kit.flock = window.makeFlock(kit); let flyOn = false;
  // 식물원에 놀러 오는 나비와 벌. 화분의 잎끝이나 곁의 풀꽃에 앉는다
  const ray = new T3.Raycaster(), down = V(0, -1, 0), perch = () => { const L = buds.filter((q) => Math.abs(q[0] - x) < Math.min(half, 2.2)); if (me && me.g) for (let i = 0; i < 5; i++) { ray.set(V(x + rr(-0.45, 0.45), 4, rr(-0.35, 0.4)), down); const q = ray.intersectObject(me.g, true)[0]; if (q && q.point.y > me.tall * 0.55) { L.push([q.point.x, q.point.y, q.point.z], [q.point.x, q.point.y, q.point.z], [q.point.x, q.point.y, q.point.z]); break; } } return L; };
  const flock = kit.flock(st.s, { D, spots: perch, roam: () => [x + rr(-1, 1) * Math.min(half, 2), 0, rr(0.3, 1.2)], size: () => 1.05, fly: 2, bee: 2, low: 0.9, high: 2.1 });
  function relight() {
    if (out()) { Y().relight(); if (walk) walk.relight(); wake(); return; }
    const L = LIGHT[D.tod], h = D.theme === "house"; st.glow(st.s, h ? (D.tod === "day" || D.tod === "dawn" ? "house" : D.tod) : "room"); st.sunAt.set(...(h ? [-3.2, 5.8, 4.4] : L.at)); const dark = D.tod === "night" || D.tod === "dusk";
    st.key.color.set(L.key); st.key.intensity = L.k; st.rim.color.set(L.rim); st.sky.intensity = L.sky; st.r.toneMappingExposure = L.ex;
    U.w0.value.copy(raw(L.wall[0])); U.w1.value.copy(raw(L.wall[1])); U.w2.value.copy(raw(L.wall[2])); U.sun.value.copy(raw(L.sun)); U.lit.value = h && dark ? 0 : L.lit; U.lean.value = L.lean; U.lamp.value = L.lamp || 0; U.house.value = h ? 1 : 0; if (h) U.pic.value = picOf(D.tod);
    Object.assign(mote.material, { size: dark && h ? 0.1 : h ? 0.055 : 0.035, opacity: h ? 0.8 : 0.5 }); mote.material.color.set(dark ? "#ffe08a" : "#fffbe2"); mote.visible = h || !dark; flyOn = h;
    room.visible = !h; bed.visible = bars.visible = h; st.r.shadowMap.needsUpdate = true; wake();
  }
  D.relight = relight; Object.defineProperty(D, 'heaven', { get: () => yard && yard.heaven }); D.drift = () => { if (yard && yard.drift() && walk) walk.relight(); wake(); };

  // 화면 맞춤과 시점. yaw 돌리기, tip 위에서 보기, zoom 확대, pan 위아래
  let vw = 0, vh = 0, hb = 0, half = 2, lookY = 1.02, yaw = 0, spin = 0, tip = 0, zoom = 1, pan = 0, home = false, seeing = false, slide = null, vx = 0, zeta = 1, lean = 0, wxOn = false;
  let seen0 = ""; const fitOut = () => { const f = D.fit(), k = f && [f.w, f.h, f.a, f.b, ratio].join(); if (!f || k === seen0) return; const same = vw === f.w && vh === f.h && seen0; seen0 = k; if (!same) { vw = f.w; vh = f.h; st.r.setSize(vw, vh, false); } Y().resize(f, !same); };
  const fit = () => { if (out()) { fitOut(); return; } seen0 = ""; const f = D.fit(); if (!f || (f.w === vw && f.h === vh && Math.abs(f.unit * f.lookY - hb) < 0.5)) return; vw = f.w; vh = f.h; hb = f.unit * f.lookY; st.r.setSize(vw, vh, false); st.cam.aspect = vw / vh; st.cam.fov = 2 * Math.atan(vh / f.unit / 26.6) * 57.2958; lookY = f.lookY; half = vw / f.unit / 2; U.size.value.set(vw, vh); U.unit.value = f.unit; const q = st.key.shadow.camera, r = clamp(half + 0.4, 2.6, 8); q.left = -r; q.right = r; q.updateProjectionMatrix(); };
  D.resized = () => { vw = 0; seen0 = ""; wake(); };
  let pots = [], rest = [], timer = 0, x = Math.max(0, D.sel) * gap(), goal = x, pour = -99, who = -1, lift = null, landed = -99, touched = -99, hot = 0;
  const wake = () => { hot = performance.now() + 900; };
  D.wake = wake;
  const grow1 = (i) => { const p = D.list()[i]; if (!p || pots[i]) return; const now = Date.now(), P = makePot(p.kind, growOf(p, now), (p.n || 0) + (p.gen || 0) * 5, !!p.moved, D.shoal(p)); P.g.position.x = i * gap(); P.y0 = P.g.position.y; P.s0 = P.g.scale.x; st.s.add(P.g); P.w = wiltOf(moist(p, now)); P.setWilt(P.w); P.wet = clamp(moist(p, now), 0, 1); P.setWet(P.wet); pots[i] = P; if (!vw) fit(); snap(i); };
  const next = () => { const i = rest.shift(); props(); if (i == null) return; grow1(i); wake(); timer = setTimeout(next, 60); };
  const queue = () => { clearTimeout(timer); props(); rest = D.list().map((_, i) => i).filter((i) => !pots[i]).sort((a, b) => Math.abs(a - D.sel) - Math.abs(b - D.sel)); timer = setTimeout(next, 200); };
  const props = () => { const end = D.list().length * 2.9 + 6; for (const [m, xs] of rows) { let n = 0; for (let i = 0; i < xs.length; i++) if (xs[i] < end) n = i + 1; m.count = n; } room.children.forEach((g) => { if (g.userData.slot != null) g.visible = g.userData.slot < D.list().length; }); };
  const drop1 = (P) => { st.s.remove(P.g); P.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); P.mats.forEach((m) => m.dispose()); P.soil.dispose(); };
  let was = false, walk = null, walker = null;
  // 걸어서 둘러보기: walk.js가 시점을 맡고 정원의 날씨와 물고기는 그대로 움직인다
  D.walkStart = (to, o) => { walker = walker || (D.walker = window.makeWalk(kit, D, Y())); walk = walker; D.walking = true; walk.start(to, o); wake(); return walk; };
  D.walkStop = () => { if (!walk) return; walk.stop(); walk = null; D.walking = false; seen0 = ""; relight(); wake(); };
  D.enter = () => { const from = was; was = out(); clearTimeout(timer); pots.forEach((P) => P && drop1(P)); pots = []; who = -1; lift = null; if (was) { if (!from) { vw = 0; seen0 = ""; } fit(); Y().enter(D.theme, !from); wake(); return; } vw = 0; back(true); relight(); };
  D.focus = (i) => { Y().focus(i); wake(); };
  D.herdStart = () => D.herd || (D.herd = window.makePets(kit, D, Y()));
  D.where = () => yard.where(); D.spotAt = (...q) => yard.spotAt(...q);
  D.changed = () => { if (yard && out()) { yard.sync(); if (walk) walk.sync(); wake(); } };
  D.shower = (ids) => Y().shower(ids); D.feed = (x, z) => Y().feed(x, z); D.harvest = (id) => { Y().harvest(id); wake(); };
  D.move = (i) => { grow1(i); queue(); back(); };
  D.glide = (v, now) => { goal = v * gap(); zeta = Math.abs(goal - x) < gap() * 1.6 ? 0.68 : 0.95; if (now) { x = goal; vx = lean = 0; slide = null; } wake(); };
  D.pour = (i) => { back(); who = i; pour = T(); D.busy = true; if (pots[i] && pots[i].tank === "water") pots[i].fed = pour; };
  D.lift = (done) => { back(); D.busy = true; lift = { t: T(), done }; };
  D.land = () => { landed = T(); };
  function back(now) { home = true; spin = 0; wake(); if (now) { yaw = tip = pan = 0; zoom = 1; } }
  D.home = () => (out() ? Y().home() : back());
  D.away = () => out() ? !!yard && yard.away() : zoom > 1.06 || Math.abs(tip) > 0.05 || Math.abs(Math.sin(yaw / 2)) > 0.08;

  // 목록에 넣을 그림을 같은 화면에서 한 장 찍는다
  const eye = new T3.PerspectiveCamera(16.4, 0.66, 0.1, 40);
  function snap(i) {
    const P = pots[i], out = D.thumb && D.thumb(i); if (!out || !vw) return; const w = Math.min(out.width, cv.width), h = Math.min(out.height, cv.height), vis = st.s.children.map((o) => o.visible), X = P.g.position.x, g = !!D.list()[i].moved;
    st.s.children.forEach((o) => { if (!o.isLight && o !== P.g && o !== st.key.target && o !== st.rim.target) o.visible = false; }); P.g.visible = true; P.update(1, 0.5, 1); eye.fov = g ? 20 : 16.4; eye.aspect = w / h; eye.position.set(X, 2.1, 10); eye.lookAt(X, g ? 1.5 : 1.24, 0); eye.updateProjectionMatrix(); st.aim(X);
    st.r.setViewport(0, 0, w / ratio, h / ratio); st.r.shadowMap.needsUpdate = true; st.r.clear(); st.r.render(st.s, eye); const c = out.getContext("2d"); c.clearRect(0, 0, out.width, out.height); c.drawImage(cv, 0, cv.height - h, w, h, 0, 0, out.width, out.height); out.classList.add("on");
    st.s.children.forEach((o, k) => { o.visible = vis[k]; }); st.r.setViewport(0, 0, vw, vh); st.aim(x); st.r.shadowMap.needsUpdate = true; if (D.ready) draw();
  }

  // 관찰 모드에서만 돌리고 확대한다
  D.look = (on) => { if (on === seeing) return; seeing = on; slide = null; if (on) { home = false; zoom = 1.25; wake(); } else back(); };
  // 밀 때 화분마다 살짝 붙잡는 느낌을 준다. 양 끝은 고무줄처럼 늘어난다
  const stick = (u) => { const n = D.list().length - 1, o = u < 0 ? u : u > n ? u - n : 0; return o ? (o < 0 ? 0 : n) + Math.sign(o) * 0.42 * (1 - Math.exp(-Math.abs(o) * 1.6)) : u - 0.085 * Math.sin(u * 6.2832); };
  const unstick = (v) => { let a = -3, b = D.list().length + 2; for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (stick(m) < v) a = m; else b = m; } return (a + b) / 2; };
  const settle = () => { if (slide == null) return; slide = null; const n = D.list().length - 1, to = clamp(Math.round(x / gap() + clamp(vx * 0.16 / gap(), -0.7, 0.7)), 0, n); if (to !== D.sel) D.swipe(to); else D.glide(to); };
  const fingers = new Map(); let pinch = 0, mid = 0, moved = 0, tapped = 0;
  cv.addEventListener("pointerdown", (e) => { cv.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); home = false; spin = 0; pinch = 0; wake(); if (fingers.size === 1) moved = 0; });
  cv.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId); if (!f || D.busy) return; const dx = e.clientX - f[0], dy = e.clientY - f[1]; f[0] = e.clientX; f[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); wake();
    if (out()) { if (fingers.size === 1) { if (moved > 9) yard.drag(dx, dy); } else { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) yard.zoom(d / pinch); pinch = d; yard.pan(dx / 2, dy / 2); } return; }
    if (!seeing) { if (fingers.size > 1 || !D.list().length) return; if (slide == null) { if (moved <= 9) return; slide = unstick(x / gap()); vx = 0; } slide -= dx / U.unit.value / gap(); return; }
    if (fingers.size === 1) { spin = dx * 0.0095 / Math.sqrt(zoom); yaw += spin; tip = clamp(tip + dy * 0.0045 / Math.sqrt(zoom), -0.14, 1.05); }
    else { const [a, b] = [...fingers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = (a[1] + b[1]) / 2; if (pinch) { zoom = clamp(zoom * d / pinch, 1, 4.5); pan = clamp(pan + (m - mid) / (vh / 6.4) / zoom, -1.6, 1.6); } pinch = d; mid = m; }
  });
  const off = (e) => {
    if (!fingers.delete(e.pointerId)) return; pinch = 0; wake(); if (!fingers.size) settle(); if (fingers.size || moved > 9 || e.type === "pointercancel") return;
    if (out()) { yard.tap(e.clientX, e.clientY); return; }
    const t = performance.now(); if (seeing && t - tapped < 320) { tapped = 0; if (zoom > 1.6) { zoom = 1.25; pan = 0; } else zoom = 2.2; return; } tapped = t;
    // 옆 식물을 누르면 그리로 가고, 지금 식물을 누르면 잎이 살랑인다
    const i = Math.round((x + (e.clientX - vw / 2) / U.unit.value / zoom) / gap()); if (!seeing && i !== D.sel && D.list()[i]) D.pick(i); else { touched = T(); if (D.stroke) D.stroke(); }
  };
  // 맥: 휠과 트랙패드로 확대. 사파리 계열은 벌리기 동작을 gesture 이벤트로 준다
  const zoomBy = (k) => { if (D.busy) return; wake(); if (out()) { yard.zoom(k); return; } if (!seeing) return; home = false; zoom = clamp(zoom * k, 1, 4.5); };
  let wheel = 0, wheelAt = 0; cv.addEventListener("wheel", (e) => { e.preventDefault(); if (!out() && !seeing) { const t = performance.now(); if (D.busy || e.ctrlKey || t - wheelAt < 520) return; wheel += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0; if (Math.abs(wheel) > 50) { const to = D.sel + Math.sign(wheel); wheel = 0; wheelAt = t; if (D.list()[to]) D.swipe(to); } return; } zoomBy(Math.exp(-e.deltaY * (e.ctrlKey ? 0.012 : 0.0022))); }, { passive: false });
  let pinched = 1; cv.addEventListener("gesturestart", (e) => { e.preventDefault(); pinched = 1; }); cv.addEventListener("gesturechange", (e) => { e.preventDefault(); if (fingers.size > 1) return; zoomBy(e.scale / pinched); pinched = e.scale; });
  cv.addEventListener("pointerup", off); cv.addEventListener("pointercancel", off);
  // 화면이 꺼졌다 돌아오며 그림이 사라지면 다시 연다
  cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); D.ready = false; }); cv.addEventListener("webglcontextrestored", () => location.reload());

  const can = wateringCan(); st.s.add(can);
  const N = 110, drop = new T3.InstancedMesh(new T3.SphereGeometry(0.014, 8, 6), phys({ color: "#7fbdf0", roughness: 0.08, transparent: true, opacity: 0.85, envMapIntensity: 0.9 }), N), dr = [], o = new T3.Object3D(); drop.frustumCulled = false; st.s.add(drop); for (let i = 0; i < N; i++) dr.push([rr(-0.13, 0.13), rr(-0.13, 0.13), rr(0, 1)]);
  let zs = 1, fy = 1, last = 0, turnS = 0, shadeAt = 0;
  const wall = wallShadow(st.r); U.soft.value = wall.map;
  const draw = () => {
    st.cam.updateMatrixWorld(); U.inv.value.multiplyMatrices(st.cam.matrixWorld, st.cam.projectionMatrixInverse); const cast = st.r.shadowMap.needsUpdate; st.r.render(st.s, st.cam);
    // 방금 그린 그림자를 다음 장의 벽에 쓴다
    if (D.theme === "room" && cast) { U.hasCast.value = wall.draw(st.key.shadow, x, half) ? 1 : 0; U.area.value.copy(wall.area); }
  };
  // 장소를 옮길 때 지금 화면을 한 장 남겨 천천히 겹쳐 사라지게 한다
  D.still = (to) => { if (!D.ready) return; if (walk) st.r.render(walk.scene, walk.cam); else if (out()) st.r.render(yard.scene, yard.cam); else draw(); to.width = cv.width; to.height = cv.height; to.getContext("2d").drawImage(cv, 0, 0); };
  window.frame = function (now) {
    const dt = clamp(now - last, 0.001, 0.1), step = (a) => 1 - Math.pow(1 - a, dt * 60), calm = still.matches; last = now;
    fit(); D.touching = fingers.size > 0;
    if (walk) { yard.frame(now, dt, calm, walk.place !== "yard"); walk.frame(now, dt, calm); D.herd?.frame(now, dt, calm); walk.look1(now, calm); st.r.shadowMap.needsUpdate = walk.shadowDirty(); st.r.render(walk.scene, walk.cam); return; }
    if (out()) { yard.frame(now, dt, calm); D.herd?.frame(now, dt, calm); D.view(yard.away()); st.r.shadowMap.needsUpdate = yard.shadowDirty(); st.r.render(yard.scene, yard.cam); return; }
    if (slide != null) { const to = stick(slide) * gap(), was = x; x += (to - x) * step(0.5); vx += ((x - was) / dt - vx) * step(0.35); }
    else if (calm) { x += (goal - x) * step(0.12); vx = 0; } else for (let k = 0, n = Math.ceil(dt / 0.008), h = dt / n; k < n; k++) { vx += ((goal - x) * 92 - vx * 2 * zeta * 9.6) * h; x += vx * h; }
    // 옮겨 갈 때 잎과 줄기가 반 박자 늦게 따라온다
    lean += (clamp(vx * -0.016, -0.11, 0.11) - lean) * step(0.1); const s = now - pour, sway = calm ? 0 : Math.sin(now * 0.11) * 0.014, me = pots[D.sel];
    if (!fingers.size) { yaw += spin * dt * 60; spin *= 1 - step(0.05); }
    if (home) { const q = 1 - step(0.07); yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw)); yaw *= q; tip *= q; pan *= q; zoom += (1 - zoom) * step(0.07); if (Math.abs(yaw) + Math.abs(tip) + Math.abs(pan) + zoom - 1 < 0.004) { yaw = tip = pan = 0; zoom = 1; home = false; } }
    zs += (zoom - zs) * step(0.14); const k = clamp((zs - 1) / 0.7, 0, 1), mid0 = me ? Math.min(1.5, me.tall * 0.6) : lookY; fy = lookY + (mid0 - lookY) * k + pan * k; const base = Math.atan((2.35 - lookY) / 13.2) + tip;
    st.cam.zoom = zs; st.cam.position.set(x + Math.sin(sway) * 13.2, fy + Math.sin(base) * 13.3, Math.cos(base) * 13.3); st.cam.lookAt(x, fy, 0); st.cam.updateProjectionMatrix(); st.aim(x);
    D.view(false); document.body.classList.toggle("close", zs > 1.2 || tip > 0.35);
    const rain = D.rain ? 0.55 + 0.45 * (D.wx.rain || 1) : 0; const wk = wxOn ? step(0.03) : 1; wxOn = true; U.rain.value += (rain - U.rain.value) * step(0.03); U.gray.value += (clamp((D.wx.cloud - 0.35) / 0.6, 0, 1) - U.gray.value) * wk; U.snow.value += ((D.wx.snow ? 0.4 + 0.6 * D.wx.snow : 0) - U.snow.value) * wk; st.key.intensity = LIGHT[D.tod].k * (1 - 0.35 * Math.max(U.rain.value, U.gray.value)); U.now.value = now % 3600; U.calm.value = calm ? 0 : 1; U.shift.value = x; U.lookY.value = fy + tip * 1.4; U.near.value = 1 + (zs - 1) * 0.55; U.breath.value = D.breath ? D.breath() : 0;
    bars.position.x = x;
    if (mote.visible) { for (let i = 0; i < K; i++) { const q = pt[i]; pos[i * 3] = x + q[0] * Math.max(1, half / 2) + Math.sin(now * q[4] * 0.6 + q[3]) * 0.4; pos[i * 3 + 1] = q[1] + Math.sin(now * q[4] + q[3] * 2) * 0.25; pos[i * 3 + 2] = q[2]; } pg.attributes.position.needsUpdate = true; }
    if (flyOn) flock.frame(now, dt, calm); else if (flock.list.length) flock.off();
    if (D.busy && s > 4.6 && !lift) D.busy = false;
    const soft = D.breath ? D.breath() : 0;
    pots.forEach((P, i) => {
      if (!P) return; P.g.visible = Math.abs(i * gap() - x) < half + 2 && !(zs > 1.5 && i !== D.sel); if (!P.g.visible) return; let gust = 0.8 + 0.5 * Math.sin(now * 0.17 + i); P.g.rotation.y = i === D.sel ? yaw : 0;
      if (i === who) { const q = ease((s - 1.6) / 3.4); if (P.w > 0) P.setWilt(P.w * (1 - q)); P.setWet(P.wet + (1 - P.wet) * ease((s - 1) / 1.6)); if (s > 5.2) { P.w = 0; P.wet = 1; who = -1; snap(i); } if (s > 1) gust += 1.6 * Math.exp(-(s - 1) * 0.9); }
      if (i === D.sel) { const u = lift ? ease((now - lift.t) / 1.1) : 0, g = now - landed, r = now - touched; P.g.position.y = P.y0 + u * 3.4; const e = g < 1.1 ? 0.35 + 0.65 * ease(g / 1.1) : 1; P.g.scale.setScalar(P.s0 * e * (1 + soft * 0.018)); if (g < 2.5) gust += 1.5; if (r >= 0 && r < 6) gust += 1.5 * ease(r / 0.5) * Math.exp(-r * 0.9); }
      P.update(now, calm ? 0.1 : gust, 1); if (!D.list()[i].moved) P.top.rotation.z += lean;
    });
    if (lift && now - lift.t > 1.15) { const f = lift.done; lift = null; D.busy = false; f(); }
    const on = s >= 0 && s < 4.4 && !!me; can.visible = drop.visible = on && me.tank !== "water";
    if (can.visible) {
      const P = pots[who < 0 ? D.sel : who] || me, X = P.g.position.x, i = ease(s / 0.8) * (1 - ease((s - 3.5) / 0.8)), tilt = ease((s - 0.6) / 0.5) * (1 - ease((s - 3.1) / 0.5)), cy = clamp(P.tall + 0.02, P.height + 0.5, 2.62) + 0.1;
      can.position.set(X + 0.95 + (1 - i) * 2.2, cy + (1 - i) * 0.5, 0.5); can.rotation.z = 0.05 + tilt * 0.62; can.updateMatrixWorld(); const tp = V(-0.79, 0.37, 0).applyMatrix4(can.matrixWorld), fall = tp.y - P.height;
      for (let j = 0; j < N; j++) { const q = dr[j], t = s - 1.1 - q[2] * 2.1, c = ((t % 0.7) + 0.7) % 0.7, y = tp.y - 0.3 * c - 5.2 * c * c, live = t > 0 && s < 3.45 && tp.y - y < fall; o.position.set(tp.x - c * 0.5 + q[0] * (0.25 + c * 1.5), y, tp.z + q[1] * (0.25 + c * 1.5) - c * 0.5); o.scale.set(1, 2.1, 1).multiplyScalar(live ? 1 : 0.0001); o.updateMatrix(); drop.setMatrixAt(j, o.matrix); } drop.instanceMatrix.needsUpdate = true;
    }
    // 살랑이는 잎의 그림자는 느리게 움직여 매 장면 다시 그리지 않아도 된다
    const brisk = who >= 0 || lift || fingers.size || Math.abs(vx) > 0.02 || Math.abs(spin) > 0.0004 || now - touched < 6 || now - landed < 2.5;
    if (now >= shadeAt || now < shadeAt - 1) { st.r.shadowMap.needsUpdate = true; shadeAt = now + (brisk ? 0.03 : 0.11); } draw();
  };

  // 첫 화면을 그린 다음 나머지를 가까운 것부터 하나씩 만든다
  fit(); D.enter(); if (out()) D.focus(D.sel); else grow1(D.sel); window.frame(T()); D.ready = true; cv.classList.add("on"); if (!out()) queue(); D.started();
  // 사진: 잠깐 더 선명하게 그려 옮겨 담고 되돌린다
  D.bare = (on) => { if (yard) yard.bare(on); };
  D.shoot = (to) => {
    if (!D.ready) return; const was = ratio, size = (k) => { ratio = k; st.r.setPixelRatio(k); vw = 0; seen0 = ""; fit(); }, max = Math.min(st.r.capabilities.maxTextureSize, 4096);
    D.bare(true); try { size(Math.max(was, Math.min(3, Math.max(2, window.devicePixelRatio || 1), max / Math.max(innerWidth, innerHeight)))); D.still(to); } finally { D.bare(!!D.rec); size(was); D.still(document.createElement("canvas")); D.shot = true; D.wake(); }
  };
  if (window.MANUAL) return;
  // 가만히 바라볼 때는 초당 30번, 움직일 때만 부드럽게 그린다. 느린 기기에서는 해상도를 낮춘다
  let spot = "", prev = 0, held = 0, slow = 0, work = 0, step = 0, before = 0, gaps = []; const LV = [1, 0.87, 0.75], full = ratio;
  const sharp = (i) => { step = i; ratio = Math.max(Math.min(1, full), full * LV[i]); st.r.setPixelRatio(ratio); vw = 0; seen0 = ""; prev = 0; };
  // 늦은 프레임이 잦으면 한 단계씩 낮춘다. 끝까지 낮춰도 그대로면 해상도 탓이 아니니(저전력 모드 등) 처음 선명도로 되돌린다
  const pace = () => {
    if (D.shot) { D.shot = false; gaps = []; slow = work = 0; return; }
    const at = walk ? walk.place : D.theme; if (!spot) spot = at; if (at !== spot) { spot = at; gaps = []; slow = work = 0; if (step < 0) step = 0; return; }
    const q = gaps.sort((m, n) => m - n)[Math.floor(gaps.length * 0.65)], bad = q > (work > gaps.length * 0.8 ? 20.5 : 27), last = step === LV.length - 1 || ratio <= 1; gaps = []; slow = work = 0;
    if (step < 0 || !bad && !step) return;
    if (!step) before = q;
    if (bad && !last) { if (full > 1) sharp(Math.min(LV.length - 1, step + (q > 45 ? 2 : 1))); } else if (bad && q > before * 0.9) { sharp(0); step = -1; }
  };
  (function loop(t) {
    requestAnimationFrame(loop); if (document.hidden || !D.ready || D.paused) { prev = held = t; return; }
    const busy = D.rec || yard && yard.heaven.meteor && (out() || walk) || (walk && walk.busy()) || fingers.size || D.busy || home || slide != null || Math.abs(goal - x) > 0.002 || Math.abs(vx) > 0.01 || Math.abs(spin) > 0.0004 || performance.now() < hot || (out() && !yard.idle()), d = t - held; held = t;
    if (d > 0 && d < 1000) { gaps.push(d); slow += d; if (busy) work++; if (gaps.length >= 45 || (slow > 1500 && gaps.length >= 5)) pace(); }
    if (!busy && t - prev < 30) return; prev = t; window.frame(clock.getElapsedTime());
  })(0);
};
})();
