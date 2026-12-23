#!/usr/bin/env python3
"""The other seven US stories (short, no script): four on our published report numbers, three clearly made up."""
import re, html, statistics as st
import build as B
from build import DATA, must, money, pct, md, en_d, zh_d

def src(lang, slug):
    return open(f'{B.STORIES}/{lang}/{slug}.src', encoding='utf-8').read()
DAYS = sorted(d for d in DATA['AAPL'] if d >= '2026-11-17')
def c(s, d): return DATA[s][d]['close']
ETF = {'SPY', 'QQQ', 'SOXL', 'SOXX', 'TLT', 'EWT', 'VOO', 'SPYV'}

# ---------- small static charts ----------
STYLE = '''<style>.us-svg{display:block;width:100%;height:auto}.us-svg text{fill:var(--ink);font-size:12px}.us-svg text.m{fill:var(--muted)}
.us-svg path{fill:none;stroke-linejoin:round;stroke-linecap:round}.us-svg .px{stroke:var(--ink);stroke-width:2.6}.us-svg .av{stroke:#B57A0C;stroke-width:3}
.us-svg .dash{stroke:var(--muted);stroke-width:1.6;stroke-dasharray:5 4}.us-svg .band{fill:#B57A0C;opacity:.18}.us-svg circle{fill:var(--ink)}
.us-svg .on{fill:var(--ink)}.us-svg .off{fill:none;stroke:var(--muted);stroke-width:1.2}.us-svg .bar{fill:#B57A0C}</style>'''
def T(x, y, s, a='start', k=''):
    return f'<text class="{k}" x="{x:.1f}" y="{y:.1f}" text-anchor="{a}">{html.escape(s)}</text>'
def svg(h, inner, label): return f'<div role="img" aria-label="{html.escape(label)}"><svg class="us-svg" viewBox="0 0 360 {h}" aria-hidden="true">{inner}</svg></div>'
def pic(title, inner, cap=''):
    return f'<figure class="pic"><p class="pt">{title}</p>{inner}' + (f'<figcaption>{cap}</figcaption>' if cap else '') + '</figure>'
def scale(vals, top, bot):
    lo, hi = min(vals), max(vals); return lambda v: bot - (v - lo) / (hi - lo) * (bot - top)
def path(vals, x, y, k): return f'<path class="{k}" d="' + ''.join(f'{"L" if i else "M"}{x(i):.1f} {y(v):.1f}' for i, v in enumerate(vals)) + '"/>'
def squares(n, total):
    return ''.join(f'<rect class="{"on" if i < n else "off"}" x="{4 + i * 17.6:.1f}" y="4" width="13" height="16" rx="2"/>' for i in range(total))
def bars(rows, label):
    top = max(v for _, v, _ in rows)
    return f'<div class="bars" role="img" aria-label="{html.escape(label)}">' + ''.join(
        f'<div aria-hidden="true"><span>{a}</span><i class="" style="width:{v / top * 100:.1f}%"></i><b>{b}</b></div>' for a, v, b in rows) + '</div>'

def quiz(q, options):
    return f'<div class="quiz" role="group" aria-labelledby="q1"><p class="qq" id="q1">{q}</p>' + ''.join(
        f'<details name="pick"><summary>{a}</summary><p>{b}</p></details>' for a, b in options) + '</div>'

def story(lang, slug, cover_from, t):
    shell = src(lang, 'margin'); cover = re.search(r'<div class="cover">.*?</svg></div>', src(lang, cover_from), re.S).group(0)
    com = B.common(lang); zh = lang == 'zh'
    parts = [f'<p>{t["lede"]}</p>', f'<p>{t["story"]}</p>', quiz(t['q'], t['options'])] + t['body']
    if t.get('fiction'):
        parts.insert(3, '<p class="rule">' + ('這一篇的公司和數字都是假設的，不是真的股票。' if zh else 'The company and numbers in this story are made up. It is not a real stock.') + '</p>')
    parts.append(f'<div class="take"><p class="h">{"帶走一句話" if zh else "One habit to keep"}</p><p class="t">{t["take"]}</p></div>')
    com.update(cta_p='打開 DappGo 美股 App，看你認識的股票。' if zh else 'Open the DappGo US stocks app and look up a stock you know.')
    parts.append(B.app_block(com, slug, lang))
    parts.append(f'<details class="full"><summary>{com["full"]}</summary>' + ''.join(f'<p>{p}</p>' for p in t['full']) + '</details>')
    parts.append(f'<section class="more" aria-labelledby="more-h"><h2 id="more-h">{com["more"]}</h2>\n      <!--related-->\n      </section>')
    body = '<div class="story lesson">\n      ' + '\n      '.join(parts) + '\n      </div>\n      <p class="note">' + B.note(lang, *t.get('data', ())) + '</p>'
    a = shell.index('<div class="story lesson">'); d = shell.index('<p class="disclaimer">'); m = shell.index('</main>')
    disclaimer = shell[d:shell.index('</p>', d) + 4]
    page = shell[:a] + body + '\n      ' + disclaimer + '\n    ' + shell[m:]
    page = B.head(page, lang, slug, t)
    B.must(t['lede'] in page, f'{lang}-{slug}: opening line missing')
    if cover_from == 'macd-kd':
        cover = cover.replace('viewBox="0 0 1200 630"', 'viewBox="0 40 1200 500"')
    page = re.sub(r'<div class="cover">.*?</svg></div>', lambda x: cover, page, count=1, flags=re.S)
    whole = '<style>.cover .cv{height:auto}</style>' if cover_from == 'macd-kd' else ''
    return page.replace('</head>', STYLE + whole + '\n  </head>', 1)

