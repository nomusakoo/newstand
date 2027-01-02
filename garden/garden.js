/* 나만의 정원: 기록, 물 주기 규칙, 화면 글자와 버튼, 소리, 숨 고르기. 3D 장면은 scene.js, 바깥 정원은 yard.js */
(function () {
const DAY = 86400000, FULL = 60, MAX_ROOM = 12, MAX_TANK = 4, MAX_HOUSE = 16, MAX_TREE = 8, MAX_FISH = 12, MAX_PET = 4, LS = 'ns_garden', LS_UI = 'ns_garden_ui';
const KINDS = {olive: ['올리브나무', 7], pothos: ['스킨답서스', 8], monstera: ['몬스테라', 9], snake: ['산세베리아', 21], rubber: ['고무나무', 10], succulent: ['다육이', 16]};
// 나무: 이름, 물 주는 간격, 열매. 물고기: 이름, 밥 주는 간격
// 내 방의 유리 안에서 자라는 것들. AQUA는 물 대신 밥을 준다
const TANKS = {mossjar: ['이끼 테라리움', 10, '숲속 이끼와 버섯'], fernhouse: ['고사리 온실', 7, '작은 유리집'], desert: ['사막 테라리움', 21, '선인장과 모래'], neon: ['네온테트라 수조', 2, '떼 지어 헤엄쳐요'], guppy: ['구피 수조', 2, '새끼를 낳아요'], betta: ['베타 어항', 2, '한 마리의 주인공']};
const AQUA = {neon: 1, guppy: 1, betta: 1};
const TREES = {apple: ['사과나무', 7, '사과'], tangerine: ['귤나무', 6, '귤'], persimmon: ['감나무', 8, '감'], peach: ['복숭아나무', 6, '복숭아'], cherry: ['벚나무', 7], maple: ['단풍나무', 7], ginkgo: ['은행나무', 9], pine: ['소나무', 12]};
const FISH = {koi: ['홍백잉어', 2], sanke: ['삼색잉어', 2], gold: ['황금잉어', 2], asagi: ['청잉어', 2], goldfish: ['금붕어', 2], medaka: ['송사리', 2],
  tancho: ['단정잉어', 2], platinum: ['백금잉어', 2], ink: ['먹빛잉어', 2], butterfly: ['나비잉어', 2], shubunkin: ['얼룩 금붕어', 2], moor: ['검은 툭눈금붕어', 2], redmedaka: ['홍송사리', 2], reeves: ['남생이', 3], slider: ['노란배거북', 3]};
// 반려동물. 셋째 자리는 강아지(0)와 고양이(1)
const PETS = {shiba: ['시바견', 1, 0], jindo: ['진돗개', 1, 0], corgi: ['웰시코기', 1, 0], golden: ['골든 리트리버', 1, 0], beagle: ['비글', 1, 0], dachs: ['닥스훈트', 1, 0], poodle: ['푸들', 1, 0], maltese: ['말티즈', 1, 0], cheese: ['치즈냥이', 1, 1], tabby: ['고등어냥이', 1, 1], calico: ['삼색냥이', 1, 1], tuxedo: ['턱시도냥이', 1, 1], snow: ['하얀 고양이', 1, 1], siamese: ['샴', 1, 1], russian: ['러시안블루', 1, 1], persian: ['페르시안', 1, 1]};
const PET_AGE = ['아기', '청소년', '어른', '노년'];
const ALL = {...KINDS, ...TANKS, ...TREES, ...FISH, ...PETS}, PLACES = {yard: '정원', pond: '연못', room: '내 방', house: '식물원'};
// kept는 보관함에 넣어 둔 때. 그동안은 자라지도 목마르지도 않는다
const placeOf = p => p.kept ? 'kept' : homeOf(p), homeOf = p => Object.hasOwn(PETS, p.kind) ? 'pet' : Object.hasOwn(TREES, p.kind) ? 'yard' : Object.hasOwn(FISH, p.kind) ? 'pond' : p.moved ? 'house' : 'room';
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
  if (num(p.kept, 0) > 0) q.kept = Math.min(now, +p.kept);
  if (Object.hasOwn(TREES, q.kind)) Object.assign(q, {spot: clamp(Math.round(num(p.spot, 0)), 0, MAX_TREE - 1), picked: Math.max(0, num(p.picked, 0)), got: num(p.got, 0)});
  if (Object.hasOwn(PETS, q.kind)) Object.assign(q, {age: clamp(Math.round(num(p.age, num(p.spot, 2))), 0, 3), with: num(p.with, num(p.picked, 0)) ? 1 : 0});
  if (q.kind === 'guppy' && Array.isArray(p.tank)) { const L = p.tank.flat().map(Number); if (L.length && L.length <= 24 && L.every(v => Number.isFinite(v) && v >= 0)) { q.tank = []; for (let i = 0; i + 1 < L.length; i += 2) q.tank.push([L[i], clamp(Math.round(L[i + 1]), 0, 2)]); } }
  return q;
}
/* ── 구피의 한살이 ── 밥을 먹고 산 날로만 헤아린다. 암컷은 석 달이면 다 자라 약 4주마다 새끼를 낳고,
   수조가 찰수록 살아남는 새끼가 줄어 크기에 맞는 수에서 멈춘다. 두 해쯤 살고, 빈자리는 다음 세대가 채운다 */
const SIZES = [['30cm', 10], ['45cm', 20], ['60cm', 32]], BIRTH = 28, ADULT = 90, shoals = new Map();
const tankOf = p => p.tank?.length ? p.tank[p.tank.length - 1][1] : 1;
function shoal(p, now = Date.now()) {
  if (p.kind !== 'guppy') return null; const day = Math.min(5000, Math.floor(lived(p, now))), sizes = p.tank?.length ? p.tank : [[0, 1]], key = [Math.floor(p.born / 6e4), day, sizes.join('_')].join(); if (shoals.has(key)) return shoals.get(key);
  let s = Math.floor(p.born / 6e4) % 2147483647 || 7; const R = () => (s = s * 48271 % 2147483647) / 2147483647, L = [0, 1, 0, 1].map((m, i) => ({b: -100 - i * 9, f: m, due: m ? 9 + (i >> 1) * 13 : 0, end: 640 + R() * 180})), capAt = d => { let k = sizes[0][1]; for (const [from, z] of sizes) if (from <= d) k = z; return SIZES[k][1]; }; let born = 0, next = 0, seen = null, fish = L;
  for (let d = 1; d <= day + 60; d++) {
    if (d === day + 1) seen = {n: fish.length, ages: fish.map(q => day - q.b), born}; const cap = capAt(Math.min(d, day)), baby = []; if (fish.length > 4) fish = fish.filter((q, i) => d < q.end);
    for (const q of fish) if (q.f && d >= q.due && d - q.b >= ADULT) { q.due = d + BIRTH + Math.floor(R() * 5) - 2; const room = cap - fish.length - baby.length; if (room <= 0) continue; const n = Math.min(room, Math.max(1, Math.round((3 + R() * 5) * (1 - fish.length / cap)))); for (let i = 0; i < n; i++) baby.push({b: d, f: (born + i) % 2, due: d + ADULT + Math.floor(R() * 20), end: d + 640 + R() * 180}); born += n; if (d > day && !next) next = d - day; }
    if (baby.length) fish = fish.concat(baby); if (next) break;
  }
  if (!seen) seen = {n: fish.length, ages: fish.map(q => day - q.b), born}; const size = tankOf(p), out = {...seen, size, cap: SIZES[size][1], fry: seen.ages.filter(a => a < ADULT).length, next, key: seen.n + '/' + size + '/' + Math.floor(day / 6)}; if (shoals.size > 40) shoals.clear(); shoals.set(key, out); return out;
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
/* ── 함께 걷기 ── 서버 주소와 방의 비밀키. 링크에는 비밀키를 넣지 않는다 */
const LS_LIVE = 'ns_garden_live', SERVER = /^[a-z0-9-]{1,63}(\.[a-z0-9-]{1,63})?\.workers\.dev$/;
const readLive = () => { const x = readLS(LS_LIVE, null)?.[0]; return x && SERVER.test(x.url) && /^[\w-]{22}$/.test(x.room) && typeof x.key === 'string' ? x : null; };
let live = null, liveReady = null;
/* ── 초대 ── 정원 기록을 주소의 # 뒤에 담는다. # 뒤는 서버로 가지 않고, 받은 쪽은 보기만 한다 */
const pack = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unpack = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
// 캐릭터: 옷 색, 모자, 얼굴, 눈, 피부, 머리 모양, 머리 색, 옷, 안경
const HATS = ['straw', 'knit', 'beret', 'crown', 'none'], LOOK = ['face', 'eye', 'skin', 'hair', 'tint', 'wear', 'specs'], LOOK_N = {face: 4, eye: 4, skin: 4, hair: 5, tint: 6, wear: 4, specs: 2};
const fixLook = (m, top) => { const int = (v, n) => Number.isInteger(v) && v >= 0 && v < n ? v : 0, o = {top: Number.isInteger(m?.top) && m.top >= 0 && m.top < 8 ? m.top : top || 0, hat: HATS.includes(m?.hat) ? m.hat : 'straw'}; for (const k of LOOK) o[k] = int(m?.[k], LOOK_N[k]); return o; };
const lookOut = m => [m.top, m.hat, ...LOOK.map(k => m[k] || 0)], lookIn = a => fixLook(Array.isArray(a) ? {top: a[0], hat: a[1], ...Object.fromEntries(LOOK.map((k, i) => [k, a[i + 2]]))} : null);
const MIN = 60000, HOLD = {room: MAX_ROOM + MAX_TANK, house: MAX_HOUSE, yard: MAX_TREE, pond: MAX_FISH, pet: MAX_PET};
function inviteCode(title, bare) {
  const t0 = Math.floor(Date.now() / MIN), ago = t => t0 - Math.floor(t / MIN), r1 = v => Math.round(v * 10) / 10;
  return pack(JSON.stringify([1, title, lookOut(ui.me), t0, plants.filter(p => !p.kept).map(p => { const a = [p.kind, p.name === ALL[p.kind][0] ? 0 : p.name, p.days, p.n, p.gen, ago(p.last), ago(p.born), p.count, r1(p.grown), p.moved ? ago(p.moved) : -1, p.age ?? (p.spot || 0), p.with ?? r1(p.picked || 0), p.got || 0, p.tank ? p.tank.flat() : 0]; while (!a[a.length - 1]) a.pop(); return a; }), ...(!bare && live?.on ? [[live.url, live.room]] : [])]));
}
function readInvite(code) {
  const whole = (v, d, hi) => clamp(Math.round(num(v, d)), 0, hi);
  try {
    const [v, title, me, t0, list, door] = JSON.parse(unpack(code)); if (v !== 1 || !Number.isFinite(t0) || !Array.isArray(list)) return null; const room = {}, at = m => (t0 - num(m, 0)) * MIN;
    const got = list.slice(0, 60).map((a, i) => Array.isArray(a) && typeof a[0] === 'string' && Object.hasOwn(ALL, a[0]) ? clean({id: `v${i}${a[0]}`, kind: a[0], name: typeof a[1] === 'string' ? a[1] : '', days: a[2], n: whole(a[3], 0, 999), gen: whole(a[4], 0, 99), last: at(a[5]), born: at(a[6]), count: whole(a[7], 0, 99999), grown: a[8], moved: (a[9] ?? -1) >= 0 ? at(a[9]) : 0, spot: a[10], picked: a[11], got: whole(a[12], 0, 99999), tank: a[13]}) : null).filter(Boolean).filter(p => { const k = placeOf(p); room[k] = (room[k] || 0) + 1; return room[k] <= HOLD[k]; });
    return {title: typeof title === 'string' ? title.trim().slice(0, 12) : '', me: lookIn(me), list: got, live: Array.isArray(door) && SERVER.test(door[0]) && /^[\w-]{22}$/.test(door[1]) ? {url: door[0], room: door[1]} : null};
  } catch (e) { return null; }
}
const code = window.INVITE ?? /(?:^#|&)visit=([\w-]*)/.exec(location.hash)?.[1], guest = code === undefined ? null : readInvite(code) || {bad: true, title: '', me: lookIn(), list: []};
// 초대받아 온 사람이 자기 기기에 가꾸는 자기 정원(?mine). 기록은 그 브라우저에만 남는다
const mine = !guest && new URLSearchParams(location.search).has('mine'), LS_VISIT = 'ns_garden_visit';
const hostLink = () => { const s = readLS(LS_VISIT, null); return typeof s === 'string' && /^#(visit=[\w-]+|i=[a-z0-9.-]+\/[\w-]{10})$/.test(s) ? s : ''; };
const gardenName = () => guest ? (guest.title || '초대받은 정원') : '나의 정원';
live = guest ? null : readLive();
function load() {
  if (guest) { plants = guest.list; seat(); return; }
  const got = readLS(LS, null);
  fresh = !Array.isArray(got);
  plants = fresh ? Object.keys(KINDS).map(k => seedling(k, 0)) : got.map(clean).filter(Boolean);
  // 새 버전에서 생긴 식구는 모르더라도 지우지 않고 그대로 돌려 둔다
  other = fresh ? [] : got.filter(p => p && p.id && !Object.hasOwn(ALL, p.kind));
  seat();
}
function seat() {
  const used = new Set(); for (const p of plants) if (placeOf(p) === 'yard') { if (used.has(p.spot)) p.spot = spare(used); used.add(p.spot); }
}
const spare = used => { for (let i = 0; i < MAX_TREE; i++) if (!used.has(i)) return i; return 0; };
// 처음에는 저장하지 않는다. 다른 기기의 정원을 새 모종으로 덮지 않기 위해서다
function save(rain) { if (guest) return; republish(); if (mine && fresh) try { navigator.storage?.persist?.().catch(() => {}); } catch (e) {} fresh = false; try { localStorage.setItem(LS, JSON.stringify([...plants, ...other])); } catch (e) { toast('이 기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.'); } try { if (parent !== window) parent.gardenSaved?.(rain === true); } catch (e) {} D.liveGarden(); }
const ui = {theme: 'yard', sound: 'off', vol: 50, tod: 'auto', wx: 'auto', hint: 0, me: null, ...(guest ? {seen: 1, hint: 1} : readLS(LS_UI, {}))};
{ const was = ui.me, name = typeof was?.name === 'string' ? was.name.slice(0, 8) : ''; ui.me = {...fixLook(was || (guest ? {top: 1, hat: 'none'} : null)), name}; }
if (guest && guest.me.top === ui.me.top) ui.me.top = 2;
const saveUi = () => { if (guest) return; try { localStorage.setItem(LS_UI, JSON.stringify(ui)); } catch (e) {} };
if (!ui.yard || !PLACES[ui.theme]) { ui.theme = 'yard'; ui.yard = 1; }

// 서울에서 오늘 해가 뜨고 지는 시각(시)
function sunTimes(t = Date.now()) {
  const day = (t + 324e5 - Date.UTC(new Date(t + 324e5).getUTCFullYear(), 0, 0)) / DAY | 0, b = 2 * Math.PI * (day - 81) / 364, tilt = -0.4091 * Math.cos(2 * Math.PI * (day + 10) / 365), lat = 0.6557;
  const half = Math.acos((Math.sin(-0.01454) - Math.sin(lat) * Math.sin(tilt)) / (Math.cos(lat) * Math.cos(tilt))) * 12 / Math.PI, noon = 12 + (135 - 126.98) / 15 - (9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)) / 60; return [noon - half, noon + half];
}
const clockOf = h => `${Math.floor(Math.round(h * 60) / 60)}시 ${Math.round(h * 60) % 60}분`;
const todNow = () => { if (TODS[ui.tod]) return ui.tod; const h = (Date.now() / 36e5 + 9) % 24, [up, down] = sunTimes(); return h < up - 0.5 || h >= down + 0.7 ? 'night' : h < up + 2 ? 'dawn' : h < down - 1.3 ? 'day' : 'dusk'; };

// 하늘을 그릴 시각. 빛을 직접 고르면 오늘의 그 무렵 하늘을 보여 준다
const skyTime = () => { if (window.SKYT) return window.SKYT; const t = Date.now(), d = Math.floor((t + 324e5) / DAY) * DAY - 324e5, [up, down] = sunTimes(), h = {dawn: up + 0.5, day: Math.min(13.5, down - 3), dusk: down - 0.3, night: 21.5}[ui.tod]; return h === undefined ? t : d + h * 36e5; };

/* ── 화면 ── */
const D = {skyTime, aurora: ui.aur === 'on', liveGarden() { if (!guest && D.live?.people) { clearTimeout(gardenT); gardenT = setTimeout(() => D.live.garden(inviteCode((ui.title || '').slice(0, 12), true)), 400); } }, sel: -1, theme: ui.theme, tod: todNow(), busy: false, ready: false, rain: false, wx: {rain: 0, snow: 0, wind: 0, cloud: 0, fog: 0, cover: 0}};
let sure = 0, noteT = 0, moving = null, wish = -1;
const inside = t => plants.filter(p => placeOf(p) === t), isOut = () => D.theme === 'yard' || D.theme === 'pond';
D.list = () => inside(D.theme);
D.pots = k => inside(k); D.trees = () => inside('yard'); D.fishes = () => inside('pond'); D.fruit = fruitOf; D.shoal = p => shoal(p); D.pets = () => inside('pet'); D.visiting = !!guest; D.fishGrow = p => growOf(p, Date.now());
const at = () => D.list()[D.sel];
const thirsty = p => moist(p, Date.now()) <= 0.12;

function toast(s, undo) {
  const t = $('toast'), hide = () => { t.className = ''; }; t.textContent = s; t.className = undo ? 'on undo' : 'on'; clearTimeout(noteT); noteT = setTimeout(hide, undo ? 7000 : 3200 + Math.max(0, s.length - 30) * 90);
  if (undo) { const b = document.createElement('button'); b.textContent = '되돌리기'; b.onclick = () => { hide(); undo(); }; t.append(b); }
}
document.querySelectorAll('[data-lang]').forEach(b => { b.onclick = () => { if (b.dataset.lang === window.GARDEN_LANG) return; try { localStorage.setItem('ns_garden_lang', b.dataset.lang); } catch (e) { toast('이 기기에 저장하지 못했어요. 저장 공간을 확인해 주세요.'); return; } location.reload(); }; });
const T = window.GARDEN_TR || (s => s);
const put = (id, s) => { s = T(s); if ($(id).textContent !== s) $(id).textContent = s; };
const near = ms => { const d = Math.max(0, ms) / DAY; return d < 1 ? '오늘' : Math.ceil(d) + '일 뒤'; };
const daysOf = t => Math.floor((Date.now() - t) / DAY);

const ripeOf = p => fruitOf(p, Date.now()).ripe >= 1;
// 바깥에서 지금 할 일 하나를 고른다
function todo() {
  if (guest) return D.theme === 'pond' ? {k: 'feed', t: '밥 주기', go: true} : {k: 'walk', t: '걸어서 둘러보기', go: true};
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
    put('name', (guest ? gardenName() + ' 연못' : '연못') + (D.sky ? ' · ' + D.sky : '')); put('say', !L.length ? (guest ? '아직 물고기가 없어요' : '물고기를 기다려요') : dry.length ? (dry.length > 1 ? `${dry.length}마리가 배고파요` : josa(dry[0].name, '이', '가') + ' 배고파요') : '모두 배불러요');
    put('sub', L.length ? '물 위를 누르면 그 자리에 밥을 줘요' : guest ? '다른 곳도 둘러보세요' : '키우고 싶은 물고기를 데려오세요'); put('more', L.length ? `물고기 ${L.length}마리와 함께 지내요` : '');
  } else {
    const ripe = L.filter(ripeOf), hungry = inside('pond').filter(thirsty).length;
    put('name', moving ? moving.name : gardenName() + (D.sky ? ' · ' + D.sky : ''));
    put('say', moving ? '어디로 옮길까요?' : !L.length ? (guest ? '아직 나무가 없어요' : '첫 나무를 심어 보세요') : dry.length ? (dry.length > 1 ? `나무 ${dry.length}그루가 목말라요` : josa(dry[0].name, '이', '가') + ' 목말라요') : ripe.length ? '열매가 다 익었어요' : hungry ? '물고기가 배고파요' : skySay());
    put('sub', moving ? '빈자리나 바꿀 나무를 누르세요' : !L.length && !guest ? '빈자리를 누르면 나무를 고를 수 있어요' : `나무 ${L.length}그루, 물고기 ${inside('pond').length}마리`); put('more', moving ? '' : basket());
  }
  $('water').hidden = !act; if (act) { put('water', act.t); $('water').className = 'big ' + (act.go ? 'go' : 'glass'); }
  $('care').setAttribute('aria-label', pond ? '물고기 돌보기' : '나무 돌보기'); $('care').hidden = !p;
  $('c').setAttribute('aria-label', `${$('name').textContent}, ${$('say').textContent}`);
}
function texts() {
  const p = at(), now = Date.now(); $('see').hidden = isOut() || !p || D.flat;
  $('water').hidden = $('care').hidden = false; $('move').hidden = true; $('care').setAttribute('aria-label', '식물 돌보기');
  $('walk').hidden = D.flat; $('walk').className = 'big ' + (guest && D.theme !== 'pond' ? 'go' : 'glass'); put('walk-t', guest && D.theme !== 'pond' ? '걸어서 둘러보기' : isOut() ? '둘러보기' : '걷기'); $('invite').hidden = !!guest || !isOut(); $('own').hidden = !isOut() || !(guest || mine && hostLink());
  if (isOut()) { outTexts(); if (D.live?.waiting) put('sub', `함께 걷기 대기 ${D.live.waiting}번째`); if (guest) $('care').hidden = true; marks(); return; }
  if (!p) {
    const house = D.theme === 'house';
    if (guest) { put('name', gardenName()); put('say', house ? '아직 비어 있는 식물원이에요' : '아직 비어 있는 방이에요'); put('sub', '다른 곳도 둘러보세요'); put('more', ''); $('water').hidden = $('care').hidden = true; return; }
    put('name', house ? '식물원' : '내 방'); put('say', '새 식구를 기다려요');
    put('sub', house ? '화분에서 100%까지 키운 식물을' : '마음에 드는 식물을'); put('more', house ? '이곳에 옮겨 심을 수 있어요' : '골라 들여 보세요');
    $('care').hidden = true; put('water', ADD[D.theme][1]); $('water').className = 'big go'; $('c').setAttribute('aria-label', house ? '비어 있는 식물원' : '비어 있는 방'); return;
  }
  if (guest) { $('care').hidden = true; guestTexts(p); marks(); return; }
  const m = moist(p, now), since = daysOf(p.last), g = growOf(p, now), fed = AQUA[p.kind], full = !Object.hasOwn(TANKS, p.kind) && !p.moved && g >= 0.999;
  put('name', p.name);
  put('say', full && m > 0.12 ? '화분이 작아졌어요' : sayPot(p));
  put('sub', (p.count ? (since ? `${since}일 전에 ${fed ? '밥' : '물'}을 줬어요` : `오늘 ${fed ? '밥' : '물'}을 줬어요`) : `아직 첫 ${fed ? '밥' : '물'}을 기다려요`) + ' · ' + p.days + '일마다');
  put('more', p.moved ? `식물원에 온 지 ${daysOf(p.moved) + 1}일 · 함께한 지 ${daysOf(p.born) + 1}일 · 물 ${p.count}번` : `함께한 지 ${daysOf(p.born) + 1}일 · ${fed ? '밥' : '물'} ${p.count}번 · ${grewSay(p, g)}`);
  put('water', m <= 0.12 ? (fed ? '밥 주기' : '물 주기') : `다음 ${fed ? '밥' : '물'} 주기 ` + near(p.last + p.days * DAY - now));
  $('water').className = 'big ' + (m <= 0.12 ? 'go' : 'glass');
  $('move').hidden = !full; put('move', sure ? '한 번 더 누르기' : '식물원에 옮겨 심기');
  $('water').hidden = full && m > 0.12;
  $('c').setAttribute('aria-label', `${p.name}, ${$('say').textContent}`);
  marks();
}
const grewSay = (p, g) => { const s = shoal(p); return s ? `구피 ${s.n}마리` + (s.fry ? ` (새끼 ${s.fry})` : '') : `성장 ${Math.floor(g * 100 + 0.001)}%`; };
const sayPot = p => {
  const m = moist(p, Date.now()), g = growOf(p, Date.now());
  if (AQUA[p.kind]) return m < -0.35 ? '많이 배고파요' : m <= 0 ? '배고파요' : m <= 0.12 ? '슬슬 밥 줄 때예요' : p.kind === 'guppy' && m > 0.12 && shoal(p).ages.some(a => a < 4) ? '새끼가 태어났어요' : m > 0.85 ? '배불리 먹고 헤엄쳐요' : g >= 0.999 ? '물속 숲이 가득 찼어요' : '느긋하게 헤엄쳐요';
  if (Object.hasOwn(TANKS, p.kind) && g >= 0.999 && m > 0.12) return '작은 세상이 가득 찼어요';
  return m < -0.35 ? '많이 목말라요' : m <= 0 ? '목말라요' : m <= 0.12 ? '슬슬 물 줄 때예요' : m > 0.85 ? '촉촉하고 기분 좋아요' : '잘 자라고 있어요'; };
function guestTexts(p) {
  put('name', p.name); put('say', sayPot(p)); put('sub', `함께한 지 ${daysOf(p.born) + 1}일`); put('more', `${AQUA[p.kind] ? '밥' : '물'} ${p.count}번 · ${grewSay(p, growOf(p, Date.now()))}`);
  put('water', '걸어서 둘러보기'); $('water').className = 'big go'; $('c').setAttribute('aria-label', `${p.name}, ${$('say').textContent}`);
}
function marks() {
  const now = Date.now();
  [...$('dock').querySelectorAll('button:not(.add)')].forEach((b, k) => {
    const q = D.list()[k]; if (!q) return;
    const w = clamp(moist(q, now), 0, 1), bar = b.querySelector('i');
    b.setAttribute('aria-pressed', k === D.sel); b.setAttribute('aria-label', q.name + (thirsty(q) ? (placeOf(q) === 'pond' || AQUA[q.kind] ? ', 밥 줄 때' : ', 물 줄 때') : ripeOf(q) ? ', 열매 딸 때' : ''));
    bar.style.width = Math.max(8, w * 100) + '%'; bar.className = w <= 0.12 ? 'dry' : '';
  });
}

function fill() {
  const list = D.list(), dock = $('dock'), out = isOut(); dock.textContent = ''; dock.hidden = !list.length;
  list.forEach((p, i) => {
    const b = document.createElement('button'), pic = document.createElement('div'), c = document.createElement('canvas'), em = document.createElement('em'), t = document.createElement('span');
    pic.className = 'pic'; c.width = 150; c.height = 228; c.setAttribute('aria-hidden', 'true'); if (!out) pic.append(c);
    if (!p.moved) { const im = new Image(); im.src = p.kind + '.webp'; im.alt = ''; pic.append(im); }
    em.append(document.createElement('i')); t.textContent = p.name.length > 7 ? p.name.replace(/ (수조|테라리움)$/, '') : p.name; b.append(pic, em, t); b.onclick = () => tapOn(i, true); dock.append(b);
  });
  if (!guest) { const b = document.createElement('button'); b.className = 'add'; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span></span>'; b.lastChild.textContent = ADD[D.theme][0]; b.setAttribute('aria-label', ADD[D.theme][1]); b.onclick = () => { if (D.busy || moving) return; wish = -1; careOpen(true); }; dock.append(b); }
  dock.style.width = list.length * 80 + (guest ? 14 : 88) + 'px';
}
// 바깥에서는 고른 것을 한 번 더 누르면 전체가 보인다
function tapOn(i, dock) {
  if (moving && D.theme === 'yard' && i >= 0) { settle(D.list()[i].spot); return; }
  pick(dock && isOut() && i === D.sel ? -1 : i);
}
const ADD = {yard: ['심기', '나무 심기'], pond: ['데려오기', '물고기 데려오기'], room: ['들이기', '새 식구 들이기'], house: ['옮겨 심기', '식물원에 옮겨 심기']};
D.thumb = i => $('dock').querySelectorAll('canvas')[i];

function pick(i, jump) {
  const n = D.list().length; i = n ? clamp(i, isOut() ? -1 : 0, n - 1) : -1;
  if (i === D.sel && !jump) return;
  D.sel = i; sure = 0; texts(); poster(); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('head').animate([{opacity: 0}, {opacity: 1}], {duration: 700, easing: 'ease-out'});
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
  tune(); D.sel = -1; fill(); if (D.enter) D.enter(); pick(i ?? (isOut() ? -1 : 0), true);
}
/* ── 날씨: 서울의 지금 날씨를 정원에 옮긴다 ── */
const LS_WX = 'ns_garden_wx', WX = {auto: '서울 날씨', clear: '맑음', cloud: '흐림', rain: '비', snow: '눈', wind: '바람'}, STILL = {rain: 0, snow: 0, wind: 0, cloud: 0, fog: 0, cover: 0};
const SKY = {clear: {}, cloud: {cloud: 1, wind: 0.1}, rain: {cloud: 0.95, rain: 0.75, wind: 0.2}, snow: {cloud: 0.85, snow: 0.75, cover: 0.9, wind: 0.12}, wind: {cloud: 0.35, wind: 0.85}};
const WX_API = 'https://api.open-meteo.com/v1/forecast?latitude=37.57&longitude=126.98&current=temperature_2m,weather_code,cloud_cover,wind_speed_10m,wind_gusts_10m,snow_depth&hourly=rain,showers&past_days=14&forecast_days=1&timeformat=unixtime&timezone=Asia%2FSeoul';
const RAINS = {51: 0.2, 53: 0.3, 55: 0.45, 56: 0.25, 57: 0.45, 61: 0.45, 63: 0.7, 65: 1, 66: 0.45, 67: 0.85, 80: 0.5, 81: 0.75, 82: 1, 95: 0.85, 96: 0.9, 99: 1}, SNOWS = {71: 0.35, 73: 0.65, 75: 1, 77: 0.3, 85: 0.5, 86: 1};
let rainOn = false, wxBusy = false, seoul = null, soaks = [];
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
  const live = ui.wx === 'auto' ? seoul && readWx(seoul.c) : null; D.wx = {...STILL, ...(SKY[ui.wx] || live || {})}; D.sky = live ? `서울 ${live.word} ${live.temp}°` : ''; wet(); tune();
}
// 흙이 젖을 만큼(6시간 동안 1mm 이상) 비가 온 시각들. 정원을 닫아 둔 동안의 비도 들어 있다
function readRain(h) {
  const T = h?.time, mm = i => [h.rain?.[i], h.showers?.[i]].reduce((a, v) => a + (v > 0 ? v : 0), 0), out = []; if (!Array.isArray(T)) return out;
  for (let i = 0; i < T.length; i++) { const t = T[i] * 1000; if (!(t <= Date.now()) || !mm(i)) continue; let sum = 0; for (let j = Math.max(0, i - 5); j <= i; j++) sum += mm(j); if (sum >= 0.999) out.push(t); }
  return out;
}
// 비가 온 시각에 정원 나무에 물을 준 것으로 친다. 이미 반영한 비는 다시 세지 않는다
function soak() {
  if (fresh) return; let n = 0, got = 0;
  for (const q of inside('yard')) { let wasDry = false, hit = false; for (const t of soaks) { if (t <= q.last || t < q.born) continue; if (q.count) q.grown += Math.min(t - q.last, q.days * DAY) / DAY; if (!q.count || t - q.last > DAY / 2) { q.count++; wasDry = true; } q.last = t; hit = true; } n += hit; got += wasDry; }
  if (!n) return; save(true); if (D.changed) D.changed(); if (got && !guest) toast(got > 1 ? `비가 나무 ${got}그루에 물을 줬어요` : '비가 나무에 물을 줬어요');
}
async function fetchWx() {
  if (ui.wx !== 'auto' || wxBusy || document.hidden || (seoul?.r && Date.now() - seoul.t < 15 * 6e4)) return; wxBusy = true; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 9000);
  try { const r = await fetch(WX_API, {signal: stop.signal, credentials: 'omit', referrerPolicy: 'no-referrer'}), j = r.ok && await r.json(), c = j?.current; if (readWx(c)) { soaks = readRain(j.hourly); seoul = {t: Date.now(), c, r: soaks}; try { localStorage.setItem(LS_WX, JSON.stringify(seoul)); } catch (e) {} weather(); soak(); texts(); } } catch (e) {}
  clearTimeout(t); setTimeout(() => { wxBusy = false; }, 60000);
}
const skySay = () => D.wx.snow ? '눈이 내리고 있어요' : D.wx.rain ? (D.sky && Date.now() - soaks[soaks.length - 1] < 2 * 36e5 ? '비가 나무에 물을 주고 있어요' : '비가 내리고 있어요') : D.wx.wind > 0.55 ? '바람이 불어와요' : D.wx.cover > 0.3 ? '눈이 소복해요' : '오늘도 평화로워요';
function light() {
  D.tod = todNow(); body.classList.remove(...Object.keys(TODS)); body.classList.add(D.tod);
  if (!D.ready) $('pic').style.backgroundImage = `url(house-${D.tod}.webp)`;
  if (D.relight) D.relight(); tune();
}

/* ── 돌보기 ── */
function water() {
  if (guest && !isOut()) { stroll(true); return; }
  if (isOut()) { outside(); return; }
  const p = at(); if (D.busy) return; if (!p) { wish = -1; careOpen(true); return; }
  const now = Date.now(), m = moist(p, now);
  if (m > 0.12) { toast(AQUA[p.kind] ? '아직 배가 불러요. 남은 밥은 물을 흐리게 해요.' : '흙이 아직 촉촉해요. 너무 자주 주면 뿌리가 상해요.'); return; }
  if (!D.ready && !D.flat) { D.wait = true; put('water', AQUA[p.kind] ? '밥통 가져오는 중' : '물뿌리개 가져오는 중'); return; }
  if (p.count) p.grown += p.days * Math.min(1, 1 - m);
  p.last = now; p.count++; save();
  if (D.flat) { texts(); return; }
  D.pour(D.sel); if (AQUA[p.kind]) D.onEat(); else pourSound(); setTimeout(texts, window.MANUAL ? 0 : 2600);
}
const waitFor3d = () => { if (D.ready || D.flat) return false; toast('정원을 여는 중이에요.'); return true; };
function refresh(i) { fill(); if (D.changed) D.changed(); D.sel = -2; pick(i, true); }
function outside() {
  const a = todo(), p = at(); if (!a || waitFor3d()) return;
  if (a.k === 'walk') { stroll(true); return; }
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
  if (!D.flat) D.feed(x, z); if (Number.isFinite(x)) D.live?.feed(x, z); if (guest) return;
  const due = L.filter(q => !q.count || now - q.last > 3600000); if (!due.length) return;
  for (const q of due) { if (q.count) q.grown += Math.min(now - q.last, q.days * DAY) / DAY; if (!q.count || thirsty(q)) q.count++; q.last = now; }
  save(); texts();
}
D.onPond = (x, z, i) => { if (i >= 0 && i !== D.sel) pick(i); else feed(x, z); };
D.onEat = () => { if (heard()) tone(420 + Math.random() * 160, 190, ac.currentTime, 0.08, 0.03); };
D.onSpot = i => { if (guest) return; if (moving) settle(i); else { wish = i; pick(-1); careOpen(true); } };
D.visit = k => { if (!moving) { go(k); saveUi(); } };
function settle(i) {
  const p = moving, q = D.trees().find(x => x.spot === i); moving = null; if (q === p) { texts(); return; }
  if (q) q.spot = p.spot; p.spot = i; save(); refresh(-1); toast(q ? '두 나무의 자리를 바꿨어요' : josa(p.name, '을', '를') + ' 옮겨 심었어요');
}
D.view = on => { const b = on || (isOut() && D.sel >= 0); body.classList.toggle('look', b); if (b) put('reset', on ? '원래대로' : '전체 보기'); };

// 다 자란 식물은 식물원 땅으로, 빈 화분에는 새 모종이 들어온다
function replant(p) {
  const now = Date.now(), born = {...p, id: 'g' + now.toString(36), moved: now, grown: Math.max(0, lived(p, now) - FULL), days: Math.min(60, Math.round(p.days * 1.5))};
  plants.push(born); Object.assign(p, {born: now, last: now - p.days * DAY, count: 0, grown: 0, gen: (p.gen || 0) + 1}); save(); return born;
}
function transplant() {
  const p = at(); if (!p || p.moved || Object.hasOwn(TANKS, p.kind) || D.busy || (!D.ready && !D.flat) || growOf(p, Date.now()) < 0.999) return;
  if (inside('house').length >= MAX_HOUSE) { toast('식물원이 가득 찼어요.'); return; }
  if (!sure) { sure = 1; texts(); return; }
  sure = 0; const born = replant(p);
  const done = () => { go('house', inside('house').length - 1); if (D.land) D.land(); saveUi(); toast(josa(born.name, '을', '를') + ' 식물원에 옮겨 심었어요'); };
  D.lift ? D.lift(done) : done();
}
D.stroke = () => { const p = at(); if (p && !ui.stroked) { ui.stroked = 1; saveUi(); toast(Object.hasOwn(TANKS, p.kind) ? '유리를 살며시 두드렸어요' : '잎을 쓰다듬었어요'); } };

/* ── 돌보기 창 ── */
const SHOW = {cherry: '꽃잎이 날려요', maple: '붉게 물들어요', ginkgo: '노랗게 물들어요', pine: '늘 푸르러요'};
const glassy = p => Object.hasOwn(TANKS, p.kind || p), LIMIT = {yard: MAX_TREE, pond: MAX_FISH, house: MAX_HOUSE};
const roomFor = p => { const k = homeOf(p); if (k === 'pet') return inside(k).length < MAX_PET; return k === 'room' ? inside(k).filter(x => glassy(x) === glassy(p)).length < (glassy(p) ? MAX_TANK : MAX_ROOM) : inside(k).length < LIMIT[k]; };
const fullSay = p => { const k = homeOf(p); return k === 'pet' ? `반려동물은 ${MAX_PET}마리까지 함께 살 수 있어요` : k === 'pond' ? `연못에는 ${MAX_FISH}마리까지 키울 수 있어요` : k === 'yard' ? `나무는 ${MAX_TREE}그루까지 심을 수 있어요` : k === 'house' ? `식물원에는 ${MAX_HOUSE}그루까지 심을 수 있어요` : glassy(p) ? `테라리움과 수족관은 ${MAX_TANK}개까지 둘 수 있어요` : `화분은 ${MAX_ROOM}개까지 둘 수 있어요`; };
// 뺀 것이 있던 자리 둘레를 다시 그린다
const redraw = i => { if (isOut()) refresh(i); else go(D.theme, Math.max(0, i)); };
const showOf = p => { const k = homeOf(p); if (k === D.theme) redraw(D.list().indexOf(p)); else { go(k, inside(k).indexOf(p)); saveUi(); } };
function careBox() {
  const p = at(); if (!p) return; const pond = D.theme === 'pond', i = D.sel, n = D.list().length;
  $('care-h').textContent = p.name + ' 돌보기'; $('c-span').textContent = pond || AQUA[p.kind] ? '밥 주는 간격' : '물 주는 간격';
  if (document.activeElement !== $('c-name')) $('c-name').value = T(p.name);
  $('c-days').textContent = p.days + '일마다'; $('c-less').disabled = p.days <= 1; $('c-more').disabled = p.days >= 60;
  $('c-row').hidden = isOut() || n < 2; $('c-left').disabled = !i; $('c-right').disabled = i === n - 1; $('c-at').textContent = `${n}개 중 ${i + 1}번째`;
  $('c-spot').hidden = D.theme !== 'yard'; tankBox(p); $('c-pot').hidden = D.theme !== 'house'; $('phone').hidden = isOut();
}
function tankBox(p) {
  const s = shoal(p); $('c-tank').hidden = !s; if (!s) return;
  $('c-sizes').innerHTML = SIZES.map(([t, cap], i) => `<button data-z="${i}" aria-pressed="${i === s.size}"${cap < s.n && i !== s.size ? ' disabled' : ''}>${t} · ${cap}마리</button>`).join('');
  put('c-fry', moist(p, Date.now()) <= 0 ? '밥을 기다리는 동안에는 새끼를 낳지 않아요' : s.n >= s.cap ? `지금 ${s.n}마리로 수조가 가득 찼어요. 더 큰 수조로 바꾸면 다시 늘어나요` : s.next ? `지금 ${s.n}마리. 밥을 거르지 않으면 ${s.next}일쯤 뒤에 새끼가 태어나요` : `지금 ${s.n}마리`);
}
$('c-sizes').onclick = e => {
  const z = e.target.closest('button')?.dataset.z, p = at(), s = p && shoal(p); if (!s || z === undefined || +z === s.size) return; const L = p.tank?.length ? p.tank : [[0, 1]], d = Math.floor(lived(p, Date.now()) * 10) / 10;
  p.tank = [...L.filter(q => q[0] < d), [d, +z]].slice(-12); if (p.tank[0][0] > 0) p.tank[0][0] = 0; save(); tankBox(p); D.swell = true; texts();
};
$('care-box').addEventListener('close', () => { if (!D.swell) return; D.swell = false; redraw(D.sel); });
const careOpen = add => add || !at() ? box('add-box', () => { added = []; addBox(); }) : box('care-box', careBox);
$('c-spot').onclick = () => { const p = at(); $('care-box').close(); if (!p) return; pick(-1); moving = p; texts(); };
$('c-name').oninput = e => { const p = at(); if (!p) return; p.name = e.target.value.trim().slice(0, 14) || ALL[p.kind][0]; $('care-h').textContent = p.name + ' 돌보기'; $('dock').children[D.sel].querySelector('span').textContent = p.name; texts(); };
$('c-name').onchange = () => { const p = at(); if (p) { $('c-name').value = T(p.name); save(); } };
const interval = d => { const p = at(); if (!p) return; p.days = clamp(p.days + d, 1, 60); save(); careBox(); texts(); };
$('c-less').onclick = () => interval(-1); $('c-more').onclick = () => interval(1);
// 선반과 화단에서 옆 식물과 자리를 바꾼다
const shift = d => { const p = at(), q = D.list()[D.sel + d]; if (!p || !q || D.busy) return; const a = plants.indexOf(p), b = plants.indexOf(q); plants[a] = q; plants[b] = p; save(); go(D.theme, D.sel + d); careBox(); };
$('c-left').onclick = () => shift(-1); $('c-right').onclick = () => shift(1);
// 식물원에서 다시 화분으로
$('c-pot').onclick = () => {
  const p = at(); if (!p?.moved || D.busy) return; const was = {...p}, q = {...p, moved: 0}; $('care-box').close(); if (!roomFor(q)) { toast(fullSay(q) + '. 하나를 보관함에 넣어 주세요'); return; }
  const now = Date.now(), m = clamp(moist(p, now), 0, 1); p.moved = 0; p.grown = FULL + lived(was, now); p.days = Math.max(1, Math.round(p.days / 1.5)); p.last = now - (1 - m) * p.days * DAY; p.count = Math.max(1, p.count); save(); showOf(p);
  toast(josa(p.name, '을', '를') + ' 화분에 옮겨 내 방에 뒀어요', () => { Object.assign(p, was); save(); showOf(p); });
};

/* ── 보관함 ── 자란 만큼과 이름을 그대로 두고 잠시 뺀다. 꺼내면 쉰 시간만큼 뒤로 민다 */
function keep(p) { p.kept = Date.now(); save(); }
function takeOut(p) {
  if (!roomFor(p)) return false; const d = Date.now() - p.kept; p.last += d; delete p.kept; const used = new Set(inside('yard').filter(x => x !== p).map(x => x.spot)); if (homeOf(p) === 'yard') { if (wish >= 0 && !used.has(wish)) p.spot = wish; else if (used.has(p.spot)) p.spot = spare(used); }
  plants = [...plants.filter(x => x !== p), p]; save(); return true;
}
$('c-del').onclick = () => {
  const p = at(); if (!p || D.busy) return; const i = D.sel, order = plants.slice(); keep(p); $('care-box').close(); redraw(isOut() ? -1 : Math.min(i, D.list().length - 1));
  toast(josa(p.name, '을', '를') + ' 보관함에 넣었어요', () => { if (!p.kept || !plants.includes(p)) return; wish = -1; if (!takeOut(p)) { toast(fullSay(p)); return; } plants = [...order.filter(x => plants.includes(x)), ...plants.filter(x => !order.includes(x))]; save(); showOf(p); });
};

/* ── 반려동물 ── 함께 산책하면 걷는 동안 곁을 따르고, 따로 놀기면 정원에서 자기 하루를 보낸다 */
let petSel = '', petNew = 0, petCat = 0, petBye = false, script2 = null;
const herd = async () => { const L = inside('pet'); if (D.flat || !D.ready || (!L.length && !D.herd)) return; try { await (script2 = script2 || script('pet.js')); D.herdStart().sync(inside('pet')); D.wake(); } catch (e) { script2 = null; console.warn('[정원] 반려동물을 불러오지 못했습니다:', e); } };
const petSay = p => { const o = D.herd?.at(p.id), s = o?.st, duo = o?.duo, left = now => now - p.last > DAY && p.count; return D.rain && !(W && o?.place === W.place) ? '비를 피해 내 방에 있어요' : duo ? duo === 'nap' ? '친구 곁에서 쉬고 있어요' : duo === 'meet' || duo === 'greet' ? '친구와 인사하고 있어요' : '친구와 장난치고 있어요' : s === 'sleep' ? '새근새근 자고 있어요' : p.with && W && !guest ? '곁에 함께 있어요' : !guest && left(Date.now()) ? '간식을 기다리고 있어요' : {sniff: '킁킁 냄새를 맡고 있어요', lie: '편하게 누워 쉬고 있어요', sit: '얌전히 앉아 있어요'}[s] || '정원에서 놀고 있어요'; };
D.onPet = id => { const p = plants.find(x => x.id === id); if (!p || !D.herd?.pat(id)) return; toast(josa(p.name, '이', '가') + ' 기분 좋아해요'); };
function petBox(say) {
  const L = inside('pet'), K = plants.filter(p => p.kept && homeOf(p) === 'pet'), p = L.find(x => x.id === petSel) || L[0]; petSel = p?.id || ''; put('pet-n', `${L.length}/${MAX_PET}`);
  const tile = (x, small, on) => { const b = document.createElement('button'), im = new Image(), s = document.createElement('small'); b.dataset.id = x.id; im.src = x.kind + '.webp'; im.alt = ''; s.textContent = small; b.append(im, x.name, s); if (on !== undefined) b.setAttribute('aria-pressed', on); return b; };
  $('pet-mine').hidden = !L.length; $('pet-list').replaceChildren(...L.map(x => tile(x, PET_AGE[x.age], x === p))); if (!K.length) petBye = false; $('pet-kept').hidden = !K.length; put('pet-bye', petBye ? '그만 비우기' : '비우기'); $('pet-away').classList.toggle('bye', petBye); $('pet-away').replaceChildren(...K.map(x => tile(x, petBye ? '떠나보내기' : '다시 데려오기')));
  if (p) { if (document.activeElement !== $('pet-name')) $('pet-name').value = T(p.name); put('pet-say', `${petSay(p)} · 함께한 지 ${daysOf(p.born) + 1}일` + (p.count ? ` · 간식 ${p.count}번` : '')); $('pet-mode').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === p.with)); $('pet-age').innerHTML = PET_AGE.map((t, i) => `<button data-v="${i}" aria-pressed="${i === p.age}">${t}</button>`).join(''); const ate = p.count && daysOf(p.last) === 0; $('pet-eat').disabled = ate; put('pet-eat', ate ? '오늘 간식을 먹었어요' : '간식 주기'); put('pet-how', p.with ? '걸어서 둘러볼 때 정원, 내 방, 식물원 어디든 곁을 따라와요' : '정원에서 걷고 뛰고 낮잠도 자요. 비가 오면 내 방으로 들어가요'); }
  $('pet-first').innerHTML = PET_AGE.map((t, i) => `<button data-v="${i}" aria-pressed="${i === petNew}">${t}</button>`).join(''); $('pet-type').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === petCat)); const k = Object.keys(PETS).filter(x => PETS[x][2] === petCat), full = L.length >= MAX_PET;
  if ($('pet-kinds').dataset.of !== k[0]) { $('pet-kinds').dataset.of = k[0]; $('pet-kinds').innerHTML = k.map(x => `<button data-k="${x}"><img src="${x}.webp" alt="" loading="lazy">${PETS[x][0]}</button>`).join(''); } $('pet-kinds').querySelectorAll('button').forEach(b => b.classList.toggle('off', full));
  put('pet-new', say || (full ? fullSay(p) : '함께 살 친구를 골라 주세요'));
}
const petDone = say => { save(); petBox(say); herd(); };
$('pet').onclick = () => { petBye = false; box('pet-box', () => petBox()); };
$('pet-list').onclick = e => { const b = e.target.closest('button'); if (b) { petSel = b.dataset.id; petBox(); } };
const petNow = () => inside('pet').find(x => x.id === petSel);
$('pet-name').oninput = e => { const p = petNow(); if (!p) return; p.name = e.target.value.trim().slice(0, 14) || ALL[p.kind][0]; petBox(); }; $('pet-name').onchange = () => { const p = petNow(); if (p) { $('pet-name').value = T(p.name); save(); } };
$('pet-mode').onclick = e => { const v = e.target.dataset.v, p = petNow(); if (v === undefined || !p) return; p.with = +v; petDone(); };
$('pet-age').onclick = e => { const v = e.target.dataset.v, p = petNow(); if (v === undefined || !p) return; p.age = +v; petDone(); };
$('pet-eat').onclick = () => { const p = petNow(); if (!p) return; p.last = Date.now(); p.count++; petDone(); D.herd?.pat(p.id); };
$('pet-rest').onclick = () => { const p = petNow(); if (!p) return; keep(p); petSel = ''; petDone(josa(p.name, '을', '를') + ' 잠시 맡겼어요'); };
$('pet-away').onclick = e => {
  const p = plants.find(x => x.id === e.target.closest('button')?.dataset.id); if (!p?.kept) return;
  if (petBye) { const i = plants.indexOf(p), b = document.createElement('button'); plants = plants.filter(x => x !== p); petDone(josa(p.name, '을', '를') + ' 떠나보냈어요'); b.textContent = '되돌리기'; b.onclick = () => { p.id = `${p.kind}-${Date.now().toString(36)}`; plants.splice(i, 0, p); petDone(josa(p.name, '이', '가') + ' 돌아왔어요'); }; $('pet-new').append(' ', b); return; }
  if (!takeOut(p)) { petBox(fullSay(p)); return; } petSel = p.id; petDone(josa(p.name, '이', '가') + ' 돌아왔어요');
};
$('pet-bye').onclick = () => { petBye = !petBye; petBox(); };
$('pet-first').onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; petNew = +v; petBox(); }; $('pet-type').onclick = e => { const v = e.target.dataset.v; if (v === undefined) return; petCat = +v; petBox(); };
$('pet-kinds').onclick = e => {
  const k = e.target.closest('button')?.dataset.k; if (!k) return; if (!roomFor({kind: k})) { petBox(fullSay({kind: k}) + '. 한 친구를 잠시 맡기면 자리가 나요'); return; }
  const t = Date.now(), p = seedling(k, 0, {id: `${k}-${t.toString(36)}`, last: t, age: petNew, with: inside('pet').some(x => x.with) ? 0 : 1}); while (plants.some(x => x.id === p.id)) p.id += 'x'; for (let n = 2; plants.some(x => x.name === p.name); n++) p.name = `${PETS[k][0]} ${n}`;
  plants.push(p); petSel = p.id; petDone(josa(p.name, '이', '가') + ' 왔어요');
};

