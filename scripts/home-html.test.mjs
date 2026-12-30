import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { root, translateHome, writeOrCheck } from "./build-zh-home.mjs";
import { I18N, esc, renderPulseHtml, appStructuredData, createPulseRenderer } from "./lib/home-html.mjs";
import { coveredQuotes, homeBreadth } from "./lib/report-extract.mjs";
import { isForumStory } from "./lib/forum-sources.mjs";

const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const en = read("index.html");
const zh = read("zh/index.html");
const pulse = JSON.parse(read("data/pulse.json"));
const catalog = JSON.parse(read("config/product-catalog.json"));

test("committed homepages exactly match their source, dictionary and pulse", () => {
  assert.equal(renderPulseHtml(en, pulse, "en", catalog), en);
  assert.equal(translateHome(en, pulse, catalog), zh);
  assert.equal(translateHome(en, pulse, catalog), translateHome(en, pulse, catalog), "no wall-clock output");
  assert.doesNotMatch(zh, /(?:href|src)="(?:assets|data)\//);
  assert.doesNotMatch(en + zh, /Today’s report needs JavaScript|card skeleton/);
});

test("pulse data changes invalidate the snapshot and check mode rejects stale output", () => {
  const changed = structuredClone(pulse);
  changed.markets.tw.coverage.covered++;
  changed.news[0].title.en = "Changed upstream headline";
  assert.notEqual(renderPulseHtml(en, changed, "en", catalog), en);
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "home-html-test-"));
  try {
    const file = path.join(directory, "index.html");
    fs.writeFileSync(file, en);
    assert.throws(() => writeOrCheck(file, renderPulseHtml(en, changed, "en", catalog), true), /out of date/);
    assert.equal(fs.readFileSync(file, "utf8"), en, "check never writes");
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test("dictionary and English source changes invalidate Chinese output", () => {
  assert.notEqual(translateHome(en.replace('id="main"', 'id="main" data-source-change'), pulse, catalog), zh);
  const previous = I18N.zh.heroA;
  try {
    I18N.zh.heroA = "Changed translation";
    assert.notEqual(translateHome(en, pulse, catalog), zh);
    delete I18N.zh.heroA;
    assert.throws(() => translateHome(en, pulse, catalog), /Missing zh translation/);
  } finally { I18N.zh.heroA = previous; }
});

// Owner 2026-12-22: the homepage shows no annualised return or win probability for options strategies.
const OPTIONS_FIGURES = /annuali[sz]ed|\bann\.|\bPOP\b|win (rate|probability)|年化|獲利機率|勝率|class="ideas"|Top setup|最高分/i;

test("neither homepage shows option strategy figures, even when the pulse carries them", () => {
  const stale = structuredClone(pulse);
  stale.markets.options.ideas = [{ symbol: "ZZZZ", strategy: "sell_put", strike: 1, dte: 10, score: 99, pop: 77.7, annualized: 88.8 }];
  for (const [lang, html, lesson] of [["en", en, "/guides/how-to-read-the-options-report/"], ["zh", zh, "/zh/guides/how-to-read-the-options-report/"]]) {
    assert.doesNotMatch(html, OPTIONS_FIGURES);
    const board = createPulseRenderer(stale, lang, {}).board();
    assert.doesNotMatch(board, OPTIONS_FIGURES);
    assert.doesNotMatch(board, /77\.7|88\.8|ZZZZ/);
    assert.ok(html.includes(`href="${lesson}"`) && fs.existsSync(path.join(root, lesson, "index.html")));
  }
});

test("both snapshots expose dated coverage, names, returns, options and every source link", () => {
  for (const html of [en, zh]) {
    for (const [key, m] of Object.entries(pulse.markets)) {
      assert.ok(html.includes(m.report_date));
      assert.ok(html.includes(`${m.coverage.covered}/${m.coverage.expected}`));
      for (const row of [...m.gainers.slice(0, 3), ...m.losers.slice(0, 3)]) {
        assert.ok(html.includes(`<span>${esc(row.symbol)}</span>`));
        // A row without a name (SPY in the options data of 2026-12-21) shows its symbol only.
        if (row.name) assert.ok(html.includes(`<small>${esc(row.name)}</small>`));
        assert.ok(html.includes(`${row.return_pct > 0 ? "+" : ""}${row.return_pct.toFixed(2)}%`));
      }
      if (key !== "options") {
        // The line comes from the counts; the engine's sentence (share above the 20-day average called "advancers") never shows.
        const share = Math.round((100 * m.breadth.above_ma20) / m.breadth.with_ma20);
        assert.ok(html.includes(html === en ? `${m.breadth.up} of ${m.breadth.n} rose; ${share}% are above their 20-day average.` : `${m.breadth.n} 檔中 ${m.breadth.up} 檔上漲；${share}% 站在 20 日均線之上。`));
        assert.doesNotMatch(html, /advancers \d|漲家數佔比/);
      }
      assert.ok(!html.includes("<small>null</small>") && !html.includes("<small>undefined</small>"));
    }
    for (const story of pulse.news) assert.ok(html.includes(`href="${esc(story.url)}"`));
  }
});

test("the stock cards count risers and the share above the 20-day average separately, and leave the line out without counts", () => {
  const payload = { ticker_data: Object.fromEntries([[1, 11, 10], [-1, 9, 10], [-2, 12, 10], [0, 8, 10]].map(([d1, close, ma20], i) => [`T${i}`, { price_changes: { "1d_pct": d1 }, indicators: { latest_close: close, ma_20: ma20 } }])) };
  assert.deepEqual(homeBreadth(payload), { n: 4, up: 1, above_ma20: 2, with_ma20: 4 });
  const changed = structuredClone(pulse);
  changed.markets.us.breadth = homeBreadth(payload);
  delete changed.markets.tw.breadth;
  changed.markets.tw.one_liner = { en: "advancers 77% > 55%", zh: "漲家數佔比 77% > 55%" };
  const board = createPulseRenderer(changed, "en", {}).board();
  assert.ok(board.includes("1 of 4 rose; 50% are above their 20-day average."));
  assert.doesNotMatch(board, /advancers 77/);
});

test("options quotes outside the covered list, such as the SPY benchmark, are not counted", () => {
  const payload = { live_prices: [{ symbol: "AAPL" }, { symbol: "SPY" }], data_coverage: { covered_tickers: ["AAPL"] } };
  assert.deepEqual(coveredQuotes(payload), [{ symbol: "AAPL" }]);
  assert.equal(coveredQuotes({ live_prices: payload.live_prices }).length, 2);
});

test("Taiwan wire labels use pulse company names in both languages and escape upstream text", () => {
  for (const lang of ["en", "zh"]) {
    const renderer = createPulseRenderer(pulse, lang, {});
    const wire = renderer.wireItems("tw");
    for (const n of pulse.news.filter((n) => n.market === "tw" && !n.image)) {
      assert.ok(wire.includes(`<b>${esc(n.name)} ${n.symbol}</b>`));
    }
    const changed = structuredClone(pulse);
    const story = changed.news.find((n) => n.market === "tw");
    story.name = '<script>"Company"</script>';
    assert.ok(createPulseRenderer(changed, lang, {}).wireItems("tw").includes(esc(story.name)));
    assert.doesNotMatch(createPulseRenderer(changed, lang, {}).wireItems("tw"), /<script>/);
  }
});

test("JSON-LD comes only from live catalog apps and contains no inferred offers or ratings", () => {
  const graph = appStructuredData(catalog)["@graph"];
  assert.equal(graph.length, catalog.products.filter((p) => Object.values(p.stores).some((s) => s.status === "live")).length);
  for (const app of graph) {
    const product = catalog.products.find((p) => p.name === app.name);
    const stores = Object.entries(product.stores).filter(([, s]) => s.status === "live");
    assert.deepEqual(app.installUrl, stores.map(([, s]) => s.url));
    assert.deepEqual(app.operatingSystem, stores.map(([os]) => ({ ios: "iOS", android: "Android" })[os]));
    assert.deepEqual(Object.keys(app).sort(), ["@type", "name", "url", "operatingSystem", "installUrl"].sort());
  }
  for (const html of [en, zh]) {
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(([, json]) => JSON.parse(json));
    assert.ok(blocks.some((block) => block["@type"] === "Organization"));
    assert.deepEqual(blocks.find((block) => block["@graph"])["@graph"], graph);
  }
});

test("pulse workflow includes both generated pages in no-op and commit paths", () => {
  const workflow = read(".gitea/workflows/pulse.yml");
  assert.match(workflow, /git diff --quiet HEAD -- data\/pulse.json index.html zh\/index.html news\//);
  assert.match(workflow, /git commit[^\n]+-- data\/pulse.json index.html zh\/index.html news\//);
  assert.match(workflow, /node scripts\/verify-pulse\.mjs\s+node scripts\/build-news-html\.mjs --generated-at-file "\$work\/news-generated-at-utc"\s/);
  // The report archive refreshes after the news build; its failure restores the archive paths and never blocks the pulse.
  assert.match(workflow, /if ! node scripts\/build-content\.mjs --latest; then[\s\S]+?git checkout --quiet HEAD -- data\/reports reports zh\/reports sitemap\.xml \|\| true[\s\S]+?fi[\s\S]+?node scripts\/build-landing-pages\.mjs[\s\S]+?git add -- news\/ data\/reports reports zh\/reports sitemap\.xml us-stocks tw-stocks options /);
  assert.match(workflow, /git diff --quiet HEAD -- [^\n]*news\/ data\/reports reports zh\/reports sitemap\.xml [^\n]*zh\/options data\/media\.json media podcast zh\/podcast; then/);
  assert.match(workflow, /git commit[^\n]+news\/ data\/reports reports zh\/reports sitemap\.xml [^\n]*zh\/options data\/media\.json media podcast zh\/podcast\n/);
  // Podcast pages: a feed failure restores the media data, re-renders from it and never blocks the pulse; they build
  // after the archive and landing pages, so episode pages list this run's reports.
  assert.match(workflow, /node scripts\/build-landing-pages\.mjs[\s\S]+?if ! node scripts\/build-media\.mjs --fetch; then[\s\S]+?git checkout --quiet HEAD -- data\/media\.json media podcast zh\/podcast \|\| true[\s\S]+?node scripts\/build-media\.mjs \|\| [^\n]+\n\s+fi\s+git add -- /);
  assert.match(workflow, /for attempt in 1 2 3/);
  assert.match(workflow, /if \[ -z "\$\{PUSH_TOKEN:-\}" \]/);
});

test("canonical pulse build refreshes both pages and repairs HTML even on an unchanged-data run", () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), "pulse-build-test-"));
  try {
    for (const name of ["index.html", "assets/home/home.js", "assets/home/home.css", "config/product-catalog.json", "data/pulse.json", "data/media.json", "data/longform.json", "scripts/lib/media-render.mjs", "scripts/lib/media-data.mjs", "scripts/lib/content-shell.mjs", "scripts/lib/story-render.mjs", "scripts/lib/guides-content.mjs", "scripts/lib/faq-content.mjs",
      "scripts/build-pulse.mjs", "scripts/build-zh-home.mjs", "scripts/render-pulse-html.mjs", "scripts/lib/home-html.mjs", "scripts/lib/brand.mjs", "scripts/lib/header.mjs", "scripts/lib/market-data.mjs", "scripts/lib/report-extract.mjs", "scripts/lib/forum-sources.mjs", "scripts/lib/dappgo-dev-client.mjs", "scripts/lib/store-links.mjs", "assets/store-links.js"]) {
      const file = path.join(directory, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.copyFileSync(path.join(root, name), file);
    }
    // Self-hosted podcast covers decide the Listen & Watch image URLs.
    fs.cpSync(path.join(root, "media"), path.join(directory, "media"), { recursive: true });
    const responses = {};
    for (const [key, market] of Object.entries(pulse.markets)) {
      const base = `https://data.dappgo.com/v1/markets/${key}/`;
      const data_url_v2 = `dashboard/data-${market.data_hash.slice(0, 16)}.json`;
      responses[base + "dashboard/latest.json"] = { report_date: market.report_date, generated_at_utc: market.generated_at_utc, hash: market.data_hash, data_url_v2 };
      responses[base + data_url_v2] = {
        data_hash: market.data_hash, schema_version: market.schema_version,
        data_coverage: { covered_count: market.coverage.covered, expected_count: market.coverage.expected, status: market.coverage.status },
        report_one_liner: "漲家數佔比 77% > 55%", report_one_liner_en: "advancers 77% > 55%",
        market_regime: { regime: market.regime, breadth_score: market.breadth_score, advance_decline_ratio: market.advance_decline_ratio },
        top_movers_5d: Object.fromEntries(["gainers", "losers"].map((side) => [side, market[side].map((r) => ({ ...r, current_close: r.close }))])),
        strike_comparison: key === "options" ? [{ symbol: "ZZZZ", strategy: "sell_put", strike: 1, dte: 10, cp: 99, pop: 77.7, annualized: 88.8 }] : undefined,
        summary: { total_trades: 10, win_rate: 90 },
        live_prices: [...market.gainers, ...market.losers].map((r) => ({ symbol: r.symbol, price: r.close, change_pct: r.return_pct })),
        ticker_metadata: Object.fromEntries([...market.gainers, ...market.losers].map((r) => [r.symbol, { name: r.name }]))
      };
      if (key !== "options") {
        const story = (slug, source, title) => ({ source, title, url: `https://example.com/${key}/${slug}`, published_at_utc: market.generated_at_utc });
        responses[base + data_url_v2].ticker_data = { TEST: { name: "Test", news: [
          story("board-suffix", "CMoney", "2330 台積電 - 討論- 股市爆料同學會"),
          story("board-source", "PTT", "[標的] 2330"),
          story("press", "經濟日報", `${key} 台積電法說會`)
        ] },
        // The same item listed under a second stock, at another address: shown once.
        TWIN: { name: "Twin", news: [story("twin", "經濟日報", `${key} 台積電法說會`)] } };
      }
    }
    fs.writeFileSync(path.join(directory, "responses.json"), JSON.stringify(responses));
    fs.writeFileSync(path.join(directory, "mock-fetch.mjs"), `import fs from "node:fs";
const responses = JSON.parse(fs.readFileSync(new URL("./responses.json", import.meta.url)));
globalThis.fetch = async (url) => {
  if (!responses[url]) throw new Error("Unexpected network request");
  return { ok: true, json: async () => responses[url] };
};`);
    const build = () => execFileSync(process.execPath, ["--import", "./mock-fetch.mjs", "scripts/build-pulse.mjs"], { cwd: directory, encoding: "utf8" });
    assert.match(build(), /Homepage pulse snapshots: 2 files updated/);
    const readBuilt = (name) => fs.readFileSync(path.join(directory, name), "utf8");
    const data = readBuilt("data/pulse.json");
    assert.deepEqual(JSON.parse(data).news.map((n) => n.url), ["https://example.com/us/press", "https://example.com/tw/press"], "forum stories never reach the homepage");
    const generated = readBuilt("index.html");
    assert.doesNotMatch(data, /"(ideas|pop|annualized|backtest|win_rate)"|ZZZZ/, "a refresh cannot bring the options figures back");
    assert.doesNotMatch(generated + readBuilt("zh/index.html"), OPTIONS_FIGURES);
    assert.equal(renderPulseHtml(generated, JSON.parse(data), "en", catalog), generated);
    assert.equal(translateHome(generated, JSON.parse(data), catalog), readBuilt("zh/index.html"));
    fs.writeFileSync(path.join(directory, "index.html"), generated.replace(/data-stat-covered>\d+/, "data-stat-covered>0"));
    assert.match(build(), /pulse unchanged[\s\S]*Homepage pulse snapshots: 1 files updated/);
    assert.equal(readBuilt("data/pulse.json"), data, "unchanged pulse keeps its original build timestamp");
    assert.equal(readBuilt("index.html"), generated);
    assert.match(build(), /pulse unchanged[\s\S]*Homepage pulse snapshots: 0 files updated/);
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
});

test("the committed homepage pulse carries no forum or discussion-board headlines", () => {
  assert.ok(isForumStory({ source: "CMoney", title: "6669 緯穎 - 股市爆料同學會" }));
  assert.ok(!isForumStory({ source: "CMoney投資網誌", title: "台灣經濟論壇登場" }));
  assert.deepEqual(pulse.news.filter((n) => isForumStory({ source: n.source, title: n.title.original })), []);
});

test("Taiwan headlines keep their original Chinese on the English page, also after a refresh", () => {
  const changed = structuredClone(pulse);
  for (const n of changed.news.filter((n) => n.market === "tw")) n.title = { original: `台積電 ${n.symbol} 原文標題`, en: `Machine translation ${n.symbol}` };
  const tw = changed.news.filter((n) => n.market === "tw");
  assert.ok(tw.length);
  const html = renderPulseHtml(en, changed, "en", catalog);
  for (const n of tw) assert.ok(html.includes(`<a class="wire-title" lang="zh-Hant" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${n.title.original}</a>`), n.symbol);
  assert.doesNotMatch(html, /Machine translation/);
  assert.doesNotMatch(createPulseRenderer(changed, "en", {}).wireItems("us"), /zh-Hant/);
});

// Audit 2026-12-30, items 9, 11, 12: true counts, one colour convention per language, no "today" on closed days.
test("the homepage counts distinct stocks, names the latest session and keeps one colour convention per language", () => {
  const distinct = pulse.markets.us.coverage.covered + pulse.markets.tw.coverage.covered;
  for (const [html, latest, today] of [[en, "Latest session", /Today[’']s (brief|run|leaders|laggards)|reports verified|new headlines today|tickers today/], [zh, "最新交易日", /今日重點|今日漲最多|今日跌最多|今天 \d+ 則|今日 \d+ 檔|資料驗證通過/]]) {
    assert.ok(html.includes(`data-stat-covered>${distinct}<`));
    assert.ok(html.includes(latest));
    assert.doesNotMatch(html.replace(/<style>[\s\S]*?<\/style>/, ""), today);
  }
  const css = read("assets/home/home.css");
  assert.match(css, /html\[lang="zh-Hant"\] \{ --up: #d93a2b;/);
  assert.doesNotMatch(css, /\[data-market="tw"\]/);
});

test("the committed homepage news shows no story twice", () => {
  for (const key of ["url", "title"]) {
    const values = pulse.news.map((n) => (key === "url" ? n.url : n.title.original));
    assert.equal(new Set(values).size, values.length, key);
  }
});