# ---------- daily move ----------
def daily_move(lang):
    zh = lang == 'zh'; day = '2026-12-18'; i = DAYS.index(day); prev = DAYS[i - 20:i]
    def stat(s): x = DATA[s][day]['d1']; return x, sum(abs(DATA[s][d]['d1']) >= abs(x) for d in prev), st.median(abs(DATA[s][d]['d1']) for d in prev)
    a, na, ma = stat('AAPL'); n, nn, mn = stat('NVDA')
    must((a, na, n, nn) == (2.75, 1, 2.5, 14), 'daily move')
    sq = lambda v, lab: f'<p class="row-t">{lab}</p>' + svg(24, squares(v, 20), lab)
    cap = '塗色的是動得跟 12/18 一樣多、或更多的日子。只算天數，不照日期排。' if zh else 'Filled: days that moved as much as Dec 18, or more. A count only, not in date order.'
    if zh:
        t = dict(title='蘋果漲 2.75%，算大嗎？', h1a='蘋果漲 2.75%，', h1b='算大嗎？', crumb='蘋果漲跌幅故事',
            desc='2026/12/18 蘋果漲 2.75%、輝達漲 2.50%。蘋果這一天很少見，輝達很平常。漲跌要先跟自己平常比。',
            lede='公園裡，阿嬤平常慢慢走，孫子小宇走得飛快。今天兩人走得一樣快，誰比較不尋常？', story='股票也有平常的速度。',
            q='2026/12/18，蘋果漲 2.75%，輝達漲 2.50%。哪一檔的這一天比較少見？',
            options=[('蘋果', f'之前 20 個交易日裡，它只有 {na} 天動得這麼多。'), ('輝達', f'輝達動得這麼多很平常，20 天裡有 {nn} 天。比較少見的是蘋果。'), ('差不多', f'漲幅差不多，少見的程度差很多：{na} 天和 {nn} 天。')],
            body=['<h2>是蘋果</h2>', f'<p>那天之前的 20 個<b>交易日</b>（股市開門的日子）裡，蘋果只有 {na} 天動得這麼多；輝達有 {nn} 天。</p>',
                  pic('那天之前的 20 個交易日', sq(na, f'蘋果：{na} 天') + sq(nn, f'輝達：{nn} 天'), cap), '<h2>兩家平常的步伐不一樣</h2>',
                  f'<p>蘋果平常一天大約動 {ma:.2f}%，輝達大約 {mn:.2f}%。</p>', '<p>「平常」是把那 20 天的漲跌排好，取正中間，不分漲跌。</p>',
                  '<p>股價動得大，光看幅度看不出原因，也看不出之後會漲還是跌。換一段時間，「平常」也會變。</p>'],
            take='「快不快，要先跟自己平常比。」',
            full=[f'蘋果（AAPL）12/18 收 {money(c("AAPL", day))} 美元；輝達（NVDA）收 {money(c("NVDA", day))} 美元。漲跌幅取自 DappGo 美股每日報告。', f'20 個交易日是 {md(prev[0])} 到 {md(prev[-1])}。各用自己 12/18 的漲幅當門檻。「平常一天」是漲跌幅（不分正負）的中位數。'])
    else:
        t = dict(title='Apple rose 2.75%. Is that a big day?', h1a='Apple rose 2.75%. ', h1b='Is that a big day?', crumb='Apple daily move story',
            desc='On Dec 18, 2026 Apple rose 2.75% and Nvidia 2.50%. It was rare for Apple and ordinary for Nvidia. Compare a move with the stock’s own usual days.',
            lede='In the park, Grandma usually walks slowly. Her grandson rushes. Today they walk equally fast. Who is acting unusual?', story='Stocks have a usual pace too.',
            q='On Dec 18, 2026, Apple rose 2.75% and Nvidia rose 2.50%. For which stock was that day more unusual?',
            options=[('Apple', f'In the 20 trading days before, it moved this much on only {na}.'), ('Nvidia', f'It is common for Nvidia: {nn} of 20 days. The unusual one is Apple.'), ('About the same', f'Similar rises, very different counts: {na} day and {nn} days.')],
            body=['<h2>It was Apple</h2>', f'<p>In the 20 <b>trading days</b> (days the market was open) before, Apple moved this much on {na} day. Nvidia did on {nn}.</p>',
                  pic('The 20 trading days before', sq(na, f'Apple: {na} day') + sq(nn, f'Nvidia: {nn} days'), cap), '<h2>Each has its own pace</h2>',
                  f'<p>On a usual day Apple moved about {ma:.2f}%. Nvidia moved about {mn:.2f}%.</p>', '<p>“Usual” means the middle one of those 20 moves, up or down alike.</p>',
                  '<p>The size of a move does not tell you why, or what comes next. In another period, “usual” changes.</p>'],
            take='“Fast or not? Compare with its own usual pace first.”',
            full=[f'Apple (AAPL) closed at ${money(c("AAPL", day))} on Dec 18; Nvidia (NVDA) at ${money(c("NVDA", day))}. Daily moves come from the DappGo US stocks daily report.', f'The 20 trading days run from {en_d(prev[0])} to {en_d(prev[-1])}. Each stock’s own Dec 18 rise is the bar. A “usual day” is the median move, ignoring direction.'])
    t['data'] = (prev[0], day)
    return story(lang, 'daily-move', 'daily-move', t)

