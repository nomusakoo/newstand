/* 나만의 정원: 기록, 물 주기 규칙, 화면 글자와 버튼, 소리, 숨 고르기. 3D 장면은 scene.js, 바깥 정원은 yard.js */
(function () {
const DAY = 86400000, FULL = 60, MAX_ROOM = 12, MAX_HOUSE = 16, MAX_TREE = 8, MAX_FISH = 12, LS = 'ns_garden', LS_UI = 'ns_garden_ui';
const KINDS = {olive: ['올리브나무', 7], pothos: ['스킨답서스', 8], monstera: ['몬스테라', 9], snake: ['산세베리아', 21], rubber: ['고무나무', 10], succulent: ['다육이', 16]};
// 나무: 이름, 물 주는 간격, 열매. 물고기: 이름, 밥 주는 간격
const TREES = {apple: ['사과나무', 7, '사과'], tangerine: ['귤나무', 6, '귤'], persimmon: ['감나무', 8, '감'], peach: ['복숭아나무', 6, '복숭아'], cherry: ['벚나무', 7], maple: ['단풍나무', 7], ginkgo: ['은행나무', 9], pine: ['소나무', 12]};
const FISH = {koi: ['홍백잉어', 2], sanke: ['삼색잉어', 2], gold: ['황금잉어', 2], asagi: ['청잉어', 2], goldfish: ['금붕어', 2], medaka: ['송사리', 2]};
const ALL = {...KINDS, ...TREES, ...FISH}, PLACES = {yard: '정원', pond: '연못', room: '내 방', house: '식물원'};
const placeOf = p => Object.hasOwn(TREES, p.kind) ? 'yard' : Object.hasOwn(FISH, p.kind) ? 'pond' : p.moved ? 'house' : 'room';
const TODS = {dawn: '아침', day: '낮', dusk: '저녁', night: '밤'};
const $ = id => document.getElementById(id), body = document.body;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const readLS = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
const last = s => (/[가-힣]$/.test(s) ? (s.charCodeAt(s.length - 1) - 44032) % 28 : 0);
const josa = (s, a, b) => s + (last(s) ? a : b);

/* ── 식물의 규칙 ── */
const moist  = (p, now) => 1 - (now - p.last) / (p.days * DAY);
const wiltOf = m => clamp(-m * 1.4 + (m < 0 ? 0.3 : 0), 0, 1);
// 화분에서는 0~1, 식물원으로 옮긴 뒤에는 1~1.7까지 자란다
function growOf(p, now) {
  const d = !p.count ? 0 : p.grown + Math.min(now - p.last, p.days * DAY) / DAY;
  return p.moved ? 1 + 0.7 * clamp(d / (FULL * 3), 0, 1) : clamp(d / FULL, 0, 1);
}
function seedling(kind, n, more) {
  const now = Date.now(), [name, days] = ALL[kind];
  return {id: `${kind}-${n}`, kind, name, days, n, gen: 0, last: now - days * DAY, born: now, count: 0, grown: 0, moved: 0, ...more};
}

// 열매: 40%까지 자라면 꽃이 피고, 잘 돌본 날로 12일이 지나면 익는다. 딴 뒤에는 하루 쉰다
const RIPE = 12, FIRST = FULL * 0.4;
const lived = (p, now) => !p.count ? 0 : p.grown + Math.min(now - p.last, p.days * DAY) / DAY;
function fruitOf(p, now) {
  const s = lived(p, now) - Math.max(p.picked || 0, FIRST);
  return !TREES[p.kind]?.[2] || s <= 1 ? {n: 0, ripe: 0} : {n: Math.round(4 + 8 * growOf(p, now)), ripe: clamp(s / RIPE, 0, 1)};
}

/* ── 기록 ── */
const num = (v, d) => Number.isFinite(+v) && v !== null && v !== '' ? +v : d;
function clean(p) {
  if (!p || !Object.hasOwn(ALL, p.kind) || !p.id) return null;
  const now = Date.now(), days = clamp(Math.round(num(p.days, ALL[p.kind][1])), 1, 60);
  const q = {id: String(p.id).slice(0, 40), kind: p.kind, name: String(p.name || ALL[p.kind][0]).slice(0, 14), days, n: num(p.n, 0), gen: num(p.gen, 0), last: Math.min(now, num(p.last, now - days * DAY)), born: Math.min(now, num(p.born, now)), count: num(p.count, 0), grown: Math.max(0, num(p.grown, 0)), moved: num(p.moved, 0)};
  if (placeOf(q) === 'yard') Object.assign(q, {spot: clamp(Math.round(num(p.spot, 0)), 0, MAX_TREE - 1), picked: Math.max(0, num(p.picked, 0)), got: num(p.got, 0)});
  return q;
}
// Scriptable 기록: 화분은 id별로, 옮겨 심은 식물은 garden에 들어 있다
function fromPhone(o) {
  if (Array.isArray(o)) return o.map(clean).filter(Boolean);
  if (!o || typeof o !== 'object') return [];
  if (Array.isArray(o.room)) return [...o.room, ...(o.house || [])].map(clean).filter(Boolean);
  const pots = Object.entries(o).filter(([id, v]) => /^[a-z]+-\d+$/.test(id) && v && typeof v === 'object').map(([id, v]) => ({...v, id, kind: id.split('-')[0], n: +id.split('-')[1]}));
  return [...pots, ...(Array.isArray(o.garden) ? o.garden : [])].map(clean).filter(Boolean);
}
let fresh = false, plants = [], other = [];
function load() {
  const got = readLS(LS, null);
  fresh = !Array.isArray(got);
  plants = fresh ? Object.keys(KINDS).map(k => seedling(k, 0)) : got.map(clean).filter(Boolean);
  // 새 버전에서 생긴 식구는 모르더라도 지우지 않고 그대로 돌려 둔다
  other = fresh ? [] : got.filter(p => p && p.id && !Object.hasOwn(ALL, p.kind));
  const used = new Set(); for (const p of plants) if (placeOf(p) === 'yard') { if (used.has(p.spot)) p.spot = spare(used); used.add(p.spot); }
}
const spare = used => { for (let i = 0; i < MAX_TREE; i++) if (!used.has(i)) return i; return 0; };
// 처음에는 저장하지 않는다. 다른 기기의 정원을 새 모종으로 덮지 않기 위해서다
function save() { fresh = false; try { localStorage.setItem(LS, JSON.stringify([...plants, ...other])); } catch (e) { toast('이 기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.'); } try { if (parent !== window) parent.gardenSaved?.(); } catch (e) {} }
const ui = {theme: 'yard', sound: 'off', vol: 50, tod: 'auto', wx: 'auto', hint: 0, ...readLS(LS_UI, {})};
const saveUi = () => { try { localStorage.setItem(LS_UI, JSON.stringify(ui)); } catch (e) {} };
if (!ui.yard || !PLACES[ui.theme]) { ui.theme = 'yard'; ui.yard = 1; }

const todNow = () => { if (TODS[ui.tod]) return ui.tod; const h = new Date().getHours(); return h >= 6 && h < 9 ? 'dawn' : h >= 9 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'dusk' : 'night'; };

/* ── 화면 ── */
const D = {sel: -1, theme: ui.theme, tod: todNow(), busy: false, ready: false, rain: false, wx: {rain: 0, snow: 0, wind: 0, cloud: 0, fog: 0, cover: 0}};
let sure = 0, sureDel = 0, noteT = 0, moving = null, wish = -1;
const inside = t => plants.filter(p => placeOf(p) === t), isOut = () => D.theme === 'yard' || D.theme === 'pond';
D.list = () => inside(D.theme);
D.trees = () => inside('yard'); D.fishes = () => inside('pond'); D.fruit = fruitOf; D.fishGrow = p => growOf(p, Date.now());
const at = () => D.list()[D.sel];
const thirsty = p => moist(p, Date.now()) <= 0.12;

function toast(s) { $('toast').textContent = s; $('toast').className = 'on'; clearTimeout(noteT); noteT = setTimeout(() => { $('toast').className = ''; }, 3200); }
const put = (id, s) => { if ($(id).textContent !== s) $(id).textContent = s; };
const near = ms => { const d = Math.max(0, ms) / DAY; return d < 1 ? '오늘' : Math.ceil(d) + '일 뒤'; };
const daysOf = t => Math.floor((Date.now() - t) / DAY);

const ripeOf = p => fruitOf(p, Date.now()).ripe >= 1;
// 바깥에서 지금 할 일 하나를 고른다
function todo() {
  const p = at(), L = D.list(), dry = L.filter(thirsty);
  if (D.theme === 'pond') return L.length ? {k: 'feed', t: '밥 주기', go: dry.length > 0} : {k: 'add', t: '물고기 데려오기', go: true};
  if (moving) return {k: 'stay', t: '옮기지 않기'};
  if (p) return ripeOf(p) ? {k: 'pick', t: TREES[p.kind][2] + ' 따기', go: true} : thirsty(p) ? {k: 'water', t: '물 주기', go: true} : {k: 'water', t: '다음 물 주기 ' + near(p.last + p.days * DAY - Date.now())};
  const ripe = L.filter(ripeOf);
  return dry.length ? {k: 'water', t: dry.length > 1 ? `${dry.length}그루 물 주기` : '물 주기', go: true} : ripe.length ? {k: 'pick', t: '열매 따기', go: true} : L.length < MAX_TREE ? {k: 'add', t: '나무 심기', go: !L.length} : null;
}
function basket() {
  const n = {}; for (const p of inside('yard')) if (p.got) n[TREES[p.kind][2]] = (n[TREES[p.kind][2]] || 0) + p.got;
  const s = Object.entries(n).map(([k, v]) => `${k} ${v}개`).join(', '); return s ? `지금까지 ${josa(s, '을', '를')} 땄어요` : '';
}
function outTexts() {
  const p = at(), now = Date.now(), L = D.list(), dry = L.filter(thirsty), pond = D.theme === 'pond', act = todo(), full = L.length >= (pond ? MAX_FISH : MAX_TREE);
  if (p) {
    const m = moist(p, now), g = growOf(p, now), since = daysOf(p.last), f = fruitOf(p, now), age = `함께한 지 ${daysOf(p.born) + 1}일`;
    put('name', p.name);
    if (pond) {
      put('say', m < -0.35 ? '많이 배고파요' : m <= 0.12 ? '배고파요' : m > 0.6 ? '배부르고 기분 좋아요' : '느긋하게 헤엄쳐요');
      put('sub', p.count ? (since ? since + '일 전에 밥을 줬어요' : '오늘 밥을 줬어요') : '아직 첫 밥을 기다려요'); put('more', `${age} · 성장 ${Math.floor(g * 100 + 0.001)}%`);
    } else {
      put('say', m < -0.35 ? '많이 목말라요' : m <= 0.12 ? (m <= 0 ? '목말라요' : '슬슬 물 줄 때예요') : f.ripe >= 1 ? josa(TREES[p.kind][2], '이', '가') + ' 다 익었어요' : f.n ? (f.ripe < 0.25 ? '꽃이 피었어요' : josa(TREES[p.kind][2], '이', '가') + ' 익어 가요') : g >= 0.999 ? '늠름하게 다 자랐어요' : '잘 자라고 있어요');
      put('sub', (p.count ? (since ? since + '일 전에 물을 줬어요' : '오늘 물을 줬어요') : '아직 첫 물을 기다려요') + ' · ' + p.days + '일마다');
      put('more', `${age} · 성장 ${Math.floor(g * 100 + 0.001)}%` + (p.got ? ` · ${TREES[p.kind][2]} ${p.got}개` : ''));
    }
  } else if (pond) {
    put('name', '연못' + (D.sky ? ' · ' + D.sky : '')); put('say', !L.length ? '물고기를 기다려요' : dry.length ? (dry.length > 1 ? `${dry.length}마리가 배고파요` : josa(dry[0].name, '이', '가') + ' 배고파요') : '모두 배불러요');
    put('sub', L.length ? '물 위를 누르면 그 자리에 밥을 줘요' : '키우고 싶은 물고기를 데려오세요'); put('more', L.length ? `물고기 ${L.length}마리와 함께 지내요` : '');
  } else {
    const ripe = L.filter(ripeOf), hungry = inside('pond').filter(thirsty).length;
    put('name', moving ? moving.name : '나의 정원' + (D.sky ? ' · ' + D.sky : ''));
    put('say', moving ? '어디로 옮길까요?' : !L.length ? '첫 나무를 심어 보세요' : dry.length ? (dry.length > 1 ? `나무 ${dry.length}그루가 목말라요` : josa(dry[0].name, '이', '가') + ' 목말라요') : ripe.length ? '열매가 다 익었어요' : hungry ? '물고기가 배고파요' : skySay());
    put('sub', moving ? '빈자리나 바꿀 나무를 누르세요' : !L.length ? '빈자리를 누르면 나무를 고를 수 있어요' : `나무 ${L.length}그루, 물고기 ${inside('pond').length}마리`); put('more', moving ? '' : basket());
  }
  $('water').hidden = !act; if (act) { put('water', act.t); $('water').className = 'big ' + (act.go ? 'go' : 'glass'); }
  $('care').setAttribute('aria-label', pond ? '물고기 돌보기' : '나무 돌보기'); $('care').hidden = !p && full;
  $('c').setAttribute('aria-label', `${$('name').textContent}, ${$('say').textContent}`);
}
function texts() {
  const p = at(), now = Date.now(); $('see').hidden = isOut() || !p || D.flat;
  $('water').hidden = $('care').hidden = false; $('move').hidden = true; $('care').setAttribute('aria-label', '식물 돌보기');
  if (isOut()) { outTexts(); marks(); return; }
  if (!p) {
    const house = D.theme === 'house';
    put('name', house ? '식물원' : '내 방'); put('say', '새 식구를 기다려요');
    put('sub', house ? '화분에서 100%까지 키운 식물을' : '돌보기 버튼을 누르면'); put('more', house ? '이곳에 옮겨 심을 수 있어요' : '새 식물을 들일 수 있어요');
    $('water').hidden = true; $('c').setAttribute('aria-label', house ? '비어 있는 식물원' : '비어 있는 방'); return;
  }
  const m = moist(p, now), since = daysOf(p.last), g = growOf(p, now), full = !p.moved && g >= 0.999;
  put('name', p.name);
  put('say', m < -0.35 ? '많이 목말라요' : m <= 0 ? '목말라요' : m <= 0.12 ? '슬슬 물 줄 때예요' : full ? '화분이 작아졌어요' : m > 0.85 ? '촉촉하고 기분 좋아요' : '잘 자라고 있어요');
  put('sub', (p.count ? (since ? since + '일 전에 물을 줬어요' : '오늘 물을 줬어요') : '아직 첫 물을 기다려요') + ' · ' + p.days + '일마다');
  put('more', p.moved ? `식물원에 온 지 ${daysOf(p.moved) + 1}일 · 함께한 지 ${daysOf(p.born) + 1}일 · 물 ${p.count}번` : `함께한 지 ${daysOf(p.born) + 1}일 · 물 ${p.count}번 · 성장 ${Math.floor(g * 100 + 0.001)}%`);
  put('water', m <= 0.12 ? '물 주기' : '다음 물 주기 ' + near(p.last + p.days * DAY - now));
  $('water').className = 'big ' + (m <= 0.12 ? 'go' : 'glass');
  $('move').hidden = !full; put('move', sure ? '한 번 더 누르기' : '식물원에 옮겨 심기');
  $('water').hidden = full && m > 0.12;
  $('c').setAttribute('aria-label', `${p.name}, ${$('say').textContent}`);
  marks();
}
function marks() {
  const now = Date.now();
  [...$('dock').querySelectorAll('button')].forEach((b, k) => {
    const q = D.list()[k]; if (!q) return;
    const w = clamp(moist(q, now), 0, 1), bar = b.querySelector('i');
    b.setAttribute('aria-pressed', k === D.sel); b.setAttribute('aria-label', q.name + (thirsty(q) ? (placeOf(q) === 'pond' ? ', 밥 줄 때' : ', 물 줄 때') : ripeOf(q) ? ', 열매 딸 때' : ''));
    bar.style.width = Math.max(8, w * 100) + '%'; bar.className = w <= 0.12 ? 'dry' : '';
  });
}

function fill() {
  const list = D.list(), dock = $('dock'), out = isOut(); dock.textContent = ''; dock.hidden = !list.length;
  list.forEach((p, i) => {
    const b = document.createElement('button'), pic = document.createElement('div'), c = document.createElement('canvas'), em = document.createElement('em'), t = document.createElement('span');
    pic.className = 'pic'; c.width = 150; c.height = 228; c.setAttribute('aria-hidden', 'true'); if (!out) pic.append(c);
    if (!p.moved) { const im = new Image(); im.src = p.kind + '.webp'; im.alt = ''; pic.append(im); }
    em.append(document.createElement('i')); t.textContent = p.name; b.append(pic, em, t); b.onclick = () => tapOn(i, true); dock.append(b);
  });
}
// 바깥에서는 고른 것을 한 번 더 누르면 전체가 보인다
function tapOn(i, dock) {
  if (moving && D.theme === 'yard' && i >= 0) { settle(D.list()[i].spot); return; }
  pick(dock && isOut() && i === D.sel ? -1 : i);
}
D.thumb = i => $('dock').querySelectorAll('canvas')[i];

function pick(i, jump) {
  const n = D.list().length; i = n ? clamp(i, isOut() ? -1 : 0, n - 1) : -1;
  if (i === D.sel && !jump) return;
  D.sel = i; sure = sureDel = 0; texts(); poster(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('head').animate([{opacity: 0}, {opacity: 1}], {duration: 700, easing: 'ease-out'});
  if (isOut()) { if (D.focus) D.focus(i); }
  else { if (D.move && i >= 0) D.move(i);
  if (D.glide) D.glide(Math.max(0, i), jump); }
  const b = $('dock').children[i], dock = $('dock');
  if (b) dock.scrollTo({left: b.offsetLeft - dock.offsetLeft - (dock.clientWidth - b.offsetWidth) / 2, behavior: jump ? 'auto' : 'smooth'});
}
D.pick = i => tapOn(i);
D.swipe = i => pick(i);
// 관찰 모드: 글과 단추를 걷고 화분 하나만 돌려 본다
function observe(on) {
  on = !!on && !isOut() && D.ready && !D.flat && !D.busy && D.sel >= 0; if (on === body.classList.contains('observe')) return;
  body.classList.toggle('observe', on); for (const id of ['theme', 'head', 'dock']) $(id).inert = on; D.look(on); put('see', on ? '관찰 끝내기' : '관찰하기'); $('see').setAttribute('aria-pressed', on);
  if (on) toast(matchMedia('(pointer: fine)').matches ? '끌어서 돌리고, 휠로 확대해 보세요' : '밀어서 돌리고, 두 손가락으로 확대해 보세요');
}

// 장소가 바뀔 때 앞 화면이 천천히 겹쳐 사라진다
function dissolve() {
  const f = $('fade'); if (!D.ready || !D.still || window.MANUAL || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  D.still(f); f.getAnimations().forEach(a => a.cancel()); f.hidden = false; f.animate([{opacity: 1}, {opacity: 0}], {duration: 1100, easing: 'cubic-bezier(.45,0,.3,1)'}).onfinish = () => { f.hidden = true; };
}
function go(theme, i) {
  observe(false); const pair = t => t === 'yard' || t === 'pond'; if (theme !== D.theme && !(pair(theme) && pair(D.theme))) dissolve();
  moving = null; D.theme = ui.theme = theme; for (const k in PLACES) body.classList.toggle(k, k === theme);
  document.querySelectorAll('#theme button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === theme));
  D.sel = -1; fill(); if (D.enter) D.enter(); pick(i ?? (isOut() ? -1 : 0), true);
}
/* ── 날씨: 서울의 지금 날씨를 정원에 옮긴다 ── */
const LS_WX = 'ns_garden_wx', WX = {auto: '서울 날씨', clear: '맑음', cloud: '흐림', rain: '비', snow: '눈', wind: '바람'}, STILL = {rain: 0, snow: 0, wind: 0, cloud: 0, fog: 0, cover: 0};
const SKY = {clear: {}, cloud: {cloud: 1, wind: 0.1}, rain: {cloud: 0.95, rain: 0.75, wind: 0.2}, snow: {cloud: 0.85, snow: 0.75, cover: 0.9, wind: 0.12}, wind: {cloud: 0.35, wind: 0.85}};
const WX_API = 'https://api.open-meteo.com/v1/forecast?latitude=37.57&longitude=126.98&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m,snow_depth&timezone=Asia%2FSeoul';
const RAINS = {51: 0.2, 53: 0.3, 55: 0.45, 56: 0.25, 57: 0.45, 61: 0.45, 63: 0.7, 65: 1, 66: 0.45, 67: 0.85, 80: 0.5, 81: 0.75, 82: 1, 95: 0.85, 96: 0.9, 99: 1}, SNOWS = {71: 0.35, 73: 0.65, 75: 1, 77: 0.3, 85: 0.5, 86: 1};
let rainOn = false, wxBusy = false, seoul = null;
// 받은 값을 비, 눈, 바람, 구름의 세기(0~1)로 바꾼다
function readWx(c) {
  const code = c?.weather_code, num = v => Number.isFinite(v) ? v : 0, lim = v => Math.max(0, Math.min(1, v)); if (!Number.isFinite(code) || !Number.isFinite(c.temperature_2m)) return null;
  const rain = RAINS[code] || 0, snow = SNOWS[code] || 0, fog = code === 45 || code === 48 ? 0.9 : 0, v = Math.max(num(c.wind_speed_10m), num(c.wind_gusts_10m) * 0.45), depth = num(c.snow_depth);
  const wind = lim((v - 8) / 32), cloud = lim(Math.max(num(c.cloud_cover) / 100, rain || snow ? 0.85 : 0, fog ? 0.7 : 0)), cover = lim(Math.max(depth > 0.005 ? 0.35 + depth * 7 : 0, snow ? 0.5 + snow * 0.4 : 0));
  const word = snow ? '눈' : rain ? (rain < 0.35 ? '이슬비' : '비') : fog ? '안개' : wind >= 0.55 ? '바람' : cloud > 0.8 ? '흐림' : cloud > 0.45 ? '구름 조금' : '맑음';
  return {rain, snow, wind, cloud, fog, cover, word, temp: Math.round(c.temperature_2m) || 0};
}
function wet() { D.rain = D.wx.rain > 0 || (rainOn && !D.wx.snow); if (D.wake) D.wake(); }
function weather() {
  if (seoul && Date.now() - seoul.t > 3 * 36e5) seoul = null;
  const live = ui.wx === 'auto' ? seoul && readWx(seoul.c) : null; D.wx = {...STILL, ...(SKY[ui.wx] || live || {})}; D.sky = live ? `서울 ${live.word} ${live.temp}°` : ''; wet();
}
async function fetchWx() {
  if (ui.wx !== 'auto' || wxBusy || document.hidden || (seoul && Date.now() - seoul.t < 15 * 6e4)) return; wxBusy = true; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000);
  try { const r = await fetch(WX_API, {signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer'}), c = r.ok && (await r.json()).current; if (readWx(c)) { seoul = {t: Date.now(), c}; try { localStorage.setItem(LS_WX, JSON.stringify(seoul)); } catch (e) {} weather(); texts(); } } catch (e) {}
  clearTimeout(t); setTimeout(() => { wxBusy = false; }, 60000);
}
const skySay = () => D.wx.snow ? '눈이 내리고 있어요' : D.wx.rain ? '비가 내리고 있어요' : D.wx.wind > 0.55 ? '바람이 불어와요' : D.wx.cover > 0.3 ? '눈이 소복해요' : '오늘도 평화로워요';
function light() {
  D.tod = todNow(); body.classList.remove(...Object.keys(TODS)); body.classList.add(D.tod);
  if (!D.ready) $('pic').style.backgroundImage = `url(house-${D.tod}.webp)`;
  if (D.relight) D.relight();
}

/* ── 돌보기 ── */
function water() {
  if (isOut()) { outside(); return; }
  const p = at(); if (!p || D.busy) return;
  const now = Date.now(), m = moist(p, now);
  if (m > 0.12) { toast('흙이 아직 촉촉해요. 너무 자주 주면 뿌리가 상해요.'); return; }
  if (!D.ready && !D.flat) { D.wait = true; put('water', '물뿌리개 가져오는 중'); return; }
  if (p.count) p.grown += p.days * Math.min(1, 1 - m);
  p.last = now; p.count++; save();
  if (D.flat) { texts(); return; }
  D.pour(D.sel); pourSound(); setTimeout(texts, window.MANUAL ? 0 : 2600);
}
const waitFor3d = () => { if (D.ready || D.flat) return false; toast('정원을 여는 중이에요.'); return true; };
function refresh(i) { fill(); if (D.changed) D.changed(); D.sel = -2; pick(i, true); }
function outside() {
  const a = todo(), p = at(); if (!a || waitFor3d()) return;
  if (a.k === 'stay') { moving = null; texts(); return; }
  if (a.k === 'add') { wish = -1; careOpen(true); return; }
  if (a.k === 'feed') { feed(); return; }
  const now = Date.now(), L = (p ? [p] : D.list()).filter(a.k === 'pick' ? ripeOf : thirsty);
  if (!L.length) { toast('흙이 아직 촉촉해요. 너무 자주 주면 뿌리가 상해요.'); return; }
  if (a.k === 'pick') {
    const n = {}; for (const q of L) { const k = fruitOf(q, now).n; n[TREES[q.kind][2]] = (n[TREES[q.kind][2]] || 0) + k; q.got = (q.got || 0) + k; q.picked = lived(q, now); if (D.harvest && !D.flat) D.harvest(q.id); }
    save(); texts(); toast(josa(Object.entries(n).map(([k, v]) => `${k} ${v}개`).join(', '), '을', '를') + ' 땄어요'); return;
  }
  for (const q of L) { if (q.count) q.grown += q.days * Math.min(1, 1 - moist(q, now)); q.last = now; q.count++; }
  save(); if (!D.flat) { D.shower(L.map(q => q.id)); pourSound(); } texts();
}
// 밥은 언제 줘도 반기지만, 자라는 만큼은 지난 시간으로 센다
function feed(x, z) {
  const now = Date.now(), L = D.list(); if (!L.length) { toast('아직 물고기가 없어요. 먼저 데려와 주세요.'); return; } if (waitFor3d()) return;
  if (!D.flat) D.feed(x, z);
  const due = L.filter(q => !q.count || now - q.last > 3600000); if (!due.length) return;
  for (const q of due) { if (q.count) q.grown += Math.min(now - q.last, q.days * DAY) / DAY; if (!q.count || thirsty(q)) q.count++; q.last = now; }
  save(); texts();
}
D.onPond = (x, z, i) => { if (i >= 0 && i !== D.sel) pick(i); else feed(x, z); };
D.onEat = () => { if (bed) tone(420 + Math.random() * 160, 190, ac.currentTime, 0.08, 0.03, Math.random() - 0.5); };
D.onSpot = i => { if (moving) settle(i); else { wish = i; pick(-1); careOpen(true); } };
D.visit = k => { if (!moving) { go(k); saveUi(); } };
function settle(i) {
  const p = moving, q = D.trees().find(x => x.spot === i); moving = null; if (q === p) { texts(); return; }
  if (q) q.spot = p.spot; p.spot = i; save(); refresh(-1); toast(q ? '두 나무의 자리를 바꿨어요' : josa(p.name, '을', '를') + ' 옮겨 심었어요');
}
D.view = on => { const b = on || (isOut() && D.sel >= 0); body.classList.toggle('look', b); if (b) put('reset', on ? '원래대로' : '전체 보기'); };

// 다 자란 식물은 식물원 땅으로, 빈 화분에는 새 모종이 들어온다
function transplant() {
  const p = at(); if (!p || p.moved || D.busy || (!D.ready && !D.flat) || growOf(p, Date.now()) < 0.999) return;
  if (plants.filter(x => x.moved).length >= MAX_HOUSE) { toast('식물원이 가득 찼어요.'); return; }
  if (!sure) { sure = 1; texts(); return; }
  sure = 0;
  const now = Date.now(), born = {...p, id: 'g' + now.toString(36), moved: now, grown: 0, days: Math.round(p.days * 1.5)};
  plants.push(born); Object.assign(p, {born: now, last: now - p.days * DAY, count: 0, grown: 0, gen: (p.gen || 0) + 1}); save();
  const done = () => { go('house', D.list().length); pick(plants.filter(x => x.moved).length - 1, true); if (D.land) D.land(); saveUi(); toast(josa(born.name, '을', '를') + ' 식물원에 옮겨 심었어요'); };
  D.lift ? D.lift(done) : done();
}
D.stroke = () => { const p = at(); if (p && !ui.stroked) { ui.stroked = 1; saveUi(); toast('잎을 쓰다듬었어요'); } };

/* ── 돌보기 창 ── */
function careBox() {
  const p = adding ? null : at(), out = isOut(), pond = D.theme === 'pond', list = pond ? FISH : out ? TREES : KINDS;
  const title = pond ? '물고기 데려오기' : out ? '나무 심기' : '새 식물 들이기', k = Object.keys(list);
  $('care-one').hidden = !p; $('care-h').textContent = p ? p.name + ' 돌보기' : title; $('new-h').textContent = title; $('new-h').hidden = !p; $('phone').hidden = out; $('c-spot').hidden = D.theme !== 'yard'; $('c-span').textContent = pond ? '밥 주는 간격' : '물 주는 간격';
  if ($('kinds').dataset.of !== k[0]) { $('kinds').dataset.of = k[0]; $('kinds').innerHTML = k.map(x => `<button data-k="${x}"><img src="${x}.webp" alt="" loading="lazy">${list[x][0]}<small>${out && !pond ? (list[x][2] ? '열매가 열려요' : SHOW[x]) : ''}</small></button>`).join(''); }
  if (!p) return;
  if (document.activeElement !== $('c-name')) $('c-name').value = p.name;
  $('c-days').textContent = p.days + '일마다'; $('c-less').disabled = p.days <= 1; $('c-more').disabled = p.days >= 60;
  $('c-del').textContent = sureDel ? '정말 보낼까요? 한 번 더 누르세요' : pond ? '이 물고기 보내기' : out ? '이 나무 보내기' : '이 식물 보내기';
}
const SHOW = {cherry: '꽃잎이 날려요', maple: '붉게 물들어요', ginkgo: '노랗게 물들어요', pine: '늘 푸르러요'};
let adding = false;
const careOpen = add => { adding = !!add; sureDel = 0; box('care-box', careBox); };
$('c-spot').onclick = () => { const p = at(); $('care-box').close(); if (!p) return; pick(-1); moving = p; texts(); };
$('c-name').oninput = e => { const p = at(); if (!p) return; p.name = e.target.value.trim().slice(0, 14) || ALL[p.kind][0]; $('care-h').textContent = p.name + ' 돌보기'; $('dock').children[D.sel].querySelector('span').textContent = p.name; texts(); };
$('c-name').onchange = () => { const p = at(); if (p) { $('c-name').value = p.name; save(); } };
const interval = d => { const p = at(); if (!p) return; p.days = clamp(p.days + d, 1, 60); save(); careBox(); texts(); };
$('c-less').onclick = () => interval(-1); $('c-more').onclick = () => interval(1);
$('c-del').onclick = () => {
  const p = at(); if (!p) return; if (!sureDel) { sureDel = 1; careBox(); return; }
  const i = D.sel; plants = plants.filter(x => x !== p); save(); $('care-box').close(); isOut() ? refresh(-1) : go(D.theme, i); toast(josa(p.name, '을', '를') + ' 보냈어요');
};
$('kinds').onclick = e => {
  const k = e.target.closest('button')?.dataset.k; if (!k || D.busy) return;
  const fishy = Object.hasOwn(FISH, k), had = inside(fishy ? 'pond' : 'yard');
  if (fishy || Object.hasOwn(TREES, k)) {
    if (had.length >= (fishy ? MAX_FISH : MAX_TREE)) { $('care-box').close(); toast(fishy ? `물고기는 ${MAX_FISH}마리까지 키울 수 있어요.` : `나무는 ${MAX_TREE}그루까지 심을 수 있어요.`); return; }
    const used = new Set(had.map(p => p.spot)), t = Date.now(), p = seedling(k, had.filter(x => x.kind === k).length, {id: `${k}-${t.toString(36)}`}), twins = had.filter(x => x.kind === k).length;
    if (twins) p.name = `${ALL[k][0]} ${twins + 1}`; if (!fishy) Object.assign(p, {spot: wish >= 0 && !used.has(wish) ? wish : spare(used), picked: 0, got: 0}); wish = -1;
    plants.push(p); save(); $('care-box').close(); refresh(D.list().length - 1); toast(josa(p.name, '이', '가') + (fishy ? ' 연못에 왔어요' : ' 정원에 왔어요. 첫 물을 주세요')); return;
  }
  const pots = inside('room'); if (pots.length >= MAX_ROOM) { $('care-box').close(); toast(`화분은 ${MAX_ROOM}개까지 둘 수 있어요.`); return; }
  let n = 0; while (plants.some(p => p.id === `${k}-${n}`)) n++;
  const same = plants.some(p => p.name === KINDS[k][0]), p = seedling(k, n); if (same) p.name = `${KINDS[k][0]} ${n + 1}`;
  plants.push(p); save(); $('care-box').close(); go('room', D.theme === 'room' ? D.list().length : pots.length); saveUi(); toast(josa(p.name, '이', '가') + ' 새로 왔어요');
};
$('c-in').onclick = () => $('c-file').click();
$('c-file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let got = []; try { got = fromPhone(JSON.parse(await f.text())); } catch (err) {}
  $('care-box').close();
  if (!got.length) { toast('정원 기록이 들어 있지 않은 파일이에요.'); return; }
  if (!got.some(p => /yard|pond/.test(placeOf(p)))) got.push(...inside('yard'), ...inside('pond'));
  const n = got.length; plants = got; save(); go(D.theme, 0); toast(`${n}개의 기록을 불러왔어요`);
};

/* ── 소리 ── */
const SOUNDS = {off: '끄기', rain: '빗소리', forest: '숲과 새', stream: '시냇물', night: '풀벌레', wave: '파도'};
let ac = null, out = null, room = null, bed = null, chirpT = 0;
function audio() {
  if (ac) return ac;
  ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  const len = ac.sampleRate * 2.2, ir = ac.createBuffer(2, len, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  room = ac.createConvolver(); room.buffer = ir; const wet = ac.createGain(); wet.gain.value = 0.35; room.connect(wet); wet.connect(out);
  return ac;
}
let hiss = null;
function noise() {
  if (!hiss) {
    const n = ac.sampleRate * 6; hiss = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = hiss.getChannelData(c); let a = 0, b = 0, e = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = 0.99765 * a + w * 0.099; b = 0.963 * b + w * 0.2965; e = 0.57 * e + w * 1.0526; d[i] = (a + b + e + w * 0.1848) * 0.11; } for (let i = 0, k = ac.sampleRate / 4; i < k; i++) d[n - k + i | 0] = d[n - k + i | 0] * (1 - i / k) + d[i] * (i / k); }
  }
  const s = ac.createBufferSource(); s.buffer = hiss; s.loop = true; s.loopStart = 0.25; s.playbackRate.value = 0.9 + Math.random() * 0.2; return s;
}
function layer(type, freq, q, gain, lfo) {
  const s = noise(), f = ac.createBiquadFilter(), g = ac.createGain(); f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = gain; s.connect(f); f.connect(g); g.connect(bed); s.start(0, Math.random() * 5);
  if (lfo) { const o = ac.createOscillator(), d = ac.createGain(); o.frequency.value = lfo[0]; d.gain.value = gain * lfo[1]; o.connect(d); d.connect(g.gain); o.start(); bed.parts.push(o); if (lfo[2]) { const h = ac.createGain(); h.gain.value = lfo[2]; o.connect(h); h.connect(f.frequency); } }
  bed.parts.push(s);
}
function tone(f0, f1, t, dur, vol, pan, type) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g);
  let end = g; if (ac.createStereoPanner) { end = ac.createStereoPanner(); end.pan.value = pan; g.connect(end); } end.connect(bed); end.connect(room); o.start(t); o.stop(t + dur + 0.05);
}
const CHIRP = {
  rain: () => { for (let i = 0; i < 5; i++) { const f = 900 + Math.random() * 1900; tone(f, f * 0.6, ac.currentTime + Math.random() * 0.9, 0.05, 0.012 + Math.random() * 0.02, Math.random() * 1.6 - 0.8); } return 900; },
  forest: () => {
    const t = ac.currentTime + 0.05, pan = Math.random() * 1.6 - 0.8, v = 0.03 + Math.random() * 0.035, k = Math.random();
    if (k < 0.4) { const f = 2600 + Math.random() * 900; for (let i = 0, n = 3 + Math.random() * 4 | 0; i < n; i++) tone(f * (1 + 0.06 * (i % 2)), f * 1.35, t + i * 0.17, 0.11, v, pan); }
    else if (k < 0.75) { const f = 3300 + Math.random() * 700; tone(f, f * 0.72, t, 0.24, v, pan); tone(f * 0.8, f * 0.95, t + 0.3, 0.3, v, pan); }
    else { const f = 2000 + Math.random() * 400; for (let i = 0; i < 9; i++) tone(f * 1.2, f, t + i * 0.075, 0.06, v * 0.8, pan); }
    return 2200 + Math.random() * 5200;
  },
  stream: () => { const t = ac.currentTime + 0.05; for (let i = 0; i < 7; i++) { const f = 380 + Math.random() * 900; tone(f, f * 1.5, t + Math.random() * 0.9, 0.06 + Math.random() * 0.06, 0.01 + Math.random() * 0.018, Math.random() * 1.4 - 0.7); } return 700; },
  night: () => { const t = ac.currentTime + 0.05; for (const [f, pan, gap, v] of [[4150, -0.6, 0.62, 0.016], [4620, 0.55, 0.81, 0.011]]) for (let c = 0; c * gap < 3; c++) for (let i = 0; i < 4; i++) tone(f, f * 1.01, t + c * gap + i * 0.043, 0.036, v, pan); return 2900; },
};
function playSound() {
  clearTimeout(chirpT); rainOn = ui.sound === 'rain'; wet();
  const old = bed; bed = null;
  if (old) { old.gain.setTargetAtTime(0, ac.currentTime, 0.5); setTimeout(() => { old.parts.forEach(x => { try { x.stop(); } catch (e) {} }); old.disconnect(); }, 2500); }
  if (ui.sound === 'off' || !SOUNDS[ui.sound]) { if (out) out.gain.setTargetAtTime(0, ac.currentTime, 0.4); return; }
  audio(); ac.resume(); bed = ac.createGain(); bed.parts = []; bed.gain.value = 0; bed.connect(out); bed.gain.setTargetAtTime(1, ac.currentTime, 0.9); loud();
  if (ui.sound === 'rain') { layer('bandpass', 1500, 0.35, 0.95, [0.07, 0.16]); layer('highpass', 4200, 0.3, 0.2); layer('lowpass', 260, 0.4, 0.5); }
  if (ui.sound === 'forest') { layer('bandpass', 480, 0.5, 0.42, [0.09, 0.7, 130]); layer('highpass', 3200, 0.2, 0.05, [0.13, 0.8]); }
  if (ui.sound === 'stream') { layer('bandpass', 850, 0.6, 0.5, [0.21, 0.25, 160]); layer('bandpass', 2300, 0.5, 0.18, [0.33, 0.35]); layer('lowpass', 240, 0.3, 0.3); }
  if (ui.sound === 'night') { layer('lowpass', 420, 0.3, 0.3, [0.06, 0.5]); }
  if (ui.sound === 'wave') { layer('lowpass', 620, 0.3, 0.75, [0.105, 0.85, 260]); layer('highpass', 2400, 0.2, 0.13, [0.105, 0.98]); layer('lowpass', 190, 0.3, 0.5, [0.071, 0.5]); }
  const chirp = CHIRP[ui.sound], run = () => { if (!bed) return; const wait = ac.state === 'running' && !document.hidden ? chirp() : 1500; chirpT = setTimeout(run, wait); }; if (chirp) chirpT = setTimeout(run, 900);
}
const loud = () => { if (out) out.gain.setTargetAtTime(ui.sound === 'off' ? 0 : Math.pow(ui.vol / 100, 1.6) * 0.9, ac.currentTime, 0.25); };
function pourSound() {
  if (!bed) return; const s = noise(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 0.8; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(0.5, t + 1.1, 0.15); g.gain.setTargetAtTime(0, t + 3.1, 0.18); s.connect(f); f.connect(g); g.connect(out); s.start(); s.stop(t + 4.5);
}
function moodBox() {
  $('sounds').innerHTML = Object.entries(SOUNDS).map(([k, t]) => `<button data-s="${k}" aria-pressed="${ui.sound === k}">${t}</button>`).join('');
  $('tods').innerHTML = Object.entries({auto: '자동', ...TODS}).map(([k, t]) => `<button data-l="${k}" aria-pressed="${ui.tod === k}">${t}</button>`).join('');
  $('wxs').innerHTML = Object.entries(WX).map(([k, t]) => `<button data-w="${k}" aria-pressed="${ui.wx === k}">${t}</button>`).join(''); $('wx-now').textContent = ui.wx !== 'auto' ? '' : D.sky ? D.sky + '. ' : '지금 날씨를 받지 못해 맑은 날로 보여요. ';
  $('vol').value = ui.vol; $('vol-row').hidden = ui.sound === 'off';
}
const refocus = (box, sel) => { moodBox(); box.querySelector(sel)?.focus({preventScroll: true}); };
$('sounds').onclick = e => { const s = e.target.dataset.s; if (!s) return; ui.sound = s; saveUi(); playSound(); refocus($('sounds'), `[data-s="${s}"]`); };
$('tods').onclick = e => { const l = e.target.dataset.l; if (!l) return; ui.tod = l; saveUi(); light(); refocus($('tods'), `[data-l="${l}"]`); };
$('wxs').onclick = e => { const w = e.target.dataset.w; if (!w) return; ui.wx = w; saveUi(); weather(); texts(); fetchWx(); refocus($('wxs'), `[data-w="${w}"]`); };
$('vol').oninput = e => { ui.vol = +e.target.value; loud(); }; $('vol').onchange = saveUi;

/* ── 숨 고르기: 4초 들이마시고 6초 내쉰다 ── */
const IN = 4000, OUT = 6000;
let breathAt = 0, breathRaf = 0, mins = 1;
const swell = t => { t %= IN + OUT; const k = t < IN ? t / IN : 1 - (t - IN) / OUT; return k * k * (3 - 2 * k); };
function breathe() {
  const t = performance.now() - breathAt, rest = mins * 60000 - t, c = t % (IN + OUT), k = swell(t);
  if (t < 0) { put('cue', '편하게 앉아 보세요'); put('left', '곧 시작해요'); }
  else if (rest <= 0) { calm(false); toast('수고했어요. 천천히 돌아오세요.'); return; }
  else { put('cue', c < IN ? '들이마셔요' : '내쉬어요'); const s = Math.ceil(rest / 1000); put('left', (s >= 60 ? Math.floor(s / 60) + '분 ' : '') + (s % 60 ? s % 60 + '초 ' : '') + '남음'); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('ring').style.transform = `scale(${0.62 + 0.38 * k})`; }
  breathRaf = requestAnimationFrame(breathe);
}
function calm(on) {
  cancelAnimationFrame(breathRaf); body.classList.toggle('breathing', on); D.breath = on ? () => swell(Math.max(0, performance.now() - breathAt)) : null; $('ring').style.transform = '';
  $('mins').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.m === mins));
  if (on) { if (D.home) D.home(); breathAt = performance.now() + 2500; breathe(); } else { idle(); $('calm').focus({preventScroll: true}); }
}
$('calm').onclick = () => { calm(true); $('stop').focus({preventScroll: true}); }; $('stop').onclick = () => calm(false);
$('mins').onclick = e => { const m = +e.target.dataset.m; if (m) { mins = m; calm(true); } };

/* ── 가만히 두면 글자와 버튼이 물러나고 식물만 남는다 ── */
let idleT = 0;
function idle() {
  body.classList.remove('rest'); clearTimeout(idleT);
  idleT = setTimeout(() => { if (!document.querySelector('dialog[open]') && !body.classList.contains('breathing') && !document.querySelector('.hud :focus-visible')) body.classList.add('rest'); }, 25000);
}
for (const t of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(t, idle, {passive: true, capture: true});

/* ── 단추와 글쇠 ── */
$('see').onclick = () => observe(!body.classList.contains('observe')); $('water').onclick = water; $('move').onclick = transplant; $('reset').onclick = () => { if (!D.home) return; if (isOut() && !D.away()) pick(-1); else D.home(); };
document.querySelectorAll('#theme button').forEach(b => { b.onclick = () => { if (D.theme === b.dataset.t || D.busy) return; go(b.dataset.t); saveUi(); }; });
const box = (id, draw) => { draw(); $(id).showModal(); $(id).scrollTop = 0; };
$('mood').onclick = () => box('mood-box', moodBox); $('care').onclick = () => { if (!D.busy && !moving) { wish = -1; careOpen(D.sel < 0); } };
document.querySelectorAll('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); });
function leave() { try { if (parent !== window && parent.closeGarden) { parent.closeGarden(); return; } } catch (e) {} location.href = '../'; }
$('out').onclick = leave;
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape') { if (body.classList.contains('breathing')) calm(false); else if (moving) { moving = null; texts(); } else if (body.classList.contains('observe')) observe(false); else if (isOut() && D.away && D.away()) D.home(); else if (isOut() && D.sel >= 0) pick(-1); else leave(); return; }
  if (body.classList.contains('breathing') || e.repeat) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); if (!D.busy && !body.classList.contains('observe')) pick(D.sel + (e.key === 'ArrowLeft' ? -1 : 1)); }
  else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && !body.classList.contains('observe')) { e.preventDefault(); water(); }
});