/* ── 들이기 창 ── 고르는 동안 닫히지 않아 여럿을 한 번에 들인다 */
let added = [], sorting = false;
const grownPots = () => inside('room').filter(p => !glassy(p)).sort((a, b) => growOf(b, Date.now()) - growOf(a, Date.now()));
function addBox(say) {
  const t = D.theme, pond = t === 'pond', out = isOut(), house = t === 'house', list = pond ? FISH : out ? TREES : house ? {} : {...KINDS, ...TANKS}, L = D.list(), kept = plants.filter(p => p.kept && homeOf(p) === t), k = Object.keys(list), pct = p => Math.floor(growOf(p, p.kept || Date.now()) * 100 + 0.001);
  put('add-h', ADD[t][1]); put('add-n', t === 'room' ? `화분 ${L.filter(p => !glassy(p)).length}/${MAX_ROOM} · 유리 ${L.filter(glassy).length}/${MAX_TANK}` : `${L.length}/${LIMIT[t]}`);
  put('add-say', say || (wish >= 0 ? '고른 자리에 심을 나무를 누르세요' : house ? '화분에서 100%까지 키운 식물을 땅에 심어요. 빈 화분에는 새 모종이 들어와요' : '여러 개를 이어서 고를 수 있어요'));
  if (!kept.length) sorting = false; $('kept').hidden = !kept.length; put('kept-edit', sorting ? '그만 비우기' : '비우기'); put('kept-say', sorting ? '누르면 정원에서 영영 떠나보내요' : '넣어 둔 동안에는 목마르지 않아요. 누르면 자란 그대로 돌아와요');
  const tile = (attr, p, small, off) => { const b = document.createElement('button'), im = new Image(), s = document.createElement('small'); Object.assign(b.dataset, attr); im.src = p.kind + '.webp'; im.alt = ''; s.textContent = small; b.append(im, p.name, s); b.disabled = !!off; return b; };
  $('keeps').replaceChildren(...kept.map(p => { const b = tile({p: p.id}, p, sorting ? '떠나보내기' : p.moved ? '식물원 식물' : pct(p) + '% 자람'); b.classList.toggle('warn', sorting); return b; }));
  if (house) { const P = grownPots(); $('kinds').dataset.of = 'house'; $('kinds').replaceChildren(...P.map(p => tile({g: p.id}, p, pct(p) >= 100 ? '옮겨 심기' : pct(p) + '% 자라는 중', pct(p) < 100))); }
  else if ($('kinds').dataset.of !== k[0]) { $('kinds').dataset.of = k[0]; $('kinds').innerHTML = k.map(x => `${x === 'mossjar' ? '<h3>테라리움과 수족관</h3>' : ''}<button data-k="${x}"><img src="${x}.webp" alt="" loading="lazy">${list[x][0]}<small>${TANKS[x] ? TANKS[x][2] : out && !pond ? (list[x][2] ? '열매가 열려요' : SHOW[x]) : ''}</small><b hidden></b></button>`).join(''); }
  $('kinds').querySelectorAll('[data-k]').forEach(b => { const n = added.filter(p => p.fresh === b.dataset.k).length, e = b.querySelector('b'); e.hidden = !n; e.textContent = n ? '+' + n : ''; b.classList.toggle('off', !roomFor({kind: b.dataset.k})); });
}
$('kept-edit').onclick = () => { sorting = !sorting; addBox(); };
// 창을 닫을 때 한 번만 다시 그린다
$('add-box').addEventListener('close', () => {
  wish = -1; sorting = false; const L = added; added = []; if (!L.length) return; const p = L[L.length - 1].p; if (!plants.includes(p)) return; showOf(p);
  const word = {yard: ' 정원에 왔어요', pond: ' 연못에 왔어요', room: ' 내 방에 왔어요', house: ' 식물원에 자리 잡았어요'}[homeOf(p)]; toast(L.length > 1 ? `${p.name} 외 ${L.length - 1}${homeOf(p) === 'pond' ? '마리가' : '개가'}${word}` : josa(p.name, '이', '가') + word);
});
function joined(p, fresh, say) { added.push({p, fresh}); if (wish >= 0) { $('add-box').close(); return; } addBox(say || josa(p.name, '이', '가') + ' 왔어요'); }
$('keeps').onclick = e => {
  const p = plants.find(x => x.id === e.target.closest('button')?.dataset.p); if (!p?.kept) return;
  if (sorting) { const i = plants.indexOf(p); plants = plants.filter(x => x !== p); save(); addBox(josa(p.name, '을', '를') + ' 떠나보냈어요'); const b = document.createElement('button'); b.textContent = '되돌리기'; b.onclick = () => { p.id = `${p.kind}-${Date.now().toString(36)}`; plants.splice(i, 0, p); save(); addBox(josa(p.name, '이', '가') + ' 보관함에 돌아왔어요'); }; $('add-say').append(' ', b); return; }
  if (takeOut(p)) joined(p, null, josa(p.name, '이', '가') + ' 돌아왔어요'); else addBox(fullSay(p));
};
$('kinds').onclick = e => {
  const b = e.target.closest('button'), k = b?.dataset.k; if (!b || D.busy) return;
  if (b.dataset.g) { const q = plants.find(x => x.id === b.dataset.g); if (!q || growOf(q, Date.now()) < 0.999) return; if (!roomFor({kind: q.kind, moved: 1})) { addBox(fullSay({kind: q.kind, moved: 1})); return; } const p = replant(q); joined(p, null, josa(p.name, '을', '를') + ' 식물원에 옮겨 심었어요'); return; }
  if (!roomFor({kind: k})) { addBox(fullSay({kind: k}) + '. 하나를 보관함에 넣으면 자리가 나요'); return; }
  const home = homeOf({kind: k}), t = Date.now(); let p;
  if (home === 'room') { let n = 0; while (plants.some(p => p.id === `${k}-${n}`)) n++; p = seedling(k, n); }
  else { const had = plants.filter(x => x.kind === k).length, used = new Set(inside('yard').map(x => x.spot)); p = seedling(k, had, {id: `${k}-${t.toString(36)}`}); while (plants.some(x => x.id === p.id)) p.id += 'x'; if (home === 'yard') Object.assign(p, {spot: wish >= 0 && !used.has(wish) ? wish : spare(used), picked: 0, got: 0}); }
  for (let n = 2; plants.some(x => x.name === p.name); n++) p.name = `${ALL[k][0]} ${n}`;
  plants.push(p); save(); joined(p, k);
};
$('c-in').onclick = () => $('c-file').click();
if (mine) {
  $('phone').querySelector('h3').textContent = '정원 기록 지키기'; $('phone').querySelector('p').textContent = '정원은 이 기기의 브라우저에만 저장돼요. 방문 기록을 지우거나 오래 들르지 않으면 사라질 수 있으니 가끔 파일로 보관해 주세요. 불러오면 지금 정원이 그 기록으로 바뀝니다.';
  const b = document.createElement('button'); b.className = 'plain'; b.id = 'c-out'; b.textContent = '기록 보관하기'; $('c-in').before(b);
  b.onclick = async () => { const f = new File([JSON.stringify([...plants, ...other])], 'my-garden.json', {type: 'application/json'}); try { if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({files: [f]})) { await navigator.share({files: [f]}); return; } } catch (e) { if (e.name === 'AbortError') return; } const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); toast('정원 기록을 파일로 저장했어요'); };
}
$('c-file').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  let got = []; try { got = fromPhone(JSON.parse(await f.text())); } catch (err) {}
  $('care-box').close();
  if (!got.length) { toast('정원 기록이 들어 있지 않은 파일이에요.'); return; }
  if (!got.some(p => /yard|pond/.test(placeOf(p)))) got.push(...inside('yard'), ...inside('pond')); if (!got.some(p => homeOf(p) === 'pet')) got.push(...plants.filter(p => homeOf(p) === 'pet'));
  const n = got.length; plants = got; save(); herd(); go(D.theme, 0); toast(`${n}개의 기록을 불러왔어요`);
};