# ---------- drawdown ----------
def drawdown(lang):
    zh = lang == 'zh'; vals = [c('NVDA', d) for d in DAYS]; hi = max(vals); hd = DAYS[vals.index(hi)]; now = vals[-1]
    low = -pct(hi, now); need = pct(now, hi)
    must(hd == '2026-11-23' and hi == 165.05 and now == 134.93, 'drawdown')
    x = lambda i: 8 + i * 344 / (len(vals) - 1); y = scale(vals, 24, 130); k = vals.index(hi)
    g = path(vals, x, y, 'px') + f'<circle cx="{x(k):.1f}" cy="{y(hi):.1f}" r="5"/><circle cx="{x(len(vals)-1):.1f}" cy="{y(now):.1f}" r="5"/>' + \
        T(x(k), y(hi) - 9, money(hi), 'middle') + T(354, y(now) + 24, money(now), 'end') + T(8, 156, md(DAYS[0]), k='m') + T(352, 156, md(DAYS[-1]), 'end', 'm')
    label = f'{"輝達收盤價，11/23 最高 165.05，12/22 是 134.93 美元" if zh else "Nvidia’s closes: highest $165.05 on Nov 23, $134.93 on Dec 22"}'
    chart = pic('輝達收盤價（美元）' if zh else 'Nvidia closes (US$)', svg(164, g, label))
    ex = '<figure class="pic"><p class="pt">' + ('一樣的距離，不一樣的比例（假設）' if zh else 'Same gap, different percentage (made up)') + '</p>' + \
         bars([('原來' if zh else 'Start', 100, '100'), ('跌 18%' if zh else 'Down 18%', 82, '82'), ('再漲 22%' if zh else 'Up 22%', 100, '100')], '100 → 82 → 100') + '</figure>'
    if zh:
        t = dict(title='輝達比高點低 18%，代表什麼？', h1a='輝達比高點低 18%，', h1b='代表什麼？', crumb='輝達跌幅故事',
            desc=f'2026/12/22 輝達收盤比 11/23 的高點低 {low:.1f}%。要漲 {need:.1f}% 才回得到。跌多少和要漲多少，比例不一樣。',
            lede='舅舅阿國提著垃圾，一口氣下了三層樓。到樓下才想起手機沒帶，爬回去累多了。', story='股價也是。',
            q='假設一檔股票跌了 18%，要漲多少，才回得到原來的價格？',
            options=[('18%', '100 元跌 18%，剩 82 元。從 82 元漲 18%，大約只到 97 元。'), ('22%', '對。從 82 元漲 22%，大約就是 100 元。')],
            body=['<h2>要漲 22%</h2>', '<p>漲回去要從 82 元算。起點變低了，要漲的比例就變大。</p>', ex, '<h2>真的例子：輝達</h2>',
                  f'<p>2026/11/23 輝達收 165.05 美元。12/22 收 134.93 美元，低了 {low:.1f}%。</p>', f'<p>要再漲 {need:.1f}%，才回得到那個收盤價。</p>', chart,
                  '<p>爬樓梯，樓上一定還在；股價卻不一定回得去，也可能再往下。跌幅只說離高點多遠，沒有說便宜。</p>'],
            take='「下來容易，回去比較累。回不回得去，光看跌多少不知道。」',
            full=['收盤價取自 DappGo 美股每日報告。', '「高點」是 2026-11-17 到 12-22 之間最高的收盤價，不是更早或盤中的高點。'])
    else:
        t = dict(title='Nvidia is 18% below its high. What does that mean?', h1a='Nvidia is 18% below its high. ', h1b='What does that mean?', crumb='Nvidia drawdown story',
            desc=f'On Dec 22, 2026 Nvidia closed {low:.1f}% below its Nov 23 close. It would have to rise {need:.1f}% to get back. The two percentages differ.',
            lede='Uncle Gus carried the trash down three floors. At the bottom he remembered his phone. Climbing back was harder.', story='Stock prices work like that too.',
            q='Made-up example: a stock falls 18%. How much must it rise to get back?',
            options=[('18%', '$100 falls 18% to $82. An 18% rise from $82 only reaches about $97.'), ('22%', 'Yes. A 22% rise from $82 is about $100.')],
            body=['<h2>It must rise 22%</h2>', '<p>The way back starts from $82. The start is lower, so the percentage is bigger.</p>', ex, '<h2>A real case: Nvidia</h2>',
                  f'<p>Nvidia closed at $165.05 on Nov 23, 2026. On Dec 22 it closed at $134.93, {low:.1f}% lower.</p>', f'<p>It would have to rise {need:.1f}% to get back to that close.</p>', chart,
                  '<p>Upstairs is surely still there. A price may never get back, and may fall further. The gap says how far from the high, not whether it is cheap.</p>'],
            take='“Down is easy, back is harder. The size of the fall can’t tell you if it gets back.”',
            full=['Closes come from the DappGo US stocks daily report.', 'The “high” is the highest close from Nov 17 to Dec 22, 2026, not an earlier or intraday high.'])
    t['data'] = (DAYS[0], DAYS[-1])
    return story(lang, 'drawdown', 'drawdown', t)

