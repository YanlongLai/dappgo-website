#!/usr/bin/env python3
"""Writes the US stories in scripts/stories/<lang>/us/. Run: python3 scripts/stories/us/build.py && python3 scripts/stories/us/build_short.py
The shell (head, styles, header, cover, footer) comes from the Taiwan story sources. Every real number comes from
data/learn/us-closes.json, which only holds figures from our published US daily reports. The sentences were written
for those figures: if the file changes, the checks below stop the build so the text can be rewritten."""
import json, os, re, html

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
DATA = json.load(open(f'{ROOT}/data/learn/us-closes.json'))['tickers']
STORIES = f'{ROOT}/scripts/stories'
def note(lang, a=None, b=None):
    zh = lang == 'zh'; last = '最後更新：2026-12-22。' if zh else 'Last updated Dec 22, 2026.'
    if not a: return last
    day = (lambda d: d) if zh else (lambda d: f'{en_d(d)}, {d[:4]}')
    span = day(a) if a == b else (f'{a} 至 {b}' if zh else f'{day(a)} to {day(b)}')
    return (f'資料日期：{span}。資料取自 DappGo 美股每日報告。' if zh else f'Data date{"s" if a != b else ""}: {span}. Data from the DappGo US stocks daily report. ') + last
def series(sym, a, b):
    return [(d, DATA[sym][d]) for d in sorted(DATA[sym]) if a <= d <= b]
def md(d): return f'{int(d[5:7])}/{int(d[8:])}'
MON = {10: 'Oct', 11: 'Nov', 12: 'Dec'}
def en_d(d): return f'{MON[int(d[5:7])]} {int(d[8:])}'
def zh_d(d): return f'{int(d[5:7])} 月 {int(d[8:])} 日'
def money(v): return f'{v:,.2f}'
def pct(a, b): return (b / a - 1) * 100
def must(ok, what):
    if not ok: raise SystemExit('data changed: ' + what)

# ---------- facts (asserted) ----------
MS = series('MSFT', '2026-11-27', '2026-12-18')
IX = [d for d, _ in MS].index('2026-12-04'); AFTER = MS[IX:]
must(IX == 5 and len(AFTER) == 11, 'MSFT window')
must(MS[IX - 1][1]['rsi'] > 30 and MS[IX][1]['rsi'] == 27.1 and MS[IX][1]['close'] == 450.0, 'MSFT cross')
peak = max(AFTER, key=lambda r: r[1]['close']); trough = min(AFTER[1:], key=lambda r: r[1]['close'])
END = AFTER[-1]; C0 = AFTER[0][1]['close']
N0 = DATA['NVDA']['2026-11-05']; N1 = DATA['NVDA']['2026-11-19']
must(N0['rsi'] == 25.4 and N0['close'] == 181.6 and N1['close'] == 145.98, 'NVDA case')
MNOW = DATA['MSFT']['2026-12-22']

AA = series('AAPL', '2026-11-17', '2026-12-22')
must(len(AA) == 25, 'AAPL window')
CL = [x['close'] for _, x in AA]; L20 = [x['ma20'] for _, x in AA]
AD = [d for d, _ in AA]
for i in range(19, 25):
    must(abs(sum(CL[i - 19:i + 1]) / 20 - L20[i]) < 0.03, 'published 20-day line')
def ix(d): return AD.index(d)
M0, M1, S0, S1 = ix('2026-11-20'), ix('2026-12-07'), ix('2026-12-02'), ix('2026-12-16')
must(M1 - M0 == 10 and S1 - S0 == 10, 'ten sessions')
must(CL[M0 - 1] > L20[M0 - 1] and CL[M0] < L20[M0] and CL[S0 - 1] > L20[S0 - 1] and CL[S0] < L20[S0], 'both are breaks')

# ---------- svg ----------
def f(v): return f'{v:.1f}'
def cls(a, b): return 'u' if b > a else 'd' if b < a else 'flat'
def text(x, y, s, c='t2', anchor='start'):
    return f'<text class="{c}" x="{f(x)}" y="{f(y)}" text-anchor="{anchor}">{html.escape(s)}</text>'

def rsi_svg(rows, mark, t, stage):
    n = len(rows); x = lambda i: 24 + i * 312 / (n - 1)
    cl = [r[1]['close'] for r in rows]; rv = [r[1]['rsi'] for r in rows]
    lo, hi = min(cl), max(cl); py = lambda v: 140 - (v - lo) / (hi - lo) * 92
    ry = lambda v: 274 - (v - 30) * 1.5
    k = lambda i: f' data-k="{i - mark}"' if stage and i > mark else ''
    o = [text(0, 14, t['price_axis']), text(360, 14, t['legend'], anchor='end'), f'<path class="mark" d="M{f(x(mark))} 34V304"/>']
    for i in range(1, n):
        pl = ' pathLength="1"' if k(i) else ''
        o.append(f'<path{k(i)}{pl} class="{cls(cl[i-1], cl[i])}" d="M{f(x(i-1))} {f(py(cl[i-1]))}L{f(x(i))} {f(py(cl[i]))}"/>')
    labels = {0: 'start', mark: 'end', cl.index(max(cl[mark:])): 'middle', cl.index(min(cl[mark:])): 'middle', n - 1: 'end'}
    for i, a in sorted(labels.items()):
        low = cl[i] in (min(cl), min(cl[mark:])) or i == mark
        o.append(f'<g{k(i)}><circle class="dot" cx="{f(x(i))}" cy="{f(py(cl[i]))}" r="{6 if i == mark else 3.5}"/>' +
                 text(x(i) + (-6 if a == 'end' else 0), py(cl[i]) + (20 if low else -10), money(cl[i]), 'b', a) + '</g>')
    o += [text(0, 172, 'RSI'), '<rect class="zone" x="24.0" y="274.0" width="312.0" height="30.0"/>', '<path class="grid" d="M24 274.0H336"/>', text(0, 279, '30', 'b')]
    for i in range(1, n):
        pl = ' pathLength="1"' if k(i) else ''
        o.append(f'<path{k(i)}{pl} class="rsi" d="M{f(x(i-1))} {f(ry(rv[i-1]))}L{f(x(i))} {f(ry(rv[i]))}"/>')
    o.append(f'<g><circle class="dot" cx="{f(x(mark))}" cy="{f(ry(rv[mark]))}" r="5"/>' + text(x(mark) - 6, ry(rv[mark]) + 20, f'{rv[mark]:.1f}', 'b', 'end') + '</g>')
    o.append(f'<g{k(n-1)}>' + text(342, ry(rv[-1]) - 9, f'{rv[-1]:.1f}', 'b', 'end') + '</g>')
    o += [text(24, 326, md(rows[0][0])), text(x(mark), 326, md(rows[mark][0]), anchor='middle'), text(336, 326, md(rows[-1][0]), anchor='end')]
    return f'<svg viewBox="0 0 360 332" aria-hidden="true">{"".join(o)}</svg>'

