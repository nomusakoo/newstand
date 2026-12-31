/**
 * NEWSTAND Worker
 *  1) 프록시: GET /?url=...   (뉴스 RSS, 시세, 실거래가, 법령)
 *  2) 예약 알림: 앱을 닫아도 텔레그램으로 알림
 *       매일 오전 9시(한국): 관심 아파트, 법령 개정, 뉴스 키워드
 *       오전 8시 30분: 새 노동 판례·해석을 찾아 두었다가 9시 알림에 함께 보냄
 *       오전 8시: 보유 종목의 추세와 판단이 바뀌었는지
 *       30분마다: 가격 알림, 장이 열린 동안 보유 종목의 기준 가격
 *  설정 방법은 worker/README.md 참고. 키는 코드에 쓰지 말고 Cloudflare의 Secret으로 넣는다.
 */

const ALLOWED_DOMAINS = [
  // 뉴스
  'yna.co.kr', 'yonhapnewstv.co.kr', 'hankyung.com', 'mk.co.kr', 'biz.chosun.com', 'chosun.com', 'joins.com',
  'hani.co.kr', 'donga.com', 'khan.co.kr', 'ohmynews.com', 'etnews.com', 'zdnet.co.kr', 'bloter.net',
  'rss.daumcdn.com', 'daumcdn.com', 'labortoday.co.kr', 'edaily.co.kr',
  'news.sbs.co.kr', 'feeds.feedburner.com', 'newsis.com', 'feeds.bbci.co.uk', 'feeds.npr.org', 'rss.nytimes.com',
  'npr.org', 'bbc.co.uk', 'bbc.com',
  'news.google.com',   // 보유 종목 기사 찾기
  // 주식
  'query1.finance.yahoo.com', 'query2.finance.yahoo.com', 'finance.yahoo.com',
  // 공공데이터·법령
  'openapi.seoul.go.kr', 'apis.data.go.kr', 'law.go.kr',
  'data.krx.co.kr', 'open.krx.co.kr', 'dream.kotra.or.kr', 'ecos.bok.or.kr', 'unipass.customs.go.kr',
  'freesis.kofia.or.kr', 'opendart.fss.or.kr',
];