# ---------- breadth ----------
def breadth(lang):
    zh = lang == 'zh'; day = '2026-11-18'
    names = sorted(s for s in DATA if s not in ETF and day in DATA[s])
    mv = [DATA[s][day]['d1'] for s in names]; up = sum(v > 0 for v in mv); dn = sum(v < 0 for v in mv); q = DATA['QQQ'][day]['d1']
    must((len(names), up, dn, q) == (30, 12, 18, 0.39), 'breadth')
    must(DATA['AMZN'][day]['d1'] == 3.82 and DATA['AVGO'][day]['d1'] == 3.64, 'big movers')
    g = ''.join(f'<rect class="{"on" if i < up else "off"}" x="{4 + (i % 10) * 35.4:.1f}" y="{4 + i // 10 * 28}" width="28" height="22" rx="3"/>' for i in range(30))
    grid = pic('30 家公司，那一天' if zh else '30 companies, that day', svg(86, g, f'{up} 漲 {dn} 跌' if zh else f'{up} up, {dn} down'),
               '塗色＝漲，空心＝跌。' if zh else 'Filled: up. Empty: down.')
    if zh:
        t = dict(title='指數基金漲了，我的股票為什麼沒漲？', h1a='指數基金漲了，', h1b='我的股票為什麼沒漲？', crumb='指數和個股故事',
            desc=f'2026/11/18 QQQ 漲 {q}%，我們追蹤的 30 家公司卻是 {up} 漲 {dn} 跌。大公司在指數裡份量重。',
            lede='老師說全班平均進步了。小凱看看自己的考卷，卻退步了：「是不是算錯了？」', story='股市的「指數」也是把很多公司合起來算。QQQ 是跟著那斯達克 100 指數的基金。',
            q=f'2026/11/18 QQQ 漲 {q}%。我們追蹤的 30 家公司，那天哪邊多？',
            options=[('漲的多', f'很容易這樣想。那天是 {up} 家漲、{dn} 家跌。'), ('跌的多', f'對。{up} 家漲、{dn} 家跌，QQQ 還是漲了。')],
            body=['<h2>跌的多</h2>', f'<p>{up} 家漲，{dn} 家跌。</p>', grid, '<h2>沒有算錯</h2>', '<p>指數裡越大的公司，影響越大。小公司很多家跌，不一定拉得過幾家大公司。</p>',
                  '<p>那天亞馬遜漲 3.82%，博通漲 3.64%。這兩家在指數裡份量很重。</p>', '<p>全班算平均，每人一樣重；算指數，大公司重得多。</p>',
                  '<p>這只是一天的例子。我們沒有數過多常發生。</p>'],
            take='「指數漲是真的，我的股票跌也是真的。兩件事可以同時發生。」',
            full=['漲跌幅取自 DappGo 美股每日報告。', '30 家是報告追蹤、且 11/17 到 12/22 每天都有資料的公司股票，不含 ETF。它們不是 QQQ 的成分股名單。'])
    else:
        t = dict(title='The index fund rose. Why didn’t my stock?', h1a='The index fund rose. ', h1b='Why didn’t my stock?', crumb='Index and stocks story',
            desc=f'On Nov 18, 2026 QQQ rose {q}%, yet of 30 companies we track, {up} rose and {dn} fell. Big companies weigh more in an index.',
            lede='The teacher says the class average went up. Kai’s own score went down. “Is the math wrong?”', story='A stock “index” also rolls many companies into one number. QQQ is a fund that follows the Nasdaq-100 index.',
            q=f'On Nov 18, 2026, QQQ rose {q}%. Of 30 companies we track, were more up or down?',
            options=[('More up', f'Easy to think. That day {up} rose and {dn} fell.'), ('More down', f'Yes. {up} rose, {dn} fell, and QQQ still rose.')],
            body=['<h2>More fell</h2>', f'<p>{up} rose and {dn} fell.</p>', grid, '<h2>The math is fine</h2>', '<p>The bigger a company, the more it counts in an index. Many small ones falling may not outweigh a few big ones.</p>',
                  '<p>That day Amazon rose 3.82% and Broadcom 3.64%. Both weigh a lot in the index.</p>', '<p>In a class average, everyone counts the same. In an index, big companies count far more.</p>',
                  '<p>This is one day. We have not counted how often it happens.</p>'],
            take='“The index rose and my stock fell. Both can be true.”',
            full=['Daily moves come from the DappGo US stocks daily report.', 'The 30 are company stocks in the report with data every day from Nov 17 to Dec 22, excluding ETFs. They are not QQQ’s list of members.'])
    t['data'] = (day, day)
    return story(lang, 'breadth', 'breadth', t)