def ma_svg(lo_i, hi_i, line, mark, t, stage=False, line_id='', ylo=None, yhi=None):
    """price (up/down coloured) and one average line between two indexes of the AAPL series."""
    idx = list(range(lo_i, hi_i + 1)); n = len(idx); x = lambda k: 8 + k * 344 / (n - 1)
    vals = [CL[i] for i in idx] + [line[i] for i in idx if line[i] is not None]
    lo, hi = ylo or min(vals), yhi or max(vals); y = lambda v: 164 - (v - lo) / (hi - lo) * 120
    m = mark - lo_i
    k = lambda j: f' data-k="{j - m}" pathLength="1"' if stage and j > m else ''
    o = [text(0, 14, t['price_axis']), text(360, 14, t['ma_legend'], anchor='end'), f'<path class="mark" d="M{f(x(m))} 30V188"/>']
    d = ''.join(f'{"L" if j else "M"}{f(x(j))} {f(y(line[i]))}' for j, i in enumerate(idx))
    o.append(f'<path class="ma"{line_id} d="{d}"/>')
    for j in range(1, n):
        a, b = CL[idx[j - 1]], CL[idx[j]]
        o.append(f'<path{k(j)} class="{cls(a, b)}" d="M{f(x(j-1))} {f(y(a))}L{f(x(j))} {f(y(b))}"/>')
    o.append(f'<circle class="dot" cx="{f(x(m))}" cy="{f(y(CL[mark]))}" r="6"/>' + text(x(m), y(CL[mark]) + 22, money(CL[mark]), 'b', 'middle' if m else 'start'))
    o.append(f'<g{" data-k=" + chr(34) + str(n - 1 - m) + chr(34) if stage else ""}><circle class="dot" cx="{f(x(n-1))}" cy="{f(y(CL[hi_i]))}" r="3.5"/>' + text(354, y(CL[hi_i]) + (20 if CL[hi_i] < line[hi_i] else -10), money(CL[hi_i]), 'b', 'end') + '</g>')
    o += [text(8, 212, md(AD[lo_i])), text(x(m), 212, md(AD[mark]), anchor='middle') if m else '', text(352, 212, md(AD[hi_i]), anchor='end')]
    return f'<svg viewBox="0 0 360 222" aria-hidden="true">{"".join(o)}</svg>'

def table(head, rows):
    return '<div class="table-scroll"><table class="data"><thead><tr>' + ''.join(f'<th scope="col">{h}</th>' for h in head) + '</tr></thead><tbody>' + \
        ''.join(f'<tr><th scope="row">{r[0]}</th>' + ''.join(f'<td>{c}</td>' for c in r[1:]) + '</tr>' for r in rows) + '</tbody></table></div>'

def app_block(t, slug, lang):
    tag = f'web-learn-{slug}-us-story-{"en-" if lang == "en" else ""}end'
    return f'''<aside class="cta app" aria-labelledby="cta-h">
        <h3 id="cta-h">{t['cta_h']}</h3>
        <p>{t['cta_p']}</p>
        <p class="stores"><a data-store="ios" data-store-position="end" href="https://apps.apple.com/app/id6768116546?pt=128886683&amp;ct={tag}&amp;mt=8" rel="noopener"><img src="/assets/store-badges/app-store-official.svg" alt="{t['ios_alt']}" width="132" height="44"></a><a data-store="android" data-store-position="end" href="https://play.google.com/store/apps/details?id=com.dappgo.usstocksapp&amp;referrer=utm_source%3Dweb%26utm_medium%3Dlearn-{slug}-us-story-{lang}-end" rel="noopener"><img src="/assets/store-badges/google-play-official.svg" alt="{t['and_alt']}" width="149" height="44"></a></p>
        <p class="fine">{t['cta_fine']}</p>
      </aside>'''

