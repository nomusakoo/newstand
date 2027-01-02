// 식물원 배경 네 장(garden/house-*.webp)을 다시 그린다: node tools/garden/render.cjs
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const at = (...p) => path.join(__dirname, '../..', ...p), read = p => fs.readFileSync(at(p), 'utf8');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), page = await b.newPage();
  page.on('pageerror', e => { console.error(e.message); process.exit(1); });
  const scene = read('garden/scene.js'), head = scene.slice(0, scene.indexOf('// 시간대별 빛'));
  await page.setContent('<body></body>');
  await page.addScriptTag({ content: read('garden/three.min.js') });
  await page.addScriptTag({ content: head + read('tools/garden/house.js') + '})();' });
  for (const tod of process.argv[2] ? process.argv.slice(2) : ['dawn', 'day', 'dusk', 'night']) {
    const data = await page.evaluate(t => window.renderHouse(t, 1600, 1000), tod);
    fs.writeFileSync(at('garden', `house-${tod}.webp`), Buffer.from(data, 'base64')); console.log(tod, Math.round(data.length * .75 / 1024) + 'KB');
  }
  await b.close();
})();
