// Learn pages: no dead internal link, every story reachable from at least two other learn pages,
// only published stories linked, and each story carries its search metadata.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { learnConfig, learnLinks, LESSONS, US_LESSONS } from "./lib/guides-content.mjs";
import { renderAll } from "./build-content.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LANGS = { en: "", zh: "/zh" };
const read = (url) => fs.readFileSync(path.join(root, url, "index.html"), "utf8");

// The file GitHub Pages would serve for a root-relative path.
function served(url) {
  const file = path.join(root, decodeURIComponent(url));
  if (url.endsWith("/")) return fs.existsSync(path.join(file, "index.html"));
  return [file, `${file}.html`, path.join(file, "index.html")].some((f) => fs.existsSync(f) && fs.statSync(f).isFile());
}

const internal = (html) => [...html.matchAll(/<(?:a|link|img|script)\b[^>]*?\s(?:href|src)="([^"]*)"/g)]
  .map((m) => m[1].replace(/^https:\/\/dappgo\.com(?=\/)/, "").split(/[?#]/)[0])
  .filter((u) => u.startsWith("/") && !u.startsWith("//"));

for (const [lang, prefix] of Object.entries(LANGS)) {
  const pages = [`${prefix}/learn/`, ...LESSONS.map((l) => prefix + l.path)];

  test(`${lang}: no dead internal link, no link to an unpublished story`, () => {
    for (const page of pages) {
      for (const link of internal(read(page))) {
        assert.ok(served(link), `${page} -> ${link}`);
        assert.doesNotMatch(link, /prototypes\//, `${page} -> ${link}`);
      }
    }
  });

  test(`${lang}: every story has at least two inbound links`, () => {
    for (const { path: enPath } of LESSONS) {
      const url = prefix + enPath;
      const from = pages.filter((p) => p !== url && read(p).includes(`href="${url}"`));
      assert.ok(from.length >= 2, `${url}: linked from ${from.join(", ") || "nothing"}`);
    }
  });

  test(`${lang}: stories are indexable, listed and described`, () => {
    const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
    const llms = fs.readFileSync(path.join(root, "llms.txt"), "utf8");
    for (const lesson of LESSONS) {
      const url = `https://dappgo.com${prefix}${lesson.path}`;
      const html = read(prefix + lesson.path);
      assert.match(html, /<meta name="robots" content="index, follow" \/>/);
      assert.ok(html.includes(`<link rel="canonical" href="${url}" />`), url);
      for (const [hreflang, p] of [["en", lesson.path], ["zh-Hant", `/zh${lesson.path}`], ["x-default", lesson.path]]) {
        assert.ok(html.includes(`<link rel="alternate" hreflang="${hreflang}" href="https://dappgo.com${p}" />`), `${url} ${hreflang}`);
      }
      const types = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1])["@type"]);
      assert.deepEqual(types, ["BreadcrumbList", "Article"], url);
      assert.ok(html.includes(`<meta property="og:image" content="https://dappgo.com/assets/learn/${lesson.slug}-cover.png" />`), url);
      assert.ok(served(`/assets/learn/${lesson.slug}-cover.png`), url);
      assert.ok(sitemap.includes(`<loc>${url}</loc>`), `${url} missing from sitemap`);
      assert.ok(llms.includes(url), `${url} missing from llms.txt`);
    }
  });
}

test("no dead internal link on any generated page", () => {
  for (const file of renderAll().pages.keys()) {
    const html = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(html, /\]\(learn:/, file);
    for (const link of internal(html)) assert.ok(served(link), `${file} -> ${link}`);
  }
});

test("learn: markup links published lessons and leaves the rest as text", () => {
  assert.equal(learnLinks("zh", "看[均線](learn:ma)和[期權](learn:options-basics)"), '看<a href="/zh/learn/ma/">均線</a>和期權');
  assert.equal(learnLinks("en", "<script>'[a](learn:ma)'</script>"), "<script>'[a](learn:ma)'</script>");
});

test("each story ends with two next cards, and the glossary links every lesson", () => {
  for (const prefix of Object.values(LANGS)) {
    const glossary = read(`${prefix}/guides/glossary/`);
    for (const { path: enPath } of LESSONS) {
      assert.equal(read(prefix + enPath).match(/<a class="next"/g)?.length, 2, prefix + enPath);
      assert.ok(glossary.includes(`href="${prefix}${enPath}"`), `glossary -> ${prefix}${enPath}`);
    }
  }
});

test("app config lists exactly the published lessons", () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, "assets/learn/learn.json"), "utf8"));
  assert.deepEqual(config, learnConfig());
  assert.deepEqual(Object.keys(config), LESSONS.map((l) => l.slug));
});