/* ── 소리 ── */
const SOUNDS = {off: '끄기', auto: '자연 그대로', rain: '빗소리', storm: '거센 비', forest: '숲과 새', stream: '시냇물', night: '풀벌레', wave: '파도', wind: '바람', fire: '모닥불'};
// 실제로 녹음한 소리(sound/ 폴더)를 겹쳐 튼다. 출처는 CREDITS.md
const MIX = {rain: {rain: 1}, storm: {storm: 1, rain: 0.3}, forest: {birds: 1, wind: 0.22}, stream: {stream: 1, birds: 0.2}, night: {night: 1}, wave: {wave: 1}, wind: {wind: 1}, fire: {fire: 1}};
const LOOP = {birds: 44.9, rain: 36.9, storm: 22.5, stream: 36.905, night: 38.9, wave: 48.9, wind: 12.924, fire: 22.4};
let ac = null, out = null, near2 = null, clips = {}, on = {}, mixed = '', deaf = 0;
function audio() {
  if (ac) return ac;
  ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
  near2 = ac.createBiquadFilter(); near2.type = 'lowpass'; near2.frequency.value = 20000; near2.Q.value = 0.3; near2.connect(out); return ac;
}
// 지금 있는 곳과 시간, 날씨에 어울리는 소리
function wild() {
  const at = W ? W.place : D.theme, w = D.wx, m = {}, dark = D.tod === 'night', cold = window.chilly && window.chilly(D), wetNow = w.rain > 0;
  if (wetNow) { m.rain = 0.5 + 0.5 * w.rain; if (w.rain > 0.84) m.storm = 0.45; }
  const air = Math.max(w.snow ? 0.3 : 0, w.wind > 0.2 ? 0.15 + w.wind * 0.75 : 0, cold ? 0.2 : 0.08); m.wind = air;
  if (!wetNow && !w.snow && w.wind < 0.7) { if (!dark && D.tod !== 'dusk') m.birds = cold ? 0.45 : 0.9; else if (!cold) m.night = dark ? 0.8 : 0.5; }
  if (at === 'pond') m.stream = 0.7; else if (at === 'yard') m.stream = 0.22;
  if (at === 'room' && (cold || dark)) m.fire = 0.85;
  return m;
}
const clip = k => clips[k] || (clips[k] = fetch(`sound/${k}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).catch(() => { delete clips[k]; return null; }));
function fadeOut(k) { const q = on[k]; delete on[k]; if (!q || !q.s) return; q.g.gain.setTargetAtTime(0, ac.currentTime, 0.7); q.s.stop(ac.currentTime + 4); q.s.onended = () => q.g.disconnect(); }
function blend(want) {
  for (const k of Object.keys(on)) if (!want[k]) fadeOut(k);
  for (const k in want) {
    if (on[k]) { on[k].v = want[k]; if (on[k].s) on[k].g.gain.setTargetAtTime(want[k], ac.currentTime, 1); continue; }
    const q = on[k] = {v: want[k]};
    clip(k).then(b => {
      if (on[k] !== q) return; if (!b) { delete on[k]; mixed = ''; if (Date.now() - deaf > 6e4) { deaf = Date.now(); toast('소리를 받지 못했어요. 인터넷 연결을 확인해 주세요'); } return; }
      q.s = ac.createBufferSource(); q.g = ac.createGain(); q.s.buffer = b; q.s.loop = true; q.s.loopStart = 0.15; q.s.loopEnd = 0.15 + LOOP[k]; q.g.gain.value = 0; q.s.connect(q.g); q.g.connect(k === 'fire' ? out : near2);
      q.s.start(0, 0.15 + Math.random() * LOOP[k] * 0.9); q.g.gain.setTargetAtTime(q.v, ac.currentTime, 0.9);
    });
  }
  // 오래 안 쓰는 소리는 내려놓는다
  const idleK = Object.keys(clips).filter(k => !on[k]); while (idleK.length > 2) delete clips[idleK.shift()];
}
// 자연 그대로일 때는 장소와 날씨가 바뀔 때마다 다시 섞는다
function tune() {
  if (!ac || ui.sound === 'off' || !SOUNDS[ui.sound]) return; const auto = ui.sound === 'auto', want = auto ? wild() : MIX[ui.sound], at = W ? W.place : D.theme, key = ui.sound + JSON.stringify(want) + (auto ? at : ''); if (key === mixed) return; mixed = key;
  near2.frequency.setTargetAtTime(!auto ? 20000 : at === 'room' ? 1300 : at === 'house' ? 5200 : 20000, ac.currentTime, 0.5); blend(want);
}
function playSound() {
  rainOn = ui.sound === 'rain' || ui.sound === 'storm'; wet(); mixed = '';
  if (ui.sound === 'off' || !SOUNDS[ui.sound]) { if (out) { out.gain.setTargetAtTime(0, ac.currentTime, 0.4); blend({}); } return; }
  audio(); ac.resume(); loud(); tune();
}
let hiss = null;
function noise() {
  if (!hiss) { const n = ac.sampleRate * 5; hiss = ac.createBuffer(1, n, ac.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * 0.3; }
  const s = ac.createBufferSource(); s.buffer = hiss; return s;
}
function tone(f0, f1, t, dur, vol) {
  const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
if (window.MANUAL) window.SND = {on, LOOP, sunTimes, clockOf, low: () => near2.frequency.value};
// 음악: 길어서 통째로 풀지 않고 흘려 듣는다
const TUNES = [['satie', '짐노페디 1번', '사티'], ['debussy', '달빛', '드뷔시'], ['bach', '전주곡 C장조', '바흐'], ['traumerei', '트로이메라이', '슈만'], ['liszt', '위안 3번', '리스트'], ['satie2', '짐노페디 2번', '사티'], ['rain', '빗방울 전주곡', '쇼팽'], ['arabesque', '아라베스크 1번', '드뷔시'], ['brahms', '왈츠 15번', '브람스'], ['intermezzo', '간주곡 작품 118-2', '브람스'], ['elise', '엘리제를 위하여', '베토벤'], ['mozart', '소나타 11번 주제', '모차르트'], ['waltz', '왈츠 작품 69-2', '쇼팽']];
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, ICON = {play: svg('<path d="M8 5.500v13l10.500-6.500Z"/>'), stop: svg('<path d="M9 6v12M15 6v12"/>')};
let song = null, songOn = false, songLive = false, cur = null, songNode = null, songGain = null, tracks = [], fixed = false, blobUrl = '', blobOf = '', seeking = false;
// 내가 올린 노래는 이 기기의 브라우저(IndexedDB)에 둔다. 손님에게 들려주기로 고른 노래만 내 정원 서버로 보낸다
const songDb = (mode, job) => new Promise((ok, no) => { const q = indexedDB.open('ns_garden_songs', 1); q.onupgradeneeded = () => q.result.createObjectStore('songs', {keyPath: 'id'}); q.onerror = () => no(q.error); q.onsuccess = () => { const db = q.result, t = db.transaction('songs', mode), x = job(t.objectStore('songs')); t.oncomplete = () => { db.close(); ok(x && x.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }; });
const PIANO = TUNES.map(([k, t, by]) => ({k, t, by})), byName = new Intl.Collator('ko', {numeric: true});
let far = [], farOk = false; const isOut1 = id => far.some(q => q.id === id);
// 이 기기에 없는 노래는 서버에서 받아 듣는다
const ownList = () => { const here = guest ? [] : tracks, L = [...here, ...far.filter(q => !here.some(x => x.id === q.id))]; L.sort((a, b) => ui.msort ? byName.compare(a.name, b.name) : b.at - a.at); return L.map(q => ({k: 'my-' + q.id, t: q.name, by: guest ? '주인의 노래' : '내 노래', own: q})); }, listOf = q => q && q.own ? ownList() : PIANO;
const mm = t => Number.isFinite(t) && t >= 0 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : '0:00';
const firstSong = () => cur || [...ownList(), ...PIANO].find(q => q.k === ui.song) || ownList()[0] || PIANO[0];
function makeSong() {
  song = new Audio(); song.preload = 'none'; song.volume = 0.3; fixed = Math.abs(song.volume - 0.3) > 0.01;
  song.onended = () => step(1); song.onerror = () => { if (!songOn || !song.getAttribute('src')) return; loaded = ''; stopSong(); toast(cur.own ? '이 노래를 재생하지 못했어요' : '음악을 받지 못했어요. 인터넷 연결을 확인해 주세요'); };
  song.onpause = () => { if (songOn && !song.ended) { songOn = false; loud(); musicBar(); } }; song.onplay = () => { if (song.paused || !loaded) return; songOn = true; loud(); musicBar(); }; song.ondurationchange = seekBar; song.ontimeupdate = () => { seekBar(); ahead(); };
  const ms = navigator.mediaSession; if (ms) for (const [k, f] of Object.entries({play: () => playSong(firstSong()), pause: stopSong, previoustrack: () => step(-1), nexttrack: () => step(1), seekto: e => { song.currentTime = e.seekTime; }})) try { ms.setActionHandler(k, f); } catch (e) {}
}
// 아이폰은 음악 크기를 직접 못 바꾸게 막아 두어, 크기를 조절했을 때만 소리 장치를 거친다
function wireSong() { audio(); ac.resume(); if (songNode) return; songNode = ac.createMediaElementSource(song); songGain = ac.createGain(); songNode.connect(songGain); songGain.connect(ac.destination); }
// 아이폰은 누른 순간에만 소리를 허락하므로, 노래를 받는 동안 소리 없는 파일을 틀어 둔다
let hushUrl = '', loaded = '', waiting = 0, farN = 0; const past = [];
function silence() { if (!hushUrl) { const b = new Uint8Array(4044).fill(128), v = new DataView(b.buffer), w = (o, t) => [...t].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }); w(0, 'RIFF'); v.setUint32(4, 4036, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, 4000, true); hushUrl = URL.createObjectURL(new Blob([b], {type: 'audio/wav'})); } return hushUrl; }
// 서버에는 뒤섞은 조각만 둔다. 조각을 그대로 저장해서는 재생되지 않는다
const PIECE = 1048576;
function blend1(buf, id, i) { let h = 2166136261; for (const c of `${id}:${i}:woohoero`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ||= 1; const n = buf.byteLength, a = new Uint32Array(buf, 0, n >> 2), b = new Uint8Array(buf); for (let k = 0; k < a.length; k++) { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; a[k] ^= h; } for (let k = a.length * 4; k < n; k++) b[k] ^= h >>> ((k & 3) * 8); return buf; }
const kept = new Map();
function farBlob(q) {
  if (kept.has(q.id)) return kept.get(q.id); const x = desk(), job = (async () => { const L = []; for (let i = 0; i < q.n; i++) { const r = await fetch(`https://${x.url}/song/${x.room}/${q.id}/${i}`, {credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout ? AbortSignal.timeout(45000) : undefined}); if (!r.ok) throw new Error(r.status); L.push(blend1(await r.arrayBuffer(), q.id, i)); } return new Blob(L, {type: q.type}); })();
  kept.set(q.id, job); job.catch(() => kept.delete(q.id)); while (kept.size > 3) kept.delete(kept.keys().next().value); return job;
}
// 끝나 갈 때 다음 노래를 미리 받아 끊기지 않게 한다
function ahead() { if (ui.mix || waiting || !cur?.own || !(song.duration - song.currentTime < 20)) return; const L = ownList(), q = L[(L.findIndex(x => x.k === cur.k) + 1) % L.length]; if (q && !q.own.blob && q.k !== cur.k) farBlob(q.own).catch(() => {}); }
const freeBlob = () => { if (blobUrl) URL.revokeObjectURL(blobUrl); blobUrl = ''; };
const resume = () => song.play().catch(() => { if (songOn && song.paused) { songOn = false; loud(); musicBar(); } });
function playSong(q, back) {
  if (!song) makeSong(); if (cur && cur.k !== q.k && !back) { past.push(cur.k); if (past.length > 50) past.shift(); } cur = q; songOn = songLive = true;
  if (loaded !== q.k) {
    const n = ++farN; waiting = 0; loaded = q.k; freeBlob(); song.loop = false;
    if (!q.own) song.src = `music/${q.k}.mp3`; else if (q.own.blob) song.src = blobUrl = URL.createObjectURL(q.own.blob);
    else { waiting = 1; song.loop = true; song.src = silence(); farBlob(q.own).then(b => { if (n !== farN) return; waiting = 0; song.loop = false; song.src = blobUrl = URL.createObjectURL(b); if (songOn) resume(); musicBar(); }, () => { if (n !== farN) return; waiting = 0; loaded = ''; stopSong(); toast('노래를 받지 못했어요. 인터넷 연결을 확인해 주세요'); }); }
  }
  if (ui.song !== q.k) { ui.song = q.k; if (!q.own) ui.piano = q.k; saveUi(); } if (songNode) ac.resume(); loudSong(); loud(); musicBar(); if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({title: q.own ? q.t : T(q.t), artist: T(q.by)});
  resume();
}
// 이전 곡은 3초가 지났으면 처음으로 되감는다
function step(d) {
  const L = listOf(cur); if (d < 0 && song && !waiting && song.currentTime > 3) { song.currentTime = 0; playSong(cur); return; } let q = null, back = false;
  if (ui.mix && d < 0) { while (!q && past.length) { const k = past.pop(); q = L.find(x => x.k === k); } back = !!q; } if (!q && ui.mix && L.length > 1) { const M = L.filter(x => x.k !== cur?.k), old = past.slice(-Math.floor(L.length / 2)), N = M.filter(x => !old.includes(x.k)); q = (N.length ? N : M)[Math.floor(Math.random() * (N.length || M.length))]; }
  if (!q) q = L.length ? L[(Math.max(L.findIndex(x => x.k === cur?.k), 0) + d + L.length) % L.length] : PIANO[0]; if (song && !waiting && q.k === cur?.k) song.currentTime = 0; playSong(q, back);
}
function stopSong() { songOn = false; if (song) song.pause(); loud(); musicBar(); }
const loudSong = () => { if (!song) return; const v = Math.pow((ui.mvol ?? 70) / 100, 1.5); if (fixed && ui.mvol !== undefined) { wireSong(); songGain.gain.setTargetAtTime(v, ac.currentTime, 0.05); } else song.volume = v; };
function seekBar() { const len = song && !waiting && loaded && Number.isFinite(song.duration) ? song.duration : cur?.own?.len || 0, t = song && !waiting && loaded ? song.currentTime : 0; if (!seeking) { $('p-seek').max = Math.max(1, Math.round(len)); $('p-seek').value = t; $('p-at').textContent = mm(t); } $('p-len').textContent = mm(len); $('p-seek').disabled = !len || !!waiting; $('p-seek').setAttribute('aria-valuetext', `${mm(t)} / ${mm(len)}`); $('m-line').style.transform = `scaleX(${len ? Math.min(1, t / len) : 0})`; }
const nameIn = (el, q) => { el.toggleAttribute('data-raw', !!q.own); const s = q.own ? q.t : T(q.t); if (el.textContent !== s) el.textContent = s; };
function musicBar() {
  const bar = $('music'), home = W ? $('w-acts') : document.querySelector('footer'), q = firstSong(); if (bar.parentElement !== home) home.insertBefore(bar, W ? $('fun') : home.firstChild);
  const show = songLive || !!W && W.resting; bar.hidden = !show; bar.classList.toggle('idle', !songLive); document.body.classList.toggle('tuned', show && !W); document.body.classList.toggle('playing', songOn && !waiting); document.body.classList.toggle('wait', !!waiting);
  for (const id of ['m-play', 'p-play']) { $(id).innerHTML = songOn ? ICON.stop : ICON.play; $(id).setAttribute('aria-label', T(songOn ? '일시정지' : '재생')); } nameIn($('m-name'), songLive ? q : {t: '음악 듣기'}); $('m-open').setAttribute('aria-label', T('음악 화면 열기'));
  if ($('music-box').open) musicBox();
}
// 노래 목록: 모음 고르기, 찾기, 순서, 정리하기
let tab = '', tidy = false, sending = false, dropT = 0; const picked = new Set(), HEARS = svg('<path d="M4 20c.500-4 3-6 6.500-6s6 2 6.500 6M10.500 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7M17 5.500a5 5 0 0 1 0 6M19.800 3a8.500 8.500 0 0 1 0 11"/>'), TICK = svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>');
function musicBox() {
  const q = firstSong(), own = ownList(), hasOwn = !guest || own.length > 0; nameIn($('p-name'), q); $('p-by').textContent = T(waiting ? '노래를 불러오고 있어요' : q.by); $('p-off').hidden = !songLive; $('p-vol').value = ui.mvol ?? 70; seekBar();
  if (!tab && own.length) tab = songLive && !q.own ? 'piano' : 'own'; const mineTab = hasOwn && (tab || (songLive ? 'piano' : 'own')) === 'own'; if (!mineTab || !own.length) tidy = false; for (const id of picked) if (!own.some(x => x.own.id === id)) picked.delete(id);
  $('p-tabs').hidden = !hasOwn; $('p-tabs').style.display = hasOwn ? '' : 'none'; for (const b of $('p-tabs').children) { const on = (b.dataset.tab === 'own') === mineTab, t = b.dataset.tab === 'own' ? `${guest ? '주인의 노래' : '내 노래'} ${own.length}` : `피아노 ${PIANO.length}`; b.setAttribute('aria-pressed', on); if (b.was !== t) b.textContent = b.was = t; }
  const all = mineTab ? own : PIANO, word = $('p-find').value.trim().toLowerCase(), find = all.length > 7, L = find && word ? all.filter(x => `${x.t} ${x.own ? '' : T(x.t) + ' ' + T(x.by)}`.toLowerCase().includes(word)) : all;
  $('p-find').hidden = !find; $('p-sort').hidden = !mineTab || all.length < 3; put('p-sort', ui.msort ? '이름순' : '최근순'); $('p-mix').hidden = all.length < 3; $('p-mix').setAttribute('aria-pressed', !!ui.mix); $('p-tools').hidden = $('p-find').hidden && $('p-sort').hidden && $('p-mix').hidden;
  const html = L.map(x => { const o = x.own, name = `<span${o ? ' data-raw' : ''}>${esc(x.t)}</span>`, out1 = o && !guest && isOut1(o.id) ? `<i class="out" role="img" aria-label="손님도 들을 수 있어요">${HEARS}</i>` : '', end = `${out1}<small>${o ? mm(o.len) : x.by}</small>`; return tidy ? `<li><button class="pick" data-pick="${esc(o.id)}" aria-pressed="${picked.has(o.id)}"><i class="box">${TICK}</i>${name}${end}</button></li>` : `<li><button class="pick" data-k="${esc(x.k)}"${songLive && x.k === cur?.k ? ' aria-current="true"' : ''}><i class="eq" aria-hidden="true"><b></b><b></b><b></b></i>${name}${end}</button></li>`; }).join('');
  if ($('p-list').was !== html) { const f = document.activeElement?.closest?.('#p-list [data-k],#p-list [data-pick]'), k = f && (f.dataset.k ? `[data-k="${CSS.escape(f.dataset.k)}"]` : `[data-pick="${CSS.escape(f.dataset.pick)}"]`); $('p-list').innerHTML = $('p-list').was = html; if (k) $('p-list').querySelector(k)?.focus({preventScroll: true}); }
  $('p-none').hidden = L.length > 0; put('p-none', all.length ? '찾는 노래가 없어요.' : '내가 만든 노래 파일(MP3, M4A, WAV)을 올리면 여기에 모여요.');
  $('p-own').hidden = !!guest || !mineTab; $('p-note').hidden = !!guest || !mineTab || !!mine; $('p-edit').hidden = !own.length; put('p-edit', tidy ? '정리 끝내기' : '정리하기'); $('p-do').hidden = !tidy; $('music-box').classList.toggle('tidy', tidy); if (!tidy) return;
  const P = own.filter(x => picked.has(x.own.id)), one = P.length === 1 ? P[0].own : null; $('p-new').hidden = !one; $('p-new').style.display = one ? '' : 'none'; if (one && $('p-title').of !== one.id) { $('p-title').of = one.id; $('p-title').value = one.name; } if (!one) $('p-title').of = '';
  $('p-share').disabled = sending || !P.some(x => x.own.blob && !isOut1(x.own.id)); $('p-hide').disabled = sending || !P.some(x => isOut1(x.own.id)); $('p-drop').disabled = sending || !P.length; $('p-share').parentElement.style.display = mine ? 'none' : ''; const sure = Date.now() - dropT < 4000 && P.length > 0; $('p-drop').classList.toggle('sure', sure); put('p-drop', sure ? '한 번 더 누르면 지워요' : P.length ? `${P.length}곡 지우기` : '지우기');
}
// 정원 서버의 노래 목록
async function readFar() { const x = desk(); farOk = false; if (!x) { far = []; return; } try { const d = await ask('songs'); if (x.room !== desk()?.room) return; far = (d.list || []).filter(q => q && typeof q.id === 'string' && /^[a-z0-9]{6,24}$/.test(q.id)).map(q => ({id: q.id, name: String(q.name || '').slice(0, 80) || '노래', len: +q.len || 0, n: Math.min(24, q.n | 0), type: /^audio\/[\w.+-]{1,30}$/.test(q.type) ? q.type : 'audio/mpeg', at: +q.at || 0})); farOk = true; } catch (e) {} musicBar(); }
async function songPost(head, body) { const r = await fetch(`https://${live.url}/song/${live.room}`, {method: 'POST', body: new Blob([JSON.stringify({key: live.key, ...head}) + '\n', ...(body ? [body] : [])]), credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout ? AbortSignal.timeout(60000) : undefined}); if (!r.ok) throw new Error(r.status); const d = await r.json(); if (d.no) throw new Error(d.no); return d; }
$('p-tabs').onclick = e => { const t = e.target.dataset?.tab; if (!t) return; tab = t; tidy = false; $('p-find').value = ''; musicBox(); };
$('p-find').oninput = () => musicBox(); $('p-sort').onclick = () => { ui.msort = ui.msort ? 0 : 1; saveUi(); musicBox(); }; $('p-mix').onclick = () => { ui.mix = ui.mix ? 0 : 1; saveUi(); musicBox(); };
$('p-edit').onclick = () => { tidy = !tidy; picked.clear(); put('p-say', ''); musicBox(); if (tidy && !mine) readFar(); };
$('p-title').onchange = async () => { const id = $('p-title').of, name = $('p-title').value.replace(/\s+/g, ' ').trim().slice(0, 80), q = tracks.find(x => x.id === id), f = far.find(x => x.id === id); if (!id || !name) { $('p-title').of = ''; musicBox(); return; } try { if (q) { await songDb('readwrite', o => o.put({...q, name})); q.name = name; } if (f) { await songPost({do: 'name', id, name}); f.name = name; } if (cur?.own?.id === id) cur.t = name; toast('제목을 바꿨어요'); } catch (e) { toast('제목을 바꾸지 못했어요'); } musicBar(); };
$('p-share').onclick = async () => {
  if (!live) { put('p-say', '먼저 초대하기 화면에서 정원 서버를 연결해 주세요.'); return; } sending = true; musicBox(); let n = 0, why = ''; put('p-say', '정원 서버를 확인하고 있어요');
  try { const r = await fetch(`https://${live.url}/`, {credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout ? AbortSignal.timeout(9000) : undefined}), j = await r.json(); if (!(j.v >= 4)) why = '정원 서버를 새 버전으로 바꾸면 손님에게 들려줄 수 있어요.'; } catch (e) { why = '정원 서버에 닿지 않아요. 잠시 뒤 다시 눌러 주세요.'; }
  const L = why ? [] : tracks.filter(q => picked.has(q.id) && !isOut1(q.id)); let i = 0;
  for (const q of L) {
    i++; const N = Math.ceil(q.blob.size / PIECE); if (N > 24) { why = '24MB가 넘는 노래는 MP3로 줄여서 올려 주세요.'; continue; }
    try { for (let k = 0; k < N; k++) { put('p-say', `${L.length}곡 중 ${i}번째 노래를 보내고 있어요 ${Math.round(k / N * 100)}%`); await songPost({do: 'part', id: q.id, i: k}, blend1(await q.blob.slice(k * PIECE, (k + 1) * PIECE).arrayBuffer(), q.id, k)); } await songPost({do: 'done', id: q.id, n: N, name: q.name, len: q.len, type: q.blob.type}); n++; }
    catch (e) { why = e.message === 'full' || e.message === 'many' ? '정원 서버에 노래를 더 둘 자리가 없어요.' : '보내다가 끊겼어요. 잠시 뒤 다시 눌러 주세요.'; break; }
  }
  sending = false; await readFar(); put('p-say', why); if (n) { picked.clear(); toast(`이제 손님도 ${n}곡을 들을 수 있어요`); } musicBox();
};
async function pull(ids) { for (const id of ids) await songPost({do: 'del', id}); far = far.filter(q => !ids.includes(q.id)); }
$('p-hide').onclick = async () => { sending = true; musicBox(); try { await pull([...picked].filter(isOut1)); picked.clear(); toast('이제 손님에게는 들리지 않아요'); } catch (e) { toast('정원 서버에 닿지 않아요. 잠시 뒤 다시 눌러 주세요.'); } sending = false; musicBox(); };
$('p-drop').onclick = async () => { if (Date.now() - dropT > 4000) { dropT = Date.now(); musicBox(); setTimeout(() => { if ($('music-box').open) musicBox(); }, 4100); return; } dropT = 0; sending = true; const ids = [...picked]; try { const out1 = ids.filter(isOut1); if (out1.length) await pull(out1); for (const id of ids) await dropSong(id); picked.clear(); } catch (e) { toast('정원 서버에 닿지 않아요. 잠시 뒤 다시 눌러 주세요.'); } sending = false; musicBox(); };
// 피아노에 앉으면 피아노 곡이 나오고, 일어나면 멈춘다
let atPiano = false; const pianoSong = () => firstSong().own ? PIANO.find(q => q.k === ui.piano) || PIANO[0] : firstSong();
// 아이폰은 누른 순간에만 소리를 허락하므로, 걸어가는 동안을 위해 미리 열어 둔다
function warmPiano() { if (songOn) return; if (!song) makeSong(); if (!song.getAttribute('src')) song.src = silence(); song.play().catch(() => {}); song.pause(); }
D.playing = () => songOn && !!cur && !cur.own;
D.onPiano = on => { if (on) { atPiano = !D.playing(); if (atPiano) playSong(pianoSong()); } else if (atPiano) { atPiano = false; if (D.playing()) stopSong(); } musicBar(); };
const openMusic = () => { tab = ''; tidy = false; picked.clear(); $('p-find').value = ''; put('p-say', ''); if (!mine) readFar(); document.querySelectorAll('dialog[open]').forEach(d => d.close()); $('music-box').showModal(); musicBox(); };
for (const id of ['m-play', 'p-play']) $(id).onclick = () => songOn ? stopSong() : playSong(firstSong());
$('m-prev').onclick = $('p-prev').onclick = () => step(-1); $('m-next').onclick = $('p-next').onclick = () => step(1); $('m-open').onclick = $('s-music').onclick = openMusic;
$('p-off').onclick = () => { stopSong(); songLive = false; musicBar(); };
$('p-seek').oninput = e => { seeking = true; $('p-at').textContent = mm(+e.target.value); }; $('p-seek').onchange = e => { seeking = false; if (!song || !loaded) playSong(firstSong()); if (!waiting) song.currentTime = +e.target.value; seekBar(); };
$('p-vol').oninput = e => { ui.mvol = +e.target.value; loudSong(); }; $('p-vol').onchange = saveUi;
$('p-list').onclick = e => {
  const id = e.target.closest('[data-pick]')?.dataset.pick, k = e.target.closest('[data-k]')?.dataset.k; if (id) { dropT = 0; picked.has(id) ? picked.delete(id) : picked.add(id); musicBox(); return; }
  if (k) { const q = [...ownList(), ...PIANO].find(x => x.k === k); if (songOn && cur?.k === k) stopSong(); else playSong(q); }
};
async function dropSong(id) {
  if (tracks.some(q => q.id === id)) { try { await songDb('readwrite', o => o.delete(id)); } catch (e) { toast('노래를 지우지 못했어요'); return; } tracks = tracks.filter(q => q.id !== id); }
  if (cur?.own?.id === id) { stopSong(); farN++; waiting = 0; loaded = ''; song.removeAttribute('src'); song.load(); freeBlob(); cur = null; songLive = false; } musicBar();
}
const songLen = f => new Promise((ok, no) => { const a = new Audio(), u = URL.createObjectURL(f), end = (g, v) => { clearTimeout(t); a.onloadedmetadata = a.onerror = null; a.removeAttribute('src'); URL.revokeObjectURL(u); g(v); }, t = setTimeout(() => end(ok, 0), 12000); a.preload = 'metadata'; a.onloadedmetadata = () => end(ok, Number.isFinite(a.duration) ? a.duration : 0); a.onerror = () => end(no); a.src = u; a.load(); });
$('p-add').onclick = () => $('p-file').click();
$('p-file').onchange = async e => {
  const files = [...e.target.files]; e.target.value = ''; if (!files.length) return; let n = 0, why = ''; $('p-add').disabled = true; put('p-say', '노래를 담는 중이에요');
  for (const f of files) {
    if (tracks.length >= 100) { why = '노래는 100곡까지 담을 수 있어요'; break; } if (f.size > 1e8) { why = '100MB가 넘는 파일은 담을 수 없어요'; continue; }
    let len; try { len = await songLen(f); } catch (x) { why = '재생할 수 없는 파일이 있어요. MP3나 M4A 파일로 올려 주세요'; continue; }
    const q = {id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: f.name.replace(/\.[a-z0-9]{2,4}$/i, '').replace(/_/g, ' ').trim().slice(0, 80) || '노래', blob: f, len, at: Date.now() + n};
    try { await songDb('readwrite', o => o.put(q)); tracks.push(q); n++; } catch (x) { why = x && x.name === 'QuotaExceededError' ? '기기에 남은 공간이 모자라요' : '이 브라우저에서는 노래를 저장할 수 없어요'; break; }
  }
  $('p-add').disabled = false; put('p-say', ''); if (n) tab = 'own'; if (n) navigator.storage?.persist?.().catch(() => {}); musicBox(); toast(why || `${n}곡을 담았어요`); if (n && !songOn) { const id = tracks[tracks.length - n].id; playSong(ownList().find(q => q.own.id === id)); }
};
songDb('readonly', o => o.getAll()).then(L => { tracks = L.sort((a, b) => a.at - b.at); musicBar(); }).catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden && songOn && songNode) ac.resume(); });
const heard = () => ac && ui.sound !== 'off';
const loud = () => { if (out) out.gain.setTargetAtTime(ui.sound === 'off' ? 0 : Math.pow(ui.vol / 100, 1.6) * (songOn ? 0.4 : 0.9), ac.currentTime, 0.25); };
function pourSound() {
  if (!heard()) return; const s = noise(), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime; f.type = 'bandpass'; f.frequency.value = 2100; f.Q.value = 0.8; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(0.5, t + 1.1, 0.15); g.gain.setTargetAtTime(0, t + 3.1, 0.18); s.connect(f); f.connect(g); g.connect(out); s.start(); s.stop(t + 4.5);
}
function moodBox() {
  musicBar();
  $('sounds').innerHTML = Object.entries(SOUNDS).map(([k, t]) => `<button data-s="${k}" aria-pressed="${ui.sound === k}">${t}</button>`).join('');
  $('tods').innerHTML = Object.entries({auto: '자동', ...TODS}).map(([k, t]) => `<button data-l="${k}" aria-pressed="${ui.tod === k}">${t}</button>`).join('');
  $('wxs').innerHTML = Object.entries(WX).map(([k, t]) => `<button data-w="${k}" aria-pressed="${ui.wx === k}">${t}</button>`).join(''); $('wx-now').textContent = ui.wx !== 'auto' ? '' : D.sky ? D.sky + '. ' : '지금 날씨를 받지 못해 맑은 날로 보여요. ';
  $('sound-say').hidden = ui.sound !== 'auto'; $('aurs').innerHTML = Object.entries({auto: '가끔', on: '밤마다'}).map(([k, t]) => `<button data-a="${k}" aria-pressed="${(ui.aur || 'auto') === k}">${t}</button>`).join(''); if (window.SKYLORE) { const q = SKYLORE.at(Date.now()), r = SKYLORE.shower(Date.now()); put('moon-say', `지금 달은 ${SKYLORE.phase(q)}이에요. ${q.moonH > 0 ? '하늘에 떠 있어요.' : '지평선 아래에 있어요.'}${r ? ' 요즘은 유성우 철이라 별똥별이 자주 떨어져요.' : ''}`); } $('sun-say').textContent = (([a, b]) => `오늘 서울은 ${clockOf(a)}에 해가 뜨고 ${clockOf(b - 12).replace(/^/, '오후 ')}에 져요. 자동은 이 시각에 맞춰 아침, 낮, 저녁, 밤으로 바뀝니다.`)(sunTimes()); $('vol').value = ui.vol; $('vol-row').hidden = ui.sound === 'off';
}
const refocus = (box, sel) => { moodBox(); box.querySelector(sel)?.focus({preventScroll: true}); };
$('sounds').onclick = e => { const s = e.target.dataset.s; if (!s) return; ui.sound = s; saveUi(); playSound(); refocus($('sounds'), `[data-s="${s}"]`); };
$('tods').onclick = e => { const l = e.target.dataset.l; if (!l) return; ui.tod = l; saveUi(); light(); refocus($('tods'), `[data-l="${l}"]`); };
$('aurs').onclick = e => { const a = e.target.dataset.a; if (!a) return; ui.aur = a; D.aurora = a === 'on'; saveUi(); D.wake(); if (D.aurora) toast(D.tod !== 'night' ? '밤이 되면 오로라가 떠요. 빛에서 밤을 고르면 바로 볼 수 있어요' : D.wx.cloud > 0.6 || D.rain ? '지금은 구름이 많아요. 맑은 밤에 오로라가 떠요' : '하늘에 오로라가 번지고 있어요'); refocus($('aurs'), `[data-a="${a}"]`); };
// 오로라가 뜬 밤에는 한 번 알려 준다
let told = 0; const skyNews = () => { if (D.aurora || !D.ready || Date.now() - told < 12 * 36e5 || !(D.heaven?.aurora > 0.25)) return; told = Date.now(); toast('하늘에 오로라가 떴어요'); };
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
  if (on) { $('toast').className = ''; if (D.home) D.home(); breathAt = performance.now() + 2500; breathe(); } else { idle(); $('calm').focus({preventScroll: true}); }
}
$('calm').onclick = () => { calm(true); $('stop').focus({preventScroll: true}); }; $('stop').onclick = () => calm(false);
$('mins').onclick = e => { const m = +e.target.dataset.m; if (m) { mins = m; calm(true); } };

