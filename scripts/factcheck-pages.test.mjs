// Contract for the fact-check pages. Run: node --test scripts/factcheck-pages.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { root, loadDays, renderAll, importExport, cleanItem, applySitemap, upgradeData, loadSelection } from "./build-factchecks.mjs";
import { appFor } from "./lib/factcheck-render.mjs";

const fixtures = path.join(root, "scripts/fixtures/factchecks");
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "fc-"));
importExport(fixtures, tmp);
const days = loadDays(tmp);
const { pages, sitemapBlock } = renderAll(days);
const byUrl = new Map([...pages].map(([file, html]) => ["/" + path.relative(root, file).split(path.sep).join("/").replace(/index\.html$/, ""), html]));

test("committed pages and the sitemap block match the generator", () => {
  const live = renderAll();
  for (const [file, html] of live.pages) assert.equal(fs.readFileSync(file, "utf8"), html, `${path.relative(root, file)} is stale; run node scripts/build-factchecks.mjs`);
  const xml = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
  assert.equal(applySitemap(xml, live.sitemapBlock), xml);
});

test("import keeps only public fields and drops bad items", () => {
  const stored = JSON.parse(fs.readFileSync(path.join(tmp, "data/factchecks/2026-12-13.json"), "utf8"));
  assert.equal(stored.items.length, 2);
  for (const item of stored.items) {
    for (const key of ["note_id", "lang", "rating_status", "regions", "section"]) assert.ok(!(key in item), key);
    assert.ok(!/https?:\/\//.test(JSON.stringify(item)));
  }
});

test("stocks needs a ticker; other topics keep tickers as related only", () => {
  const base = { id: "abcdefabcdef", title_zh: "a", title_en: "a", claim_zh: "a", claim_en: "a", fact_zh: "a", fact_en: "a", sources: ["reuters.com"] };
  assert.equal(cleanItem({ ...base, category: "stocks", tickers: [] }).category, "economy");
  const world = cleanItem({ ...base, category: "world", tickers: ["$xom"] });
  assert.deepEqual([world.tickers, world.related_tickers], [[], ["XOM"]]);
  assert.equal(cleanItem({ ...base, category: "nope" }), null);
  assert.equal(cleanItem({ ...base, category: "world", sources: ["not a site"] }), null);
  assert.equal(cleanItem({ ...base, category: "world", sources: ["x.com"] }), null);
  assert.deepEqual(cleanItem({ ...base, category: "world", sources: ["x.com", "fightful.com"] }).sources, ["fightful.com"]);
  // X embed only with a numeric post id; a views bucket only with an embed and from the known list.
  assert.deepEqual(Object.keys(cleanItem({ ...base, category: "world" })).filter((k) => k.startsWith("embed") || k.startsWith("views")), []);
  const big = cleanItem({ ...base, category: "world", embed_post_id: "1866000000000000001", views_bucket: "1m" });
  assert.deepEqual([big.embed_post_id, big.views_bucket], ["1866000000000000001", "1m"]);
  assert.ok(!("views_bucket" in cleanItem({ ...base, category: "world", embed_post_id: "1866000000000000001", views_bucket: "huge" })));
  assert.ok(!("embed_post_id" in cleanItem({ ...base, category: "world", embed_post_id: "javascript:alert(1)", views_bucket: "1m" })));
  assert.ok(!("views_bucket" in cleanItem({ ...base, category: "world", views_bucket: "1m" })));
  assert.equal(appFor("2330.TW"), "tw-stocks");
  assert.equal(appFor("NVDA"), "us-stocks");
});

test("hub and day pages in both languages, with filters, source label and app links", () => {
  for (const url of ["/factcheck/", "/zh/factcheck/", "/factcheck/2026-12-13/", "/zh/factcheck/2026-12-12/"]) assert.ok(byUrl.has(url), url);
  const zh = byUrl.get("/zh/factcheck/");
  assert.equal((zh.match(/<h1\b/g) || []).length, 1);
  assert.ok(zh.includes("來源：X"));
  assert.ok(zh.includes('data-filter="stocks"') && zh.includes('data-filter="health"'));
  assert.ok(zh.includes('href="/go/us-stocks/?c=web-factcheck"'));
  // The world item's XOM is related only: no app link for it.
  assert.ok(!byUrl.get("/factcheck/").includes("<b>XOM</b>"));
  assert.ok(!/adsbygoogle/.test(zh));
  assert.ok(byUrl.get("/factcheck/2026-12-13/").includes('href="/factcheck/2026-12-12/"'));
  // Paused: reachable at its address, out of search.
  assert.equal(sitemapBlock, "");
  assert.ok(zh.includes('<meta name="robots" content="noindex, follow" />'));
});

test("X embed loads on click only, and only pages with an embed open the CSP to X", () => {
  const withPost = byUrl.get("/zh/factcheck/2026-12-13/");
  assert.ok(withPost.includes('data-post="1866000000000000001"'));
  assert.ok(withPost.includes("查證時這則貼文已超過 100 萬次瀏覽"));
  assert.ok(withPost.includes('href="https://x.com/i/status/1866000000000000001"'));
  assert.ok(withPost.includes("frame-src https://platform.twitter.com https://syndication.twitter.com;"));
  assert.ok(/script-src [^;]*https:\/\/platform\.twitter\.com/.test(withPost));
  // widgets.js is never in the markup; the click handler adds it.
  assert.ok(!/<script[^>]+src="https:\/\/platform\.twitter\.com/.test(withPost));
  assert.equal((withPost.match(/class="fc-post"/g) || []).length, 1);
  const noPost = byUrl.get("/factcheck/2026-12-12/");
  assert.ok(!noPost.includes("fc-post") && !noPost.includes("twitter.com") && !noPost.includes("frame-src"));
  assert.ok(byUrl.get("/factcheck/").includes("Over 1M views when this was checked"));
});

test("an older data file is rewritten, not a build error; an emptied day replaces its old copy", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "fc-old-"));
  const dir = path.join(base, "data/factchecks");
  fs.mkdirSync(dir, { recursive: true });
  const stored = JSON.parse(fs.readFileSync(path.join(tmp, "data/factchecks/2026-12-13.json"), "utf8"));
  // An import made before x.com was dropped as a source.
  stored.items[0].sources = ["x.com", ...stored.items[0].sources];
  fs.writeFileSync(path.join(dir, "2026-12-13.json"), JSON.stringify(stored, null, 2) + "\n");
  assert.throws(() => loadDays(base), /not in the public format/);
  assert.deepEqual(upgradeData(base), ["2026-12-13"]);
  assert.ok(!loadDays(base)[0].items[0].sources.includes("x.com"));
  assert.deepEqual(upgradeData(base), []);
  // The writer's day is now empty: the import overwrites the old copy and the day drops out.
  const src = fs.mkdtempSync(path.join(os.tmpdir(), "fc-src-"));
  fs.writeFileSync(path.join(src, "2026-12-13.json"), JSON.stringify({ date: "2026-12-13", items: [] }));
  assert.deepEqual(importExport(src, base), ["2026-12-13"]);
  assert.equal(loadDays(base).length, 0);
});