// The apps read assets/learn/learn.json: entries they already have must not change; lessons are only added.
test("app config keeps every entry that origin/master already lists", (t) => {
  let published;
  try {
    published = JSON.parse(execFileSync("git", ["show", "origin/master:assets/learn/learn.json"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  } catch {
    return t.skip("origin/master is not available in this checkout");
  }
  const config = JSON.parse(fs.readFileSync(path.join(root, "assets/learn/learn.json"), "utf8"));
  assert.deepEqual(Object.keys(config).slice(0, Object.keys(published).length), Object.keys(published));
  for (const [key, entry] of Object.entries(published)) assert.equal(JSON.stringify(config[key]), JSON.stringify(entry), key);
  for (const [key, entry] of Object.entries(config)) {
    assert.deepEqual(Object.keys(entry), ["written", "path", "zh", "en"], key);
    assert.ok(entry.written === true && entry.path === key && entry.zh.length === 4 && entry.en.length === 4, key);
  }
});

// ?in=app: run the page script against a stub document.
function openPage(address, hrefs) {
  const classes = [];
  const links = hrefs.map((href) => ({ href, getAttribute() { return this.href; }, setAttribute(_, v) { this.href = v; } }));
  let ready;
  const document = { documentElement: { classList: { add: (c) => classes.push(c) } }, addEventListener: (_, f) => { ready = f; }, querySelectorAll: () => links };
  vm.runInNewContext(fs.readFileSync(path.join(root, "assets/content/in-app.js"), "utf8"), { location: new URL(address), document, URL, URLSearchParams });
  ready?.();
  return { classes, hrefs: links.map((a) => a.href) };
}

test("in=app: lesson, index and language links keep the parameter; other links do not get it", () => {
  const hrefs = ["/zh/learn/ma/", "/learn/margin/", "/zh/learn/", "/zh/", "/zh/reports/", "https://apps.apple.com/app/id1", "#main"];
  const page = openPage("https://dappgo.com/zh/learn/rsi/?in=app", hrefs);
  assert.deepEqual(page.classes, ["in-app"]);
  assert.deepEqual(page.hrefs, ["/zh/learn/ma/?in=app", "/learn/margin/?in=app", "/zh/learn/?in=app", "/zh/", "/zh/reports/", "https://apps.apple.com/app/id1", "/zh/learn/rsi/?in=app#main"]);
});

test("in=app: without the parameter nothing changes", () => {
  for (const query of ["", "?in=web", "?utm_source=app"]) {
    const page = openPage(`https://dappgo.com/learn/rsi/${query}`, ["/learn/ma/"]);
    assert.deepEqual(page, { classes: [], hrefs: ["/learn/ma/"] });
  }
});

test("in=app: every lesson and both indexes load the script and styles; markup, canonical and indexing stay as on the web", () => {
  const css = fs.readFileSync(path.join(root, "assets/content/learn.css"), "utf8");
  for (const rule of [".in-app .cta.app", ".in-app .doc-footer", ".in-app .topbar .nav a:not(", ".in-app .crumbs li:first-child"]) assert.ok(css.includes(rule), rule);
  for (const prefix of Object.values(LANGS)) {
    for (const page of [`${prefix}/learn/`, ...LESSONS.map((l) => prefix + l.path)]) {
      const html = read(page);
      assert.match(html, /<script src="\/assets\/content\/in-app\.js\?v=[\w-]+"><\/script>[\s\S]*<\/head>/, page);
      assert.match(html, /\/assets\/content\/learn\.css/, page);
      assert.match(html, /<meta name="robots" content="index, follow" \/>/, page);
      assert.ok(html.includes(`<link rel="canonical" href="https://dappgo.com${page}" />`), page);
      assert.doesNotMatch(html, /in=app|class="[^"]*\bin-app\b/, page);
    }
  }
});

test("every options lesson says the most that can be lost, outside the folded details", () => {
  for (const [prefix, words] of [["", /can lose|most this buyer can lose/i], ["/zh", /最多賠/]]) {
    for (const slug of ["expected-move", "iv-earnings", "sell-put", "max-pain"]) {
      const story = read(`${prefix}/learn/${slug}/`).replace(/<head>[\s\S]*?<\/head>|<details[\s\S]*?<\/details>/g, "");
      assert.match(story, words, `${prefix}/learn/${slug}/`);
    }
  }
});

test("learn index heading: real prices and simple examples, in two lines that only break between words", () => {
  for (const [prefix, lines] of [["", ["Understand stock indicators", "with real prices and simple examples"]], ["/zh", ["用真實股價和簡單例子，", "看懂股票指標"]]]) {
    const h1 = read(`${prefix}/learn/`).match(/<h1 class="lines">(.*?)<\/h1>/)[1];
    assert.deepEqual(h1.split('<span style="display:block">').slice(1).map((l) => l.replace(/<[^>]+>/g, "")), lines);
    assert.equal(h1.match(/display:inline-block/g).length, 5);
  }
});

test("US stories: indexable pairs, in the sitemap, linked from and back to the Taiwan story, no Taiwan example left", () => {
  const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
  assert.equal(US_LESSONS.length, 9);
  for (const [lang, prefix] of Object.entries(LANGS)) {
    for (const lesson of US_LESSONS) {
      const page = prefix + lesson.path;
      const html = read(page);
      assert.match(html, /<meta name="robots" content="index, follow" \/>/, page);
      assert.ok(html.includes(`<link rel="canonical" href="https://dappgo.com${page}" />`), page);
      assert.ok(html.includes(`hreflang="zh-Hant" href="https://dappgo.com/zh${lesson.path}"`), page);
      assert.ok(sitemap.includes(`<loc>https://dappgo.com${page}</loc>`), page);
      assert.ok(html.includes(`href="${prefix}${lesson.twPath}"`), `${page} -> Taiwan`);
      const tw = read(prefix + lesson.twPath);
      assert.ok(tw.includes(`href="${page}"`), `${page} <- Taiwan`);
      assert.ok(tw.indexOf(`<meta name="dappgo:us" content="${page}" />`) > -1 && tw.indexOf('name="dappgo:us"') < tw.indexOf("/assets/content/in-app.js"), page);
      assert.doesNotMatch(html.replace(/<footer[\s\S]*?<\/footer>/, ""), /台積電|鴻海|TSMC|Hon Hai|NT\$|com\.dappgo\.twstocksapp/, page);
      for (const link of internal(html)) assert.ok(served(link), `${page} -> ${link}`);
    }
  }
});

test("in=app: the US and options apps go to the US story; the Taiwan app and the web stay", () => {
  const run = (address, twin) => {
    let went = null;
    const at = new URL(address);
    const document = { documentElement: { classList: { add() {} } }, addEventListener() {}, querySelectorAll: () => [], querySelector: () => twin && { getAttribute: () => twin } };
    vm.runInNewContext(fs.readFileSync(path.join(root, "assets/content/in-app.js"), "utf8"),
      { location: { href: at.href, search: at.search, hash: at.hash, replace: (u) => { went = u; } }, document, URL, URLSearchParams });
    return went;
  };
  const twin = "/zh/learn/rsi/us/";
  for (const app of ["us", "options"]) {
    const query = `?utm_source=app&utm_campaign=${app}&in=app`;
    assert.equal(run(`https://dappgo.com/zh/learn/rsi/${query}`, twin), twin + query);
  }
  assert.equal(run("https://dappgo.com/zh/learn/rsi/?utm_campaign=tw&in=app", twin), null);
  assert.equal(run("https://dappgo.com/zh/learn/rsi/?utm_campaign=us", twin), null);
  assert.equal(run("https://dappgo.com/zh/learn/margin/?utm_campaign=us&in=app", null), null);
});

test("US stories: every real number in the one data file is in our published reports, and real pages say source and date", () => {
  const data = JSON.parse(fs.readFileSync(path.join(root, "data/learn/us-closes.json"), "utf8")).tickers;
  for (const [symbol, days] of Object.entries(data)) {
    for (const [day, v] of Object.entries(days)) {
      const row = JSON.parse(fs.readFileSync(path.join(root, `data/reports/us/${day}.json`), "utf8")).tickers.find((x) => x.s === symbol);
      assert.deepEqual(v, { close: row.c, d1: row.d1, rsi: row.rsi, ma20: row.ma20 }, `${symbol} ${day}`);
    }
  }
  const made = ["volume", "macd-kd", "exdividend"];
  for (const lesson of US_LESSONS) {
    const zh = read(`/zh${lesson.path}`), en = read(lesson.path);
    if (made.includes(lesson.slug)) {
      assert.match(zh, /假設的/);
      assert.match(en, /made up/);
    } else {
      assert.match(zh, /資料日期：2026-\d\d-\d\d[^<]*資料取自 DappGo 美股每日報告/, lesson.path);
      assert.match(en, /Data dates?: [^<]*Data from the DappGo US stocks daily report/, lesson.path);
    }
  }
});