/* ── 가만히 두면 글자와 버튼이 물러나고 식물만 남는다 ── */
let idleT = 0;
function idle() {
  body.classList.remove('rest'); clearTimeout(idleT);
  idleT = setTimeout(() => { if (!document.querySelector('dialog[open]') && !body.classList.contains('breathing') && !document.querySelector('.hud :focus-visible')) body.classList.add('rest'); }, 60000);
}
for (const t of ['pointerdown', 'pointermove', 'keydown', 'wheel']) addEventListener(t, idle, {passive: true, capture: true});

/* ── 걸어서 둘러보기 ── */
let W = null, opening = false, script1 = null, nowAct = null;
const KIT = {straw: '밀짚모자', knit: '털모자', beret: '베레모', crown: '화관', none: '모자 없이'};
async function stroll(on) {
  if (!on) {
    if (!W) return; const to = W.place; dissolve(); pad.clear(); W = null; endCall(); D.live?.walked(); body.classList.remove('walk', 'indoor'); D.onPiano(false); $('pad').hidden = $('walkhud').hidden = true; for (const id of ['theme', 'head', 'dock', 'acts']) $(id).inert = false; D.walkStop(); if (to !== 'yard') go(to); else { texts(); if (D.home) D.home(); } $('walk').focus({preventScroll: true}); return;
  }
  if (W || opening || D.busy || moving || waitFor3d()) return; if (D.flat) { toast('이 기기에서는 걸어 다닐 수 없어요.'); return; }
  opening = true; observe(false); calm(false); const to = isOut() ? 'yard' : D.theme; if (!window.MANUAL) trip('걸을 준비를 하고 있어요');
  try { await (script1 = script1 || script('walk.js')); await new Promise(ok => setTimeout(ok, window.MANUAL ? 0 : 240)); if (window.MANUAL) dissolve(); if (D.theme !== 'yard') go('yard'); pick(-1); W = D.walkStart(to, {me: ui.me, first: !!ui.first, host: guest ? guest.me : null, at: D.live?.people ? [-0.75 + Math.random() * 0.9 - 0.45, -2.05] : null}); D.live?.walked(); }
  catch (e) { script1 = null; console.warn('[정원] 걷기를 열지 못했습니다:', e); trip(''); toast('걷기를 열지 못했어요. 잠시 뒤 다시 눌러 주세요.'); opening = false; W = null; D.walkStop(); return; }
  requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => trip(''), 240)));
  opening = false; body.classList.add('walk'); body.classList.remove('look', 'close'); $('pad').hidden = $('walkhud').hidden = false; for (const id of ['theme', 'head', 'dock', 'acts']) $(id).inert = true; cams(); idle();
  toast(matchMedia('(pointer: fine)').matches ? 'W A S D로 걷고, 끌어서 둘러보세요. 바닥이나 문을 누르면 그리로 가요' : '왼쪽 아래를 밀어 걷고, 화면을 밀어 둘러보세요. 바닥이나 문을 누르면 그리로 가요');
}
function cams() { $('cams').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', (b.dataset.c === '1') === W.first)); }
$('cams').onclick = e => { const c = e.target.dataset.c; if (!c || !W) return; W.view(c === '1'); ui.first = c === '1' ? 1 : 0; saveUi(); cams(); };
function near1(id) {
  if (id === 'host') return [guest?.title || '정원 주인', '반가워요. 천천히 둘러보세요'];
  const p = plants.find(x => x.id === id); if (!p) return null; if (placeOf(p) === 'pet') return [p.name, petSay(p)]; if (placeOf(p) !== 'yard') return [p.name, sayPot(p)];
  const f = fruitOf(p, Date.now()); return [p.name, moist(p, Date.now()) <= 0.12 ? sayPot(p) : f.ripe >= 1 ? josa(TREES[p.kind][2], '이', '가') + ' 다 익었어요' : f.n ? (f.ripe < 0.25 ? '꽃이 피었어요' : josa(TREES[p.kind][2], '이', '가') + ' 익어 가요') : SHOW[p.kind] && growOf(p, Date.now()) > 0.4 ? SHOW[p.kind] : '잘 자라고 있어요'];
}
D.onWalk = (a, id, place) => {
  nowAct = a; body.classList.toggle('indoor', place !== 'yard'); $('act').hidden = !a; if (a) put('act', a.t); const q = id && near1(id), base = place === 'yard' ? gardenName() : guest ? `${gardenName()} ${place === 'room' ? '방' : '식물원'}` : PLACES[place];
  picks(); musicBar(); if (ui.sound === 'auto') tune(); put('w-name', a?.say ? '마시멜로' : q ? q[0] : base); put('w-say', a?.say ? a.say : q ? q[1] : D.sky || skySay());
};
// 지금 고를 수 있는 것: 부른 반려동물과 어떻게 놀지, 앉아서 무엇을 마실지
let callT = 0;
function picks() {
  const L = !W ? [] : callT ? [['with', '같이 놀기'], ['free', '따로 놀기']] : nowAct?.more || [], el = $('picks'), key = L.map(q => q[0]).join(); $('call').hidden = !W || !!guest || !inside('pet').length; if (el.dataset.of === key) return; el.dataset.of = key; el.hidden = !L.length;
  el.replaceChildren(...L.map(([k, t]) => { const b = document.createElement('button'); b.className = 'glass'; b.dataset.k = k; b.textContent = t; return b; }));
}
$('picks').onclick = async e => {
  const k = e.target.closest('button')?.dataset.k; if (!k || !W) return; if (k !== 'with' && k !== 'free') { W.act(k); return; }
  endCall(); const L = inside('pet'); for (const p of L) p.with = k === 'with' ? 1 : 0; save(); await herd(); D.herd?.answer(); toast(k === 'with' ? '이제 곁에서 함께 다녀요' : '근처에서 놀다가 마음껏 돌아다닐 거예요');
};
const endCall = () => { clearTimeout(callT); callT = 0; picks(); };
$('call').onclick = async () => { if (!D.herd) await herd(); const n = D.herd?.call(16) || 0, L = inside('pet'); if (!n) return; clearTimeout(callT); callT = setTimeout(endCall, 16000); picks(); toast(L.length === 1 ? josa(L[0].name, '이', '가') + ' 달려오고 있어요' : '모두 달려오고 있어요'); };
function doAct() {
  if (!W || !nowAct) return; const a = nowAct;
  if (a.k === 'go') { pad.clear(); D.enterWalk(a.to); return; }
  if (a.k === 'home') { D.onHome(); return; }
  if (a.k === 'pet') { D.onPet(a.id); return; }
  W.act(); if (a.k === 'feed') feed(a.x, a.z);
}
// 문으로 걸어 들어가면 손잡이를 놓지 않아도 이어서 걷는다
D.onDoor = to => D.enterWalk(to);
// 공간을 짓는 동안 화면이 멈추므로, 어디로 가는지 먼저 보여 준 다음에 옮겨 간다. 점은 멈춘 동안에도 움직인다
const WAY = {yard: '정원으로 나가는 중', room: '방으로 들어가는 중', house: '식물원으로 들어가는 중'};
function trip(text) { const t = $('trip'); if (text) { put('trip-say', text); } t.classList.toggle('on', !!text); }
const veil = (text, job) => { trip(text); return new Promise(ok => setTimeout(() => requestAnimationFrame(() => setTimeout(async () => { try { await job(); } finally { D.wake?.(); requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => { trip(''); ok(); }, 240))); } }, 20)), 220)); };
let onWay = false;
D.enterWalk = to => {
  if (window.MANUAL) { dissolve(); if (W) W.go(to, true); return; }
  if (onWay) return; onWay = true; veil(WAY[to], async () => { if (W) { W.go(to, true); await W.ready(); } }).finally(() => { onWay = false; });
};
$('act').onclick = doAct; $('walk').onclick = () => stroll(true);
// 왼쪽 아래는 걷기, 나머지는 둘러보기. 짧게 누르면 그 자리로 걸어간다
const pad = (() => {
  const el = $('pad'), on = new Map(), nub = $('nub'), base = $('stick'), keys = new Set(); let pinch = 0, wheelT = 0;
  const KEY = {KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0]};
  const press = e => { let x = 0, z = 0; for (const k of keys) if (KEY[k]) { x += KEY[k][0]; z += KEY[k][1]; } W?.keys(clamp(x, -1, 1), clamp(z, -1, 1), !!e?.shiftKey); D.wake?.(); };
  const rest = () => { nub.style.transform = base.style.transform = ''; base.classList.remove('on'); W?.stick(0, 0); };
  const end = e => { const f = on.get(e.pointerId); if (!f) return; on.delete(e.pointerId); pinch = 0; if (f.walk) rest(); if (![...on.values()].some(q => !q.walk)) W?.drag(false); if (e.type === 'pointerup' && f.far < 9 && performance.now() - f.t < 400 && !f.held && W) { W.walkTo(e.clientX / innerWidth, e.clientY / innerHeight); if (W.toPiano) warmPiano(); } };
  el.addEventListener('pointerdown', e => { if (!W) return; el.setPointerCapture(e.pointerId); const walk = e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.46 && e.clientY > innerHeight * 0.58 && ![...on.values()].some(f => f.walk); on.set(e.pointerId, {x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, far: 0, t: performance.now(), walk}); if (!walk) W.drag(true); });
  el.addEventListener('pointermove', e => {
    const f = on.get(e.pointerId); if (!f || !W) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; f.far += Math.abs(dx) + Math.abs(dy);
    if (f.walk) { if (f.far < 9) return; if (!f.held) { f.held = true; base.classList.add('on'); const b = base.getBoundingClientRect(); base.style.transform = `translate(${f.x0 - b.left - b.width / 2}px,${f.y0 - b.top - b.height / 2}px)`; } const a = f.x - f.x0, b = f.y - f.y0, d = Math.hypot(a, b), k = Math.min(1, 46 / (d || 1)); nub.style.transform = `translate(${a * k}px,${b * k}px)`; const p = clamp((d - 6) / 42, 0, 1) / (d || 1); W.stick(a * p, -b * p); return; }
    const L = [...on.values()].filter(q => !q.walk); if (L.length > 1) { const d = Math.hypot(L[0].x - L[1].x, L[0].y - L[1].y); if (pinch) W.zoom(d / pinch); pinch = d; L.forEach(q => { q.held = true; }); return; } if (f.far > 9) W.look(dx, dy, e.pointerType === 'mouse' ? 0.8 : 1.15);
  });
  for (const t of ['pointerup', 'pointercancel']) el.addEventListener(t, end);
  el.addEventListener('wheel', e => { e.preventDefault(); W?.zoom(Math.exp(-e.deltaY * 0.002)); }, {passive: false}); el.addEventListener('gesturestart', e => e.preventDefault());
  return {clear() { on.clear(); keys.clear(); pinch = 0; rest(); W?.drag(false); W?.keys(0, 0, false); }, key(e, down) { if (e.key === 'Shift') { press(e); return true; } if (!KEY[e.code]) return false; down ? keys.add(e.code) : keys.delete(e.code); press(e); return true; }};
})();
addEventListener('keyup', e => { if (W && e.target.tagName !== 'INPUT') pad.key(e, false); }); addEventListener('blur', () => { if (W) pad.clear(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && W) pad.clear(); });
function walkKey(e) {
  if (e.key === 'Escape') { if (D.live?.shut?.()) return; stroll(false); return; } if (e.target.tagName === 'INPUT') return; if (pad.key(e, true)) { e.preventDefault(); return; } if (e.repeat) return;
  if (e.code === 'KeyV') { $('cams').querySelector(`[data-c="${W.first ? 3 : 1}"]`).click(); } else if ((e.key === 'Enter' || e.key === ' ' || e.code === 'KeyE') && e.target.tagName !== 'BUTTON') { e.preventDefault(); doAct(); }
}
// 캐릭터를 고르는 창
const PICK = {face: ['동그란 얼굴', '갸름한 얼굴', '통통한 얼굴', '작은 얼굴'], eye: ['또렷한 눈', '웃는 눈', '졸린 눈', '큰 눈'], hair: ['짧은 머리', '단발', '긴 머리', '양갈래', '묶은 머리'], wear: ['멜빵바지', '스웨터', '원피스', '후드티'], specs: ['안경 없이', '동그란 안경']};
let turn = 0.35;
function showMe() { if (W) try { W.portrait($('me-pic'), ui.me, turn); } catch (e) { console.warn('[정원] 미리보기를 그리지 못했습니다:', e); } }
function lookBox() {
  $('my-name').value = ui.me.name; const L = window.LOOKS, color = (id, k, list, name) => { $(id).innerHTML = list.map((c, i) => `<button data-k="${k}" data-v="${i}" aria-pressed="${ui.me[k] === i}" aria-label="${name} ${i + 1}" style="--c:${c}"></button>`).join(''); };
  color('tops', 'top', L.top, '옷 색'); color('skins', 'skin', L.skin, '피부색'); color('tints', 'tint', L.tint, '머리 색'); $('hats').innerHTML = Object.entries(KIT).map(([k, t]) => `<button data-h="${k}" aria-pressed="${ui.me.hat === k}">${t}</button>`).join('');
  for (const k in PICK) $('p-' + k).innerHTML = PICK[k].map((t, i) => `<button data-k="${k}" data-v="${i}" aria-pressed="${ui.me[k] === i}">${t}</button>`).join(''); showMe();
}
function wearNow(f) { saveUi(); const top = $('look-box').scrollTop; lookBox(); if (f) $('look-box').querySelector(f)?.focus({preventScroll: true}); $('look-box').scrollTop = top; W?.dress(ui.me); D.live?.me(); D.wake(); }
const dressBox = closet => { pad.clear(); turn = 0.35; $('look-box').classList.toggle('closet', closet); put('look-h', closet ? '옷장' : '내 캐릭터'); box('look-box', lookBox); };
$('dress').onclick = () => dressBox(false);
// 방 안의 물건
D.kept = k => ui[k]; D.keep = (k, v) => { ui[k] = v; saveUi(); }; D.tuned = () => songOn;
D.onThing = k => { if (k === 'arcade') openArcade(); else if (k === 'closet') dressBox(true); else if (k === 'radio') { if (songOn) stopSong(); else playSong(firstSong()); musicBar(); } else if (k === 'crate') openMusic(); else if (k === 'coffee') pourSound(); else if (k === 'brewed') toast('커피가 다 됐어요. 잔을 들고 소파나 안락의자에 앉아 보세요'); };
const TASTE = ['아직 말랑하고 달콤해요. 조금 더 구워도 좋아요', '살짝 노릇해요. 부드럽고 달콤해요', '겉은 바삭, 속은 사르르. 딱 좋게 구웠어요', '진한 캐러멜 맛이 나요', '새까맣게 탔어요. 다음에는 조금 일찍 꺼내 보세요'];
D.onToast = i => toast(TASTE[i]);
$('look-box').onclick = e => { const b = e.target.closest('button'), {k, v, h} = b?.dataset || {}; if (h) { ui.me.hat = h; wearNow(`[data-h="${h}"]`); } else if (k) { ui.me[k] = +v; wearNow(`[data-k="${k}"][data-v="${v}"]`); } };
$('me-dice').onclick = () => { const any = n => Math.floor(Math.random() * n); ui.me.top = any(8); ui.me.hat = HATS[any(HATS.length)]; for (const k of LOOK) ui.me[k] = any(LOOK_N[k]); wearNow('#me-dice'); };
{ const c = $('me-pic'); let x = null; c.onpointerdown = e => { x = e.clientX; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (x === null) return; turn += (e.clientX - x) * 0.012; x = e.clientX; showMe(); }; c.onpointerup = c.onpointercancel = () => { x = null; }; }
$('my-name').onchange = () => { ui.me.name = [...$('my-name').value.trim()].slice(0, 8).join(''); saveUi(); D.live?.me(); };
$('wave').onclick = () => D.live?.wave();