/* ── 3D가 준비되기 전, 또는 3D를 쓸 수 없을 때의 그림 ── */
D.fit = function () {
  const w = innerWidth, h = innerHeight, wide = w > 760, a = wide ? 76 : Math.round($('head').getBoundingClientRect().bottom), b = Math.round($('acts').getBoundingClientRect().top);
  if (!w || !h) return null;
  const unit = Math.max(40, Math.min((b - a - 30) / 3.15, w / 3.05)), slack = Math.max(0, (b - a - 30) - unit * 3.15);
  return {w, h, a, b, unit, lookY: -0.34 + (b - 24 - slack * 0.4 - h / 2) / unit};
};
function poster() {
  const im = $('poster'), p = at(), f = D.fit(); if (D.ready || !f) return;
  if (!p || ((p.moved || isOut()) && !D.flat)) { im.style.display = 'none'; return; }
  const H = 2.893 * f.unit; im.src = p.kind + '.webp';
  im.style.cssText = `display:block;height:${H}px;left:${f.w / 2 - H * 300 / 456 / 2}px;top:${f.h / 2 + f.lookY * f.unit - H * 0.9286}px;` + (wiltOf(moist(p, Date.now())) > 0.2 ? 'filter:saturate(.7) sepia(.25);' : '');
}
D.started = () => {
  $('poster').style.display = 'none'; texts();
  if (D.wait) { D.wait = false; water(); }
  else if (isOut()) { if (!ui.seen) { ui.seen = 1; saveUi(); setTimeout(() => toast('나무, 연못, 집, 온실을 눌러 보세요'), 900); } }
  else if (!ui.hint && at()) { ui.hint = 1; saveUi(); setTimeout(() => toast(matchMedia('(pointer: fine)').matches ? '좌우로 끌면 다른 화분으로 넘어가요' : '좌우로 밀면 다른 화분으로 넘어가요'), 900); }
};
function flat() { if (D.ready) return; D.flat = true; $('c').style.display = 'none'; if (D.wait) { D.wait = false; water(); } texts(); poster(); toast('이 기기에서는 3D를 쓸 수 없어 그림으로 보여 드려요.'); }
addEventListener('resize', () => { poster(); if (D.resized) D.resized(); });