def common(lang):
    zh = lang == 'zh'
    return dict(
        price_axis='收盤價（美元）' if zh else 'Close (US$)', ma_legend='粗線＝均線　綠＝漲　紅＝跌' if zh else 'thick line = average', legend='綠＝漲　紅＝跌' if zh else 'green = up　red = down',
        higher='比較高' if zh else 'Higher', lower='比較低' if zh else 'Lower', guess='先猜一下' if zh else 'Take a guess',
        prev='上一天' if zh else 'Back', play='播放' if zh else 'Play', next='下一天' if zh else 'Next',
        cta_h='換你查一檔' if zh else 'Look up one yourself',
        ios_alt='在 App Store 下載 DappGo 美股' if zh else 'Download DappGo US stocks on the App Store',
        and_alt='在 Google Play 下載 DappGo 美股' if zh else 'Get DappGo US stocks on Google Play',
        cta_fine='免費下載，含廣告。用收盤後資料，不是即時報價。' if zh else 'Free to download, with ads. End-of-day data, not live quotes.',
        can='它能回答：' if zh else 'It can tell you: ', cannot='它不能回答：' if zh else 'It can’t tell you: ',
        full='詳細數據' if zh else 'The numbers', now='現在呢？' if zh else 'Where is it now?',
        more='延伸閱讀' if zh else 'Keep reading', tw='看台股的例子 →' if zh else 'See the Taiwan example →',
        note='原型，未公開。最後更新：2026-12-22。' if zh else 'Prototype, not published. Last updated Dec 22, 2026.',
        source='股價和指標取自 DappGo 美股每日報告（收盤後資料）。' if zh else 'Prices and indicators come from the DappGo US stocks daily report (end-of-day data).')

def guess_block(t, q, ans):
    return f'''<div class="guess" id="gs" role="group" aria-labelledby="gs-q"><p class="gs-k">{t['guess']}</p><p class="gs-q" id="gs-q">{q}</p>
      <p class="gs-b"><button type="button" class="btn" aria-pressed="false">{t['higher']}</button><button type="button" class="btn" aria-pressed="false">{t['lower']}</button></p>
      <p class="gs-r" id="gs-r" role="status"><span id="gs-you"></span><span class="gs-ans">{ans}</span></p></div>'''

def wrap_up(t, lang, slug):
    text = note(lang, '2026-11-05' if slug == 'rsi' else '2026-11-17', '2026-12-22')
    return (f'<section class="more" aria-labelledby="more-h"><h2 id="more-h">{t["more"]}</h2>\n      <!--related-->\n      </section>\n      </div>\n      <p class="note">{text}</p>')