const CORS_HEADERS = {
  'Access-Control-Allow-Origin':  '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const CACHE_TTL = 60 * 25;
const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {status, headers: {...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8'}});

export default {
  async fetch(request, env, ctx) {
    if (request.method === 'OPTIONS') return new Response(null, {status: 204, headers: CORS_HEADERS});
    if (request.method !== 'GET')     return new Response('Method not allowed', {status: 405, headers: CORS_HEADERS});
    const params = new URL(request.url).searchParams;
    // 연결 점검: 내 chat id를 아는 사람만 실행할 수 있다
    if (params.has('check')) {
      if (!env.TG_CHAT || params.get('check') !== String(env.TG_CHAT)) return json({error: 'TG_CHAT 값이 다릅니다'}, 403);
      return json(await selfCheck(env));
    }
    return proxy(params.get('url'), ctx);
  },

  async scheduled(event, env, ctx) {
    // 한 번에 보낼 수 있는 요청 수가 정해져 있어 노동 자료는 9시 확인과 나눈다.
    // 8시 30분(UTC 23:30)은 국내외 장이 모두 닫혀 있어 가격 알림 대신 쓴다
    const at = new Date(event.scheduledTime), isDawn = at.getUTCHours() === 23, isLabor = isDawn && at.getUTCMinutes() === 30;
    ctx.waitUntil(event.cron === '0 0 * * *' ? runDaily(env) : isLabor ? findLabor(env) : isDawn ? runHoldDaily(env) : runPrices(env, at));
  },
};

/* ── 프록시 ──────────────────────────────────────────────── */
function upstreamHeaders(hostname) {
  if (/(data\.go\.kr|krx\.co\.kr|ecos\.bok\.or\.kr|opendart\.fss\.or\.kr|kofia\.or\.kr)$/.test(hostname))
    return {'User-Agent': BROWSER_UA, 'Accept': 'application/json, application/xml, text/xml, */*', 'Referer': 'https://www.data.go.kr/'};
  // NPR은 이름에 Bot이 든 요청의 연결을 끊는다
  if (/(^|\.)(npr\.org|bbc\.co\.uk|bbc\.com)$/.test(hostname))
    return {'User-Agent': 'Mozilla/5.0 (compatible; PersonalNewsReader/1.0)', 'Accept': 'text/html, application/rss+xml, application/xml, */*;q=0.8', 'Accept-Language': 'en'};
  if (hostname.endsWith('kotra.or.kr'))
    return {'User-Agent': 'Mozilla/5.0 (compatible; NewstandBot/1.0)', 'Accept': 'application/json, */*', 'Referer': 'https://dream.kotra.or.kr/'};
  return {
    'User-Agent': 'Mozilla/5.0 (compatible; NewstandRSSBot/1.0)',
    'Accept': 'application/rss+xml, application/xml, text/xml, */*',
    'Accept-Language': 'ko-KR,ko;q=0.9',
    'Cache-Control': 'no-cache',
  };
}

async function proxy(targetUrl, ctx) {
  if (!targetUrl) return json({error: 'url parameter required'}, 400);
  let target;
  try { target = new URL(targetUrl); } catch { return json({error: 'Invalid URL'}, 400); }
  const hostname = target.hostname.replace(/^www\./, '');
  if (!/^https?:$/.test(target.protocol) || !ALLOWED_DOMAINS.some(d => hostname === d || hostname.endsWith('.' + d)))
    return json({error: `Domain not allowed: ${hostname}`}, 403);

  const cache = caches.default, cacheKey = new Request(targetUrl, {method: 'GET'});
  const cached = await cache.match(cacheKey);
  if (cached) {
    const headers = new Headers(cached.headers);
    Object.entries(CORS_HEADERS).forEach(([k, v]) => headers.set(k, v));
    headers.set('X-Cache', 'HIT');
    return new Response(cached.body, {status: 200, headers});
  }

  const isShort = /(data\.go\.kr|krx\.co\.kr)$/.test(hostname);
  let res;
  try {
    res = await fetch(targetUrl, {headers: upstreamHeaders(hostname), cf: {cacheTtl: isShort ? 300 : CACHE_TTL, cacheEverything: true}});
  } catch (e) {
    return json({error: `Fetch failed: ${e.message}`}, 502);
  }
  if (!res.ok) return json({error: `Upstream ${res.status}: ${res.statusText}`}, res.status);

  const body = await res.text();
  const type = res.headers.get('content-type') || 'application/xml; charset=utf-8';
  const out = new Response(body, {status: 200, headers: {
    ...CORS_HEADERS,
    'Content-Type': type.includes('charset') ? type : type + '; charset=utf-8',
    'Cache-Control': `public, max-age=${CACHE_TTL}`,
    'X-Cache': 'MISS',
  }});
  ctx.waitUntil(cache.put(cacheKey, out.clone()));
  return out;
}

/* ── 외부 연결 ───────────────────────────────────────────── */
async function sendTelegram(env, text) {
  const res = await fetch(`https://api.telegram.org/bot${env.TG_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({chat_id: env.TG_CHAT, text: text.slice(0, 4000), disable_web_page_preview: true}),
  });
  if (!res.ok) throw new Error(`텔레그램 HTTP ${res.status}`);
}

const sbHeaders = env => ({'Content-Type': 'application/json', apikey: env.SB_KEY, Authorization: `Bearer ${env.SB_KEY}`});

// 앱의 동기화 형식: {items: {id: {t: 수정 시각, d: 내용}}, del: {id: 지운 시각}}
async function readStore(env, key) {
  const res = await fetch(`${env.SB_URL}/rest/v1/user_settings?key=eq.${key}&limit=1`, {headers: sbHeaders(env)});
  if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
  return (await res.json())[0]?.value || {items: {}, del: {}};
}

// 쓰기 직전에 다시 읽어, 그사이 앱에서 바꾼 항목은 건드리지 않는다
async function writeStore(env, key, before, {update = {}, remove = []}) {
  const doc = await readStore(env, key), now = Date.now();
  const same = id => doc.items[id] && doc.items[id].t === before.items[id]?.t;
  for (const [id, d] of Object.entries(update)) if (same(id)) doc.items[id] = {t: now, d};
  for (const id of remove) if (same(id)) { delete doc.items[id]; doc.del = {...doc.del, [id]: now}; }
  const res = await fetch(`${env.SB_URL}/rest/v1/user_settings?on_conflict=key`, {
    method: 'POST',
    headers: {...sbHeaders(env), Prefer: 'return=minimal,resolution=merge-duplicates'},
    body: JSON.stringify({key, value: doc, updated_at: new Date(now).toISOString()}),
  });
  if (!res.ok) throw new Error(`Supabase 저장 HTTP ${res.status}`);
}

async function getJson(url) {
  const res = await fetch(url, {headers: upstreamHeaders(new URL(url).hostname.replace(/^www\./, ''))});
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

/* ── 매일 아침 ───────────────────────────────────────────── */
async function runDaily(env) {
  const sections = [];
  for (const [name, check] of [['관심 아파트', checkApts], ['법령 개정', checkLaws], ['새 노동 자료', laborLines]]) {
    try {
      const lines = await check(env);
      if (lines.length) sections.push(`[${name}]\n${lines.join('\n')}`);
    } catch (e) {
      console.error(name, e.message);
      sections.push(`[${name}]\n확인하지 못했습니다 (${e.message})`);
    }
  }
  if (sections.length) await sendTelegram(env, sections.join('\n\n'));
  // 뉴스는 양이 많아, 앞의 알림을 먼저 보낸 뒤 따로 처리한다
  try {
    const lines = await checkNews(env);
    if (lines.length) await sendTelegram(env, `[내 키워드 뉴스]\n${lines.join('\n\n')}`);
  } catch (e) { console.error('뉴스', e.message); }
}

function wonText(manwon) {
  const uk = Math.floor(manwon / 10000), rest = manwon % 10000;
  return [uk ? `${uk}억` : '', rest ? `${rest.toLocaleString('ko-KR')}만` : ''].filter(Boolean).join(' ') + '원';
}
const ymd = d => `${d.slice(0, 4)}.${d.slice(4, 6)}.${d.slice(6, 8)}`;
const pad = n => String(n).padStart(2, '0');

function recentMonths(n) {
  const kst = new Date(Date.now() + 9 * 3600000);
  return Array.from({length: n}, (_, i) => {
    const d = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth() - i, 1));
    return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}`;
  });
}

async function fetchTrades(env, gu, ym) {
  const data = await getJson(`https://apis.data.go.kr/1613000/RTMSDataSvcAptTrade/getRTMSDataSvcAptTrade?serviceKey=${env.RE_KEY}&pageNo=1&numOfRows=1000&LAWD_CD=${gu}&DEAL_YMD=${ym}&_type=json`);
  const rc = data?.response?.header?.resultCode;
  if (rc !== '000' && rc !== '00') throw new Error(data?.response?.header?.resultMsg || `오류코드 ${rc}`);
  const items = data.response.body?.items?.item;
  return (!items ? [] : Array.isArray(items) ? items : [items]).map(x => ({
    aptNm: String(x.aptNm || '').trim(), dong: String(x.umdNm || '').trim(),
    amount: parseInt(String(x.dealAmount || '0').replace(/,/g, '')), area: parseFloat(x.excluUseAr || 0), floor: String(x.floor || ''),
    dealDate: `${x.dealYear}${pad(x.dealMonth)}${pad(x.dealDay)}`,
    cancelled: String(x.cdealType || '').trim().toUpperCase() === 'O',
  }));
}

const tradeKey = t => [t.dealDate, t.amount, t.floor, t.area].join('|');

// index.html의 applyWatchTrades와 같은 규칙
function applyWatchTrades(w, trades) {
  const hits = trades.filter(t => t.aptNm === w.name && t.dong === w.dong && t.amount > 0).sort((a, b) => b.dealDate.localeCompare(a.dealDate));
  const live = hits.filter(t => !t.cancelled), lines = [];
  const fresh = w.known ? live.filter(t => !w.known.includes(tradeKey(t))) : live.filter(t => t.dealDate > (w.lastDealDate || ''));
  fresh.forEach(t => lines.push(`${w.name} 새 거래 ${wonText(t.amount)} (${ymd(t.dealDate)}, 전용 ${t.area}㎡, ${t.floor}층)`));
  hits.filter(t => t.cancelled && w.known?.includes(tradeKey(t)))
    .forEach(t => lines.push(`${w.name} 거래 해제 ${wonText(t.amount)} (${ymd(t.dealDate)}, ${t.floor}층)`));
  const known = live.map(tradeKey).sort(), next = {...w, known};
  const lastVoid = hits.some(t => t.cancelled && t.dealDate === w.lastDealDate && t.amount === w.lastAmount);
  if (live[0] && (lastVoid || live[0].dealDate >= (w.lastDealDate || ''))) { next.lastDealDate = live[0].dealDate; next.lastAmount = live[0].amount; }
  if (fresh.length) next.newAt = Date.now();
  return {lines, next, changed: JSON.stringify(known) !== JSON.stringify(w.known)};
}

async function checkApts(env) {
  const store = await readStore(env, 'watched_apts'), entries = Object.entries(store.items);
  const lines = [], update = {}, failed = [];
  for (const gu of new Set(entries.map(([, x]) => x.d.guCode))) {
    let trades;
    try { trades = (await Promise.all(recentMonths(2).map(ym => fetchTrades(env, gu, ym)))).flat(); }
    catch (e) { failed.push(e.message); continue; }
    entries.filter(([, x]) => x.d.guCode === gu).forEach(([id, x]) => {
      const res = applyWatchTrades(x.d, trades);
      lines.push(...res.lines);
      if (res.changed) update[id] = res.next;
    });
  }
  if (Object.keys(update).length) await writeStore(env, 'watched_apts', store, {update});
  if (failed.length) lines.push(`일부 자치구를 확인하지 못했습니다 (${failed[0]})`);
  return lines;
}

async function checkLaws(env) {
  if (!env.LAW_OC) return [];
  const store = await readStore(env, 'law_favorites'), lines = [], update = {};
  for (const [id, {d: f}] of Object.entries(store.items)) {
    try {
      const data = await getJson(`http://www.law.go.kr/DRF/lawSearch.do?OC=${encodeURIComponent(env.LAW_OC)}&target=law&type=JSON&query=${encodeURIComponent(f.name)}&display=100`);
      const raw = data?.LawSearch?.law || [], list = Array.isArray(raw) ? raw : [raw];
      const cur = list.find(l => l.법령ID && String(l.법령ID) === String(f.lawId)) || list.find(l => l.법령명한글 === f.name);
      const mst = String(cur?.법령일련번호 || ''), eff = String(cur?.시행일자 || '');
      if (!mst || !eff || (mst === String(f.mst) && eff === String(f.effDate)) || eff < String(f.effDate || '')) continue;
      update[id] = {...f, prev: {mst: f.mst, effDate: f.effDate}, mst, effDate: eff, name: cur.법령명한글, kind: cur.제개정구분명, amendedAt: Date.now(), seen: false};
      lines.push(`${cur.법령명한글} ${cur.제개정구분명 || '개정'}, ${ymd(eff)} 시행\nhttps://www.law.go.kr/lsInfoP.do?lsiSeq=${mst}`);
    } catch (e) { console.error('법령', f.name, e.message); }
  }
  if (lines.length) await writeStore(env, 'law_favorites', store, {update});
  return lines;
}

/* 노동 판례·해석: index.html의 기본 조회(laborStreams)와 같아야 한다 */
const LABOR_STREAMS = {
  prec: ['근로기준법', '노동조합 및 노동관계조정법', '산업재해보상보험법', '근로자퇴직급여 보장법', '기간제 및 단시간근로자 보호 등에 관한 법률', '산업안전보건법'].map(JO => ['prec', {JO}]),
  expc: [['moelCgmExpc', {}], ...['근로', '고용보험', '산업안전보건법'].map(query => ['expc', {query}])],
  nlrc: [['nlrc', {}]],
  comp: [['iaciac', {}], ['eiac', {}]],
  decc: ['근로', '고용', '산업재해', '산재보험'].map(query => ['decc', {query}]),
};
const LABOR_LABEL = {prec: '판례', expc: '행정해석', nlrc: '노동위원회', comp: '산재·고용보험', decc: '행정심판'};
const LABOR_KEEP = 7 * 86400000;

async function fetchLabor(env, target, params) {
  const data = await getJson(`http://www.law.go.kr/DRF/lawSearch.do?OC=${encodeURIComponent(env.LAW_OC)}&type=JSON&${new URLSearchParams({target, sort: 'ddes', display: 20, page: 1, ...params})}`);
  if (typeof data?.result === 'string') throw new Error(data.result);
  const root = Object.values(data || {}).find(v => v && typeof v === 'object');
  const raw = Object.values(root || {}).find(v => v && typeof v === 'object');
  const pick = (it, keys) => String(keys.map(k => it[k]).find(v => v !== undefined && v !== null && v !== '') ?? '');
  return (Array.isArray(raw) ? raw : raw ? [raw] : []).map(it => {
    const id = String(it[Object.keys(it).find(k => /일련번호$/.test(k))] || '').replace(/[^\w-]/g, '');
    const date = pick(it, ['선고일자', '회신일자', '해석일자', '결정일자', '의결일자', '판정일자', '의결일', '등록일']).replace(/\D/g, '');
    return {id: id && `${target}|${id}`, title: pick(it, ['사건명', '안건명', '제목', '사건']).replace(/<[^>]*>/g, '').trim() || '제목 없음', date: date.length === 8 && +date ? date : ''};
  }).filter(it => it.id);
}

// 앱에서 노동 판례·해석을 한 번 열면 기준 목록이 생기고, 그 뒤로 처음 보는 번호가 새 자료다
async function findLabor(env) {
  if (!env.LAW_OC) return;
  const store = await readStore(env, 'labor_seen'), update = {}, now = Date.now();
  await Promise.all(Object.entries(store.items).filter(([k]) => LABOR_STREAMS[k]).map(async ([k, {d: cur}]) => {
    try {
      const items = [...new Map((await Promise.all(LABOR_STREAMS[k].map(([t, p]) => fetchLabor(env, t, p)))).flat().map(it => [it.id, it])).values()];
      const known = new Set(cur.ids), fresh = items.filter(it => !known.has(it.id) && (!it.date || it.date >= cur.min)).sort((a, b) => b.date.localeCompare(a.date));
      if (!fresh.length) return;
      const news = [...fresh.map(it => ({...it, at: now, w: 1})), ...cur.news].filter(n => now - n.at < LABOR_KEEP).slice(0, 60);
      update[k] = {...cur, ids: [...fresh.map(it => it.id), ...cur.ids].slice(0, 600), news, seen: false};
    } catch (e) { console.error('노동 자료', k, e.message); }
  }));
  if (Object.keys(update).length) await writeStore(env, 'labor_seen', store, {update});
}

async function laborLines(env) {
  const store = await readStore(env, 'labor_seen'), since = Date.now() - 2 * 3600000;
  return Object.values(store.items).filter(x => !x.d.seen).flatMap(({d}) => {
    const news = d.news.filter(n => n.w && n.at > since);
    return news.length ? [`${LABOR_LABEL[d.k]} ${news.length}건`, ...news.slice(0, 3).map(n => `- ${n.title}${n.date ? ` (${ymd(n.date)})` : ''}`)] : [];
  });
}

const NEWS_FEEDS = [
  'https://www.yna.co.kr/rss/news.xml',
  'https://www.yna.co.kr/rss/politics.xml',
  'https://www.yna.co.kr/rss/economy.xml',
  'https://www.yna.co.kr/rss/market.xml',
  'https://www.yna.co.kr/rss/industry.xml',
  'https://www.yna.co.kr/rss/society.xml',
  'https://www.yna.co.kr/rss/international.xml',
  'https://www.yna.co.kr/rss/culture.xml',
  'https://www.yna.co.kr/rss/health.xml',
  'https://www.hankyung.com/feed/economy',
  'https://www.hankyung.com/feed/finance',
  'https://www.hankyung.com/feed/realestate',
  'https://www.mk.co.kr/rss/30100041/',
  'https://www.mk.co.kr/rss/50200011/',
  'https://www.labortoday.co.kr/rss/allArticle.xml',
];

async function checkNews(env) {
  const store = await readStore(env, 'news_keywords'), words = Object.values(store.items).map(x => String(x.d));
  if (!words.length) return [];
  const since = Date.now() - 24 * 3600000, found = new Map();
  await Promise.allSettled(NEWS_FEEDS.map(async url => {
    const res = await fetch(url, {headers: upstreamHeaders(new URL(url).hostname)});
    if (!res.ok) return;
    for (const [, item] of (await res.text()).matchAll(/<item[\s>]([\s\S]*?)<\/item>/g)) {
      const tag = name => (item.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`)) || [])[1]?.replace(/<!\[CDATA\[|\]\]>/g, '').trim() || '';
      const title = tag('title').replace(/<[^>]*>/g, '').replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      const at = Date.parse(tag('pubDate'));
      if (at && at < since) continue;
      const word = words.find(w => title.toLowerCase().includes(w.toLowerCase()));
      if (word && !found.has(title.slice(0, 24))) found.set(title.slice(0, 24), `${word}: ${title}\n${tag('link')}`);
    }
  }));
  return [...found.values()].slice(0, 10);
}

/* ── 가격 알림 ───────────────────────────────────────────── */
async function quote(symbol) {
  try {
    const data = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=5d`);
    const m = data?.chart?.result?.[0]?.meta;
    return m?.regularMarketPrice ? {price: m.regularMarketPrice, time: m.regularMarketTime || 0} : null;
  } catch { return null; }
}

async function runPrices(env, at) {
  let used = 0;
  try { used = await runPriceAlerts(env); } catch (e) { console.error('가격 알림', e.message); }
  await runHoldPrices(env, at, 40 - used);
}

// 돌려주는 값은 쓴 요청 수의 어림이다. 한 번에 보낼 수 있는 요청이 50개라 나머지를 보유 종목이 쓴다
async function runPriceAlerts(env) {
  const store = await readStore(env, 'price_alerts'), fired = [], lines = [];
  await Promise.all(Object.entries(store.items).slice(0, 20).map(async ([id, {d: a}]) => {
    const kr = /^\d{6}$/.test(a.code);
    // 코스피·코스닥 중 더 최근 시세가 있는 쪽
    const q = kr ? (await Promise.all([quote(`${a.code}.KS`), quote(`${a.code}.KQ`)])).filter(Boolean).sort((x, y) => y.time - x.time)[0] : await quote(a.code);
    if (!q || !(a.cond === 'below' ? q.price <= a.price : q.price >= a.price)) return;
    const unit = v => kr ? `${v.toLocaleString('ko-KR')}원` : `$${v}`;
    fired.push(id);
    lines.push(`${a.name} ${unit(q.price)} (목표 ${unit(a.price)} ${a.cond === 'below' ? '이하' : '이상'})`);
  }));
  const used = 1 + Object.values(store.items).slice(0, 20).reduce((t, {d: a}) => t + (/^\d{6}$/.test(a.code) ? 2 : 1), 0);
  if (!lines.length) return used;
  await sendTelegram(env, `[가격 알림]\n${lines.join('\n')}`);
  await writeStore(env, 'price_alerts', store, {remove: fired});
  return used + 3;
}

/* ── 보유 종목 알림 ──────────────────────────────────────────
   앱이 hold_alerts에 넣어 둔 종목만 본다. 수량과 금액은 받지 않는다.
     {k 코드, n 이름, s 시세 기호, v 앱의 판단, d 판단한 날, t 테마의 지수 대비 %p, l: {earn, news, safe}}
   가격으로 매기는 추세와 상대 강도는 여기서 새로 셈하고, 실적·재무·소식은 앱이 마지막으로 매긴 점수를 쓴다.
   계산은 index.html의 holdPrice, holdTrend, holdPower, judgeHold와 같아야 한다 */
const HOLD_STATE = 'hold_alert_state';   // {at, items: {코드: {v, side, days, long, stop, on, d}}}
const HOLD_BAND = .005;                  // 평균선에 붙어 오르내릴 때 여러 번 알리지 않도록 0.5%를 넘어서야 바뀐 것으로 본다
const HOLD_WEIGHT = {trend: 30, power: 15, earn: 25, safe: 15, news: 15};
const mean = a => a.reduce((t, v) => t + v, 0) / a.length, clamp1 = v => Math.max(-1, Math.min(1, v));

async function readState(env) {
  const res = await fetch(`${env.SB_URL}/rest/v1/user_settings?key=eq.${HOLD_STATE}&limit=1`, {headers: sbHeaders(env)});
  if (!res.ok) throw new Error(`Supabase HTTP ${res.status}`);
  return (await res.json())[0]?.value || {items: {}};
}
async function writeState(env, value) {
  const res = await fetch(`${env.SB_URL}/rest/v1/user_settings?on_conflict=key`, {
    method: 'POST',
    headers: {...sbHeaders(env), Prefer: 'return=minimal,resolution=merge-duplicates'},
    body: JSON.stringify({key: HOLD_STATE, value, updated_at: new Date().toISOString()}),
  });
  if (!res.ok) throw new Error(`Supabase 저장 HTTP ${res.status}`);
}

async function yearBars(symbol) {
  const data = await getJson(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=1y`);
  const r = data?.chart?.result?.[0], q = r?.indicators?.quote?.[0] || {}, out = {t: [], c: [], h: [], l: []};
  (r?.timestamp || []).forEach((t, i) => {
    if (q.close?.[i] == null) return;
    out.t.push(new Date((t + (r.meta.gmtoffset || 0)) * 1000).toISOString().slice(0, 10));
    out.c.push(q.close[i]); out.h.push(q.high?.[i] ?? q.close[i]); out.l.push(q.low?.[i] ?? q.close[i]);
  });
  return out;
}

function holdLevels(b, base, theme) {
  const c = b.c, n = c.length, p = c[n - 1];
  if (n < 71) return null;
  const by = new Map(base.t.map((t, i) => [t, base.c[i]]));
  let last = base.c[0];
  const ix = b.t.map(t => last = by.get(t) ?? last);
  const sma = (k, back = 0) => n >= k + back ? mean(c.slice(n - k - back, n - back)) : null;
  const rel = (from, to = 0) => ((c[n - 1 - to] / c[n - 1 - from]) - (ix[n - 1 - to] / ix[n - 1 - from])) * 100;
  const s50 = sma(50), s200 = sma(200), was200 = sma(200, 21), was50 = sma(50, 21);
  const up200 = was200 && s200 / was200 - 1, up50 = was50 && s50 / was50 - 1;
  const atr = mean(c.map((v, i) => i ? Math.max(b.h[i] - b.l[i], Math.abs(b.h[i] - c[i - 1]), Math.abs(b.l[i] - c[i - 1])) : 0).slice(-22));
  const trend = s200 ? clamp1((p > s200 ? .4 : -.4) + (up200 == null ? 0 : up200 > 0 ? .2 : -.2) + (p > s50 ? .2 : -.2) + (s50 > s200 ? .2 : -.2)) : (p > s50 ? .3 : -.3) + (up50 > 0 ? .2 : -.2);
  const parts = [[n > 147 ? rel(147, 21) : null, 30, .5], [rel(Math.min(63, n - 1)), 20, .3], [theme, 15, .2]].filter(x => x[0] != null);
  const power = clamp1(parts.reduce((t, [v, by1, k]) => t + clamp1(v / by1) * k, 0) / parts.reduce((t, x) => t + x[2], 0));
  return {p, n, long: s200 || s50, days: s200 ? 200 : 50, stop: Math.max(...b.h.slice(-22)) - 3 * atr, trend, power, broken: s200 ? p < s200 && up200 < 0 : p < s50 && up50 < 0};
}

function holdSell(x, l = {}) {
  const lens = {trend: x.trend, power: x.power, ...l}, on = Object.keys(HOLD_WEIGHT).filter(k => lens[k] != null), w = on.reduce((t, k) => t + HOLD_WEIGHT[k], 0);
  const total = Math.round(on.reduce((t, k) => t + lens[k] * HOLD_WEIGHT[k], 0) / w * 100);
  return {total, sell: w >= 55 && x.n >= 120 && x.broken && total <= -30 && ['earn', 'safe', 'news'].some(k => lens[k] != null && lens[k] <= -.2)};
}

const holdUnit = (s, v) => /\.K[SQ]$/.test(s) ? `${Math.round(v).toLocaleString('ko-KR')}원` : `$${v.toFixed(2)}`;

// 기준 가격을 넘나들었는지 보고 s를 고친다
function holdCross(a, s, p) {
  const f = v => holdUnit(a.s, v), out = [];
  if (s.side !== 'dn' && p < s.long * (1 - HOLD_BAND)) {
    if (s.side) out.push(`${a.n} ${f(p)}: 추세가 꺾이는 신호. ${s.days}일 평균 ${f(s.long)} 아래로 내려갔습니다`);
    s.side = 'dn';
  } else if (s.side !== 'up' && p > s.long * (1 + HOLD_BAND)) {
    if (s.side) out.push(`${a.n} ${f(p)}: 다시 좋아지는 신호. ${s.days}일 평균 ${f(s.long)} 위로 올라섰습니다`);
    s.side = 'up';
  }
  if (s.on && p <= s.stop) {
    s.on = false;
    if (!out.length) out.push(`${a.n} ${f(p)}: 먼저 볼 가격 ${f(s.stop)}에 닿았습니다 (한 달 고점에서 하루 변동폭의 3배를 뺀 값)`);
  }
  return out;
}

const HOLD_TAIL = '앱의 보유 진단에서 이유를 확인하세요. 규칙이 낸 신호이며 투자 권유가 아닙니다.';

async function runHoldDaily(env) {
  const list = Object.values((await readStore(env, 'hold_alerts')).items).map(x => x.d).slice(0, 35);
  if (!list.length) return;
  const state = await readState(env), next = {}, lines = [], today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
  const [ks, us] = await Promise.all(['^KS11', '^GSPC'].map(yearBars));
  let failed = 0;
  for (let i = 0; i < list.length; i += 5) await Promise.all(list.slice(i, i + 5).map(async a => {
    const was = state.items?.[a.k];
    try {
      const x = holdLevels(await yearBars(a.s), /\.K[SQ]$/.test(a.s) ? ks : us, a.t);
      if (!x) return;
      const {total, sell} = holdSell(x, a.l), s = {...was, long: +x.long.toFixed(4), stop: +x.stop.toFixed(4), days: x.days, d: today};
      const out = holdCross(a, s, x.p);
      s.on = x.p > x.stop && x.stop > x.long;   // 평균선보다 위에 있을 때만 먼저 볼 가격으로 쓴다
      // 앱에서 이미 매도 검토를 본 종목은 다시 알리지 않는다
      const seen = was?.v === 'sell' || a.v === 'sell' && a.d >= (was?.d || '');
      if (sell && !seen) out.push(`${a.n} ${holdUnit(a.s, x.p)}: 매도 검토로 바뀌었습니다 (종합 ${total}점)${Date.parse(today) - Date.parse(a.d) > 14 * 86400000 ? `. 실적과 소식은 ${a.d}에 본 자료입니다` : ''}`);
      s.v = sell ? 'sell' : 'keep';
      next[a.k] = s;
      lines.push(...out);
    } catch (e) { failed++; if (was) next[a.k] = was; console.error('보유 종목', a.k, e.message); }
  }));
  if (lines.length) await sendTelegram(env, `[보유 종목]\n${lines.join('\n')}\n\n${HOLD_TAIL}`);
  await writeState(env, {at: Date.now(), failed, items: next});
}

// 장이 열린 시장의 종목만 본다 (UTC 기준. 미국은 서머타임을 모두 덮는다)
function openMarkets(at) {
  const m = at.getUTCHours() * 60 + at.getUTCMinutes(), day = at.getUTCDay();
  if (day === 0 || day === 6) return [];
  return [m >= 0 && m <= 7 * 60 ? 'kr' : '', m >= 13 * 60 + 30 && m <= 21 * 60 + 30 ? 'us' : ''].filter(Boolean);
}

async function runHoldPrices(env, at, room) {
  const open = openMarkets(at);
  if (!open.length || room < 6) return;
  const all = Object.values((await readStore(env, 'hold_alerts')).items).map(x => x.d).filter(a => open.includes(/\.K[SQ]$/.test(a.s) ? 'kr' : 'us'));
  if (!all.length) return;
  const state = await readState(env), many = Math.min(all.length, room - 5), from = all.length > many ? Math.floor(at / 1800000) * many % all.length : 0;
  const lines = [];
  await Promise.all([...all, ...all].slice(from, from + many).map(async a => {
    const s = state.items?.[a.k];
    if (!s?.long) return;
    const q = await quote(a.s);
    if (q) lines.push(...holdCross(a, s, q.price));
  }));
  if (!lines.length) return;
  await sendTelegram(env, `[보유 종목]\n${lines.join('\n')}\n\n${HOLD_TAIL}`);
  await writeState(env, state);
}

/* ── 연결 점검 ───────────────────────────────────────────── */
async function selfCheck(env) {
  const out = {};
  const run = async (name, fn) => { try { out[name] = await fn() || '정상'; } catch (e) { out[name] = `실패: ${e.message}`; } };
  await run('Supabase', async () => {
    const count = async k => Object.keys((await readStore(env, k)).items).length;
    return `정상 (관심 아파트 ${await count('watched_apts')}, 법령 ${await count('law_favorites')}, 가격 알림 ${await count('price_alerts')}, 키워드 ${await count('news_keywords')})`;
  });
  await run('보유 종목', async () => {
    const n = Object.keys((await readStore(env, 'hold_alerts')).items).length, {at} = await readState(env);
    return `정상 (${n}종목, ${at ? `마지막 확인 ${new Date(at + 9 * 3600000).toISOString().slice(0, 16).replace('T', ' ')}` : '아직 확인 전, 매일 오전 8시에 시작'})`;
  });
  await run('실거래가', async () => { await fetchTrades(env, '11215', recentMonths(2)[1]); });
  await run('법령', async () => {
    const d = await getJson(`http://www.law.go.kr/DRF/lawSearch.do?OC=${encodeURIComponent(env.LAW_OC || '')}&target=law&type=JSON&query=${encodeURIComponent('민법')}&display=1`);
    if (!d?.LawSearch?.law) throw new Error('응답에 법령이 없습니다. LAW_OC를 확인해 주세요');
  });
  for (const [k, label] of Object.entries(LABOR_LABEL)) await run(`노동 ${label}`, async () => {
    const [t, p] = LABOR_STREAMS[k][0], list = await fetchLabor(env, t, p);
    if (!list.length) throw new Error('자료가 없습니다. 법제처 OPEN API 신청에 이 자료가 있는지 확인해 주세요');
  });
  await run('텔레그램', () => sendTelegram(env, 'NEWSTAND 알림 연결을 확인했습니다.'));
  return out;
}