/* ── 초대하기 ── */
const longLink = () => new URL('./', location.href).href.replace(/[?#].*$/, '') + '#visit=' + inviteCode($('i-name').value.trim().slice(0, 12));
// 짧은 링크: 정원 모습을 내 정원 서버에 두고, 링크에는 그 번호만 담는다. 정원이 바뀌면 같은 링크에서 새 모습이 보인다
let shortUrl = '', pubT = 0, pubN = 0;
const inviteLink = () => shortUrl || longLink();
async function post(x, code) { const r = await fetch(`https://${x.url}/link`, {method: 'POST', body: JSON.stringify({key: x.key, code}), credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout ? AbortSignal.timeout(7000) : undefined}); if (r.status === 404) return null; if (!r.ok) throw new Error(r.status); return (await r.json()).id; }
async function publish() {
  clearTimeout(pubT); pubT = 0; const x = live, n = ++pubN; if (guest || mine || !x) { shortUrl = ''; return 'none'; }
  try { const id = await post(x, inviteCode((ui.title || '').slice(0, 12))); if (n !== pubN || live !== x) return 'late'; shortUrl = id ? `https://${x.url}/i/${id}` : ''; if (id && !x.short) { live = {...x, short: 1}; keepLive(); } return id ? 'ok' : 'old'; } catch (e) { if (n === pubN) shortUrl = ''; return 'fail'; }
}
// 링크를 만든 뒤로는 정원이 바뀔 때마다 조금 기다렸다가 새 모습을 올린다
const republish = () => { if (!live?.short || guest || mine) return; clearTimeout(pubT); pubT = setTimeout(publish, 6000); };
async function makeShort() {
  if (!live) return; $('i-send').disabled = $('i-copy').disabled = true; put('i-help', '링크를 만들고 있어요'); const r = await publish(); $('i-send').disabled = $('i-copy').disabled = false;
  put('i-help', r === 'old' ? '정원 서버를 새 버전으로 바꾸면 링크가 짧아지고 대화와 놀이도 할 수 있어요.' : r === 'fail' ? '정원 서버에 닿지 않아 긴 링크로 보내요.' : '');
}
function inviteBox() { $('i-name').value = ui.title || ''; $('i-sum').textContent = `나무 ${inside('yard').length}그루, 물고기 ${inside('pond').length}마리, 내 방 화분 ${inside('room').length}개, 식물원 식물 ${inside('house').length}그루가 담겨요.`; $('i-send').hidden = !navigator.share; $('i-link').hidden = true; liveBox(); makeShort(); }
$('invite').onclick = () => box('invite-box', inviteBox);
$('i-name').onchange = () => { ui.title = $('i-name').value.trim().slice(0, 12); saveUi(); makeShort(); };
$('i-send').onclick = async () => { const url = inviteLink(), t = $('i-name').value.trim(); try { await navigator.share({title: t || T('나의 정원'), text: T((t ? t + '에' : '제 정원에') + ' 놀러 오세요'), url}); $('invite-box').close(); } catch (e) { if (e.name !== 'AbortError') copyLink(); } };
async function copyLink() { const url = inviteLink(); try { await navigator.clipboard.writeText(url); $('invite-box').close(); toast('초대 링크를 복사했어요. 메신저에 붙여 넣으세요'); } catch (e) { const f = $('i-link'); f.hidden = false; f.value = url; f.focus(); f.select(); $('i-help').textContent = '자동으로 복사하지 못했어요. 아래 주소를 길게 눌러 복사해 주세요.'; } }
$('i-copy').onclick = copyLink;
function liveBox() {
  $('l-off').hidden = !!live; $('l-on').hidden = !live; $('l-state').textContent = !live ? '' : !live.on ? '꺼져 있어요. 링크를 받은 사람은 정원을 혼자 둘러봅니다.' : '켜져 있어요. 링크를 받은 사람과 같은 시간에 정원을 열면 서로 보입니다.'; $('l-toggle').textContent = live?.on ? '끄기' : '켜기'; $('l-new').hidden = !live?.on; newRoomT = 0; $('l-new').textContent = '지난 링크 막기';
}
let newRoomT = 0;
const b64 = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function newRoom() { const key = b64(crypto.getRandomValues(new Uint8Array(24))); return {key, room: b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)))).slice(0, 22)}; }
function keepLive() { try { localStorage.setItem(LS_LIVE, JSON.stringify(live ? [live] : [])); } catch (e) {} try { if (parent !== window) parent.gardenLiveSaved?.(); } catch (e) {} }
function saveLive(x) { live = x; shortUrl = ''; keepLive(); liveBox(); startLive(); makeShort(); openDesk(); }
// 손님은 함께 걸을지 조용히 구경할지 고른 다음에만 연결한다. 고른 것은 이 탭을 닫을 때까지만 기억한다
let hush = null; try { const q = sessionStorage.getItem('ns_garden_quiet'); hush = q === '0' ? 0 : q === '1' ? 1 : null; } catch (e) {}
function setHush(v) { hush = v; try { sessionStorage.setItem('ns_garden_quiet', String(v)); } catch (e) {} if (v && bookOn) ask('visit', {v: visitor(), quiet: 1}).catch(() => {}); startLive(); }
function hello() { if (!guest?.live || guest.bad || hush !== null) return false; $('hello-h').textContent = gardenName(); if (!$('hello').open) $('hello').showModal(); return true; }
$('h-join').onclick = () => { setHush(0); $('hello').close(); }; $('h-quiet').onclick = () => { setHush(1); $('hello').close(); toast('조용히 둘러보세요. 아무에게도 보이지 않아요'); }; $('hello').onclose = () => { if (hush === null) setHush(1); };
$('hush').onclick = e => { const q = e.target.dataset?.q; if (q === undefined || +q === hush) return; setHush(+q); hushBox(); };
function hushBox() { $('hush').hidden = !guest?.live; $('hush').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.q === hush))); }
const startLive = async () => { if (guest && hush !== 0 && !D.live) return; if (!(guest ? guest.live : live?.on) && !D.live) return; try { await (liveReady = liveReady || script('live.js').then(() => window.makeLive(D, {$, put, toast, josa, guest, ui, texts: () => texts(), get hush() { return !!guest && hush !== 0; }, photo: takePhoto, lookIn, lookOut, get live() { return live; }, get walk() { return W; }}))); D.live.restart(); } catch (e) { liveReady = null; } };
$('l-save').onclick = async () => {
  const url = $('l-url').value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''); if (!SERVER.test(url)) { $('l-help').textContent = '주소는 이름.workers.dev로 끝나야 해요.'; return; }
  $('l-help').textContent = '연결해 보고 있어요'; $('l-save').disabled = true;
  try { const r = await fetch(`https://${url}/`, {credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout ? AbortSignal.timeout(9000) : undefined}), j = await r.json(); if (j.app !== 'woohoero-garden') throw 0; $('l-help').textContent = ''; saveLive({id: 'live', url, on: 1, ...await newRoom()}); toast('함께 걷기를 켰어요. 이제 링크를 보내세요'); }
  catch (e) { $('l-help').textContent = '정원 서버가 대답하지 않아요. 주소를 다시 확인하고, 방금 만들었다면 1분 뒤에 다시 눌러 주세요.'; }
  $('l-save').disabled = false;
};
$('l-toggle').onclick = () => saveLive({...live, on: live.on ? 0 : 1});
$('l-new').onclick = async () => { if (Date.now() - newRoomT > 4000) { newRoomT = Date.now(); $('l-new').textContent = '한 번 더 누르면 막아요'; return; } const was = live, next = await newRoom(); let gone = !was.short;
  // 방명록과 방문자 수는 새 링크로 옮겨 이어 간다
  if (bookOn) try { if (!(await ask('move', {key: was.key, to: next.key})).ok) throw 0; } catch (e) { toast('방명록을 옮기지 못해 그대로 두었어요. 잠시 뒤 다시 해 주세요'); liveBox(); return; }
  if (was.short) try { await post(was, null); gone = true; } catch (e) {} saveLive({...was, short: 0, ...next}); toast(gone ? '전에 보낸 링크를 막았어요. 새 링크를 보내 주세요' : '함께 걷기는 막았지만, 서버에 닿지 않아 예전 모습은 아직 보여요'); };
