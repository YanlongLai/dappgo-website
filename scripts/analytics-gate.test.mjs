// The site's own traffic stays out of Google Analytics: one loader, and the rules it applies.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const source = readFileSync("assets/analytics.js", "utf8");
const gate = readFileSync("assets/analytics-gate.js", "utf8");

test("no page loads Google Analytics on its own", () => {
  const files = execFileSync("git", ["ls-files", "*.html"], { encoding: "utf8" }).split("\n").filter(Boolean);
  const direct = files.filter((file) => /googletagmanager\.com\/gtag|gtag\(\s*["']config["']/.test(readFileSync(file, "utf8")));
  assert.deepEqual(direct, []);
});

function run({ host = "dappgo.com", search = "", country = "US", ua = "Mozilla/5.0 Chrome/141", webdriver = false, dnt = null, gpc = false, stored = {}, trace, injected = false, googleOff = false } = {}) {
  const storage = new Map(Object.entries(stored));
  const sent = [];
  const beacons = [];
  const cookies = [];
  const element = () => ({ style: {}, setAttribute() {}, appendChild() {}, addEventListener() {}, remove() {} });
  const window = {
    location: { hostname: host, search, reload() {} },
    localStorage: {
      getItem: (key) => (storage.has(key) ? storage.get(key) : null),
      setItem: (key, value) => storage.set(key, value),
      removeItem: (key) => storage.delete(key),
    },
    addEventListener() {},
  };
  let asked = false;
  const document = {
    readyState: "complete",
    currentScript: { getAttribute: (name) => (name === "data-google" && googleOff ? "off" : null) },
    head: {
      appendChild: (node) => {
        // The shared gate is our own file: run it, as the browser would. Anything else is a request out.
        if (node.src.startsWith("/assets/analytics-gate.js")) { vm.runInContext(gate, context); node.onload(); } else sent.push(node.src);
      },
    },
    body: { appendChild: () => { asked = true; } },
    documentElement: { lang: "en", getAttribute: () => null },
    createElement: () => { const attributes = {}; return { ...element(), attributes, setAttribute: (name, value) => { attributes[name] = value; if (name === "data-cf-beacon") beacons.push(value); } }; },
    querySelector: (selector) => (selector.includes("cloudflareinsights") && (injected || sent.some((src) => src.includes("cloudflareinsights"))) ? {} : null),
    getElementById: () => null,
    addEventListener() {},
    get cookie() { return "_ga=GA1.1.1; _ga_C9K7KCERPP=GS1.1; theme=dark"; },
    set cookie(value) { cookies.push(value); },
  };
  const context = {
    window, document, URLSearchParams,
    navigator: { userAgent: ua, webdriver, doNotTrack: dnt, globalPrivacyControl: gpc },
    fetch: trace || (() => Promise.resolve({ ok: true, text: () => Promise.resolve(`h=${host}\nloc=${country}\n`) })),
  };
  Object.assign(window, { document, navigator: context.navigator });
  vm.createContext(context);
  vm.runInContext(source, context);
  return new Promise((resolve) => setImmediate(() => resolve({ sent, beacons, storage, cookies, asked: () => asked, api: window.dappgoAnalytics })));
}

const gtag = "googletagmanager.com/gtag/js?id=G-C9K7KCERPP";
const beacon = "https://static.cloudflareinsights.com/beacon.min.js";
// Counted outside Europe: Google Analytics and Cloudflare's counter, one each. In Europe: Google Analytics only.
const loads = (result) => result.sent.length === 2 && result.sent.some((src) => src.includes(gtag)) && result.sent.includes(beacon);
const loadsGoogleOnly = (result) => result.sent.length === 1 && result.sent[0].includes(gtag);

test("a normal visitor outside Europe is counted, without a question", async () => {
  for (const host of ["dappgo.com", "www.dappgo.com"]) {
    const result = await run({ host });
    assert.ok(loads(result), host);
    assert.equal(result.asked(), false);
  }
});

test("our own and automated traffic sends nothing", async () => {
  const cases = {
    localhost: { host: "localhost" },
    preview: { host: "dappgo-preview.pages.dev" },
    subdomain: { host: "stocks.dappgo.com" },
    webdriver: { webdriver: true },
    headless: { ua: "Mozilla/5.0 HeadlessChrome/141.0" },
    markedNow: { search: "?internal=1" },
    markedBefore: { stored: { dappgo_internal: "1" } },
    doNotTrack: { dnt: "1" },
    globalPrivacyControl: { gpc: true },
    inApp: { search: "?in=app" },
  };
  for (const [name, options] of Object.entries(cases)) {
    const result = await run(options);
    assert.deepEqual(result.sent, [], name);
    assert.equal(result.asked(), false, name);
    assert.match(result.api.state, /^off: /, name);
  }
});

test("?internal=1 is remembered and ?internal=0 clears it", async () => {
  assert.equal((await run({ search: "?internal=1" })).storage.get("dappgo_internal"), "1");
  const cleared = await run({ search: "?internal=0", stored: { dappgo_internal: "1" } });
  assert.equal(cleared.storage.has("dappgo_internal"), false);
  assert.ok(loads(cleared));
});

test("Europe waits for Allow", async () => {
  for (const country of ["DE", "IS", "GB", "CH", "RE"]) {
    const result = await run({ country });
    assert.deepEqual(result.sent, [], country);
    assert.equal(result.asked(), true, country);
  }
});

test("an unknown region stays off and asks nothing", async () => {
  for (const options of [{ country: "XX" }, { country: "T1" }, { trace: () => Promise.reject(new Error("offline")) }]) {
    const result = await run({ ...options, stored: { dappgo_analytics_consent: "yes" } });
    assert.deepEqual(result.sent, []);
    assert.equal(result.asked(), false);
  }
});

test("Allow loads, a stored answer is kept, and refusing removes the old cookies", async () => {
  const result = await run({ country: "FR" });
  result.api.choose("yes");
  assert.ok(loadsGoogleOnly(result));
  assert.ok(loadsGoogleOnly(await run({ country: "FR", stored: { dappgo_analytics_consent: "yes" } })));
  const no = await run({ country: "FR", stored: { dappgo_analytics_consent: "no" } });
  assert.deepEqual(no.sent, []);
  assert.equal(no.asked(), false);
  assert.ok(no.cookies.some((c) => c.startsWith("_ga=; Max-Age=0")));
  assert.ok(!no.cookies.some((c) => c.startsWith("theme=")));
});

test("Cloudflare's counter is loaded with the site token, and never beside the one Cloudflare injects", async () => {
  const own = await run();
  assert.deepEqual(own.beacons, [JSON.stringify({ token: "29bfa5b199cc41bbae2bd3c051c09890", send: { to: "/cdn-cgi/rum" } })]);
  const injected = await run({ injected: true });
  assert.deepEqual(injected.sent.filter((src) => src.includes("cloudflare")), []);
  assert.equal(injected.sent.length, 1);
  for (const country of ["US", "TW"]) assert.equal((await run({ country })).sent.filter((src) => src === beacon).length, 1, country);
});

test("Cloudflare's counter is never loaded in Europe or where the region is unknown, whatever the answer", async () => {
  for (const googleOff of [false, true]) {
    for (const country of ["DE", "GB", "CH", "XX"]) {
      const result = await run({ country, googleOff, stored: { dappgo_analytics_consent: "yes" } });
      result.api.choose("yes");
      assert.ok(!result.sent.includes(beacon), `${country} googleOff=${googleOff}`);
    }
  }
});

test("data-google=off pages, News included, get Cloudflare's counter only and no question", async () => {
  for (const host of ["dappgo.com", "www.dappgo.com", "news.dappgo.com"]) {
    for (const country of ["US", "TW"]) {
      const result = await run({ host, country, googleOff: true });
      assert.deepEqual(result.sent, [beacon], `${host} ${country}`);
      assert.equal(result.asked(), false);
    }
  }
  const nothing = {
    europe: { country: "FR" }, unknown: { country: "XX" }, webdriver: { webdriver: true }, headless: { ua: "HeadlessChrome/141" },
    marked: { search: "?internal=1" }, inApp: { search: "?in=app" }, doNotTrack: { dnt: "1" }, refused: { stored: { dappgo_analytics_consent: "no" } },
    otherHost: { host: "stocks.dappgo.com" }, preview: { host: "dappgo-news.pages.dev" }, injected: { injected: true },
  };
  for (const [name, options] of Object.entries(nothing)) {
    const result = await run({ host: "news.dappgo.com", googleOff: true, ...options });
    assert.deepEqual(result.sent, [], name);
    assert.equal(result.asked(), false, name);
  }
  // Without the attribute News gets nothing: Google Analytics is not for that host.
  assert.deepEqual((await run({ host: "news.dappgo.com" })).sent, []);
});

test("News carries the same loader files, and every page Cloudflare counted loads one of them", () => {
  for (const name of ["analytics.js", "analytics-gate.js"]) assert.equal(readFileSync(`news/assets/${name}`, "utf8"), readFileSync(`assets/${name}`, "utf8"), name);
  const pages = execFileSync("git", ["ls-files", "*.html"], { encoding: "utf8" }).split("\n")
    // go/ and pages with an immediate refresh only forward; prototypes/ and artifacts/ are not part of the site.
    .filter((page) => page && !/^(go|prototypes|artifacts)\//.test(page));
  const forwards = (html) => /<meta http-equiv="refresh" content="0; url=/.test(html);
  assert.deepEqual(pages.filter((page) => { const html = readFileSync(page, "utf8"); return !forwards(html) && !html.includes("/assets/analytics.js?v="); }), []);
});
