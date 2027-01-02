/* 걸어서 둘러보기: 캐릭터, 이동, 1인칭과 3인칭 시점, 걸어 들어가는 내 방과 식물원. 걷기를 시작할 때만 불러온다 */
(function () {
window.LOOKS = { top: ["#5f7f9e", "#c9785a", "#6f8f5f", "#d9a63f", "#8a6f9c", "#4a5158"], hat: ["straw", "knit", "none"] };
window.makeWalk = function (kit, D, Y) {
const { T3, V, C, mesh, phys, tex, canvas, tube, grid, blade, soilTex, soilBump, woodTex, rock, rnd, rr, clamp, reseed, makePot, leafMat, leafy, tableTex, footTex } = kit, { makeTree, crown, matOf, inst, shrubs, cross, tuftM, fuse, std } = Y.parts;
const TAU = Math.PI * 2, mix = (a, b, t) => a + (b - a) * t, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), smooth = (r, dt) => 1 - Math.exp(-r * dt);
const shaded = (o) => { o.castShadow = o.receiveShadow = true; return o; };
const lathe = (pts, m, n) => shaded(mesh(new T3.LatheGeometry(pts.map((p) => new T3.Vector2(p[0], p[1])), n || 28), m));
// 모서리를 둥글린 상자
function soft(w, h, d, r, m) {
  const k = r > 0.02 ? 4 : 2, n = k * 2 + 1, g = new T3.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, q = g.attributes.normal, H = [w / 2, h / 2, d / 2], a = V(0, 0, 0), b = V(0, 0, 0); r = Math.min(r, H[0], H[1], H[2]);
  const at = (v, half) => { const i = Math.round((v + 0.5) * n), e = half - r; return i <= k ? -e - r * (1 - i / k) : e + r * (1 - (n - i) / k); };
  for (let i = 0; i < p.count; i++) { a.set(at(p.getX(i), H[0]), at(p.getY(i), H[1]), at(p.getZ(i), H[2])); b.set(clamp(a.x, r - H[0], H[0] - r), clamp(a.y, r - H[1], H[1] - r), clamp(a.z, r - H[2], H[2] - r)); a.sub(b); if (a.lengthSq() > 1e-12) a.normalize(); q.setXYZ(i, a.x, a.y, a.z); p.setXYZ(i, b.x + a.x * r, b.y + a.y * r, b.z + a.z * r); }
  return shaded(mesh(g, m));
}

/* ── 사람 ── */
function makeBody(me) {
  const G = new T3.Group(), k = Number.isInteger(me.top) ? me.top : 0, dye = C(LOOKS.top[k] || LOOKS.top[0]), mats = [], m = (o) => { const q = std(Object.assign({ roughness: 0.85, envMapIntensity: 0.45 }, o)); q.userData.snowy = true; mats.push(q); return q; };
  const skin = m({ color: "#eec3a0", roughness: 0.62 }), cloth = m({ color: dye, bumpMap: soilBump, bumpScale: 0.12 }), deep = m({ color: dye.clone().multiplyScalar(0.72) }), shirt = m({ color: "#f3ecdf" }), hair = m({ color: "#4a3428", roughness: 0.7 }), boot = m({ color: "#6e4a34", roughness: 0.6 }), dark = m({ color: "#2b201b", roughness: 0.3 }), blush = m({ color: "#e79f86", roughness: 0.8 });
  const put = (o, x, y, z, p) => { o.position.set(x, y, z); p.add(shaded(o)); return o; }, ball = (r, mt, a, b, c) => { const q = mesh(new T3.SphereGeometry(r, 24, 18), mt); q.scale.set(a || 1, b || 1, c || 1); return q; };
  const body = new T3.Group(); G.add(body);
  body.add(lathe([[0, 0.3], [0.105, 0.3], [0.142, 0.335], [0.148, 0.4], [0.132, 0.5], [0.108, 0.575], [0.06, 0.615], [0, 0.62]], cloth));
  const bib = lathe([[0.1505, 0.35], [0.152, 0.4], [0.138, 0.49], [0.13, 0.515]], deep, 14); bib.geometry.dispose(); bib.geometry = new T3.LatheGeometry([[0.1505, 0.35], [0.1525, 0.4], [0.1385, 0.49], [0.131, 0.515]].map((p) => new T3.Vector2(...p)), 14, -0.55, 1.1); deep.side = T3.DoubleSide; body.add(bib);
  const scarf = mesh(new T3.TorusGeometry(0.073, 0.03, 12, 28), shirt); scarf.rotation.x = 1.5; put(scarf, 0, 0.612, 0.004, body);
  const head = new T3.Group(); head.position.y = 0.745; body.add(head);
  put(ball(0.142, skin, 1, 0.95, 0.95), 0, 0, 0, head); put(ball(0.02, skin), 0, -0.018, 0.137, head);
  for (const s of [-1, 1]) { put(ball(0.0165, dark, 0.85, 1.2, 0.6), s * 0.05, 0.008, 0.1275, head); put(ball(0.024, blush, 1, 0.7, 0.35), s * 0.078, -0.034, 0.1085, head); put(ball(0.03, skin, 0.5, 1, 0.8), s * 0.14, -0.008, 0, head); }
  const smile = tube([V(-0.022, -0.05, 0.1255), V(0, -0.057, 0.1265), V(0.022, -0.05, 0.1255)], 0.0032, 0.0032, dark); head.add(smile);
  // 뒤통수를 덮고 이마에서 갈라지는 머리
  head.add(shaded(mesh(grid(18, 40, (u, v) => { const a = v * TAU, front = Math.max(0, Math.cos(a)), low = mix(2.25, 0.98, Math.pow(front, 0.55)) + 0.05 * Math.sin(a * 7), t = u * low, r = 0.151 + 0.004 * Math.sin(a * 9 + t * 3); return [Math.sin(a) * Math.sin(t) * r, Math.cos(t) * r * 0.98, Math.cos(a) * Math.sin(t) * r * 0.98 - 0.003]; }), hair))); hair.side = T3.DoubleSide;
  const hat = LOOKS.hat.includes(me.hat) ? me.hat : "straw";
  if (hat === "straw") {
    const straw = m({ map: weave(), color: "#f0d79f", roughness: 0.95, side: T3.DoubleSide }), h = lathe(new T3.CatmullRomCurve3([[0, 0.146], [0.055, 0.143], [0.105, 0.125], [0.128, 0.085], [0.143, 0.03], [0.165, 0.017], [0.21, 0.01], [0.262, 0.0], [0.272, -0.006]].map((p) => V(p[0], p[1], 0))).getPoints(34).map((p) => [Math.max(0, p.x), p.y]), straw, 64), q = h.geometry.attributes.position; for (let i = 0; i < q.count; i++) { const x = q.getX(i), z = q.getZ(i), d = Math.hypot(x, z); if (d > 0.15) q.setY(i, q.getY(i) + (d - 0.15) * 0.16 * Math.sin(Math.atan2(z, x) * 2 + 0.6)); } h.geometry.computeVertexNormals(); h.position.set(0, 0.065, -0.012); h.rotation.x = -0.1; head.add(h);
    const band = lathe([[0.133, 0.08], [0.1385, 0.058], [0.147, 0.03]], deep, 64); band.position.copy(h.position); band.rotation.x = -0.1; head.add(band);
  } else if (hat === "knit") { const knit = m({ color: dye.clone().lerp(C("#fff"), 0.25), bumpMap: soilBump, bumpScale: 0.5, roughness: 1, side: T3.DoubleSide }); const h = lathe([[0, 0.205], [0.045, 0.2], [0.09, 0.18], [0.13, 0.142], [0.155, 0.095], [0.165, 0.05], [0.166, 0.02]], knit, 40); h.position.y = -0.008; h.rotation.x = -0.12; head.add(h); const cuff = mesh(new T3.TorusGeometry(0.158, 0.021, 12, 36), shirt); cuff.rotation.x = 1.45; put(cuff, 0, 0.03, 0, head); put(ball(0.036, shirt), 0, 0.212, -0.026, head); }
  const limb = (x, y, r, len, top, tip, end) => { const g = new T3.Group(); g.position.set(x, y, 0); const c = mesh(new T3.CapsuleGeometry(r, len, 6, 16), top); put(c, 0, -len / 2, 0, g); put(tip, ...end, g); body.add(g); return g; };
  const arms = [-1, 1].map((s) => limb(s * 0.125, 0.565, 0.038, 0.17, cloth, ball(0.036, skin), [0, -0.215, 0])), legs = [-1, 1].map((s) => limb(s * 0.062, 0.335, 0.054, 0.17, deep, ball(0.062, boot, 0.95, 0.8, 1.45), [0, -0.284, 0.022]));
  legs.forEach((g) => G.add(g)); for (const g of [head, ...arms, ...legs]) fuse(g);
  return { g: G, body, head, arms, legs, mats, gait: 0, sit: 0, wave: 0 };
}
let strawT = null; const weave = () => strawT || (strawT = (() => { const t = tex(canvas(256, 256, (g) => { g.fillStyle = "#ead09a"; g.fillRect(0, 0, 256, 256); for (let y = 0; y < 256; y += 8) for (let x = 0; x < 256; x += 16) { g.fillStyle = (x / 16 + y / 8) % 2 ? "#dfc186" : "#eed7a4"; g.fillRect(x, y, 15, 7); } }), true); t.repeat.set(11, 3); return t; })());
function pose(B, dt, now, go, calm) {
  B.gait += go * dt * 5.6; const q = clamp(go / 1.5, 0, 1), s = Math.sin(B.gait), bob = Math.abs(Math.cos(B.gait)), still = 1 - q, seat = B.sit;
  B.legs.forEach((g, i) => { g.rotation.x = mix((i ? s : -s) * 0.62 * q, -1.42, seat); g.rotation.z = (i ? 1 : -1) * 0.05 * seat; }); B.arms.forEach((g, i) => { const w = i ? B.wave : 0; g.rotation.x = mix((i ? -s : s) * 0.52 * q, -0.55, seat) * (1 - w); g.rotation.z = (i ? 1 : -1) * mix(0.13, 2.55 + Math.sin(now * 6) * 0.22, w); });
  B.body.position.y = bob * 0.016 * q + (calm ? 0 : Math.sin(now * 1.7) * 0.0035 * still); B.body.rotation.x = 0.05 * q; B.head.rotation.y = calm ? 0 : Math.sin(now * 0.43) * 0.18 * still; B.head.rotation.x = Math.sin(now * 0.31) * 0.04 * still;
}
// 그림자는 몸을 해의 반대쪽 바닥에 눕혀 그린다. 걸을 때마다 정원 전체 그림자를 다시 그리지 않아도 된다
const shadeM = new T3.MeshBasicMaterial({ color: "#0d1710", transparent: true, opacity: 0.3, depthWrite: false, toneMapped: false, fog: false, side: T3.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: T3.NotEqualStencilFunc, stencilZPass: T3.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); shadeM.userData.snowy = true;
const footM = new T3.MeshBasicMaterial({ map: footTex, color: "#101a10", transparent: true, opacity: 0.42, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
function makeShade(B) {
  const g = new T3.Group(), list = [], flat = new T3.Matrix4(); B.g.traverse((o) => { if (!o.isMesh) return; o.castShadow = false; const q = mesh(o.geometry, shadeM); q.matrixAutoUpdate = false; q.frustumCulled = false; q.renderOrder = 3; g.add(q); list.push([o, q]); });
  const foot = mesh(new T3.PlaneGeometry(0.62, 0.62).rotateX(-Math.PI / 2), footM); foot.renderOrder = 2; g.add(foot);
  g.cast = (L, y) => { const a = L.x / L.y, b = L.z / L.y; flat.set(1, -a, 0, a * y, 0, 0, 0, y + 0.012, 0, -b, 1, b * y, 0, 0, 0, 1); B.g.updateMatrixWorld(true); for (const [o, q] of list) q.matrix.multiplyMatrices(flat, o.matrixWorld); foot.position.set(B.g.position.x, y + 0.009, B.g.position.z); }; return g;
}

/* ── 실내: 빛과 화분 ── */
function indoor() {
  const s = new T3.Scene(); s.environment = kit.env; const sun = new T3.DirectionalLight("#fff", 2), hemi = new T3.HemisphereLight("#fff", "#8a7358", 0.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0007; sun.shadow.normalBias = 0.02; sun.shadow.radius = 6; s.add(sun, sun.target, hemi);
  return { scene: s, sun, hemi, pots: [], sig: "", solids: [], dirty: true };
}
const sigOf = (p) => { const now = Date.now(); return [p.id, p.kind, Math.round(growOf(p, now) * 25), Math.round(wiltOf(moist(p, now)) * 10), p.gen].join(); };
function fillPots(R, list, place) {
  const sig = list.map(sigOf).join("|"); if (sig === R.sig) return; R.sig = sig; clearPots(R); const now = Date.now(), todo = list.map((p, i) => [p, i]), one = () => {
    const q = todo.shift(); if (!q) return; const [p, i] = q, at = place(i, list.length), P = makePot(p.kind, growOf(p, now), (p.n || 0) + (p.gen || 0) * 5, !!p.moved), k = at.k, g = new T3.Group(); g.add(P.g); g.scale.setScalar(k); g.position.set(at.x, at.y, at.z); g.rotation.y = at.a; P.setWilt(wiltOf(moist(p, now))); P.setWet(clamp(moist(p, now), 0, 1)); P.update(1, 0.5, 1); R.scene.add(g); R.pots.push({ P, g, id: p.id, x: at.x, z: at.z }); R.dirty = true; D.wake();
  };
  const run = () => { one(); if (todo.length) R.timer = setTimeout(run, 40); }; if (window.MANUAL) while (todo.length) one(); else run();
}
function clearPots(R) { clearTimeout(R.timer); for (const q of R.pots) { R.scene.remove(q.g); q.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); q.P.mats.forEach((m) => m.dispose()); q.P.soil.dispose(); } R.pots = []; }

/* ── 내 방 ── */
const RW = 3.3, RD = 2.9, RH = 2.75;
let den = null; function makeDen() {
  const R = indoor(), s = R.scene, G = new T3.Group(); s.add(G); reseed(907); const add = (o, x, y, z, ry) => { o.position.set(x, y, z); if (ry) o.rotation.y = ry; G.add(o); return o; };
  const plaster = std({ color: "#e9dfce", bumpMap: soilBump, bumpScale: 0.12, roughness: 0.96 }), oak = phys({ map: woodTex, color: "#e0bf94", roughness: 0.55, envMapIntensity: 0.5 }), walnut = phys({ map: woodTex, color: "#a5754f", roughness: 0.5, envMapIntensity: 0.5 }), trim = std({ color: "#faf5ea", roughness: 0.7 });
  const ft = tableTex(); ft.repeat.set(1.5, 2.4); const floor = mesh(new T3.PlaneGeometry(RW * 2, RD * 2).rotateX(-Math.PI / 2), phys({ map: ft, color: "#d9b690", roughness: 0.48, envMapIntensity: 0.45, clearcoat: 0.12 })); floor.receiveShadow = true; G.add(floor);
  const W = { x: 0.35, y: 1.52, w: 3.5, h: 1.42 }, wall = new T3.Shape(), hole = new T3.Path(); wall.moveTo(-RW, 0); wall.lineTo(RW, 0); wall.lineTo(RW, RH); wall.lineTo(-RW, RH); hole.moveTo(W.x - W.w / 2, W.y - W.h / 2); hole.lineTo(W.x - W.w / 2, W.y + W.h / 2); hole.lineTo(W.x + W.w / 2, W.y + W.h / 2); hole.lineTo(W.x + W.w / 2, W.y - W.h / 2); wall.holes.push(hole);
  add(shaded(mesh(new T3.ExtrudeGeometry(wall, { depth: 0.16, bevelEnabled: false }), plaster)), 0, 0, -RD - 0.16);
  for (const [w, x, z, a] of [[RD * 2, -RW, 0, Math.PI / 2], [RD * 2, RW, 0, -Math.PI / 2], [RW * 2, 0, RD, Math.PI]]) { const q = shaded(mesh(new T3.PlaneGeometry(w, RH), plaster)); q.material.shadowSide = T3.DoubleSide; add(q, x, RH / 2, z, a); const b = shaded(mesh(new T3.BoxGeometry(w, 0.11, 0.025), trim)); add(b, x + Math.sin(a) * 0.012, 0.055, z + Math.cos(a) * 0.012, a); }
  const top = shaded(mesh(new T3.PlaneGeometry(RW * 2, RD * 2).rotateX(Math.PI / 2), std({ color: "#f3ecdf" }))); add(top, 0, RH, 0); for (let i = -2; i <= 2; i++) add(soft(0.13, 0.16, RD * 2, 0.012, walnut), i * 1.32, RH - 0.08, 0);
  // 창밖에는 지금 정원이 보인다
  R.view = new T3.WebGLRenderTarget(1024, 420, { type: T3.HalfFloatType, samples: 4 }); const pane = mesh(new T3.PlaneGeometry(W.w + 0.5, W.h + 0.3), new T3.MeshBasicMaterial({ map: R.view.texture })); add(pane, W.x, W.y, -RD - 0.34); R.eye = new T3.PerspectiveCamera(38, 1024 / 420, 0.3, 140); R.eye.position.set(-0.6, 1.5, -5.2); R.eye.lookAt(0.8, 0.6, 2.5);
  const bar = (w, h, x, y) => add(soft(w, h, 0.07, 0.01, trim), x, y, -RD - 0.02); bar(W.w + 0.16, 0.08, W.x, W.y + W.h / 2 + 0.02); bar(W.w + 0.16, 0.08, W.x, W.y - W.h / 2 - 0.02); for (let i = 0; i <= 4; i++) bar(i % 4 ? 0.045 : 0.08, W.h, W.x - W.w / 2 + i * W.w / 4, W.y); bar(W.w, 0.035, W.x, W.y + 0.28);
  // 커튼
  const linen = std({ color: "#f2e6d0", side: T3.DoubleSide, roughness: 1, emissive: "#f2e6d0", emissiveIntensity: 0.06 }); for (const sd of [-1, 1]) add(shaded(mesh(grid(60, 10, (u, v) => { const w = 0.52 * (1 - 0.18 * Math.sin(v * 3)); return [(u - 0.5) * w, 2.44 - v * 1.96, 0.045 * Math.sin(u * 38 + sd + v * 0.7) + 0.02 * Math.sin(u * 17)]; }), linen)), W.x + sd * (W.w / 2 + 0.14), 0, -RD + 0.1); const rod = mesh(new T3.CylinderGeometry(0.016, 0.016, W.w + 1.1, 12).rotateZ(Math.PI / 2), walnut); add(rod, W.x, 2.46, -RD + 0.1);
  // 화분을 두는 낮은 장 두 개
  const chest = (len, x, z, a) => { const g = new T3.Group(), n = Math.round(len / 0.9), P = (o, X, Yy, Z) => { o.position.set(X, Yy, Z); g.add(o); }; P(soft(len, 0.05, 0.62, 0.014, oak), 0, 0.5, 0); P(soft(len - 0.06, 0.4, 0.54, 0.01, oak), 0, 0.28, 0); for (let i = 0; i < n; i++) { const w = (len - 0.12) / n, X = -len / 2 + 0.06 + w * (i + 0.5); P(soft(w - 0.02, 0.35, 0.02, 0.006, oak), X, 0.28, 0.275); const k = mesh(new T3.SphereGeometry(0.014, 12, 8), walnut); P(k, X + (i % 2 ? -1 : 1) * (w / 2 - 0.07), 0.3, 0.295); } P(soft(len - 0.16, 0.08, 0.44, 0.01, walnut), 0, 0.04, 0); g.position.set(x, 0, z); g.rotation.y = a; G.add(g); R.solids.push(Math.abs(Math.sin(a)) > 0.5 ? [x, z, 0.32, len / 2] : [x, z, len / 2, 0.32]); };
  chest(4.9, 0.3, -RD + 0.35, 0); chest(3.3, -RW + 0.35, -0.15, Math.PI / 2);
  // 깔개
  const rugT = tex(canvas(512, 512, (g) => { g.fillStyle = "#efe4cf"; g.fillRect(0, 0, 512, 512); for (let i = 9; i > 0; i--) { g.fillStyle = ["#c98a6a", "#efe4cf", "#7f9a84", "#f3ead8", "#d9b27a"][i % 5]; g.beginPath(); g.arc(256, 256, i * 27 + 10, 0, 7); g.fill(); } g.globalAlpha = 0.2; for (let i = 0; i < 7000; i++) { g.fillStyle = i % 2 ? "#fff" : "#5a4632"; g.fillRect(rnd() * 512, rnd() * 512, 1.6, 3); } }), true); const rug = mesh(new T3.CylinderGeometry(1.22, 1.24, 0.018, 64), [std({ color: "#d8c6a8" }), std({ map: rugT, roughness: 1, envMapIntensity: 0.2 }), std({ color: "#d8c6a8" })]); rug.receiveShadow = true; add(rug, 0.25, 0.009, 0.45);
  // 안락의자
  { const g = new T3.Group(), wool = std({ color: "#7d9482", bumpMap: soilBump, bumpScale: 0.35, roughness: 1 }), warm = std({ color: "#d99a6c", bumpMap: soilBump, bumpScale: 0.3, roughness: 1 }), P = (o, x, y, z, rx) => { o.position.set(x, y, z); if (rx) o.rotation.x = rx; g.add(o); return o; }; P(soft(0.66, 0.2, 0.62, 0.07, wool), 0, 0.33, 0.03); P(soft(0.68, 0.64, 0.17, 0.075, wool), 0, 0.64, -0.3, -0.2); for (const q of [-1, 1]) { P(soft(0.14, 0.34, 0.66, 0.06, wool), q * 0.38, 0.4, 0); for (const z of [-0.24, 0.24]) { const l = mesh(new T3.CylinderGeometry(0.022, 0.015, 0.22, 12), walnut); shaded(l); P(l, q * 0.32, 0.11, z); } } P(soft(0.34, 0.3, 0.12, 0.05, warm), 0.1, 0.57, -0.16, -0.3).rotation.z = 0.16; g.position.set(2.45, 0, -0.95); g.rotation.y = -0.95; G.add(g); R.solids.push([2.45, -0.95, 0.42, 0.42]); R.seat = { x: 2.45, z: -0.95, h: -0.95, y: 0.1, f: 0.06 }; }
  // 책장과 책, 소품
  { const g = new T3.Group(), P = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; }, H = 1.95, L = 1.5; for (const q of [-1, 1]) P(soft(0.04, H, 0.32, 0.008, walnut), q * L / 2, H / 2, 0); for (let i = 0; i < 6; i++) P(soft(L, 0.035, 0.31, 0.006, walnut), 0, 0.06 + i * 0.374, 0); P(soft(L, H, 0.012, 0.003, walnut), 0, H / 2, -0.15);
    const books = [], cols = ["#b5654a", "#d9b47c", "#5d7568", "#e8dcc4", "#3f5566", "#8c5a5f", "#a8b08a", "#d98f5f"]; for (let r = 0; r < 5; r++) { let x = -L / 2 + 0.05; const end = r % 2 ? 0.3 : 0.62; while (x < L / 2 - 0.08 && !(x > end && x < end + 0.02)) { if (x > end && r !== 2) break; const w = rr(0.022, 0.05), h = rr(0.19, 0.29), lean = rnd() < 0.08 ? 0.12 : 0; books.push([x + w / 2, 0.08 + r * 0.374 + h / 2, rr(0, 0.03), [w, h, rr(0.17, 0.22)], 0, cols[Math.floor(rnd() * cols.length)], -lean]); x += w + 0.002 + lean * h; } }
    const im = new T3.InstancedMesh(new T3.BoxGeometry(1, 1, 1), std({ color: "#fff", roughness: 0.85 }), books.length), o = new T3.Object3D(); books.forEach((b, i) => { o.position.set(b[0], b[1], b[2]); o.scale.set(...b[3]); o.rotation.set(0, 0, b[6]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, C(b[5])); }); shaded(im); g.add(im);
    const jar = phys({ color: "#dfe4dc", roughness: 0.35, clearcoat: 0.5 }), vase = lathe([[0, 0], [0.05, 0], [0.08, 0.06], [0.07, 0.13], [0.035, 0.18], [0.042, 0.21]], jar); P(vase, 0.52, 0.078, 0); P(lathe([[0, 0], [0.06, 0], [0.075, 0.05], [0.06, 0.1], [0.062, 0.11]], phys({ color: "#b8623c", roughness: 0.85 })), 0.5, 0.826, 0); P(shaded(mesh(rock(2, 0.07), std({ color: "#9b978a" }))), 0.45, 1.25, 0.02); P(lathe([[0, 0], [0.09, 0], [0.1, 0.03], [0.03, 0.05], [0.025, 0.17], [0.04, 0.2]], walnut), 0.5, 1.575, 0);
    g.position.set(RW - 0.18, 0, 0.98); g.rotation.y = -Math.PI / 2; G.add(g); g.updateMatrixWorld(true); R.solids.push([RW - 0.18, 0.98, 0.18, 0.77]); R.shelf = g; }
  // 침대
  { const g = new T3.Group(), P = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); return o; }, white = std({ color: "#f6f0e4", roughness: 1 }), wool = std({ color: "#c27e5e", bumpMap: soilBump, bumpScale: 0.5, roughness: 1 }); P(soft(1.95, 0.2, 1.06, 0.03, oak), 0, 0.2, 0); P(soft(0.06, 0.78, 1.1, 0.025, oak), -0.99, 0.42, 0); P(soft(1.86, 0.2, 1.0, 0.07, white), 0.02, 0.36, 0); P(soft(0.36, 0.13, 0.7, 0.06, white), -0.68, 0.5, 0);
    P(shaded(mesh(grid(36, 40, (u, v) => { const a = (v - 0.5) * 1.32, over = Math.max(0, Math.abs(a) - 0.5), x = -0.28 + u * 1.24; return [x, 0.485 - over * 1.35 + 0.012 * Math.sin(x * 11 + a * 4) + 0.01 * Math.sin(a * 13 + x * 5) + (u < 0.06 ? 0.018 : 0), Math.sign(a) * Math.min(0.5, Math.abs(a)) + Math.sign(a) * (over ? 0.035 + 0.012 * Math.sin(x * 16) : 0)]; }), Object.assign(wool, { side: T3.DoubleSide }))), 0, 0, 0); for (const x of [-0.9, 0.9]) for (const z of [-0.46, 0.46]) P(soft(0.07, 0.12, 0.07, 0.01, oak), x, 0.06, z); g.position.set(-RW + 1.06, 0, RD - 0.6); G.add(g); R.solids.push([-RW + 1.06, RD - 0.6, 1.03, 0.56]); }
  // 스탠드와 천장등
  const glow = new T3.MeshStandardMaterial({ color: "#f8e8c8", emissive: "#ffbe70", emissiveIntensity: 0, roughness: 0.9, side: T3.DoubleSide }); R.glow = glow; add(lathe([[0, 0], [0.15, 0], [0.15, 0.02], [0.014, 0.035], [0.012, 1.3]], walnut), 2.95, 0, -1.75); const hood = lathe([[0.2, 1.22], [0.13, 1.52]], glow, 32); add(hood, 2.95, 0, -1.75); R.solids.push([2.95, -1.75, 0.15, 0.15]);
  R.lamp = new T3.PointLight("#ffb56a", 0, 7, 1.5); R.lamp.position.set(2.85, 1.4, -1.6); s.add(R.lamp); R.lamp2 = new T3.PointLight("#ffc88a", 0, 8, 1.4); R.lamp2.position.set(0.25, 1.95, 0.45); s.add(R.lamp2); add(mesh(new T3.CylinderGeometry(0.005, 0.005, 0.55, 6), walnut), 0.25, RH - 0.27, 0.45); add(lathe([[0.03, 2.2], [0.1, 2.17], [0.19, 2.06], [0.205, 2.0]], glow, 32), 0.25, 0, 0.45);
  // 그림 세 점
  [[1.35, 1.72, 0.44, 0.58, "#9db39a", 0], [0.8, 1.84, 0.34, 0.34, "#d9a07a", 1], [0.8, 1.42, 0.34, 0.34, "#8fa5b8", 2]].forEach(([x, y, w, h, c, k]) => { const t = tex(canvas(128, 160, (g) => { g.fillStyle = "#f5eee0"; g.fillRect(0, 0, 128, 160); g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(64, 138); g.quadraticCurveTo(58 + k * 6, 80, 66, 30); g.stroke(); for (let i = 0; i < 7; i++) for (const q of [-1, 1]) { g.beginPath(); g.ellipse(63 + q * 19, 118 - i * 13, 17 - i, 6, q * -0.6, 0, 7); g.fill(); } }), true); add(soft(w, h, 0.03, 0.008, walnut), x, y, RD - 0.02, Math.PI); add(mesh(new T3.PlaneGeometry(w - 0.06, h - 0.06), std({ map: t, roughness: 1 })), x, y, RD - 0.037, Math.PI); });
  // 문
  { const g = new T3.Group(), door = std({ color: "#3f7a68", roughness: 0.55 }), P = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); }; P(soft(0.92, 1.72, 0.05, 0.012, door), 0, 0.86, 0); for (const y of [0.45, 1.22]) P(soft(0.62, y > 1 ? 0.62 : 0.52, 0.02, 0.008, std({ color: "#4a8a76", roughness: 0.55 })), 0, y, 0.03); for (const q of [-1, 1]) P(soft(0.09, 1.82, 0.08, 0.012, trim), q * 0.51, 0.91, 0); P(soft(1.11, 0.09, 0.08, 0.012, trim), 0, 1.8, 0); P(mesh(new T3.SphereGeometry(0.03, 16, 12), std({ color: "#d9b25a", metalness: 0.7, roughness: 0.3 })), 0.35, 0.84, 0.06); g.position.set(2.3, 0, RD - 0.03); g.rotation.y = Math.PI; G.add(g); }
  fuse(G); Object.assign(R.sun.shadow.camera, { left: -4.4, right: 4.4, top: 4, bottom: -4, near: 0.5, far: 14 }); R.sun.position.set(-2.1, 4.6, -5.4); R.sun.target.position.set(0.2, 0, -0.2); R.toSun = V(-2.3, 4.6, -5.2).normalize();
  R.door = { x: 2.3, z: RD - 0.3, h: Math.PI }; R.box = [RW - 0.06, RH - 0.25, RD - 0.06]; R.far = 2.6; R.start = [1.35, 0, 0.95]; R.bound = (p) => { p.x = clamp(p.x, -RW + 0.2, RW - 0.2); p.z = clamp(p.z, -RD + 0.2, RD - 0.2); };
  R.fill = () => fillPots(R, D.pots("room"), (i) => { const t = ((i * 7919) % 13) / 13 - 0.5; return i < 7 ? { x: 0.3 + [0, -0.7, 0.7, -1.4, 1.4, -2.1, 2.1][i], y: 0.526, z: -RD + 0.35 + t * 0.07, k: 0.37, a: t * 1.4 } : { x: -RW + 0.35 + t * 0.06, y: 0.526, z: -0.15 + [0, -0.64, 0.64, -1.28, 1.28][i - 7], k: 0.37, a: 1.57 + t }; });
  R.light = () => { const night = D.tod === "night", dusk = D.tod === "dusk", on = night ? 1 : dusk ? 0.75 : Y.air.gray > 0.6 ? 0.35 : 0; R.sun.color.copy(Y.sun.color); R.sun.intensity = Y.sun.intensity * (night ? 0.5 : 1.15); R.hemi.color.set(night ? "#8d9cc4" : dusk ? "#e8c8b8" : "#fff8ee"); R.hemi.groundColor.set("#9a8266"); R.hemi.intensity = (night ? 0.3 : dusk ? 0.6 : 1.15) * (1 - 0.15 * Y.air.gray); glow.emissiveIntensity = on * 1.5; R.lamp.intensity = on * 3.2; R.lamp2.intensity = on * 4.2; for (const o of [R.scene]) o.environment = kit.env; envs(R, night ? 0.35 : dusk ? 0.6 : 1); };
  return R;
}
function envs(R, k) { if (R.envK === k) return; R.envK = k; R.scene.traverse((o) => { for (const m of [].concat(o.material || [])) if (m.isMeshStandardMaterial) { m.userData.e0 ??= m.envMapIntensity; m.envMapIntensity = m.userData.e0 * k; } }); }