/* ── 방명록과 방문자 수 ── */
// 서버가 새 버전일 때만 단추가 나온다. 비밀글과 통계는 방의 비밀키를 가진 주인에게만 온다
const desk = () => guest ? guest.live : mine ? null : live, LS_ME = 'ns_garden_vid', LS_NOTES = 'ns_garden_notes'; let bookOn = false, bookT = 0, seenBook = ui.book || 0, bookN = 0;
const read1 = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, keep1 = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
let vid = ''; const visitor = () => { if (!vid) { const v = read1(LS_ME); vid = typeof v === 'string' && /^[\w-]{16}$/.test(v) ? v : b64(crypto.getRandomValues(new Uint8Array(12))); keep1(LS_ME, vid); } return vid; };
async function ask(what, body) { const x = desk(), r = await fetch(`https://${x.url}/${what}/${x.room}`, {method: body ? 'POST' : 'GET', body: body && JSON.stringify(body), credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout ? AbortSignal.timeout(9000) : undefined}); if (!r.ok) throw new Error(r.status); return r.json(); }
const many = n => `지금까지 ${n.toLocaleString('en-US')}명이 다녀갔어요`;
async function openDesk() {
  const x = desk(); bookOn = false; $('book').hidden = true; readFar(); if (!x) return;
  try { if (guest) { const d = await ask('visit', {v: visitor(), quiet: hush === 1 ? 1 : 0}); put('hello-n', many(d.total)); $('h-count').hidden = false; } else { const d = await ask('admin', {key: x.key}); if (x.room !== desk()?.room) return; $('book').classList.toggle('new', (d.list[0]?.id || 0) > seenBook); } if (x.room !== desk()?.room) return; bookOn = true; $('book').hidden = false; } catch (e) {}
}
const when = t => { const d = new Date(t), m = (Date.now() - t) / 60000; return m < 1 ? '방금' : m < 60 ? `${Math.floor(m)}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${d.getFullYear() === new Date().getFullYear() ? '' : d.getFullYear() + '. '}${d.getMonth() + 1}. ${d.getDate()}.`; };
function notes(list) {
  const own = read1(LS_NOTES) || [], el = (t, text) => { const q = document.createElement(t); q.textContent = text; return q; };
  $('b-list').replaceChildren(...(list.length ? list.map(q => {
    const li = document.createElement('li'), shut = q.secret && q.text === undefined, b = el('b', shut ? T('비밀글') : q.name || T('손님')), my = guest && own.includes(q.id); if (q.secret && !shut) b.append(el('i', T('비밀글'))); const p = el('p', shut ? T('주인만 볼 수 있는 글이에요') : q.text); b.dataset.raw = p.dataset.raw = ''; if (shut) li.className = 'shut';
    li.append(b, el('time', when(q.at)), p); if (!guest || my) { const d = el('button', '지우기'); let sure = 0; d.onclick = async () => { if (Date.now() - sure > 4000) { sure = Date.now(); d.textContent = '한 번 더'; setTimeout(() => { d.textContent = '지우기'; }, 4000); return; } d.disabled = true; try { if (guest) await ask('book', {v: visitor(), del: q.id}); await bookDraw(guest ? 0 : q.id); } catch (e) { d.disabled = false; toast('지우지 못했어요. 잠시 뒤 다시 눌러 주세요'); } }; li.append(d); } return li;
  }) : [Object.assign(el('li', guest ? '아직 글이 없어요. 첫 글을 남겨 주세요.' : '아직 글이 없어요. 초대 링크를 보내 보세요.'), {className: 'none'})]));
}
function stats(d) {
  const key = t => new Date(t + 324e5).toISOString().slice(0, 10), by = new Map(d.days.map(q => [q.d, q])), L = Array.from({length: 30}, (_, i) => { const k = key(Date.now() - (29 - i) * 864e5); return by.get(k) || {d: k, people: 0, visits: 0, fresh: 0, quiet: 0}; }), sum = (a, f) => a.reduce((n, q) => n + q[f], 0), top = Math.max(1, ...L.map(q => q.people)), day = q => `${+q.d.slice(5, 7)}월 ${+q.d.slice(8)}일`;
  $('b-nums').innerHTML = [['오늘', L[29].people], ['어제', L[28].people], ['조용히 온 사람', sum(L, 'quiet')], ['지금 손님', d.now + (d.waiting ? `+${d.waiting}` : '')]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('b-days').innerHTML = L.map(q => `<i class="${q.people ? '' : 'z'}" style="height:${q.people ? Math.max(5, q.people / top * 100) : 0}%" title="${day(q)} ${q.people}명, 처음 온 사람 ${q.fresh}명, 조용히 온 사람 ${q.quiet}명"></i>`).join(''); const best = L.reduce((a, q) => q.people > a.people ? q : a), text = `최근 30일 동안 ${sum(L, 'visits')}번 방문했고, 처음 온 사람은 ${sum(L, 'fresh')}명, 두 번 넘게 온 사람은 ${d.again}명이에요.${best.people ? ` 가장 많았던 날은 ${day(best)}, ${best.people}명이에요.` : ''}`; $('b-days').setAttribute('aria-label', text); $('b-note').textContent = text + (d.waiting ? ` 지금 ${d.waiting}명이 차례를 기다려요.` : '');
}
async function bookDraw(del) {
  const n = ++bookN, d = guest ? await ask('book') : await ask('admin', {key: live.key, ...(del ? {del} : {})}); if (n !== bookN) return; $('b-total').textContent = many(d.total); notes(d.list); if (!guest) { stats(d); seenBook = ui.book = Math.max(seenBook, d.list[0]?.id || 0); saveUi(); $('book').classList.remove('new'); }
}
$('book').onclick = async () => { pad.clear(); $('b-form').hidden = !guest; $('b-stat').hidden = !!guest; $('b-help').textContent = ''; $('b-total').textContent = '불러오고 있어요'; if (guest && !$('b-name').value) $('b-name').value = ui.me.name || ''; box('book-box', () => {}); try { await bookDraw(); } catch (e) { $('b-total').textContent = '방명록을 불러오지 못했어요. 잠시 뒤 다시 열어 주세요.'; } };
const NO = {empty: '남길 말을 적어 주세요.', rude: '거친 말이 들어 있어 남기지 못했어요. 고운 말로 바꿔 주세요.', personal: '전화번호, 이메일, 주민등록번호 같은 개인정보는 비밀글에도 남길 수 없어요.', link: '인터넷 주소는 남길 수 없어요.', often: '잠시 쉬었다가 10분쯤 뒤에 다시 남겨 주세요.', same: '방금 남긴 글과 같아요.'};
$('b-form').onsubmit = async e => {
  e.preventDefault(); const t = $('b-text'), secret = $('b-secret').checked; if (!t.value.trim()) { $('b-help').textContent = NO.empty; t.focus(); return; } $('b-send').disabled = true;
  try { const r = await ask('book', {v: visitor(), name: $('b-name').value, text: t.value, secret}); if (r.no) $('b-help').textContent = NO[r.no] || '남기지 못했어요.'; else { keep1(LS_NOTES, [...(read1(LS_NOTES) || []), r.id].slice(-50)); t.value = ''; $('b-help').textContent = secret ? '주인에게만 보이게 남겼어요. 고마워요' : '방명록에 남겼어요. 고마워요'; await bookDraw().catch(() => {}); } } catch (x) { $('b-help').textContent = '남기지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.'; }
  $('b-send').disabled = false;
};
D.onBook = () => { if (guest) return; if ($('book-box').open) bookDraw().catch(() => {}); else { $('book').classList.add('new'); toast('방명록에 새 글이 올라왔어요'); } };
window.gardenLive = () => { const x = guest ? null : readLive(); if (guest || JSON.stringify(x) === JSON.stringify(live)) return; live = x; shortUrl = ''; startLive(); openDesk(); };
if (guest) { body.classList.add('guest'); document.title = T(gardenName()) + ' | ' + T('초대받은 정원'); addEventListener('hashchange', () => location.reload()); }
if (mine) { body.classList.add('mine'); addEventListener('hashchange', () => location.reload()); }
put('own', guest ? '내 정원 가꾸기' : '초대받은 정원 가기');
$('own').onclick = () => { if (!guest) { location.href = './' + hostLink(); return; } try { if (!guest.bad) localStorage.setItem(LS_VISIT, JSON.stringify('#' + location.hash.match(/visit=[\w-]+|i=[a-z0-9.-]+\/[\w-]{10}/)[0])); } catch (e) {} location.href = './?mine'; };

/* ── 단추와 글쇠 ── */
$('see').onclick = () => observe(!body.classList.contains('observe')); $('water').onclick = water; $('move').onclick = transplant; $('reset').onclick = () => { if (!D.home) return; if (isOut() && !D.away()) pick(-1); else D.home(); };
document.querySelectorAll('#theme button').forEach(b => { b.onclick = () => { if (D.theme === b.dataset.t || D.busy) return; go(b.dataset.t); saveUi(); }; });
const box = (id, draw) => { draw(); $(id).showModal(); $(id).scrollTop = 0; };
$('mood').onclick = () => { hushBox(); box('mood-box', moodBox); }; $('care').onclick = () => { if (!D.busy && !moving) { wish = -1; careOpen(false); } };
/* ── 사진과 동영상 ── */
let shot = null, film = null;
const stamp = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `garden-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}${z(d.getSeconds())}`; };
const filmType = () => !window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream ? '' : ['video/mp4;codecs=avc1.640033,mp4a.40.2', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)) || '';
const canShare = f => matchMedia('(pointer: coarse)').matches && !!navigator.canShare && navigator.canShare({files: [f]});
function camPick() { dropShot(); $('cam-pick').hidden = false; $('cam-got').hidden = true; $('cam-video').hidden = !filmType(); }
function dropShot() { if (shot) { URL.revokeObjectURL(shot.url); shot = null; } $('cam-view').textContent = ''; }
function gotShot(blob, type) {
  dropShot(); const video = type.startsWith('video'), ext = video ? (type.includes('mp4') ? 'mp4' : 'webm') : 'jpg', file = new File([blob], `${stamp()}.${ext}`, {type: type.split(';')[0]}); shot = {file, url: URL.createObjectURL(file)};
  const v = document.createElement(video ? 'video' : 'img'); if (video) { v.controls = v.playsInline = v.loop = true; } else v.alt = '방금 찍은 사진'; v.src = shot.url; $('cam-view').append(v);
  $('cam-how').textContent = canShare(file) ? `저장하기를 누르고 공유 창에서 '${video ? '비디오' : '이미지'} 저장'을 고르면 사진 앱에 들어가요.` : '저장하기를 누르면 다운로드 폴더에 들어가요.'; $('cam-pick').hidden = true; $('cam-got').hidden = false; if (!$('cam-box').open) $('cam-box').showModal();
}
function takePhoto() {
  const c = document.createElement('canvas'), o = document.createElement('canvas'); D.shoot(c); if (!c.width) { toast('지금은 찍을 수 없어요'); return; }
  o.width = c.width; o.height = c.height; const g = o.getContext('2d'); g.fillStyle = D.tod === 'night' ? '#1c242e' : D.tod === 'dusk' ? '#5a4650' : '#d8d6ca'; g.fillRect(0, 0, o.width, o.height); g.drawImage(c, 0, 0);
  o.toBlob(b => b ? gotShot(b, 'image/jpeg') : toast('사진을 만들지 못했어요. 다시 찍어 주세요'), 'image/jpeg', 0.93);
}
// 들리는 소리를 동영상에도 담는다
function filmSound(stream) {
  if (!(ac || songOn)) return null; audio(); ac.resume(); const to = ac.createMediaStreamDestination(); out.connect(to);
  if (song) { wireSong(); songGain.connect(to); } to.stream.getAudioTracks().forEach(t => stream.addTrack(t)); return () => { out.disconnect(to); if (songGain) try { songGain.disconnect(to); } catch (e) {} };
}
function startFilm() {
  const type = filmType(); $('cam-box').close(); if (!type || film || !D.ready) return; let quiet = null, stream = null;
  try {
    stream = $('c').captureStream(30); quiet = filmSound(stream); const r = new MediaRecorder(stream, {mimeType: type, videoBitsPerSecond: 9e6}), parts = [], t0 = performance.now();
    film = {r, tick: setInterval(() => { const s = Math.floor((performance.now() - t0) / 1000); camFace(s); if (s >= 60) stopFilm(); }, 250)}; D.rec = true; D.bare(true);
    r.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; r.onerror = () => stopFilm();
    r.onstop = () => { clearInterval(film?.tick); film = null; D.rec = false; D.bare(false); if (quiet) quiet(); stream.getTracks().forEach(t => t.stop()); camFace(); const b = new Blob(parts, {type: r.mimeType || type}); if (b.size) gotShot(b, r.mimeType || type); else toast('동영상을 만들지 못했어요. 다시 찍어 주세요'); };
    r.start(1000); camFace(0);
  } catch (e) { clearInterval(film?.tick); film = null; D.rec = false; D.bare(false); if (quiet) quiet(); stream?.getTracks().forEach(t => t.stop()); camFace(); console.warn('[정원] 동영상을 찍지 못했습니다:', e); toast('이 기기에서는 동영상을 찍을 수 없어요'); }
}
function stopFilm() { if (film && film.r.state !== 'inactive') film.r.stop(); }
const camIcon = $('cam').innerHTML, camFace = s => { const on = s !== undefined, b = $('cam'); b.classList.toggle('rec', on); b.setAttribute('aria-label', on ? '동영상 그만 찍기' : '사진과 동영상 찍기'); if (on) b.textContent = `그만 찍기 0:${String(Math.min(59, s)).padStart(2, '0')}`; else b.innerHTML = camIcon; };
$('cam').onclick = () => { if (film) { stopFilm(); return; } if (D.flat || !D.ready) { toast('정원을 불러온 뒤에 찍을 수 있어요'); return; } camPick(); $('cam-box').showModal(); };
$('cam-photo').onclick = takePhoto; $('cam-video').onclick = startFilm; $('cam-again').onclick = camPick; $('cam-box').addEventListener('close', dropShot);
$('cam-save').onclick = async () => {
  if (!shot) return; const {file, url} = shot; if (canShare(file)) { try { await navigator.share({files: [file]}); return; } catch (e) { if (e.name === 'AbortError') return; } }
  const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.append(a); a.click(); a.remove(); toast('저장했어요');
};
document.addEventListener('visibilitychange', () => { if (document.hidden) stopFilm(); });
document.querySelectorAll('dialog').forEach(d => { d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-close]')) d.close(); }); });
// 손님은 정원 주인의 기록이 없는 손님용 우회로로 간다. 돌아올 초대 주소는 이 창에만 잠깐 적어 둔다
function leave(home) {
  if (song) song.pause();
  if (guest) { try { sessionStorage.setItem('ns_visit', location.hash); } catch (e) {} location.href = '../?guest'; return; }
  if (mine) { try { sessionStorage.setItem('ns_visit', '?mine'); } catch (e) {} location.href = '../?guest'; return; }
  const app = parent;   // 닫히고 나면 parent를 부를 수 없다
  try { if (app !== window && app.closeGarden) { app.closeGarden(); if (home) app.switchTab('today'); return; } } catch (e) {} location.href = '../';
}
D.onHome = () => leave(true);
$('out').onclick = () => W ? stroll(false) : leave();
addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return;
  if (W) { walkKey(e); return; }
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
  setTimeout(herd, window.MANUAL ? 0 : 600);
  openDesk(); trip(''); $('poster').style.display = 'none'; texts(); if (guest) { if (!hello()) setTimeout(() => D.live?.waiting || toast(guest.bad ? window.INVITE === '' ? '초대장을 찾지 못했어요. 새 링크를 부탁해 보세요' : '초대장을 읽지 못했어요. 링크를 끝까지 복사했는지 확인해 주세요' : gardenName() + '에 오신 걸 환영해요'), 700); return; }
  if (D.wait) { D.wait = false; water(); }
  else if (isOut()) { if (!ui.seen) { ui.seen = 1; saveUi(); setTimeout(() => toast(mine ? '여기는 나만의 정원이에요. 나무를 심고 물고기를 데려와 보세요. 이 브라우저에 저장돼요' : '나무, 연못, 집, 온실을 눌러 보세요'), 900); } }
  else if (!ui.hint && at()) { ui.hint = 1; saveUi(); setTimeout(() => toast(matchMedia('(pointer: fine)').matches ? '좌우로 끌면 다른 화분으로 넘어가요' : '좌우로 밀면 다른 화분으로 넘어가요'), 900); }
};
function flat() { if (D.ready) return; openDesk(); trip(''); D.flat = true; $('c').style.display = 'none'; if (D.wait) { D.wait = false; water(); } texts(); poster(); toast('이 기기에서는 3D를 쓸 수 없어 그림으로 보여 드려요.'); }
addEventListener('resize', () => { poster(); if (D.resized) D.resized(); });