// 다른 기기나 다른 창에서 바뀐 기록
window.gardenPull = function () {
  const now = JSON.stringify(readLS(LS, null)); if (now === 'null' || now === JSON.stringify([...plants, ...other])) return;
  if (D.busy || document.querySelector('dialog[open]')) { setTimeout(window.gardenPull, 3000); return; }
  const id = at()?.id; load(); if (isOut()) { moving = null; fill(); if (D.changed) D.changed(); const i = D.list().findIndex(p => p.id === id); if (i === D.sel) texts(); else { D.sel = -2; pick(i, true); } return; } go(D.theme, Math.max(0, D.list().findIndex(p => p.id === id)));
};
addEventListener('storage', e => { if (e.key === LS) window.gardenPull(); });
// 시간이 흐르면 글자와 빛을 맞춘다
setInterval(() => { if (document.hidden) return; if (!D.busy) { texts(); if (D.changed) D.changed(); } if (todNow() !== D.tod) light(); weather(); fetchWx(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !D.paused) fetchWx(); });

Object.assign(window, {GARDEN: D, moist, wiltOf, growOf, fruitOf, gardenState: () => JSON.parse(JSON.stringify({theme: D.theme, sel: D.sel, plants})), water, transplant, fromPhone});

for (const [k, v] of new URLSearchParams(location.hash.slice(1))) if (/^p[tb]$/.test(k)) body.style.setProperty('--' + k, (parseFloat(v) || 0) + 'px');
load(); seoul = readLS(LS_WX, null); if (!(seoul?.t <= Date.now() && seoul.c)) seoul = null; weather(); light(); fetchWx(); go(D.theme, isOut() ? -1 : Math.max(0, D.list().findIndex(thirsty))); idle();
// 전에 켜 둔 소리는 첫 손길과 함께 다시 켠다
if (ui.sound !== 'off') { const on = () => { if (!bed) playSound(); }; addEventListener('pointerup', on, {once: true}); addEventListener('keyup', on, {once: true}); }
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
requestAnimationFrame(() => setTimeout(() => script('three.min.js').then(() => Promise.all([script('scene.js'), script('yard.js')])).then(() => window.startScene(D)).catch(e => { console.warn('[정원] 3D를 열지 못했습니다:', e); flat(); }), 30));
})();
