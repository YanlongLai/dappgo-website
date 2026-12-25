// Every daily number on the zh RSI story page must agree with teaching-rsi.data.json.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { LESSONS } from "./lib/guides-content.mjs";

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), "utf8");
const html = read("../zh/learn/rsi/index.html");
const data = JSON.parse(read("teaching-rsi.data.json"));
const md = (iso) => `${+iso.slice(5, 7)}/${+iso.slice(8)}`;
const long = (iso) => `${+iso.slice(5, 7)} 月 ${+iso.slice(8)} 日`;
const num = (v) => v.toLocaleString("en-US");
const byDate = new Map([...data.priceHistory, ...data.secondCase].map((p) => [p.date, p]));
const START = data.days[0];
const pct = (a, b) => Math.abs((b / a - 1) * 100).toFixed(1);

test("data file is consistent with itself", () => {
  for (const d of data.days) {
    const h = byDate.get(d.date);
    assert.deepEqual([d.close, d.rsi], [h.close, h.rsi], d.date);
    const before = data.priceHistory[data.priceHistory.findIndex((p) => p.date === d.date) - 1];
    assert.equal(d.change, d.close - before.close, `${d.date} change`);
    // avgUp and avgDown are shown with one decimal, so allow for their rounding
    assert.ok(Math.abs((100 * d.avgUp) / (d.avgUp + d.avgDown) - d.rsi) < 0.3, `${d.date} up/down vs RSI`);
    assert.ok(Math.abs(d.upShare * 100 - d.rsi) <= 0.051, `${d.date} upShare`);
    assert.equal(d.label, long(d.date), d.date);
  }
});

test("player script embeds the same days", () => {
  const rows = JSON.parse(html.match(/\}\)\((\[\[[\s\S]*?\]\])\)(?:;|\n|<\/script>)/)[1]);
  assert.deepEqual(rows, data.days.map((d) => [d.label, num(d.close), d.rsi, d.avgUp, d.avgDown, d.upShare, d.sentence]));
  for (const d of data.days) {
    const move = d.change < 0 ? "跌" : "漲";
    assert.ok(d.sentence.startsWith(`${d.label}，${move} ${num(Math.abs(d.change))} 元，收 ${num(d.close)} 元，RSI ${d.change < 0 ? "降" : "升"}到 ${d.rsi.toFixed(1)}。`), d.sentence);
  }
});

test("static (no script) player shows the last day", () => {
  const d = data.days.at(-1);
  const id = (i) => html.match(new RegExp(`id="${i}"[^>]*>([^<]*)<`))[1];
  assert.deepEqual(["rs-d", "rs-c", "rs-v", "rs-u", "rs-n", "rs-say"].map(id),
    [d.label, num(d.close), d.rsi.toFixed(1), d.avgUp.toFixed(1), d.avgDown.toFixed(1), d.sentence]);
  assert.ok(html.includes(`scaleX(${d.upShare})`));
});

test("text day list and outcome percentages", () => {
  const items = [...html.match(/<ol class="days">([\s\S]*?)<\/ol>/)[1].matchAll(/<li><b>([\d/]+)<\/b><span>([\d,]+) 元・RSI ([\d.]+)<\/span>(.*?)<\/li>/g)];
  assert.equal(items.length, 4);
  for (const [, day, close, rsi, text] of items) {
    const d = [...byDate.values()].find((p) => md(p.date) === day);
    assert.deepEqual([close, rsi], [num(d.close), d.rsi.toFixed(1)], day);
    const claim = text.match(/(高|低)了 ([\d.]+)%/);
    if (claim) assert.deepEqual([claim[1], claim[2]], [d.close > START.close ? "高" : "低", pct(START.close, d.close)], day);
  }
  assert.ok(html.includes(`高了 ${pct(byDate.get("2026-11-20").close, byDate.get("2026-12-04").close)}%`), "second case outcome");
});

test("both day tables", () => {
  const tables = [...html.matchAll(/<th scope="col">RSI \(14\)<\/th><\/tr><\/thead><tbody>([\s\S]*?)<\/tbody>/g)].map((t) =>
    [...t[1].matchAll(/<th scope="row">([\d/]+)<\/th><td>([\d,]+)<\/td><td>([\d.]+)<\/td>/g)].map((m) => m.slice(1)));
  const row = (p) => [md(p.date), num(p.close), p.rsi.toFixed(1)];
  assert.deepEqual(tables, [data.priceHistory.map(row), data.secondCase.slice(1).map(row)]);
});

test("tug of war and squares", () => {
  assert.ok(html.includes(`漲的一邊是 ${START.avgUp} 元，跌的一邊是 ${START.avgDown} 元`));
  const sq = html.match(/<figure class="chart st" id="sq"[\s\S]*?<\/figure>/)[0];
  const cells = (c) => sq.split(`<rect class="${c}"`).length - 2; // one rect of each kind is the legend
  assert.deepEqual([cells("yes"), cells("no")], [data.squares.higher, data.squares.notHigher]);
  assert.equal(data.squares.higher + data.squares.notHigher, data.squares.total);
});

test("is indexable, does not quote the app's momentum label", () => {
  assert.match(html, /<meta name="robots" content="index, follow"/);
  assert.doesNotMatch(html, /href="[^"]*prototypes/);
  assert.doesNotMatch(html, /超賣反彈|技術反彈/);
});

test("each story has one app block at the end and one app line near the top", () => {
  for (const lang of ["zh/", ""]) for (const { slug } of LESSONS) {
    const page = read(`../${lang}learn/${slug}/index.html`), at = `${lang}learn/${slug}`;
    assert.equal(page.match(/<aside class="cta[ "]/g)?.length, 1, at);
    assert.equal(page.match(/<aside class="cta app"/g)?.length, 1, at);
    const stores = [...page.matchAll(/data-store="(ios|android)" data-store-position="end"/g)].map((m) => m[1]);
    // 2026-12-25: the same two stores also sit once under the lede, counted as "top".
    const top = [...page.matchAll(/data-store="(ios|android)" data-store-position="top"/g)].map((m) => m[1]);
    assert.deepEqual([stores, top, page.match(/<a data-store="/g).length], [["ios", "android"], ["ios", "android"], 4], at);
    assert.equal(page.match(/<p class="top-app">/g)?.length, 1, at);
    assert.match(page, /<\/header>\s*<p class="top-app">/, at);
    assert.ok(page.includes('c.add("os-ios")'), `${at}: a phone must see only its own store`);
    const campaign = `learn-${slug}-story${lang ? "" : "-en"}-end`;
    assert.ok(page.includes(`ct=web-${campaign}&amp;mt=8`) && page.includes(`referrer=utm_source%3Dweb%26utm_medium%3D${campaign}"`), at);
    assert.ok(page.includes(`ct=web-${campaign.replace(/-end$/, "-top")}&amp;mt=8`), at);
  }
});