# ---------- RSI ----------
def rsi(lang):
    zh = lang == 'zh'; t = common(lang); D = zh_d if zh else en_d
    r0 = AFTER[0][1]['rsi']; before = MS[IX - 1][1]['rsi']; endp = pct(C0, END[1]['close']); pk = pct(C0, peak[1]['close']); tr = pct(C0, trough[1]['close'])
    nv = pct(N0['close'], N1['close'])
    pl = next(r for r in AFTER if r[0] == peak[0]); tl = next(r for r in AFTER if r[0] == trough[0])
    mid = sorted([pl, tl])
    def say(i):
        d, x = AFTER[i]; prev = MS[IX + i - 1][1]; diff = x['close'] - prev['close']; rd = x['rsi'] - prev['rsi']
        if zh:
            s = f'{D(d)}，' + (f'漲 {money(diff)} 美元' if diff > 0.004 else f'跌 {money(-diff)} 美元' if diff < -0.004 else '收盤沒變') + f'，收 {money(x["close"])} 美元，RSI {"升到" if rd > 0 else "降到" if rd < 0 else "持平在"} {x["rsi"]:.1f}。'
            if i == 0: s += '跌破 30，就是「超賣」的這一天。'
            if i == 10: s += f'十個交易日後，比 12/4 {"高" if endp > 0 else "低"} {abs(endp):.1f}%。'
        else:
            s = f'{D(d)}: ' + (f'up ${money(diff)}' if diff > 0.004 else f'down ${money(-diff)}' if diff < -0.004 else 'unchanged') + f', closing at ${money(x["close"])}. RSI {"rose to" if rd > 0 else "fell to" if rd < 0 else "stayed at"} {x["rsi"]:.1f}.'
            if i == 0: s += ' It is under 30: “oversold.”'
            if i == 10: s += f' Ten trading days later, it was {abs(endp):.1f}% {"higher" if endp > 0 else "lower"} than on Dec 4.'
        return s
    Djs = [[D(d), money(x['close']), x['rsi'], x['rsi'], round(100 - x['rsi'], 1), round(x['rsi'] / 100, 3), say(i)] for i, (d, x) in enumerate(AFTER)]
    T = dict(
      zh=dict(
        title='微軟跌到「超賣」，可以撿便宜嗎？', h1a='微軟跌到「超賣」，', h1b='可以撿便宜嗎？', crumb='微軟 RSI 故事',
        desc='2026 年 12 月 4 日微軟 RSI 跌破 30。十個交易日後只高 0.5%，中間曾高 6%、也曾低 6%。用真實收盤價一天一天看。',
        lede='想像一下：2026 年 12 月 4 日，同事說微軟跌了好幾天，很便宜了吧？你打開 App 看到 RSI 27.1，他說這叫「超賣」。這是叫你買嗎？',
        q='12/4，RSI 27.1：十個交易日後比較高還是比較低？', ans=f'12/18 比 12/4 高了 {endp:.1f}%。中間曾高 {pk:.1f}%，也曾低 {-tr:.1f}%。只是一次，不代表下一次。',
        first=f'前一天的 RSI 是 {before:.1f}，這天掉到 30 以下，這就是「超賣」。那天收 450.00 美元，這是收盤價，也就是當天最後成交的價格。',
        h_tug='RSI 其實是一場拔河', tug='想像一條繩子，上漲的幾元在一邊拉，下跌的幾元在另一邊拉。RSI 是一個 0 到 100 的分數，算的是漲的那一邊占兩邊總和的百分之幾。它比的是錢，不是天數。',
        h_then='那後來呢？', ch=f'微軟（MSFT）2026/{md(MS[0][0])} 到 {md(END[0])}', up='漲的一邊', down='跌的一邊', close='收盤 ', unit=' 美元',
        daylist='逐日文字版', ctl='播放 12/4 到 12/18', range='12/4 之後第幾個交易日',
        days=[(AFTER[0], '就是你看到「超賣」的這一天。'), (mid[0], f'比 12/4 <b class="up">高了 {pk:.1f}%</b>。' if mid[0] == pl else f'比 12/4 <b class="down">低了 {-tr:.1f}%</b>。'),
              (mid[1], f'比 12/4 <b class="up">高了 {pk:.1f}%</b>。' if mid[1] == pl else f'比 12/4 <b class="down">低了 {-tr:.1f}%</b>。'), (AFTER[-1], f'十個交易日後，比 12/4 <b class="up">高了 {endp:.1f}%</b>。')],
        moral='同一次「超賣」，看的日子不同，像賺也像賠。',
        h2nd='換一家公司，結果很不一樣', second=f'2026 年 11 月 5 日，輝達（NVDA）的 RSI 是 25.4，也在 30 以下。那天收 181.60 美元。十個交易日後收 145.98 美元，<b class="down">低了 {-nv:.1f}%</b>。',
        rule='這兩次是為了讓你看到不同結果而挑的，不能拿來算「超賣之後通常怎樣」。',
        can='最近是漲得多，還是跌得多。', cannot='是不是已經跌到底。',
        back='回到午餐桌，你可以這樣告訴同事。「超賣」只代表最近跌掉的錢比漲的多很多。接下來是漲是跌，這個數字沒辦法告訴我們。',
        asof='微軟（MSFT），<time datetime="2026-12-22">2026/12/22</time> 收盤', big=f'RSI (14) 是 {MNOW["rsi"]:.1f}，在 30 和 70 中間。',
        dl=[('收盤價', f'{money(MNOW["close"])} 美元'), ('RSI (14)', f'{MNOW["rsi"]:.1f}'), ('最近一次低於 30', '12/16')],
        cta_p='在 DappGo 美股 App 打開任一檔股票，看技術指標裡的「RSI (14)」。',
        t_h='逐日數字', t_head=['日期（2026）', '收盤價（美元）', 'RSI (14)'],
        how='RSI (14) 是報告裡的數值。「十個交易日後」是股市開門的第十天。兩個例子都只有一次，不是統計。'),
      en=dict(
        title='Microsoft is “oversold.” Is it a bargain?', h1a='Microsoft is “oversold.” ', h1b='Is it a bargain?', crumb='Microsoft RSI story',
        desc='Microsoft’s RSI fell below 30 on Dec 4, 2026. Ten trading days later it was only 0.5% higher, after being up 6% and down 6%. Real closes, day by day.',
        lede='Picture this: it is Dec 4, 2026. A coworker says Microsoft has fallen for days, so it must be cheap. Your app shows RSI 27.1. They call it “oversold.” Is that a reason to buy?',
        q='Dec 4, RSI 27.1. Ten trading days later: higher or lower?', ans=f'On Dec 18 it was {endp:.1f}% higher than on Dec 4. In between, it had been {pk:.1f}% higher and {-tr:.1f}% lower. That was one time. The next may differ.',
        first=f'RSI is short for relative strength index. The day before, it was {before:.1f}. This day it dropped under 30. That’s “oversold.” That day it closed at $450.00. This is the closing price: the last trade of the day.',
        h_tug='RSI is really a tug of war', tug='Picture a rope. The recent average gain pulls one side. The recent average loss pulls the other. RSI is a score from 0 to 100. It is the up side’s share of the two added together. It compares money, not the number of days.',
        h_then='So what happened next?', ch=f'Microsoft (MSFT), {en_d(MS[0][0])} to {en_d(END[0])}', up='Up side', down='Down side', close='Close $', unit='',
        daylist='Day by day in words', ctl='Play Dec 4 to Dec 18', range='Trading days after Dec 4',
        days=[(AFTER[0], 'The day you saw “oversold.”'), (mid[0], f'It was <b class="up">{pk:.1f}% higher</b> than on Dec 4.' if mid[0] == pl else f'It was <b class="down">{-tr:.1f}% lower</b> than on Dec 4.'),
              (mid[1], f'It was <b class="up">{pk:.1f}% higher</b> than on Dec 4.' if mid[1] == pl else f'It was <b class="down">{-tr:.1f}% lower</b> than on Dec 4.'), (AFTER[-1], f'Ten trading days later, it was <b class="up">{endp:.1f}% higher</b>.')],
        moral='Same “oversold” day. Depending on when you look, it seems like a win or a loss.',
        h2nd='Another company, a very different result', second=f'On Nov 5, 2026, Nvidia’s (NVDA) RSI was 25.4, also under 30. It closed at $181.60. Ten trading days later it closed at $145.98, <b class="down">{-nv:.1f}% lower</b>.',
        rule='We picked these two to show different outcomes. They can’t tell you what usually happens after “oversold.”',
        can='whether gains or losses have been bigger lately.', cannot='whether the fall is over.',
        back='Back at lunch, you can tell your coworker this. “Oversold” only means the money lost lately is far more than the money gained. This number can’t tell us what comes next.',
        asof='Microsoft (MSFT), close on <time datetime="2026-12-22">Dec 22, 2026</time>', big=f'RSI (14) is {MNOW["rsi"]:.1f}, between 30 and 70.',
        dl=[('Close', f'${money(MNOW["close"])}'), ('RSI (14)', f'{MNOW["rsi"]:.1f}'), ('Last time under 30', 'Dec 16')],
        cta_p='Open any stock in the DappGo US stocks app and find “RSI (14)” under the technical indicators.',
        t_h='Day-by-day numbers', t_head=['Date (2026)', 'Close (US$)', 'RSI (14)'],
        how='RSI (14) is the value in our report. “Ten trading days later” means the tenth day the market was open. Each example is a single case, not a statistic.'))[lang]
    t.update(T)
    must([d for d, x in series('MSFT', '2026-12-17', '2026-12-22') if x['rsi'] <= 30] == [] and DATA['MSFT']['2026-12-16']['rsi'] < 30, 'last under 30')
    days = ''.join(f'<li><b>{md(r[0]) if zh else en_d(r[0])}</b><span>{money(r[1]["close"]) + " 美元" if zh else "$" + money(r[1]["close"])}{"・" if zh else " · "}RSI {r[1]["rsi"]:.1f}</span>{s}</li>' for r, s in t['days'])
    last = Djs[-1]
    body = f'''<div class="lesson">
      {guess_block(t, t['q'], t['ans'])}
      <p>{t['first']}</p>
      <h2>{t['h_tug']}</h2>
      <p>{t['tug']}</p>
      <h2>{t['h_then']}</h2>
      <figure class="chart st stage" id="rs" data-market="us"><p class="ch-title">{t['ch']}</p>
      <p class="ro"><span><b id="rs-d">{last[0]}</b><br>{t['close']}<span id="rs-c">{last[1]}</span>{t['unit']}</span><span class="ro-r">RSI <b id="rs-v">{last[2]:.1f}</b></span></p>
      <p class="tl"><span class="up">{t['up']} <b id="rs-u">{last[3]:.1f}</b></span><span class="down">{t['down']} <b id="rs-n">{last[4]:.1f}</b></span></p>
      <svg class="tugl" viewBox="0 0 360 36" aria-hidden="true"><rect class="fd" y="6" width="360" height="24" rx="3"/><rect class="fu" id="rs-f" y="6" width="360" height="24" style="transform:scaleX({last[5]})"/><path class="knot" id="rs-k" d="M0 1V35" style="transform:translateX({last[5] * 360:.1f}px)"/></svg>
      <div role="img" id="rs-img" aria-label="{t['ch']}">{rsi_svg(MS, IX, t, True)}</div>
      <p class="say" id="rs-say" aria-live="polite">{last[6]}</p>
      <div class="ctl" role="group" aria-label="{t['ctl']}"><button type="button" class="btn" id="rs-p">{t['prev']}</button><button type="button" class="btn main" id="rs-go">{t['play']}</button><button type="button" class="btn" id="rs-x">{t['next']}</button>
      <input type="range" id="rs-i" min="0" max="10" step="1" value="10" aria-label="{t['range']}" aria-valuetext="{last[0]}"></div></figure>
      <details class="daylist" open><summary>{t['daylist']}</summary><ol class="days">{days}</ol></details>
      <p>{t['moral']}</p>
      <h2>{t['h2nd']}</h2>
      <p>{t['second']}</p>
      <p class="rule">{t['rule']}</p>
      <div class="can"><p><strong>{t['can'] if False else common(lang)['can']}</strong>{T['can']}</p><p><strong>{common(lang)['cannot']}</strong>{T['cannot']}</p></div>
      <p>{t['back']}</p>
      <section class="panel now st" aria-labelledby="now-h"><h2 id="now-h">{t['now']}</h2>
      <p class="asof">{t['asof']}</p>
      <p class="big">{t['big']}</p>
      <dl>{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in t['dl'])}</dl>
      <p class="fine">{t['source']}</p></section>
      {app_block(t, 'rsi', lang)}
      <details class="full"><summary>{t['full']}</summary><h3>{t['t_h']}</h3>{table(t['t_head'], [(md(d) if zh else en_d(d), money(x['close']), f"{x['rsi']:.1f}") for d, x in MS])}<p>{t['how']}</p></details>
      {wrap_up(t, lang, 'rsi')}'''
    return t, body, Djs