// 다른 기기나 다른 창에서 바뀐 기록
// 주인의 정원이 바뀌면 손님에게도 바로 보인다
let gardenT = 0; const seeNow = () => { const r = guest.next; if (!r) return; if (D.busy || document.querySelector('dialog[open]')) { setTimeout(seeNow, 2000); return; } guest.next = null; const id = at()?.id; plants = guest.list = r.list; seat(); soak(); herd(); if (isOut()) { fill(); if (D.changed) D.changed(); D.sel = -2; pick(D.list().findIndex(p => p.id === id), true); } else go(D.theme, Math.max(0, D.list().findIndex(p => p.id === id))); };
D.liveSee = s => { const r = readInvite(s); if (!r) return; guest.next = r; seeNow(); };
window.gardenPull = function () {
  if (guest) return;
  const now = JSON.stringify(readLS(LS, null)); if (now === 'null' || now === JSON.stringify([...plants, ...other])) return;
  if (D.busy || document.querySelector('dialog[open]')) { setTimeout(window.gardenPull, 3000); return; }
  const id = at()?.id; load(); soak(); herd(); if (isOut()) { moving = null; fill(); if (D.changed) D.changed(); const i = D.list().findIndex(p => p.id === id); if (i === D.sel) texts(); else { D.sel = -2; pick(i, true); } return; } go(D.theme, Math.max(0, D.list().findIndex(p => p.id === id)));
};
addEventListener('storage', e => { if (e.key === LS && !guest) window.gardenPull(); if (e.key === LS_LIVE) window.gardenLive(); });
// 시간이 흐르면 글자와 빛을 맞춘다
setInterval(() => { if (document.hidden) return; if (!D.busy) { texts(); if (D.changed) D.changed(); } if (todNow() !== D.tod) light(); else D.drift?.(); skyNews(); weather(); fetchWx(); }, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !D.paused) fetchWx(); });