/* ── 식물원 ── */
const GW = 3.6, GL = 6;
let hall = null; function makeHall() {
  const R = indoor(), s = R.scene, G = new T3.Group(); s.add(G); reseed(4411); const add = (o, x, y, z) => { o.position.set(x, y, z); G.add(o); return o; };
  const sky = Y.sky.clone(); sky.material = Y.sky.material; s.add(sky); s.fog = new T3.Fog("#fff", 14, 52); const lawn = std({ color: "#7fa352", roughness: 1, envMapIntensity: 0.15 }), ground = mesh(new T3.CircleGeometry(60, 40).rotateX(-Math.PI / 2), lawn); ground.position.y = -0.06; s.add(ground); R.lawn = lawn;
  const many = (geo, mat, L, sh) => inst(geo, mat, L, sh, s);
  // 유리 밖의 숲
  ["apple", "ginkgo", "pine"].forEach((k, i) => { const was = [Y.parts.TREE[k].cols], T = Y.parts.TREE[k]; T.cols = [["#4a7c3c", "#8db465"], ["#6b8f3f", "#b9c870"], ["#2f5f3c", "#6a945a"]][i]; const P = makeTree(k, 1, i + 9, true); T.cols = was[0]; const at = []; for (let j = 0; j < 9; j++) { const a = (j + i / 3 + rr(-0.1, 0.1)) / 9 * TAU, d = rr(9.5, 17), q = rr(1, 1.7); at.push([Math.cos(a) * d, -0.05, Math.sin(a) * d * 1.15, q, rnd() * 6]); } P.g.children.forEach((m) => { m.updateMatrix(); many(m.geometry.clone().applyMatrix4(m.matrix), m.material, at); }); });
  // 쇠 뼈대와 유리
  const iron = std({ color: "#f4f5f0", roughness: 0.45 }), arch = (v) => { const t = clamp((v - 0.16) / 0.68, 0, 1), a = Math.PI * t; return v < 0.16 ? [-GW, v / 0.16 * 1.7] : v > 0.84 ? [GW, (1 - v) / 0.16 * 1.7] : [-Math.cos(a) * GW, 1.7 + Math.sin(a) * 2.2]; }, at3 = (v, z) => V(...arch(v), z);
  for (let i = 0; i <= 8; i++) add(shaded(tube(Array.from({ length: 27 }, (_, k) => at3(k / 26, 0)), 0.035, 0.035, iron)), 0, 0, -GL + i * GL / 4); for (let i = 0; i <= 12; i++) { const [x, y] = arch(0.16 + 0.68 * i / 12), b = shaded(mesh(new T3.BoxGeometry(0.035, 0.035, GL * 2), iron)); add(b, x, y, 0); } for (const x of [-GW, GW]) { add(soft(0.1, 0.06, GL * 2, 0.01, iron), x, 0.98, 0); add(shaded(mesh(new T3.BoxGeometry(0.22, 0.42, GL * 2), std({ color: "#b98a6c", bumpMap: soilBump, bumpScale: 0.8 }))), x, 0.15, 0); }
  const glass = phys({ color: "#e6f4f0", transparent: true, opacity: 0.13, roughness: 0.05, envMapIntensity: 1.1, depthWrite: false }); G.add(mesh(grid(1, 48, (u, v) => { const [x, y] = arch(v); return [x, y, -GL + u * GL * 2]; }), glass));
  for (const z of [-GL, GL]) { const q = new T3.Shape(); for (let i = 0; i <= 40; i++) q[i ? "lineTo" : "moveTo"](...arch(i / 40)); add(mesh(new T3.ShapeGeometry(q), glass), 0, 0, z); for (const x of [-2.4, -1.2, 1.2, 2.4]) { const h = 1.7 + Math.sin(Math.acos(x / GW)) * 2.2, b = shaded(mesh(new T3.BoxGeometry(0.045, h, 0.045), iron)); add(b, x, h / 2, z); } for (const y of [0.98, 1.96, 2.9]) { const hw = y < 1.7 ? GW : GW * Math.cos(Math.asin((y - 1.7) / 2.2)); add(shaded(mesh(new T3.BoxGeometry(hw * 2, 0.04, 0.04), iron)), 0, y, z); } for (const x of [-2.1, 2.1]) add(shaded(mesh(new T3.BoxGeometry(3, 0.42, 0.2), std({ color: "#b98a6c", bumpMap: soilBump, bumpScale: 0.8 }))), x, 0.15, z); }
  for (const x of [-0.55, 0.55]) add(soft(0.07, 1.98, 0.08, 0.012, iron), x, 0.98, GL); add(soft(1.14, 0.07, 0.08, 0.012, iron), 0, 1.98, GL);
  // 바닥: 흙밭 사이로 난 굽은 돌길
  const way = (z) => 0.2 * Math.sin(z * 0.75 + 0.6), wide = (z) => 0.78 + 1.0 * clamp((-3.2 - z) / 1.0, 0, 1) * clamp((z + 6.3) / 0.9, 0, 1); R.way = way; R.wide = wide;
  const sm = soilTex.clone(); sm.repeat.set(5, 9); sm.needsUpdate = true; const soil = mesh(grid(36, 60, (u, v) => { const z = GL - v * GL * 2, x = GW - u * GW * 2, d = Math.abs(x - way(z)) - wide(z) - 0.1; return [x, clamp(d * 0.5, -0.03, 0.15) + (d > 0 ? 0.03 * Math.sin(x * 5 + z * 2) * Math.sin(z * 4) : 0), z]; }), std({ map: sm, color: "#c3b5a5", bumpMap: soilBump, bumpScale: 1, roughness: 1 })); soil.receiveShadow = true; G.add(soil);
  const sand = mesh(grid(8, 60, (u, v) => { const z = GL - v * GL * 2; return [way(z) - (u - 0.5) * 2 * (wide(z) + 0.06), 0, z]; }), std({ color: "#b9a888", bumpMap: soilBump, bumpScale: 0.8, roughness: 1 })); sand.receiveShadow = true; G.add(sand);
  { const stone = std({ color: "#fff", bumpMap: soilBump, bumpScale: 0.6, roughness: 0.9 }), L = [[], [], []], cs = ["#c9c2b2", "#b5afa2", "#d6cebc", "#a9a498"]; for (let z = GL - 0.2, r = 0; z > -GL + 0.2; z -= 0.43, r++) { const w = wide(z), n = Math.max(2, Math.round(w * 2 / 0.56)); for (let i = 0; i < n; i++) L[(i + r) % 3].push([way(z) - w + (i + 0.5 + (r % 2 ? 0.18 : -0.18)) * w * 2 / n + rr(-0.03, 0.03), -0.012, z + rr(-0.05, 0.05), [rr(0.86, 1.08), 1, rr(0.72, 0.95)], rr(-0.35, 0.35), cs[Math.floor(rnd() * 4)]]); } L.forEach((q, k) => { const h = new T3.Shape(); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU, d = 0.265 * (1 + 0.1 * Math.sin(a * 2 + k * 2) + 0.07 * Math.sin(a * 3 + k * 4) + 0.05 * Math.cos(a * 4)); h[i ? "lineTo" : "moveTo"](Math.cos(a) * d, Math.sin(a) * d); } many(new T3.ExtrudeGeometry(h, { depth: 0.012, bevelSize: 0.02, bevelThickness: 0.012, bevelSegments: 2 }).rotateX(-Math.PI / 2), stone, q); });
    const E = [[], [], []]; for (const sd of [-1, 1]) for (let z = GL - 0.3, i = 0; z > -GL + 0.3; i++) { const k = rr(0.09, 0.19); E[i % 3].push([way(z) + sd * (wide(z) + 0.12 + rr(-0.02, 0.03)), 0.02, z, [k * rr(0.8, 1.1), k * rr(0.6, 0.9), k * rr(1, 1.3)], rr(-0.4, 0.4), cs[Math.floor(rnd() * 4)]]); z -= k * 1.95; } E.forEach((q, k) => many(rock(k * 1.9 + 2, 1), stone, q, true)); }
  // 유리벽 쪽을 채우는 나무와 덤불
  const slots = []; for (let i = 0; i < 16; i++) { const sd = i % 2 ? 1 : -1, j = i >> 1, z = 4.35 - j * 1.06; slots.push([way(z) + sd * (wide(z) + (j % 2 ? 1.55 : 0.82)), z, sd]); } R.slots = slots;
  const clear = (x, z, r) => slots.slice(0, D.pots("house").length).every((q) => Math.hypot(q[0] - x, q[1] - z) > r);
  { const L = shrubs.map(() => []); for (const sd of [-1, 1]) for (let z = -5.3, i = 0; z < 5.5; z += rr(0.75, 1.1), i++) { const q = rr(0.75, 1.2); L[[0, 1, 4, 0, 2, 1][(i + (sd > 0 ? 2 : 0)) % 6]].push([sd * rr(2.95, 3.2), 0.08, z, [q, q * rr(0.9, 1.5), q], rnd() * 6]); } for (const x of [-2.6, -1.4, 0.2, 1.5, 2.6]) L[[0, 4, 1][Math.floor(rnd() * 3)]].push([x, 0.05, -5.55, [1, rr(1, 1.5), 0.9], rnd() * 6]); L.forEach((q, k) => q.length && many(shrubs[k][0], shrubs[k][1], q, true)); }
  // 야자: 잎자루를 따라 가는 잎이 두 줄로 난다
  { const A = [], stalk = std({ color: "#7c9a4c", roughness: 0.8 }), bark = std({ color: "#8d7355", bumpMap: soilBump, bumpScale: 1.4, roughness: 1 }), stems = new T3.Group(); for (const [x, z, h, n] of [[-3.0, -4.3, 2.35, 12], [2.95, -2.2, 1.9, 11], [-3.05, 1.2, 1.75, 11], [3.0, 3.4, 2.1, 12], [2.6, -5.1, 1.3, 10]]) { const lean = -Math.sign(x) * 0.25; stems.add(shaded(tube([V(x, 0, z), V(x + lean * 0.3, h * 0.5, z), V(x + lean, h, z + 0.05)], 0.085, 0.06, bark)));
      for (let i = 0; i < n; i++) { const a = i * 2.39996 + rr(-0.15, 0.15), up = mix(1.15, 0.2, i / n), len = rr(0.85, 1.15), at = (t) => { const r = t * len * Math.cos(up * (1 - t * 0.5)), y = Math.sin(up) * len * t - 0.62 * len * t * t; return V(x + lean + Math.cos(a) * r, h + y, z + 0.05 + Math.sin(a) * r); }; stems.add(tube([at(0), at(0.35), at(0.7), at(1)], 0.012, 0.004, stalk)); for (let j = 2; j < 19; j++) { const t = j / 19, p = at(t); for (const sd of [-1, 1]) A.push([p.x, p.y, p.z, -a + sd * mix(1.25, 0.5, t), rr(-0.5, -0.2) - t * 0.35, Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.12)) * len * rr(0.85, 1.1)]); } } } fuse(stems); G.add(stems);
    const geo = blade(0.42, 0.045, { droop: 0.3, fold: 0.25, nu: 5, nv: 2 }), m = new T3.InstancedMesh(geo, leafy(phys({ color: "#5f9a48", roughness: 0.5, envMapIntensity: 0.5 })), A.length), o = new T3.Object3D(), c = new T3.Color(); o.rotation.order = "YZX"; A.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(0, q[3], q[4]); o.scale.setScalar(q[5]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHSL(rr(0.24, 0.31), 0.35, rr(0.62, 0.95))); }); m.frustumCulled = false; shaded(m); G.add(m); }
  // 낮은 풀꽃
  { const A = [], B = []; for (let t = 0; t < 230; t++) { const sd = rnd() < 0.5 ? -1 : 1, z = rr(-5.3, 5.4), x = way(z) + sd * (wide(z) + rr(0.28, 2.1)); if (Math.abs(x) > 3.3 || !clear(x, z, 0.52)) continue; const k = rr(0.7, 1.2); if (rnd() < 0.5) { const n = 7 + Math.floor(rnd() * 6); for (let i = 0; i < n; i++) A.push([x, z, i * 2.4, rr(0.25, 1.05), k * rr(0.7, 1.1)]); } else for (let i = 0; i < 13; i++) B.push([x + rr(-0.05, 0.05), z + rr(-0.05, 0.05), rnd() * 6.28, rr(0.6, 1.4), k * rr(0.7, 1.2)]); }
    const sow = (geo, mat, L) => { const m = new T3.InstancedMesh(geo, mat, L.length), o = new T3.Object3D(), c = new T3.Color(); o.rotation.order = "YZX"; L.forEach((q, i) => { o.position.set(q[0], 0.06, q[1]); o.rotation.set(0, q[2], q[3]); o.scale.setScalar(q[4]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setHSL(rr(0.22, 0.29), rr(0.15, 0.35), rr(0.7, 0.98))); }); m.frustumCulled = false; m.receiveShadow = true; G.add(m); }; sow(blade(0.34, 0.18, { droop: 0.55, fold: 0.18, wave: 0.008, peak: 0.95, nu: 8, nv: 5 }), leafMat("#5d9a4c", "#cfe0a4", "#8fbf74"), A); sow(blade(0.4, 0.024, { droop: 0.75, fold: 0.15, nu: 6, nv: 2 }), leafy(phys({ color: "#56853f", roughness: 0.6, envMapIntensity: 0.4 })), B); }
  // 안쪽 쉼터의 긴 의자와 줄 전구
  { const g = new T3.Group(), plank = phys({ map: woodTex, color: "#d8b48c", roughness: 0.7 }), P = (o, x, y, z) => { o.position.set(x, y, z); g.add(o); }; for (const z of [-0.14, 0.02, 0.18]) P(soft(1.3, 0.04, 0.13, 0.01, plank), 0, 0.4, z); for (const y of [0.6, 0.76]) P(soft(1.3, 0.1, 0.035, 0.01, plank), 0, y, -0.24); for (const x of [-0.54, 0.54]) { P(soft(0.05, 0.4, 0.4, 0.01, iron), x, 0.2, 0); P(soft(0.05, 0.48, 0.04, 0.01, iron), x, 0.6, -0.265); } g.position.set(way(-4.85), 0, -4.95); G.add(g); R.seat = { x: way(-4.85), z: -4.95, h: 0, y: 0.08, f: 0.02 }; R.solids.push([way(-4.85), -5.0, 0.7, 0.24]); }
  const glow = new T3.MeshStandardMaterial({ color: "#fff6e2", emissive: "#ffc071", emissiveIntensity: 0 }); R.glow = glow; { const L = []; for (let i = 0; i <= 30; i++) { const z = -GL + 0.4 + i * 0.373, q = (i % 6) / 6; L.push([Math.sin(i * 0.52) * 0.9, 2.95 - 0.28 * Math.sin(Math.PI * q), z, 1, 0]); } const wire = tube(L.map((q) => V(q[0], q[1] + 0.035, q[2])), 0.006, 0.006, std({ color: "#3a3a36" })); G.add(wire); many(new T3.SphereGeometry(0.032, 12, 10), glow, L); }
  R.lamps = [2.6, -2.6].map((z) => { const l = new T3.PointLight("#ffc27a", 0, 9, 1.3); l.position.set(0, 2.5, z); s.add(l); return l; });
  // 유리 밖에 내리는 비와 눈
  const N = 260, rp = new Float32Array(N * 6), rg = new T3.BufferGeometry(); rg.setAttribute("position", new T3.BufferAttribute(rp, 3)); const seeds = Array.from({ length: N }, () => { let x = rr(-9, 9), z = rr(-11, 11); if (Math.abs(x) < 4 && Math.abs(z) < 6.5) x = Math.sign(x || 1) * rr(4, 9); return [x, rnd() * 7, z, rr(0.7, 1.3), rnd() * 6]; }); const rain = new T3.LineSegments(rg, new T3.LineBasicMaterial({ color: "#dfeaf2", transparent: true, opacity: 0.35, toneMapped: false })), sp = new Float32Array(N * 3), sg = new T3.BufferGeometry(); sg.setAttribute("position", new T3.BufferAttribute(sp, 3)); const snow = new T3.Points(sg, new T3.PointsMaterial({ color: "#fff", size: 0.1, map: kit.dot, transparent: true, depthWrite: false, toneMapped: false })); rain.frustumCulled = snow.frustumCulled = false; s.add(rain, snow);
  R.sky = (now) => { rain.visible = D.rain; snow.visible = D.wx.snow > 0; if (rain.visible) { seeds.forEach((q, i) => { const y = 7 - ((now * 8 + q[1]) % 7); rp.set([q[0], y, q[2], q[0] + 0.02, y + 0.3, q[2]], i * 6); }); rg.attributes.position.needsUpdate = true; } if (snow.visible) { seeds.forEach((q, i) => { sp.set([q[0] + Math.sin(now * 0.6 + q[4]) * 0.3, 7 - ((now * 0.8 * q[3] + q[1]) % 7), q[2]], i * 3); }); sg.attributes.position.needsUpdate = true; } };
  fuse(G); Object.assign(R.sun.shadow.camera, { left: -7.5, right: 7.5, top: 7.5, bottom: -7.5, near: 1, far: 34 }); R.toSun = V(0, 1, 0); const green = C("#7fa352"), white = C("#e6ecf4");
  R.door = { x: way(5.6), z: GL - 0.35, h: Math.PI }; R.far = 2.7; R.start = [way(3.1), 0, 3.1]; R.box = [GW - 0.3, 3, GL - 0.12]; R.bound = (p) => { p.z = clamp(p.z, -GL + 0.55, GL - 0.28); const w = wide(p.z) - 0.1, c = way(p.z); p.x = clamp(p.x, c - w, c + w); };
  R.fill = () => fillPots(R, D.pots("house"), (i) => { const q = slots[i % 16]; return { x: q[0], y: 0.1, z: q[1], k: 0.6, a: q[2] * -0.6 + i }; });
  R.light = () => { const night = D.tod === "night", dusk = D.tod === "dusk"; R.sun.color.copy(Y.sun.color); R.sun.intensity = Y.sun.intensity * 0.95; R.toSun.copy(Y.sun.position).normalize(); if (R.toSun.y < 0.5) { R.toSun.y = 0.5; R.toSun.normalize(); } R.sun.position.copy(R.toSun).multiplyScalar(16); R.hemi.color.copy(Y.hemi.color); R.hemi.groundColor.copy(Y.hemi.groundColor); R.hemi.intensity = Y.hemi.intensity * 1.05; s.fog.color.copy(Y.scene.fog.color); s.fog.near = 12 - Y.air.fog * 6; s.fog.far = 50 - Y.air.fog * 26; lawn.color.copy(green).lerp(white, clamp(Y.snow.value * 1.2, 0, 0.92)); glow.emissiveIntensity = night ? 2.4 : dusk ? 1.7 : 0; R.lamps.forEach((l) => { l.intensity = night ? 5 : dusk ? 3 : 0; }); envs(R, night ? 0.4 : dusk ? 0.7 : 1); };
  return R;
}

