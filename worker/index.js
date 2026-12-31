/**
 * NEWSTAND Worker
 *  1) 프록시: GET /?url=...   (뉴스 RSS, 시세, 실거래가, 법령)
 *  2) 예약 알림: 앱을 닫아도 텔레그램으로 알림
 *       매일 오전 9시(한국): 관심 아파트, 법령 개정, 뉴스 키워드
 *       오전 8시 30분: 새 노동 판례·해석을 찾아 두었다가 9시 알림에 함께 보냄
 *       30분마다: 가격 알림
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
    const at = new Date(event.scheduledTime), isLabor = at.getUTCHours() === 23 && at.getUTCMinutes() === 30;
    ctx.waitUntil(event.cron === '0 0 * * *' ? runDaily(env) : isLabor ? findLabor(env) : runPriceAlerts(env));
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
  if (!lines.length) return;
  await sendTelegram(env, `[가격 알림]\n${lines.join('\n')}`);
  await writeStore(env, 'price_alerts', store, {remove: fired});
}

/* ── 연결 점검 ───────────────────────────────────────────── */
async function selfCheck(env) {
  const out = {};
  const run = async (name, fn) => { try { out[name] = await fn() || '정상'; } catch (e) { out[name] = `실패: ${e.message}`; } };
  await run('Supabase', async () => {
    const count = async k => Object.keys((await readStore(env, k)).items).length;
    return `정상 (관심 아파트 ${await count('watched_apts')}, 법령 ${await count('law_favorites')}, 가격 알림 ${await count('price_alerts')}, 키워드 ${await count('news_keywords')})`;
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