# ---------- moving average ----------
def ma(lang):
    zh = lang == 'zh'; t = common(lang); D = zh_d if zh else en_d
    def avg(w): return [sum(CL[i - w + 1:i + 1]) / w if i >= w - 1 else None for i in range(len(CL))]
    lines = {5: avg(5), 10: avg(10), 20: L20}
    start = ix('2026-12-01'); end = ix('2026-12-22')
    vals = [CL[i] for i in range(start, end + 1)] + [lines[w][i] for w in lines for i in range(start, end + 1)]
    ylo, yhi = min(vals), max(vals)
    y = lambda v: 164 - (v - ylo) / (yhi - ylo) * 120
    paths = ['' .join(f'{"L" if j else "M"}{8 + j * 344 / (end - start):.1f} {y(lines[w][i]):.1f}' for j, i in enumerate(range(start, end + 1))) for w in (5, 10, 20)]
    m_end = pct(CL[M0], CL[M1]); s_end = pct(CL[S0], CL[S1]); now = DATA['AAPL']['2026-12-22']
    def say(i):
        d = AD[M0 + i]; c = CL[M0 + i]; l = L20[M0 + i]
        side = ('線上面' if c > l else '線下面') if zh else ('above the line' if c > l else 'below the line')
        s = f'{D(d)}，收 {money(c)} 美元，在{side}。' if zh else f'{D(d)}: closed at ${money(c)}, {side}.'
        if i == 10: s += f'十個交易日後，比 11/20 高 {m_end:.2f}%。' if zh else f' Ten trading days later, it was {m_end:.2f}% higher than on Nov 20.'
        return s
    Dms = [[D(AD[M0 + i]), say(i)] for i in range(11)]
    T = dict(
      zh=dict(
        title='爸爸說蘋果「跌破月線」了', h1a='爸爸說蘋果', h1b='「跌破月線」了', crumb='蘋果均線故事',
        desc='2026 年 11 月 20 日蘋果收盤跌到 20 日均線下面，十個交易日後高 2%；12 月 2 日那次，十個交易日後低 7%。用真實收盤價看均線。',
        lede='飯桌上他問：是不是該跑了？先別急，動手看看那條「線」。',
        drag='拉拉看：', q_ms='幾天平均一次？', unit_day=' 天', ms_label='蘋果 2026 年 12 月的股價和一條平均線。天數越多，平均線越平。',
        ms_say=['5 天的線扭來扭去，緊跟著股價。', '10 天的線順了一些，也慢了一些。', '20 天的線很平靜。12/22 這天，股價還在線下面。'],
        what='這條就是<b>均線</b>。把最近幾天的<b>收盤價</b>（每天最後成交的價格）加起來，除以天數。每天算一點，連成線。',
        slow='天數少，線跟著股價扭。天數多，一天的大跳動被很多天分掉，線就慢慢走。這裡的天，是<b>交易日</b>，也就是股市有開門的日子。',
        which='爸爸說的「月線」是 <b>20 日線</b>，大約一個月的交易日。',
        h_break='跌破那天，後來呢？', brk=f'2026 年 11 月 20 日，蘋果（AAPL）收 {money(CL[M0])} 美元，掉到 20 日線下面。',
        q='10 個交易日後，比較高還是比較低？', ans=f'12/7 收 {money(CL[M1])} 美元，比 11/20 高 {m_end:.2f}%。',
        ch='蘋果（AAPL）：11/20 之後', img='蘋果收盤價與 20 日均線。11/20 從線上掉到線下。十個交易日後的 12/7 收 349.46 美元。', ctl='播放 11/20 到 12/7', range='11/20 之後第幾個交易日',
        h_other='也有走另一邊的時候', other=f'12 月 2 日，蘋果又掉到 20 日線下面，收 {money(CL[S0])} 美元。10 個交易日後收 {money(CL[S1])} 美元，<b class="down">低了 {-s_end:.2f}%</b>。',
        picked='兩次是為了讓你看到不同結果而挑的，不能拿來算機率。', ch2='蘋果：12/2 之後',
        both='兩次都是「跌破」，後來一次較高、一次較低。只看兩次，看不出通常會漲還是跌；猜中了也是運氣。',
        can='現在比過去的平均高，還是低。', cannot='接下來往哪走。',
        h_back='回到飯桌', reply='可以這樣回爸爸：「跌破月線，是說現在比最近一個月的平均低，不代表便宜。之後往哪走，看線看不出來。」',
        check='看之前先確認是幾日線，再看附近有沒有除息。',
        asof='蘋果（AAPL），<time datetime="2026-12-22">2026/12/22</time> 收盤', big=f'收盤 {money(now["close"])} 美元，在 20 日線下面。',
        dl=[('收盤價', f'{money(now["close"])} 美元'), ('20 日線', f'{money(L20[-1])} 美元'), ('收盤比線', f'低 {-pct(now["ma20"], now["close"]):.2f}%')],
        cta_p='在 DappGo 美股 App 打開任一檔股票，看價格走勢圖裡的 20 日均線。',
        t_h='蘋果逐日數字', t_head=['日期（2026）', '收盤價（美元）', '20 日均線（美元）'],
        how='20 日均線由每日報告的收盤價和「離 20 日均線的百分比」換算；12/15 起的值另用 20 天收盤價核對過，相差不到 0.03 美元。5 日和 10 日線用報告的收盤價計算。'),
      en=dict(
        title='Dad says Apple broke its “20‑day line”', h1a='Dad says Apple broke ', h1b='its “20‑day line”', crumb='Apple moving average story',
        desc='Apple closed below its 20-day average on Nov 20, 2026 and was 2% higher ten trading days later. After Dec 2 it was 7% lower. Real closes, one line.',
        lede='At dinner he asks: should we run? Hold on. Let’s look at that “line” first.',
        drag='Drag it: ', q_ms='how many days in the average?', unit_day=' days', ms_label='Apple’s price in December 2026 and one average line. More days make a flatter line.',
        ms_say=['The 5-day line twists along with the price.', 'The 10-day line is smoother, and slower.', 'The 20-day line is calm. On Dec 22 the price is still below it.'],
        what='The line is a <b>moving average</b> of Apple’s price. Take the <b>closing price</b> (the last price of the day) for each recent day. Add them up and divide by the number of days. Do it every day and join the dots.',
        slow='With few days, the line twists along with the price. With many days, one big jump is only a small part of the average, so the line moves slowly. “Days” here means <b>trading days</b>: days the stock market is open.',
        which='Dad’s line is the <b>20-day moving average</b>, about one month of trading days.',
        h_break='It broke the line. Then what?', brk=f'On Nov 20, 2026, Apple (AAPL) closed at ${money(CL[M0])}, below its 20-day average.',
        q='10 trading days later, was it higher or lower?', ans=f'On Dec 7 it closed at ${money(CL[M1])}, {m_end:.2f}% higher than on Nov 20.',
        ch='Apple (AAPL): after Nov 20', img='Apple’s closes and 20-day average. On Nov 20 the price dropped below the line. Ten trading days later, on Dec 7, it closed at $349.46.', ctl='Play Nov 20 to Dec 7', range='Trading days after Nov 20',
        h_other='Sometimes it goes the other way', other=f'On Dec 2, Apple fell below the 20-day line again, closing at ${money(CL[S0])}. Ten trading days later it closed at ${money(CL[S1])}, <b class="down">{-s_end:.2f}% lower</b>.',
        picked='We picked these two to show both outcomes. They can’t tell you the odds.', ch2='Apple: after Dec 2',
        both='Both times it “broke the line.” One ended higher, one lower. Two cases can’t show what usually happens. If you guessed right, that was luck.',
        can='whether today is above or below the past average.', cannot='where the price goes next.',
        h_back='Back at the dinner table', reply='You could tell Dad: “Breaking the 20-day line means today is below the average of the past month. It doesn’t mean cheap. And the line can’t show what comes next.”',
        check='Before you read it, check how many days the line uses, and whether there was a dividend date nearby.',
        asof='Apple (AAPL), close on <time datetime="2026-12-22">Dec 22, 2026</time>', big=f'It closed at ${money(now["close"])}, below the 20-day average.',
        dl=[('Close', f'${money(now["close"])}'), ('20-day line', f'${money(L20[-1])}'), ('Close vs. line', f'{-pct(now["ma20"], now["close"]):.2f}% lower')],
        cta_p='Open any stock in the DappGo US stocks app and look for the 20-day average on the price chart.',
        t_h='Apple, day by day', t_head=['Date (2026)', 'Close (US$)', '20-day average (US$)'],
        how='The 20-day average is worked out from the close and the “gap to 20-day average” in our daily report; from Dec 15 we also recomputed it from 20 closes, within $0.03. The 5- and 10-day lines use the report’s closes.'))[lang]
    t.update(T)
    slider_svg = ma_svg(start, end, L20, end, t, line_id=' id="ms-l"', ylo=ylo, yhi=yhi)
    # the slider chart has no marked day: drop the guide line and the big dot
    slider_svg = re.sub(r'<path class="mark"[^>]*/>', '', slider_svg)
    slider_svg = re.sub(r'<circle class="dot" [^>]*r="6"/><text[^>]*>[^<]*</text>', '', slider_svg)
    slider_svg = re.sub(re.escape(f'<text class="t2" x="352.0" y="212.0" text-anchor="middle">{md(AD[end])}</text>'), '', slider_svg)
    body = f'''<div class="lesson">
      <figure class="chart st ms panel" id="ms" data-market="us"><p class="ch-title"><span class="jso">{t['drag']}</span>{t['q_ms']}</p>
      <p class="ms-ctl"><label for="ms-n"><b id="ms-v">20</b>{t['unit_day']}</label><input type="range" id="ms-n" min="0" max="2" step="1" value="2" aria-valuetext="20{t['unit_day']}"></p>
      <div role="img" aria-label="{t['ms_label']}">{slider_svg}</div>
      <p class="say" id="ms-t" aria-live="polite">{t['ms_say'][2]}</p></figure>
      <p>{t['what']}</p>
      <p>{t['slow']}</p>
      <p>{t['which']}</p>
      <h2>{t['h_break']}</h2>
      <p>{t['brk']}</p>
      {guess_block(t, t['q'], t['ans'])}
      <figure class="chart st stage" id="ms-s" data-market="us"><p class="ch-title">{t['ch']}</p>
      <div role="img" id="ms-img" aria-label="{t['img']}">{ma_svg(M0 - 3, M1, L20, M0, t, stage=True)}</div>
      <p class="say" id="ms-say" aria-live="polite">{Dms[-1][1]}</p>
      <div class="ctl" role="group" aria-label="{t['ctl']}"><button type="button" class="btn" id="ms-p">{t['prev']}</button><button type="button" class="btn main" id="ms-go">{t['play']}</button><button type="button" class="btn" id="ms-x">{t['next']}</button>
      <input type="range" id="ms-i" min="0" max="10" step="1" value="10" aria-label="{t['range']}" aria-valuetext="{Dms[-1][0]}"></div></figure>
      <h2>{t['h_other']}</h2>
      <p>{t['other']}</p>
      <p>{t['picked']}</p>
      <figure class="chart st panel" data-market="us"><p class="ch-title">{t['ch2']}</p><div role="img" aria-label="{t['ch2']}">{ma_svg(S0 - 3, S1, L20, S0, t)}</div></figure>
      <p>{t['both']}</p>
      <div class="can"><p><strong>{common(lang)['can']}</strong>{T['can']}</p><p><strong>{common(lang)['cannot']}</strong>{T['cannot']}</p></div>
      <h2>{t['h_back']}</h2>
      <p class="rule">{t['reply']}</p>
      <p>{t['check']}</p>
      <section class="panel now" aria-labelledby="now-h"><h2 id="now-h">{t['now']}</h2>
      <p class="asof">{t['asof']}</p>
      <p class="big">{t['big']}</p>
      <dl>{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in t['dl'])}</dl>
      <p class="fine">{t['source']}</p></section>
      {app_block(t, 'ma', lang)}
      <details class="full"><summary>{t['full']}</summary><h3>{t['t_h']}</h3>{table(t['t_head'], [(md(AD[i]) if zh else en_d(AD[i]), money(CL[i]), money(L20[i])) for i in range(M0 - 3, len(AD))])}<p>{t['how']}</p></details>
      {wrap_up(t, lang, 'ma')}'''
    data = dict(paths=paths, say=t['ms_say'], unit=t['unit_day'], d=Dms)
    return t, body, data

