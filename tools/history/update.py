"""history.json(비슷했던 과거)을 새로 만든다. 표준 라이브러리만 쓴다.

update.py            빠짐없이 받았을 때만 history.json을 바꾼다. 모자라면 그대로 두고 3으로 끝난다
update.py --check    GDELT와 Yahoo에 닿는지만 본다. 파일은 바꾸지 않는다
"""
import argparse, bisect, datetime as dt, json, os, re, statistics as st, sys, time, urllib.error, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'history.json')
CFG = json.load(open(os.path.join(HERE, 'config.json'), encoding='utf-8'))
FIRST = dt.date(2017, 1, 6)
BREAK = dt.date(2018, 7, 20)   # 이 무렵 GDELT 집계 방식이 바뀌어 그 전 기사량은 쓰지 않는다
AHEAD, SOON, MIN_ARTICLES, MIN_STOCKS = 13, 4, 40, 3   # 결과는 석 달 뒤와 한 달 뒤, 두 번 본다
UA = {'User-Agent': 'Mozilla/5.0 (compatible; weekly-history-update)'}


def last_friday(today):
    """기사가 모두 모이도록 하루가 지난 금요일"""
    d = today - dt.timedelta(1)
    return d - dt.timedelta((d.weekday() - 4) % 7)


def get(url, timeout):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
        return r.read()


def fetch_news(queries, end, limit, cache=None):
    """한 번에 하나씩, 간격을 두고 받는다. 거절되면 다음 주제로 넘어가고 빠진 것만 다시 돈다"""
    out, stop = {}, time.monotonic() + limit
    while len(out) < len(queries) and time.monotonic() < stop:
        for name, q in queries.items():
            if name in out or time.monotonic() >= stop:
                continue
            url = 'https://api.gdeltproject.org/api/v2/doc/doc?' + urllib.parse.urlencode({'query': q, 'mode': 'timelinevolraw', 'format': 'json',
                  'startdatetime': f'{BREAK:%Y%m%d}000000', 'enddatetime': f'{end:%Y%m%d}235959'})
            try:
                rows = json.loads(get(url, 90))['timeline'][0]['data']
                out[name] = {dt.date(int(r['date'][:4]), int(r['date'][4:6]), int(r['date'][6:8])): r['value'] for r in rows}
                print(f'기사량 {name}: {len(rows)}일', flush=True)
                time.sleep(10)
            except Exception as e:
                print(f'기사량 {name}: 실패 ({type(e).__name__} {getattr(e, "code", "")})', flush=True)
                time.sleep(20)
    return out


def fetch_price(sym):
    now = int(time.time())
    url = f'https://query1.finance.yahoo.com/v8/finance/chart/{urllib.parse.quote(sym)}?interval=1d&period1=1483228800&period2={now}'
    for wait in (5, 20, 60, 0):
        try:
            r = json.loads(get(url, 30))['chart']['result'][0]
            rows = [(dt.datetime.fromtimestamp(t, dt.timezone.utc).date(), c) for t, c in zip(r['timestamp'], r['indicators']['quote'][0]['close']) if c]
            if rows:
                return rows
        except Exception as e:
            print(f'주가 {sym}: 실패 ({type(e).__name__} {getattr(e, "code", "")})', flush=True)
        time.sleep(wait)
    return None


def weekly_price(rows, weeks):
    days = [d for d, _ in rows]
    out = []
    for w in weeks:
        i = bisect.bisect_right(days, w) - 1
        out.append(rows[i][1] if i >= 0 and (w - days[i]).days <= 10 else None)
    return out


def weekly_news(days, weeks):
    """금요일마다 앞선 28일의 기사 수. 자료가 있는 날이 20일보다 적으면 비운다"""
    out = []
    for w in weeks:
        v = [days.get(w - dt.timedelta(i)) for i in range(28)]
        v = [x for x in v if x is not None]
        out.append(sum(v) if w - dt.timedelta(27) >= BREAK and len(v) >= 20 else None)
    return out


def covered(days, weeks):
    """전체 기사 수집이 제대로 된 주인가. 하루 평균이 앞선 1년 중간값의 절반보다 적으면 수집 장애로 본다"""
    avg = []
    for w in weeks:
        v = [days[d] for d in (w - dt.timedelta(i) for i in range(28)) if d in days]
        avg.append(sum(v) / len(v) if w - dt.timedelta(27) >= BREAK and len(v) >= 20 else None)
    out = []
    for i, a in enumerate(avg):
        h = [x for x in avg[max(0, i - 52):max(0, i - 3)] if x is not None]
        out.append(a is not None and (len(h) < 8 or a >= st.median(h) / 2))
    return out