/* ── 바깥 ── */
const yard = { scene: Y.scene, far: 5, door: null, toSun: V(0, 1, 0), pots: [] }, { HOME, GLASS } = Y.parts;
const DECK = [-3.52, -1.68, 0.36, 2.14], onDeck = (x, z) => x > DECK[0] && x < DECK[1] && z > DECK[2] && z < DECK[3];
yard.seat = { x: 0.1, z: 6.2, h: 3.3, y: 0.1, f: 0.02 };
yard.bound = (p, was) => {
  const d = Math.hypot(p.x, p.z + 0.4), far = 10.3; if (d > far) { p.x *= far / d; p.z = (p.z + 0.4) * far / d - 0.4; }
  for (const P of Y.trees()) round(p, P.g.position.x, P.g.position.z, 0.2); for (const q of Y.solid) round(p, q[0], q[1], q[2]); round(p, 4.35, 0.5, 0.3);
  block(p, HOME[0], HOME[1], 1.5, 1.14); block(p, GLASS[0], GLASS[1], 1.55, 1.15); block(p, 0.1, 6.2, 0.74, 0.24);
  if (onDeck(p.x, p.z)) return; const k = Y.depth(p.x, p.z); if (k >= 1.2) return;
  if (onDeck(was.x, was.z)) { p.x = clamp(p.x, DECK[0] + 0.01, DECK[1] - 0.01); p.z = clamp(p.z, DECK[2] + 0.01, DECK[3] - 0.01); return; }
  const c = Y.parts.POND; p.x = c[0] + (p.x - c[0]) * 1.2 / k; p.z = c[1] + (p.z - c[1]) * 1.2 / k;
};
yard.light = () => { yard.toSun.copy(Y.sun.position).normalize(); if (yard.toSun.y < 0.42) { yard.toSun.y = 0.42; yard.toSun.normalize(); } };
// 눈높이에서 보면 잔디가 비어 보여 걷는 동안만 풀을 더 심는다
const grass = (() => { reseed(6101); const L = []; for (let i = 0; i < 11000 && L.length < 3600; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * 11.5, x = Math.cos(a) * d, z = Math.sin(a) * d, k = rr(0.28, 0.58); if (Y.parts.clear(x, z, 0.6)) L.push([x, 0, z, [k * 1.1, k, k * 1.1], rnd() * 6, ["#7ba548", "#8cb552", "#99c05a", "#6f9a42"][i % 4]]); } return inst(cross, tuftM, L); })(); grass.visible = false;