# ---------- page assembly ----------
def script_rsi(src, D):
    s = src[src.index('<script>(function(D){'):src.index('</script>', src.index('<script>(function(D){'))]
    a = s.index('var sq=$("sq")'); b = s.index('})([[', a)
    tail = s[b:]; tail = tail[tail.index('(function(c){var t=c&&c.querySelector("time")'):] if '(function(c){' in tail else ''
    return (s[:a] + '})(' + json.dumps(D, ensure_ascii=False) + ');\n' + tail + '</script>').replace('台積電', '微軟').replace('TSMC', 'Microsoft')

def script_ma(lang, D):
    zh = lang == 'zh'
    you = ('"你猜「"+b.textContent+"」。"' if zh else '"You guessed “"+b.textContent+"”. "')
    words = dict(replay='重播' if zh else 'Replay', play='播放' if zh else 'Play', pause='暫停' if zh else 'Pause')
    return f'''<script>(function(D){{
var $=function(i){{return document.getElementById(i)}},rm=document.documentElement.classList.contains("rm"),W=[5,10,20];
var n=$("ms-n");n.oninput=function(){{var i=+n.value;$("ms-l").setAttribute("d",D.paths[i]);$("ms-v").textContent=W[i];n.setAttribute("aria-valuetext",W[i]+D.unit);$("ms-t").textContent=D.say[i]}};n.value=0;n.oninput();
var go=$("ms-go"),prev=$("ms-p"),next=$("ms-x"),range=$("ms-i"),gs=$("gs"),st=$("ms-s"),img=$("ms-img"),full=img.getAttribute("aria-label"),steps=st.querySelectorAll("[data-k]"),E=D.d.length-1,k=E,timer=0;
function show(v){{k=Math.max(0,Math.min(E,v));for(var i=0;i<steps.length;i++)steps[i].classList.toggle("later",+steps[i].getAttribute("data-k")>k);
$("ms-say").textContent=D.d[k][1];range.value=k;range.setAttribute("aria-valuetext",D.d[k][0]);img.setAttribute("aria-label",k<E?D.d[k][1]:full);
prev.setAttribute("aria-disabled",k===0);next.setAttribute("aria-disabled",k===E);if(k===E)gs.classList.add("done")}}
function stop(){{clearInterval(timer);timer=0;go.textContent=k===E?"{words['replay']}":"{words['play']}"}}
function play(){{if(k===E)show(0);go.textContent="{words['pause']}";timer=setInterval(function(){{show(k+1);if(k===E)stop()}},900)}}
go.onclick=function(){{timer?stop():play()}};prev.onclick=function(){{show(k-1);stop()}};next.onclick=function(){{show(k+1);stop()}};range.oninput=function(){{show(+range.value);stop()}};
var picks=gs.querySelectorAll("button");
Array.prototype.forEach.call(picks,function(b){{b.onclick=function(){{
Array.prototype.forEach.call(picks,function(o){{o.setAttribute("aria-pressed",o===b)}});
$("gs-you").textContent={you};gs.classList.add("picked");gs.classList.remove("done");stop();show(0);st.scrollIntoView({{behavior:"smooth",block:"nearest"}});play()}}}});
if(rm){{show(E);stop()}}else{{show(0);stop()}}
}})({json.dumps(D, ensure_ascii=False)})</script>'''