def spikes(share, count, start):
    """최근 4주 비중이 앞선 1년 중간값의 1.5배이고 상위 10%인 주. 13주 안에 겹치면 한 번으로 센다"""
    out, last = [], -99
    for i in range(start, len(share)):
        h = sorted(x for x in share[i - 52:i - 3] if x is not None)
        c = sorted(x for x in count[i - 52:i - 3] if x)
        if share[i] is None or len(h) < 30 or count[i] < MIN_ARTICLES or c[len(c) // 2] < MIN_ARTICLES:
            continue
        m = h[len(h) // 2]
        if m > 0 and share[i] >= 1.5 * m and share[i] >= h[int(len(h) * .9)] and i - last >= AHEAD:
            out.append(i)
            last = i
    return out


def ahead(price, index, i, n):
    """n주 뒤까지의 수익률에서 지수 수익률을 뺀 값"""
    j = i + n
    if j >= len(price) or None in (price[i], price[j], index[i], index[j]):
        return None
    return (price[j] / price[i] - index[j] / index[i]) * 100


def app_themes():
    """앱의 테마별 종목 코드"""
    src = open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()
    src = src[src.index('const HOLD_THEMES = {'):]
    src = src[:src.index('\n};')]
    return {m[1]: re.findall(r"'?([A-Z0-9.\-]+)'?\s*:\s*['\"]", m[2]) for m in re.finditer(r"^\s*'?([^':\n]+)'?:\s*\[.*?\{(.*?)\}\]", src, re.M | re.S)}


def build(news, prices, end, test):
    weeks = [FIRST + dt.timedelta(7 * i) for i in range((end - FIRST).days // 7 + 1)]
    start = next(i for i, w in enumerate(weeks) if w - dt.timedelta(27) >= BREAK) + 43
    r1 = lambda v: None if v is None else round(v, 1)
    total, good, topics = weekly_news(news['_all'], weeks), covered(news['_all'], weeks), {}
    last = max(i for i, g in enumerate(good) if g)
    for name in CFG['topics']:
        count = weekly_news(news[name], weeks)
        share = [c / t if g and c is not None and t else None for c, t, g in zip(count, total, good)]
        mid = st.median([x for x in share if x])
        topics[name] = {'few': int((count[last] or 0) < MIN_ARTICLES), 's': [None if x is None else round(x / mid * 100) for x in share], 'e': spikes(share, count, start)}
    ev = sorted({i for t in topics.values() for i in t['e']})
    P = {k: weekly_price(v, weeks) for k, v in prices.items()}
    is_kr = lambda c: bool(re.fullmatch(r'\d{6}', c))

    def results(n):
        rel = {c: [ahead(P[s], P['^KS11' if is_kr(c) else '^GSPC'], i, n) for i in range(len(weeks))] for c, s in CFG['stocks'].items() if s in P}
        themes = {}
        for name, codes in app_themes().items():
            for kr in (True, False):
                group = [rel[c] for c in codes if c in rel and is_kr(c) == kr]
                if len(group) >= MIN_STOCKS:
                    rows = [[x for x in col if x is not None] for col in zip(*group)]
                    themes[('국내 ' if kr else '해외 ') + name] = [r1(st.median(v)) if len(v) >= 2 else None for v in rows]
        return {'themes': themes, 'stocks': {c: [r1(v[i]) for i in ev] for c, v in rel.items()}}

    return {'topics': topics, 'ind': {k: [None if x is None else round(x, 2) for x in P[s]] for k, s in CFG['indicators'].items()},
            **results(AHEAD), 'soon': results(SOON), 'ev': ev, 'test': test,
            'last': last, 'n': len(weeks), 'from': FIRST.isoformat(), 'to': weeks[-1].isoformat()}


def problems(new, old):
    """이전 파일과 견주어 이상하면 이유를 돌려준다"""
    out = []
    if new['to'] <= old['to']:
        out.append('새로운 주가 없음')
    for k in ('topics', 'themes', 'ind'):
        if set(old[k]) - set(new[k]):
            out.append(f'{k} 누락: {sorted(set(old[k]) - set(new[k]))}')
    if set(old.get('soon', {}).get('themes', {})) - set(new['soon']['themes']):
        out.append('한 달 뒤 테마 누락')
    if len(new['stocks']) < len(old['stocks']) - 3:
        out.append(f"종목 {len(old['stocks'])} -> {len(new['stocks'])}")
    same = kept = 0
    for k, t in old['topics'].items():
        e = new['topics'].get(k, {}).get('e', [])
        kept += sum(any(abs(i - j) <= 2 for j in e) for i in t['e'])
        same += len(t['e'])
    if same and kept / same < .8:
        out.append(f'과거 급증 시기 {same}번 가운데 {kept}번만 같음')
    if any(v[-1] is None for v in new['ind'].values()):
        out.append('최근 지표 없음')
    return out


def main():
    a = argparse.ArgumentParser()
    a.add_argument('--check', action='store_true')
    a.add_argument('--minutes', type=int, default=240)
    a = a.parse_args()
    end = last_friday(dt.datetime.now(dt.timezone.utc).date())
    queries = {'_all': 'sourcelang:korean', **{k: f'{q} sourcelang:korean' for k, q in CFG['topics'].items()}}
    if a.check:
        news = fetch_news({'관세': queries['관세']}, end, a.minutes * 60)
        rows = [fetch_price(s) for s in ('^KS11', '005930.KS', 'AAPL')]
        print('GDELT', bool(news), 'Yahoo', all(rows))
        return 0 if news and all(rows) else 3
    old = json.load(open(OUT, encoding='utf-8'))
    if old['to'] >= end.isoformat():
        print(f"이미 최신입니다 ({old['to']})")
        return 0
    prices = {}
    for s in ['^KS11', '^GSPC', *CFG['indicators'].values(), *CFG['stocks'].values()]:
        rows = fetch_price(s)
        if rows:
            prices[s] = rows
        elif s.startswith('^') or s in CFG['indicators'].values():
            print(f'꼭 필요한 {s}를 받지 못해 이전 자료를 둡니다')
            return 3
        time.sleep(1)
    news = fetch_news(queries, end, a.minutes * 60)
    if len(news) < len(queries):
        print('기사량을 다 받지 못해 이전 자료를 둡니다:', ', '.join(k for k in queries if k not in news))
        return 3
    new = build(news, prices, end, old.get('test'))
    bad = problems(new, old)
    if bad:
        print('결과가 이상해 이전 자료를 둡니다:', '; '.join(bad))
        return 3
    tmp = OUT + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        f.write(json.dumps(new, ensure_ascii=False, separators=(',', ':')))
    os.replace(tmp, OUT)
    print(f"갱신했습니다: {old['to']} -> {new['to']}")
    return 0


if __name__ == '__main__':
    sys.exit(main())