# ---------- bollinger ----------
def bollinger(lang):
    zh = lang == 'zh'
    def band(d):
        i = DAYS.index(d); w = [c('AAPL', x) for x in DAYS[i - 19:i + 1]]; m = sum(w) / 20; s = st.pstdev(w); return m - 2 * s, m, m + 2 * s
    ds = DAYS[DAYS.index('2026-12-15'):]; bd = [band(d) for d in ds]; cl = [c('AAPL', d) for d in ds]
    lo0 = bd[0][0]; gain = pct(cl[0], cl[-1])
    must(len(ds) == 6 and cl[0] == 327.68 and cl[0] < lo0 and cl[1] == 326.57 and cl[1] < bd[1][0] and cl[-1] == 341.54, 'bollinger')
    x = lambda i: 16 + i * 328 / 5; y = scale(cl + [v for b in bd for v in (b[0], b[2])], 20, 132)
    up = ' '.join(f'{x(i):.1f},{y(b[2]):.1f}' for i, b in enumerate(bd)); dn = ' '.join(f'{x(i):.1f},{y(b[0]):.1f}' for i, b in reversed(list(enumerate(bd))))
    g = f'<polygon class="band" points="{up} {dn}"/>' + path([b[1] for b in bd], x, y, 'dash') + path([b[0] for b in bd], x, y, 'av') + path(cl, x, y, 'px') + \
        ''.join(f'<circle cx="{x(i):.1f}" cy="{y(v):.1f}" r="3.5"/>' for i, v in enumerate(cl)) + T(x(0) - 6, y(cl[0]) + 20, money(cl[0])) + T(350, y(cl[-1]) - 10, money(cl[-1]), 'end') + \
        T(16, 160, md(ds[0]), k='m') + T(344, 160, md(ds[-1]), 'end', 'm')
    chart = pic('蘋果（美元）：色塊是通道' if zh else 'Apple (US$): the shaded channel', svg(168, g, f'{"蘋果收盤價和布林通道，12/15 在下軌外，12/22 回到通道裡" if zh else "Apple’s closes and Bollinger Bands: outside the lower band on Dec 15, back inside by Dec 22"}'),
                '粗線是收盤價，色塊下緣是下軌，虛線是中間線。' if zh else 'Dark line: closes. Bottom edge of the shade: lower band. Dashed: middle.')
    if zh:
        t = dict(title='蘋果跌到「下軌」，很便宜了嗎？', h1a='蘋果跌到「下軌」，', h1b='很便宜了嗎？', crumb='蘋果布林通道故事',
            desc=f'2026/12/15 蘋果收盤掉到布林下軌外，隔天又更低，5 個交易日後高 {gain:.1f}%。下軌只說掉得遠，沒說便宜。',
            lede='媽媽指著蘋果的圖：「掉到下軌了，買一點？」', story='「下軌」是圖上價格範圍的下緣。',
            q=f'2026/12/15，蘋果收 {money(cl[0])} 美元，掉到下軌外。隔天呢？',
            options=[('彈回來', f'隔天收 {money(cl[1])} 美元，更低，還在下軌外。'), ('繼續低', f'這次是。隔天收 {money(cl[1])} 美元，還在下軌外。')],
            body=['<h2>隔天又更低</h2>', f'<p>12/16 收 {money(cl[1])} 美元。到了 12/22 收 {money(cl[-1])} 美元，比 12/15 高 {gain:.1f}%。</p>', chart, '<h2>這條橡皮筋是什麼？</h2>',
                  '<p>它叫<b>布林通道</b>。中間線是最近 20 天收盤價的平均。上下各一條邊，叫上軌和下軌。</p>', '<p>價格最近跳得兇，通道就變寬；安靜下來，就變窄。下軌每天重算，它不是地板。</p>',
                  '<p>所以「跌到下軌」的意思是：跟最近比，今天掉得特別遠。</p>', '<p>這只是一次。也有掉出去以後一路往下的時候。</p>'],
            take='「下軌只說它最近掉得遠，沒保證接下來怎麼走。」',
            full=['收盤價取自 DappGo 美股每日報告。', '通道是我們用那些收盤價算的：20 天平均，加減 2 倍標準差（收盤價離平均有多散）。資料從 11/17 起，所以 12/15 才算得出第一個通道。'])
    else:
        t = dict(title='Apple hit the “lower band.” Cheap now?', h1a='Apple hit the “lower band.” ', h1b='Cheap now?', crumb='Apple Bollinger story',
            desc=f'On Dec 15, 2026 Apple closed below its lower Bollinger Band, fell again the next day, and was {gain:.1f}% higher five trading days later.',
            lede='Mom points at Apple’s chart. “It hit the lower band. Buy a little?”', story='The “lower band” is the bottom edge of a price range drawn on the chart.',
            q=f'On Dec 15, 2026, Apple closed at ${money(cl[0])}, outside the lower band. What happened the next day?',
            options=[('It bounced back', f'The next day it closed at ${money(cl[1])}, lower, still outside.'), ('It stayed low', f'This time, yes. It closed at ${money(cl[1])}, still outside the band.')],
            body=['<h2>Lower again the next day</h2>', f'<p>On Dec 16 it closed at ${money(cl[1])}. By Dec 22 it closed at ${money(cl[-1])}, {gain:.1f}% above Dec 15.</p>', chart, '<h2>What is this rubber band?</h2>',
                  '<p>It is called <b>Bollinger Bands</b>. The middle line is the average of the last 20 closes. The edges are the upper and lower bands.</p>', '<p>When prices jump around, the band widens. When they calm down, it narrows. It is worked out again every day. It is not a floor.</p>',
                  '<p>So “at the lower band” means today is unusually far down compared with lately.</p>', '<p>This is one case. Sometimes a price falls outside and keeps falling.</p>'],
            take='“The lower band says it fell far lately. It promises nothing next.”',
            full=['Closes come from the DappGo US stocks daily report.', 'We worked the bands out from those closes: the 20-day average, plus and minus 2 standard deviations (how spread out the closes are). Data starts Nov 17, so Dec 15 is the first day with a band.'])
    t['data'] = (DAYS[0], DAYS[-1])
    return story(lang, 'bollinger', 'bollinger', t)