const R0 = 0.17;
function round(p, x, z, r) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), m = r + R0; if (d < m) { const k = m / (d || 1); p.x = x + (d ? dx : m) * k; p.z = z + dz * k; } }
function block(p, x, z, a, b) { const dx = p.x - x, dz = p.z - z, u = a + R0 - Math.abs(dx), v = b + R0 - Math.abs(dz); if (u > 0 && v > 0) { if (u < v) p.x += (dx < 0 ? -1 : 1) * u; else p.z += (dz < 0 ? -1 : 1) * v; } }

/* ── 걷기 ── */
let place = "yard", R = yard, me = null, shade = null, host = null, hostShade = null, first = false, yaw = 0, pit = 0.24, dist = 2.5, reach = 2.5, head = 0, vx = 0, vz = 0, y = 0, sitting = false, goal = null, stuck = 0, sway = 0, last = "", seen = 0;
const pos = V(-0.6, 0, -2), was = V(0, 0, 0), stick = [0, 0], keys = [0, 0], eye = V(0, 0, 0), cam = new T3.PerspectiveCamera(50, 1, 0.06, 140), target = V(0, 0.8, 0); let run = false, dragging = false;
function dress(look) { if (me) { me.g.removeFromParent(); shade.removeFromParent(); me.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); me.mats.forEach((m) => m.dispose()); } me = makeBody(look); me.g.rotation.order = "YXZ"; shade = makeShade(me); R.scene.add(me.g, shade); }
// 초대받은 사람을 맞는 주인
function greet(look) { if (host) return; host = makeBody(look); host.g.position.set(-1.35, 0, -3.35); hostShade = makeShade(host); Y.scene.add(host.g, hostShade); }
// 함께 걷는 사람들: 받은 자리로 부드럽게 따라간다
const peers = new Map(); let hostHere = false;
function nameTag(text) {
  const c = canvas(512, 128, (g) => { g.font = "600 52px -apple-system, 'Apple SD Gothic Neo', 'Noto Sans KR', sans-serif"; const w = Math.min(480, g.measureText(text).width + 64); g.fillStyle = "rgba(24,38,32,.66)"; g.beginPath(); g.moveTo(256 - w / 2 + 42, 22); g.arcTo(256 + w / 2, 22, 256 + w / 2, 106, 42); g.arcTo(256 + w / 2, 106, 256 - w / 2, 106, 42); g.arcTo(256 - w / 2, 106, 256 - w / 2, 22, 42); g.arcTo(256 - w / 2, 22, 256 + w / 2, 22, 42); g.fill(); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 256, 66, 430); });
  const q = new T3.Sprite(new T3.SpriteMaterial({ map: tex(c, true), transparent: true, depthWrite: false, toneMapped: false, fog: false })); q.material.userData.snowy = true; q.scale.set(0.84, 0.21, 1); q.renderOrder = 5; return q;
}
function wipe(B, S) { B.g.removeFromParent(); S.removeFromParent(); B.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); B.mats.forEach((m) => m.dispose()); }
function dropPeer(id) { const P = peers.get(id); if (!P) return; peers.delete(id); wipe(P.B, P.shade); P.tag.removeFromParent(); P.tag.material.map.dispose(); P.tag.material.dispose(); }
function peer(id, who, at) {
  if (!who) { dropPeer(id); D.wake(); return; } const sig = JSON.stringify(who); let P = peers.get(id), old = null; if (P && P.sig !== sig) { old = P; dropPeer(id); P = null; }
  if (!P) { const B = makeBody(who.me); P = { B, shade: makeShade(B), tag: nameTag(who.name), sig, name: who.name, at: null, x: 0, z: 0, y: 0, head: 0, go: 0, hi: 0 }; if (old) for (const k of ["at", "x", "z", "y", "head"]) P[k] = old[k]; peers.set(id, P); }
  if (at && (!P.at || P.at.place !== at.place || Math.hypot(at.x - P.x, at.z - P.z) > 3)) { P.x = at.x; P.z = at.z; P.head = at.head; P.y = 0; P.B.sit = at.sit; } P.at = at || null; last = ""; D.wake();
}
function movePeers(now, dt, calm) {
  for (const P of peers.values()) {
    const on = !!(me && P.at && P.at.place === place), B = P.B; if (!on) { B.g.removeFromParent(); P.shade.removeFromParent(); P.tag.removeFromParent(); continue; } if (B.g.parent !== R.scene) R.scene.add(B.g, P.shade, P.tag);
    const a = P.at, k = smooth(7, dt), x0 = P.x, z0 = P.z; P.x += (a.x - P.x) * k; P.z += (a.z - P.z) * k; const v = Math.hypot(P.x - x0, P.z - z0) / Math.max(dt, 1e-3); P.go += ((v > 0.06 ? v : 0) - P.go) * smooth(10, dt); P.head += turnTo(P.head, a.head) * smooth(9, dt); B.sit += (a.sit - B.sit) * smooth(7, dt);
    P.y += ((R === yard && !a.sit && onDeck(P.x, P.z) ? 0.2 : 0) - P.y) * smooth(12, dt); P.hi = Math.max(0, P.hi - dt); B.wave += ((P.hi > 0 ? 1 : 0) - B.wave) * smooth(6, dt); const h = P.y + R.seat.y * B.sit; B.g.position.set(P.x, h, P.z); B.g.rotation.y = P.head; pose(B, dt, now + P.x, a.sit ? 0 : P.go, calm); P.shade.cast(R.toSun, P.y); P.tag.position.set(P.x, h + 1.2, P.z);
    const d = Math.hypot(P.x - cam.position.x, P.z - cam.position.z); P.tag.material.opacity = clamp((d - 0.35) * 2, 0, 1) * clamp((16 - d) / 4, 0, 1); B.g.visible = d > 0.32; const s = clamp(d / 3.4, 0.55, 1.9); P.tag.scale.set(0.84 * s, 0.21 * s, 1);
  }
}
const moving = () => { if (myHi > 0) return true; for (const P of peers.values()) if (P.at && P.at.place === place && (P.go > 0.03 || P.hi > 0 || P.B.wave > 0.02 || Math.abs(P.at.sit - P.B.sit) > 0.01 || Math.hypot(P.at.x - P.x, P.at.z - P.z) > 0.02 || Math.abs(turnTo(P.head, P.at.head)) > 0.02)) return true; return false; }; let myHi = 0;
function go(to, from) {
  const back = R === yard ? null : place; place = to; R = to === "room" ? den || (den = makeDen()) : to === "house" ? hall || (hall = makeHall()) : yard; sitting = false; goal = null; vx = vz = 0; me.sit = 0;
  if (to === "yard") { const d = back === "room" ? [HOME[0], HOME[1] + 1.55] : back === "house" ? [GLASS[0], GLASS[1] + 1.6] : from || [-0.75, -1.95]; pos.set(d[0], 0, d[1]); head = back ? 0 : 0.35; } else { pos.set(...R.start); head = R.door.h + (to === "room" ? 0.42 : 0); R.fill(); R.light(); R.dirty = true; }
  was.copy(pos); yaw = head + Math.PI; pit = 0.24; reach = dist = Math.min(R.far, first ? dist : 2.5); R.scene.add(me.g, shade); last = ""; seen = 0; y = 0; if (to === "room") outlook();
}
// 창밖 풍경은 들어갈 때와 빛이 바뀔 때 한 장 그린다
function outlook() { const g = kit.r, t = g.getRenderTarget(); if (host) host.g.visible = hostShade.visible = !hostHere; g.shadowMap.needsUpdate = true; g.setRenderTarget(den.view); g.clear(); g.render(Y.scene, den.eye); g.setRenderTarget(t); Y.touch(); }
const W = { peer, hello(id) { if (id === "me") myHi = 2.4; else { const P = peers.get(id); if (P) P.hi = 2.4; } }, hostHere(on) { hostHere = on; if (host) host.g.visible = hostShade.visible = !on; last = ""; }, get peers() { return peers; },
  here() { const S = R.seat; return { place, x: sitting ? S.x + Math.sin(S.h) * S.f : pos.x, z: sitting ? S.z + Math.cos(S.h) * S.f : pos.z, head: Math.atan2(Math.sin(head), Math.cos(head)), sit: sitting ? 1 : 0 }; },
  get place() { return place; }, get first() { return first; }, get pos() { return [pos.x, pos.z]; }, get yaw() { return yaw; }, get scene() { return R.scene; }, cam };