Object.assign(window, {GARDEN: D, moist, wiltOf, growOf, fruitOf, gardenState: () => JSON.parse(JSON.stringify({theme: D.theme, sel: D.sel, plants})), water, transplant, fromPhone});

for (const [k, v] of new URLSearchParams(location.hash.slice(1))) if (/^p[tb]$/.test(k)) body.style.setProperty('--' + k, (parseFloat(v) || 0) + 'px');
load(); seoul = readLS(LS_WX, null); if (Array.isArray(seoul?.r)) soaks = seoul.r.filter(t => Number.isFinite(t) && t <= Date.now()); if (!(seoul?.t <= Date.now() && seoul.c)) seoul = null; if (ui.wx === 'auto') soak(); weather(); light(); fetchWx(); go(guest ? 'yard' : D.theme, guest || isOut() ? -1 : Math.max(0, D.list().findIndex(thirsty))); idle();
// 전에 켜 둔 소리는 첫 손길과 함께 다시 켠다
if (ui.sound !== 'off') { const first = () => { if (!ac) playSound(); }; addEventListener('pointerup', first, {once: true}); addEventListener('keyup', first, {once: true}); }
// 오락기: 게임 목록과 기록판은 처음 쓸 때 불러온다
let arcade = null; const openArcade = async () => { pad.clear(); try { await (arcade = arcade || script('games/list.js').then(() => script('arcade.js')).then(() => window.makeArcade(D, {$, T, box: () => box('arcade', () => {}), ask, online: () => bookOn, visitor, guest, key: () => live?.key, name: () => ui.me.name || '', read1, keep1, josa, tone: (f, len) => { if (heard()) tone(f, f, ac.currentTime, len || 0.09, 0.05); }, script}))); (await arcade).open(); } catch (e) { arcade = null; console.warn('[정원] 오락기를 켜지 못했습니다:', e); toast('오락기를 켜지 못했어요. 잠시 뒤 다시 눌러 주세요'); } };
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
requestAnimationFrame(() => setTimeout(() => script('three.min.js').then(() => Promise.all([script('scene.js'), script('tank.js'), script('house.js'), script('fly.js'), script('sky.js'), script('yard.js')])).then(() => window.startScene(D)).then(startLive).catch(e => { console.warn('[정원] 3D를 열지 못했습니다:', e); flat(); }), 30));
})();