# ---------- made up: volume ----------
def volume(lang):
    zh = lang == 'zh'
    def block(name, usual, today): return f'<p class="row-t">{name}</p>' + bars([('平常' if zh else 'Usual', usual, f'{usual:,}'), ('那天' if zh else 'That day', today, f'{today:,}')], name)
    a = '晨光麵包' if zh else 'Sunny Loaf'; b = '藍風箏晶片' if zh else 'Blue Kite Chips'
    fig = pic('成交量（假設，股）' if zh else 'Volume in shares (made up)', block(a + ('：股價漲 4%' if zh else ': price up 4%'), 100000, 350000) + block(b + ('：股價跌 5%' if zh else ': price down 5%'), 200000, 660000))
    if zh:
        t = dict(fiction=1, title='成交量變大，代表什麼？（假設例子）', h1a='成交量變大，', h1b='代表什麼？', crumb='成交量故事',
            desc='用兩家虛構公司說明：成交量變大，股價可能漲，也可能跌。量只說那天換手的股數多。', lede='麵包店今天大排長龍。出新口味，還是要關店？',
            story='「成交量」是換手的股數，量大代表熱鬧。', q=f'假設：{a}和{b}今天的量都是平常的 3 倍多。股價呢？',
            options=[('兩檔都漲', f'{a}漲了 4%，{b}卻跌了 5%。'), ('兩檔都跌', f'{b}跌了 5%，{a}卻漲了 4%。'), ('不一定', f'對。同樣熱鬧，一家漲 4%，一家跌 5%。')],
            body=['<h2>不一定</h2>', f'<p>{a}漲 4%，{b}跌 5%。量都很大。</p>', fig, '<p>「平常」是之前 20 個交易日（股市開門的日子）的平均。</p>', '<h2>排隊的不只買的人</h2>',
                  '<p>排隊的人都是來買的；股票每成交一筆，有人買，就有人賣。</p>', '<p>是誰、為什麼，成交量都沒有寫。</p>'],
            take='「今天特別熱鬧，是真的。為什麼熱鬧，光看隊伍長度不知道。」', full=['兩家公司、股數和漲跌都是虛構的，只用來說明算法。「3.5 倍」是 350,000 ÷ 100,000；「3.3 倍」是 660,000 ÷ 200,000。'])
    else:
        t = dict(fiction=1, title='Heavy trading. What does it mean? (made-up example)', h1a='Heavy trading. ', h1b='What does it mean?', crumb='Volume story',
            desc='Two made-up companies: heavy volume can come with a rise or a fall. It only says many shares changed hands.', lede='The bakery has a long line today. A new flavor, or a closing sale?',
            story='“Volume” means shares traded. High means busy.', q=f'Made up: {a} and {b} trade over 3 times their usual volume. Prices?',
            options=[('Both rose', f'{a} rose 4%, but {b} fell 5%.'), ('Both fell', f'{b} fell 5%, but {a} rose 4%.'), ('It can go either way', 'Yes. Equally busy, one up 4% and one down 5%.')],
            body=['<h2>Either way</h2>', f'<p>{a} rose 4%. {b} fell 5%. Both were busy.</p>', fig, '<p>“Usual” is the average of the 20 trading days (days the market was open) before.</p>', '<h2>Not just buyers in line</h2>',
                  '<p>Everyone in a bakery line came to buy. In stocks, every trade has a buyer and a seller.</p>', '<p>Volume does not say who traded, or why.</p>'],
            take='“The day was busy, that is real. The length of the line can’t say why.”', full=['Both companies, the share counts and the moves are made up to show the idea. 350,000 ÷ 100,000 is 3.5 times; 660,000 ÷ 200,000 is 3.3 times.'])
    return story(lang, 'volume', 'volume', t)

# ---------- made up: MACD and KD ----------
def indicators(px):
    k = d = 50.0; K = []; D = []; e12 = e26 = px[0]; sig = 0.0; H = []
    for i, p in enumerate(px):
        w = px[max(0, i - 8):i + 1]; rsv = 50 if max(w) == min(w) else (p - min(w)) / (max(w) - min(w)) * 100
        k = k * 2 / 3 + rsv / 3; d = d * 2 / 3 + k / 3; K.append(k); D.append(d)
        e12 += (p - e12) * 2 / 13; e26 += (p - e26) * 2 / 27; m = e12 - e26; sig += (m - sig) * 2 / 10; H.append(m - sig)
    return K, D, H