W.start = (to, o) => { first = !!o.first; Y.strolling(true); grass.visible = true; dress(o.me); if (o.host) greet(o.host); else if (host) { host.g.removeFromParent(); hostShade.removeFromParent(); host = null; } if (host) host.g.visible = hostShade.visible = !hostHere; R = yard; go(to, o.at); };
W.stop = () => { for (const P of peers.values()) { P.B.g.removeFromParent(); P.shade.removeFromParent(); P.tag.removeFromParent(); } Y.strolling(false); grass.visible = false; me.g.removeFromParent(); shade.removeFromParent(); stick[0] = stick[1] = keys[0] = keys[1] = 0; for (const q of [den, hall]) if (q) { clearPots(q); q.sig = ""; } };
W.go = (to) => { go(to); D.wake(); }; W.dress = dress; W.view = (f) => { first = f; pit = clamp(pit, f ? -1.1 : -0.08, 1.2); D.wake(); };
W.sync = () => { if (R !== yard) R.fill(); }; W.relight = () => { R.light(); R.dirty = true; if (R === den) outlook(); };
W.look = (dx, dy, k) => { yaw -= dx * 0.0052 * (k || 1); pit = clamp(pit + dy * 0.0042 * (k || 1) * (first ? 1 : 1), first ? -1.1 : -0.08, 1.25); D.wake(); };
W.drag = (on) => { dragging = on; }; W.zoom = (k) => { dist = clamp(dist / k, 1.2, R.far); D.wake(); };
W.stick = (x, z) => { stick[0] = x; stick[1] = z; if (x || z) goal = null; }; W.keys = (x, z, fast) => { keys[0] = x; keys[1] = z; run = fast; if (x || z) goal = null; };
const ray = new T3.Raycaster(), flat = new T3.Plane(V(0, 1, 0), 0), hit = V(0, 0, 0), pt = new T3.Vector2();
W.walkTo = (px, py) => { if (sitting) { stand(); return true; } pt.set(px * 2 - 1, 1 - py * 2); ray.setFromCamera(pt, cam); flat.constant = -y; if (!ray.ray.intersectPlane(flat, hit) || hit.distanceTo(cam.position) > 16) return false; goal = [hit.x, hit.z]; stuck = 0; D.wake(); return true; };
const stand = () => { sitting = false; const s = R.seat; pos.set(s.x + Math.sin(s.h) * 0.62, 0, s.z + Math.cos(s.h) * 0.62); was.copy(pos); last = ""; };
W.act = () => { const a = offer(); if (!a) return null; if (a.k === "sit") { sitting = true; goal = null; vx = vz = 0; head = R.seat.h; if (first) { yaw = head + Math.PI; pit = 0.08; } } else if (a.k === "stand") stand(); last = ""; D.wake(); return a; };
const nearTo = (x, z, r) => Math.hypot(pos.x - x, pos.z - z) < r;
// 지금 자리에서 할 수 있는 일 하나
function offer() {
  if (sitting) return { k: "stand", t: "일어나기" };
  if (R !== yard) return nearTo(R.door.x, R.door.z, 0.75) ? { k: "go", to: "yard", t: "정원으로 나가기" } : nearTo(R.seat.x, R.seat.z, 0.95) ? { k: "sit", t: "앉기" } : null;
  if (nearTo(HOME[0], HOME[1] + 1.35, 0.7)) return { k: "go", to: "room", t: "내 방 들어가기" }; if (nearTo(GLASS[0], GLASS[1] + 1.35, 0.7)) return { k: "go", to: "house", t: "식물원 들어가기" };
  if (nearTo(0.1, 6.2, 1)) return { k: "sit", t: "앉기" }; if (D.fishes().length && (onDeck(pos.x, pos.z) || Y.depth(pos.x, pos.z) < 1.42)) { const c = Y.parts.POND, q = Math.hypot(c[0] - pos.x, c[1] - pos.z) || 1; return { k: "feed", t: "물고기 밥 주기", x: pos.x + (c[0] - pos.x) / q * 1.25, z: pos.z + (c[1] - pos.z) / q * 1.25 }; } return null;
}
function beside() {
  if (R === yard) { if (host && !hostHere && Math.hypot(host.g.position.x - pos.x, host.g.position.z - pos.z) < 1.9) return "host"; let b = null, d = 1.5; for (const P of Y.trees()) { const q = Math.hypot(P.g.position.x - pos.x, P.g.position.z - pos.z); if (q < d) { d = q; b = P.id; } } return b; }
  // 바라보는 쪽에 있는 화분을 먼저 고른다
  let b = null, d = 9; const f = first ? yaw + Math.PI : head; for (const q of R.pots) { const dx = q.x - pos.x, dz = q.z - pos.z, l = Math.hypot(dx, dz); if (l > 1.7) continue; const k = l - 0.9 * (dx * Math.sin(f) + dz * Math.cos(f)) / (l || 1); if (k < d) { d = k; b = q.id; } } return b;
}
W.busy = () => moving() || !!(stick[0] || stick[1] || keys[0] || keys[1] || goal || dragging || Math.hypot(vx, vz) > 0.02 || (me && Math.abs(me.sit - (sitting ? 1 : 0)) > 0.01));
// 카메라가 벽이나 집, 나뭇잎 속으로 들어가지 않게 당긴다
function room4(from, dir, want) {
  if (R !== yard) { let t = want; const B = R.box, f = [from.x, from.y, from.z], d = [dir.x, dir.y, dir.z], hi = [B[0], B[1], B[2]], lo = [-B[0], 0.12, -B[2]]; for (let i = 0; i < 3; i++) { if (d[i] > 1e-4) t = Math.min(t, (hi[i] - f[i]) / d[i]); else if (d[i] < -1e-4) t = Math.min(t, (lo[i] - f[i]) / d[i]); } return Math.max(0.25, t); }
  for (let i = 1; i <= 24; i++) { const t = want * i / 24, x = from.x + dir.x * t, Yy = from.y + dir.y * t, z = from.z + dir.z * t, inBox = (c, a, b, h) => Math.abs(x - c[0]) < a && Math.abs(z - c[1]) < b && Yy < h; if (Yy < 0.1 || inBox(HOME, 1.75, 1.35, 2.75) || inBox(GLASS, 1.65, 1.25, 2.4)) return Math.max(0.3, t - want / 24 - 0.05); for (const P of Y.trees()) { const g = P.g.position, h = P.height, r = P.R * 0.85; if (Math.hypot(x - g.x, (Yy - h * 0.66) * 1.1, z - g.z) < r && Math.hypot(from.x - g.x, (from.y - h * 0.66) * 1.1, from.z - g.z) > r) return Math.max(0.3, t - want / 24 - 0.05); } } return want;
}
W.frame = (now, dt, calm) => {
  const w = innerWidth, h = innerHeight; cam.aspect = w / h; const fov = first ? (w > h ? 58 : 74) : w > h ? 46 : 58; cam.fov += (fov - cam.fov) * smooth(7, dt); if (!seen) cam.fov = fov; 
  // 걷기
  let ix = clamp(stick[0] + keys[0], -1, 1), iz = clamp(stick[1] + keys[1], -1, 1), len = Math.hypot(ix, iz); if (len > 1) { ix /= len; iz /= len; len = 1; }
  if (sitting && len > 0.3) stand(); let gx = 0, gz = 0; const top = run ? 2.7 : 1.55;
  if (!sitting && len > 0.05) { const s = Math.sin(yaw), c = Math.cos(yaw); gx = (ix * c - iz * s) * top; gz = (-ix * s - iz * c) * top; } else if (goal && !sitting) { const dx = goal[0] - pos.x, dz = goal[1] - pos.z, d = Math.hypot(dx, dz); if (d < 0.1) goal = null; else { const q = Math.min(1, d * 2.5) * 1.55 / d; gx = dx * q; gz = dz * q; } }
  const a = smooth(9, dt); vx += (gx - vx) * a; vz += (gz - vz) * a; was.copy(pos); const n = Math.max(1, Math.ceil(Math.hypot(vx, vz) * dt / 0.06)); for (let i = 0; i < n; i++) { const from = pos.clone(); pos.x += vx * dt / n; pos.z += vz * dt / n; if (!sitting) { R.solids?.forEach((q) => block(pos, q[0], q[1], q[2], q[3])); R.bound(pos, from); } }
  let speed = Math.hypot(pos.x - was.x, pos.z - was.z) / Math.max(dt, 1e-3); if (goal) { stuck = speed < 0.25 ? stuck + dt : 0; if (stuck > 0.35) goal = null; } if (sitting) speed = 0;
  if (speed > 0.12 && Math.hypot(gx, gz) > 0.1) head += turnTo(head, Math.atan2(vx, vz)) * smooth(10, dt);
  // 걷는 동안 시점이 천천히 등 뒤로 따라온다
  if (!dragging && !sitting && !calm) { if (goal) yaw += clamp(turnTo(yaw, head + Math.PI), -1, 1) * smooth(1.1, dt); else if (len > 0.1) yaw -= ix * (first ? 1.15 : 0.95) * dt * (keys[0] ? 0.75 : 1); }
  const wantY = R === yard && onDeck(pos.x, pos.z) ? 0.2 : 0; y += (wantY - y) * smooth(12, dt); me.sit += ((sitting ? 1 : 0) - me.sit) * smooth(7, dt); const S = R.seat, k = me.sit;
  const px = sitting ? mix(pos.x, S.x + Math.sin(S.h) * S.f, k) : pos.x, pz = sitting ? mix(pos.z, S.z + Math.cos(S.h) * S.f, k) : pos.z; me.g.position.set(px, y + S.y * k, pz); me.g.rotation.y = head; myHi = Math.max(0, myHi - dt); me.wave += ((myHi > 0 ? 1 : 0) - me.wave) * smooth(6, dt); pose(me, dt, now, speed, calm); if (sitting) me.head.rotation.y = clamp(turnTo(head, yaw + Math.PI), -0.9, 0.9) * 0.6;
  if (host) { const on = R === yard, d = Math.hypot(pos.x - host.g.position.x, pos.z - host.g.position.z), close = d < 3.2; const t = close ? Math.atan2(pos.x - host.g.position.x, pos.z - host.g.position.z) : 0.3; host.g.rotation.y += turnTo(host.g.rotation.y, t) * smooth(3, dt); host.wave += ((close && d > 1 && !calm ? 1 : 0) - host.wave) * smooth(4, dt); if (on) { pose(host, dt, now + 2, 0, calm); hostShade.cast(R.toSun, 0); } }
  // 시점
  sway += ((first && !calm ? clamp(speed / 1.5, 0, 1) : 0) - sway) * smooth(6, dt); const tall = mix(0.8, 0.8 + S.y - 0.02, k); target.set(px, y + tall + (first ? Math.abs(Math.cos(me.gait)) * 0.014 * sway : 0.06), pz);
  const cp = Math.cos(pit), dir = eye.set(Math.sin(yaw) * cp, Math.sin(pit), Math.cos(yaw) * cp);
  if (first) { cam.position.copy(target).addScaledVector(V(Math.sin(head), 0, Math.cos(head)), 0); hit.copy(target).sub(dir); cam.lookAt(hit); reach = 0.3; } else { const r = room4(target, dir, dist); reach += (r - reach) * (r < reach ? 1 : smooth(3.5, dt)); if (!seen) reach = r; cam.position.copy(target).addScaledVector(dir, reach); cam.lookAt(target); } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  me.g.visible = !first && reach > 0.72; shade.visible = true; if (first) { me.g.visible = false; }
  R.light(); shade.cast(R.toSun, y); movePeers(now, dt, calm); const dim = D.tod === "night" ? 0.35 : 1 - 0.55 * Y.air.gray; shadeM.opacity = 0.3 * dim; shade.children[0].visible = true;
  if (R === yard) { const f = Y.scene.fog; f.near = 19 - Y.air.fog * 14; f.far = 68 - Y.air.fog * 44; } else { R.sky?.(now); R.pots.forEach((q, i) => q.P.update(now, calm ? 0.1 : 0.55 + 0.3 * Math.sin(now * 0.17 + i), 1)); }
  seen++; const o = offer(), b = beside(), key = (o ? o.t : "") + "|" + (b || "") + "|" + place; if (key !== last) { last = key; D.onWalk(o, b, place); }
};
W.shadowDirty = () => { if (R === yard) return Y.shadowDirty(); const d = R.dirty; R.dirty = false; return d; };
W.lower = () => { for (const q of [den, hall]) if (q) { q.sun.shadow.mapSize.set(1024, 1024); q.sun.shadow.map?.dispose(); q.sun.shadow.map = null; q.dirty = true; } };
return W;
};
})();
