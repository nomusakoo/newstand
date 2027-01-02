// 화분, 나무, 물고기 목록 그림(garden/<종류>.webp)을 다시 그린다: node tools/garden/icons.cjs
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const at = (...p) => path.join(__dirname, '../..', ...p), read = p => fs.readFileSync(at(p), 'utf8');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await b.newPage();
  page.on('pageerror', e => { console.error(e.message); process.exit(1); });
  const scene = read('garden/scene.js'), cut = scene.indexOf('// 시간대별 빛'), fly = scene.indexOf('const dotTex = tex('), end = scene.indexOf('// ---------- 내 정원');
  await page.setContent('<body></body>');
  await page.addScriptTag({ content: read('garden/three.min.js') });
  await page.addScriptTag({ content: read('garden/tank.js') });
  await page.addScriptTag({ content: read('garden/house.js') });
  await page.addScriptTag({ content: read('garden/fly.js') });
  await page.addScriptTag({ content: read('garden/sky.js') });
  await page.addScriptTag({ content: read('garden/yard.js') });
  await page.addScriptTag({ content: read('garden/pet.js') });
  await page.addScriptTag({ content: scene.slice(0, cut) + scene.slice(fly, end) + `
  const cv = document.createElement("canvas"), st = makeStage(300, 456, 1, cv), ease = (t) => t * t * (3 - 2 * t);
  const Y = window.makeYard({ T3, V, C, mesh, phys, tex, canvas, tube, grid, blade, soilTex, soilBump, woodTex, rock, rnd, rr, clamp, ease, reseed: (n) => { seed = n; }, env: st.s.environment, r: st.r, dot: dotTex, flock: () => ({ frame() {} }) }, { tod: "day" }), { TREE, FISH } = Y.parts;
  window.icons = () => [...Object.keys(GROW), ...Object.keys(window.TANKS), ...Object.keys(TREE), ...Object.keys(FISH), ...window.PET_KINDS];
  const herd = window.makePets({ T3, V, C, tex, canvas, grid, clamp, footTex }, { tod: "day" }, { parts: Y.parts });
  window.icon = (k) => {
    if (GROW[k] || window.TANKS[k]) {
      const P = makePot(k, 0.5, 0), eye = new T3.PerspectiveCamera(16.4, 300 / 456, 0.1, 40); P.setWet(0.5); P.update(1, 0.3, 1); st.s.add(P.g); st.sunAt.set(-3.5, 3.9, 4.5); st.aim(0); st.key.color.set("#fff0da"); st.key.intensity = 2.7; st.rim.color.set("#d8e8ff"); st.sky.intensity = 0.55; st.r.toneMappingExposure = 1.06;
      eye.position.set(0, 2.1, 10); eye.lookAt(0, 1.24, 0); if (P.tank) { const z = Math.max(P.span[0] * 2.6, P.tall * 0.8) / 1.72; eye.position.set(0, P.tall / 2 + 1.6 * z, 10.6 * z); eye.lookAt(0, P.tall / 2, 0); } st.r.setClearColor(0, 0); st.r.render(st.s, eye); const d = cv.toDataURL("image/webp", 0.86).split(",")[1]; st.s.remove(P.g); return d;
    }
    const s = new T3.Scene(), cam = new T3.PerspectiveCamera(18, 300 / 456, 0.1, 60), sun = new T3.DirectionalLight("#fff3d9", 3.2); s.environment = st.s.environment; sun.position.set(-4, 8, 6); s.add(sun, new T3.HemisphereLight("#e9f5ff", "#8ba65c", 1.3)); st.r.toneMappingExposure = 1.04;
    if (window.PET_KINDS.includes(k)) { const B = herd.build(k, 1); B.seed = 1; B.act = "sit"; for (let i = 0; i < 60; i++) { B.blink = 2; herd.pose(B, 0.05, 3 + i * 0.05, 0, true); } B.g.rotation.y = 0.5; s.add(B.g); const b = new T3.Box3().setFromObject(B.g), c = b.getCenter(V(0, 0, 0)), z = b.getSize(V(0, 0, 0)), d = Math.max(z.y * 0.52, z.x * 0.53 / (300 / 456)) / Math.tan(0.1571); cam.position.set(c.x, c.y + d * 0.12, c.z + d); cam.lookAt(c); }
    else if (TREE[k]) { const P = Y.parts.makeTree(k, 1, 0); Y.parts.dress(P, 12, 1); s.add(P.g); const B = new T3.Box3().setFromObject(P.g), c = B.getCenter(V(0, 0, 0)), z = B.getSize(V(0, 0, 0)); const d = Math.max(z.y * 0.54, z.x * 0.54 / (300 / 456)) / Math.tan(0.1571); cam.position.set(c.x, c.y + d * 0.1, c.z + d); cam.lookAt(c); }
    else { const F = Y.parts.makeFish(k, 0); F.ph.value = 0.9; F.amp.value = 1.1; F.g.rotation.y = 1.85; F.g.position.z = 0.1; s.add(F.g); const d = (0.5 + F.K.tail * 0.5 + 0.06) / Math.tan(0.1571); cam.up.set(0, 0, -1); cam.position.set(0, d, 0.001); cam.lookAt(0, 0, 0); F.g.position.set(-0.03, 0, F.K.tail * -0.42); if (F.K.turtle) { cam.position.y = d * 1.25; F.g.position.set(0, 0, 0); } }
    st.r.setClearColor(0, 0); st.r.render(s, cam); return cv.toDataURL("image/webp", 0.86).split(",")[1];
  };
})();` });
  for (const k of process.argv[2] ? process.argv.slice(2) : await page.evaluate(() => icons())) { const d = await page.evaluate(k => icon(k), k); fs.writeFileSync(at('garden', k + '.webp'), Buffer.from(d, 'base64')); console.log(k, Math.round(d.length * .75 / 1024) + 'KB'); }
  await b.close();
})();