BASE = [60, 60.4, 60.1, 60.6, 60.2, 59.6, 59.9, 59.0, 58.2, 58.5, 57.3, 56.4, 56.8, 55.5, 54.6, 54.9, 53.8, 52.9, 53.1, 52.0, 51.2, 50.6, 50.9, 50.1, 49.6, 49.9, 49.3, 49.0, 50.2]
def macd_kd(lang):
    zh = lang == 'zh'; K, D, H = indicators(BASE); n = len(BASE) - 1
    must(K[n] > D[n] and K[n - 1] <= D[n - 1] and H[n] < 0, f'made-up cross K={K[n]:.1f}/{D[n]:.1f} prev {K[n-1]:.1f}/{D[n-1]:.1f} H={H[n]:.2f}')
    start = 9; px = BASE[start:]; x = lambda i: 12 + i * 336 / (len(px) - 1)
    y1 = scale(px, 20, 80); y2 = scale(K[start:] + D[start:], 106, 160); hs = H[start:]; top = max(abs(v) for v in hs)
    g = T(12, 12, '收盤價（假設）' if zh else 'Close (made up)', k='m') + path(px, x, y1, 'px') + T(354, y1(px[-1]) - 8, f'{px[-1]:.2f}', 'end') + \
        T(12, 96, 'KD', k='m') + path(K[start:], x, y2, 'px') + path(D[start:], x, y2, 'dash') + T(354, y2(K[n]) - 8, f'K {K[n]:.0f}・D {D[n]:.0f}', 'end') + \
        T(12, 182, 'MACD', k='m') + '<path class="dash" d="M12 210H348"/>' + ''.join(f'<rect class="bar" x="{x(i)-5:.1f}" y="{210 if v < 0 else 210 - v / top * 30:.1f}" width="10" height="{abs(v) / top * 30:.1f}"/>' for i, v in enumerate(hs)) + \
        T(354, 256, f'{H[n]:.2f}', 'end')
    fig = pic('紙船公司（假設）' if zh else 'Paper Boat Co. (made up)', svg(262, g, 'KD 往上穿過，MACD 柱子還在 0 下面' if zh else 'KD has crossed up while the MACD bar is still below zero'),
              'KD：實線 K，虛線 D。MACD：看柱子在 0 上面或下面。' if zh else 'KD: solid K, dashed D. MACD: is the bar above or below zero?')
    last = px[-1]
    two = pic('同一個起點，兩種走法（都是假設）' if zh else 'Same start, two paths (both made up)',
              bars([('那天' if zh else 'That day', last, f'{last:.2f}'), ('走法一' if zh else 'Path one', 52.71, '52.71'), ('走法二' if zh else 'Path two', 47.69, '47.69')], '50.20 → 52.71 / 47.69'),
              '10 個交易日後：走法一高 5%，走法二低 5%。' if zh else 'Ten trading days later: path one is 5% higher, path two 5% lower.')
    if zh:
        t = dict(fiction=1, title='KD 說轉強，MACD 說還沒，聽誰的？（假設例子）', h1a='KD 說轉強，MACD 說還沒，', h1b='聽誰的？', crumb='MACD／KD 故事',
            desc='用虛構公司說明：KD 反應快、MACD 反應慢，同一天可能說法不同。兩個都不能告訴你之後會怎樣。', lede='阿明皺眉：「一個說轉強，一個說還沒。聽誰的？」',
            story='指標是股價算出的數字。KD 快，MACD 慢。', q='假設紙船公司某天：KD 往上穿過去了，MACD 柱子還在 0 下面。10 天後會漲嗎？',
            options=[('會漲', '不知道。同一個起點，後面可以漲，也可以跌。'), ('會跌', '也不知道。兩個指標都只看已經發生的價格。'), ('看不出來', '對。指標說的是最近的走勢，不是之後。')],
            body=['<h2>看不出來</h2>', fig, '<p><b>KD</b> 看收盤價在最近高低價間的位置，主要看 9 天。</p>', '<p><b>MACD</b> 比 12 天和 26 天的平均，走得比較慢。</p>',
                  '<p>所以同一天，一個可以說轉強，一個說還沒。轉強是說最近走勢變有力，不是「一定要漲」。</p>', two],
            take='「轉強不等於要漲。先分清楚它看幾天。」', full=['紙船公司和股價是虛構的。KD 用 9 天、每次三分之一平滑，高低價只用收盤價；MACD 用 12、26、9 天。不同看盤軟體的算法可能不一樣。'])
    else:
        t = dict(fiction=1, title='KD says up, MACD says not yet. Who’s right? (made-up example)', h1a='KD says up, MACD says not yet. ', h1b='Who’s right?', crumb='MACD and KD story',
            desc='A made-up company: KD reacts fast and MACD slowly, so they can disagree on the same day. Neither tells you what comes next.', lede='Ming frowns. “One says up, one says not yet. Which?”',
            story='An indicator is math on past prices. KD is fast, MACD slow.', q='Made up: Paper Boat’s KD crossed up. MACD is still below zero. Higher in 10 days?',
            options=[('It will rise', 'Unknown. From the same start, a price can rise or fall.'), ('It will fall', 'Also unknown. Both only look at prices that already happened.'), ('Can’t tell', 'Yes. Indicators describe lately, not later.')],
            body=['<h2>Can’t tell</h2>', fig, '<p><b>KD</b> asks where the close sits between recent highs and lows, mostly over 9 days.</p>', '<p><b>MACD</b> compares 12-day and 26-day averages, so it moves more slowly.</p>',
                  '<p>So on one day, one can say “turning up” and the other “not yet.” That describes recent strength, not a promise.</p>', two],
            take='“Turning up is not going up. First check how many days it looks at.”', full=['Paper Boat and its prices are made up. KD uses 9 days with one-third smoothing, with highs and lows taken from closes; MACD uses 12, 26 and 9 days. Other apps may calculate differently.'])
    return story(lang, 'macd-kd', 'macd-kd', t)