def head(page, lang, slug, t):
    title = t['title']
    page = re.sub(r'<title>.*?</title>', f'<title>{title} | DappGo</title>', page)
    page = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*', lambda x: x.group(1) + t['desc'], page)
    page = re.sub(r'(<meta property="og:title" content=")[^"]*', lambda x: x.group(1) + title + ' | DappGo', page)
    page = re.sub(r'<h1>.*?</h1>', lambda x: f'<h1><span style="display:inline-block">{t["h1a"]}</span><span style="display:inline-block">{t["h1b"]}</span></h1>', page, flags=re.S)
    page = re.sub(r'<p class="doc-lede">.*?</p>', lambda x: f'<p class="doc-lede">{t["lede"]}</p>', page, flags=re.S)
    page = re.sub(r'<li aria-current="page">.*?</li>', f'<li aria-current="page">{t["crumb"]}</li>', page)
    must('noindex' in page, 'source stays noindex')
    body = re.sub(r'<footer.*?</footer>', '', page, flags=re.S)
    must(not re.search(r'台積電|鴻海|TSMC|Hon Hai|NT\$|聯發科|MediaTek|中華電|聯電|00919|台股 App|Taiwan stocks app', body), f'{lang}-{slug}: Taiwan text left')
    return page

def save(lang, slug, page):
    os.makedirs(f'{STORIES}/{lang}/us', exist_ok=True)
    open(f'{STORIES}/{lang}/us/{slug}.src', 'w', encoding='utf-8').write(page)
    print('wrote', lang, slug, len(page))

if __name__ == '__main__':
  for slug, make in (('rsi', rsi), ('ma', ma)):
    for lang in ('zh', 'en'):
        src = open(f'{STORIES}/{lang}/{slug}.src', encoding='utf-8').read()
        t, body, D = make(lang)
        a = src.index('<div class="lesson">'); m = src.index('</main>')
        script = script_rsi(src, D) if slug == 'rsi' else script_ma(lang, D)
        d = src.index('<p class="disclaimer">')
        page = src[:a] + body + '\n      ' + src[d:src.index('</p>', d) + 4] + '\n' + script + '\n    ' + src[m:]
        save(lang, slug, head(page, lang, slug, t))