test("the committed days hold exactly the selected items, with the corrected wording", () => {
  const selection = loadSelection();
  const stored = new Map(loadDays().map((d) => [d.date, d.items]));
  for (const [date, fixes] of Object.entries(selection)) {
    const items = stored.get(date) || [];
    assert.deepEqual(items.map((i) => i.id).sort(), Object.keys(fixes).sort(), date);
    for (const item of items) for (const [field, text] of Object.entries(fixes[item.id])) assert.deepEqual(item[field], text, `${item.id} ${field}`);
  }
});

test("a later import of the full export neither restores dropped items nor the old wording", () => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "fc-sel-"));
  const src = fs.mkdtempSync(path.join(os.tmpdir(), "fc-full-"));
  const item = (id, fact) => ({ id, category: "world", title_zh: "a", title_en: "a", claim_zh: "a", claim_en: "a", fact_zh: fact, fact_en: fact, sources: ["reuters.com", "unopened.example.com"] });
  const writeExport = (day, items) => fs.writeFileSync(path.join(src, `${day}.json`), JSON.stringify({ date: day, items }));
  fs.mkdirSync(path.join(base, "data"), { recursive: true });
  const select = (days) => fs.writeFileSync(path.join(base, "data/factchecks-selection.json"), JSON.stringify({ days }));
  select({ "2026-12-12": { aaaaaaaaaaaa: { fact_en: "corrected", sources: ["reuters.com"] } }, "2026-12-13": {} });
  writeExport("2026-12-12", [item("aaaaaaaaaaaa", "original"), item("bbbbbbbbbbbb", "unchecked")]);
  writeExport("2026-12-13", [item("cccccccccccc", "unchecked")]);
  writeExport("2026-12-14", [item("dddddddddddd", "a day not reviewed")]);
  assert.deepEqual(importExport(src, base), ["2026-12-12", "2026-12-14"]);
  const [first, later] = loadDays(base);
  assert.deepEqual(first.items.map((i) => [i.id, i.fact_en, i.fact_zh]), [["aaaaaaaaaaaa", "corrected", "original"]]);
  assert.deepEqual(first.items[0].sources, ["reuters.com"]);
  assert.equal(later.items[0].id, "dddddddddddd");
  assert.deepEqual(importExport(src, base), []);
  select({ "2026-12-12": { aaaaaaaaaaaa: { fact_en: "x".repeat(401) } } });
  assert.throws(() => importExport(src, base), /bad correction/);
});