# ---------- made up: ex-dividend ----------
def exdividend(lang):
    zh = lang == 'zh'; prev, div, close = 50.00, 1.00, 49.20; ref = prev - div
    fig = pic('楓葉收益基金（假設，美元）' if zh else 'Maple Income Fund (made up, US$)',
              bars([('前一天收盤' if zh else 'Day before', prev, f'{prev:.2f}'), ('扣掉現金' if zh else 'Less cash', ref, f'{ref:.2f}'), ('除息日收盤' if zh else 'Ex-date close', close, f'{close:.2f}')], '50.00 → 49.00 → 49.20'),
              '和扣掉後的 49.00 比，那天高了 0.20。' if zh else 'Against 49.00, the day was up 0.20.')
    if zh:
        t = dict(fiction=1, title='除息那天，股價為什麼會掉？（假設例子）', h1a='除息那天，', h1b='股價為什麼會掉？', crumb='除息故事',
            desc='用虛構基金說明：除息日價格通常先反映發出去的現金。看起來的下跌，要扣掉股利再比。', lede='小琪的基金一天少 1.6%，沒有壞消息。虧了嗎？',
            story='假設楓葉收益基金每股發 1 美元現金。', q='前一天收 50 美元，除息日收 49.20 美元。價格掉的，比 1 美元多還是少？',
            options=[('掉得比較多', '50 減 49.20，只掉 0.80 美元。'), ('掉得比較少', '對。只掉 0.80 美元，比發出的 1 美元少。')],
            body=['<h2>只掉了 0.80 美元</h2>', '<p>像從存錢筒拿 1 元出來發給你，筒子本來就會變輕。錢換了地方。</p>', '<h2>先扣掉，再比</h2>',
                  '<p>這叫<b>除息</b>，發的現金叫股利。從<b>除息日</b>起才買的人，拿不到這次的錢。</p>', '<p>所以那天的價格，通常從扣掉股利的水準附近開始。</p>', fig,
                  '<p>價格還會跟著當天買賣動，不一定剛好掉那麼多。之後漲不漲回來，沒有保證。</p>'],
            take='「看到除息日大跌，先問一句：錢扣掉了沒有？」', full=['基金和數字是虛構的。50 − 49.20 = 0.80；49.20 ÷ 50 − 1 = −1.6%。稅和手續費沒有算在內。'])
    else:
        t = dict(fiction=1, title='Why the ex-dividend price drop? (made-up example)', h1a='Why the ex-', h1b='dividend price drop?', crumb='Ex-dividend story',
            desc='A made-up fund: on the ex-dividend date the price usually reflects the cash being paid out. Take it off before comparing.', lede='Qi’s fund fell 1.6% with no bad news. A loss?',
            story='Say the made-up Maple Fund pays $1 cash a share.', q='It closed at $50 the day before and $49.20 on the ex-dividend date. Did it drop more or less than $1?',
            options=[('More', '$50 minus $49.20 is only $0.80.'), ('Less', 'Yes. It dropped $0.80, less than the $1 paid out.')],
            body=['<h2>It fell only $0.80</h2>', '<p>Take $1 out of a piggy bank and hand it to you: the bank gets lighter. The money moved.</p>', '<h2>Subtract first, then compare</h2>',
                  '<p>This is “<b>going ex-dividend</b>,” and the cash is the dividend. Buyers from the <b>ex-dividend date</b> on do not get this payment.</p>', '<p>So that day the price usually starts near the old price less the dividend.</p>', fig,
                  '<p>Trading moves it too, so it need not drop by exactly that. Nothing promises it will climb back.</p>'],
            take='“A drop on an ex-dividend date? First ask: has the cash been taken off?”', full=['The fund and numbers are made up. 50 − 49.20 = 0.80; 49.20 ÷ 50 − 1 = −1.6%. Taxes and fees are left out.'])
    return story(lang, 'exdividend', 'exdividend', t)

if __name__ == '__main__':
    for slug, make in (('daily-move', daily_move), ('drawdown', drawdown), ('breadth', breadth), ('bollinger', bollinger), ('volume', volume), ('macd-kd', macd_kd), ('exdividend', exdividend)):
        for lang in ('zh', 'en'):
            B.save(lang, slug, make(lang))
