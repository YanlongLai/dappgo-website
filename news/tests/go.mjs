import assert from "node:assert/strict";
import test from "node:test";
import { onRequest, sanitizeCampaign, sourceOf, platformOf, targetFor, APPS } from "../functions/go/[app].js";
import storeLinks from "../../assets/store-links.js";

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0";
const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36";
const DESKTOP = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const req = (path, ua, method = "GET") => ({ request: new Request(`https://news.dappgo.com${path}`, { method, headers: ua ? { "user-agent": ua } : {} }), params: { app: path.split("/")[2].split("?")[0] } });

test("sanitizes campaign tokens", () => {
  assert.equal(sanitizeCampaign("Threads-TW-20261118"), "threads-tw-20261118");
  assert.equal(sanitizeCampaign("<script>alert(1)</script>"), "script-alert-1-script");
  assert.equal(sanitizeCampaign("a b__c//d"), "a-b-c-d");
  assert.equal(sourceOf("instagram-reel-1"), "ig");
  assert.equal(sourceOf("threads-tw-20261118"), "threads");
  assert.equal(sourceOf("newsletter-1"), "link");
  assert.equal(sanitizeCampaign(""), "direct");
  assert.equal(sanitizeCampaign(null), "direct");
  assert.equal(sanitizeCampaign("---"), "direct");
  const long = sanitizeCampaign("x".repeat(39) + "-yyyy");
  assert.ok(long.length <= 40 && !long.endsWith("-"));
});

test("detects platforms", () => {
  assert.equal(platformOf(IPHONE), "ios");
  assert.equal(platformOf("Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X)"), "ios");
  assert.equal(platformOf(ANDROID), "android");
  assert.equal(platformOf(DESKTOP), "web");
  assert.equal(platformOf(undefined), "web");
});

test("iOS goes to the App Store with ct (and pt when configured)", async () => {
  const res = onRequest(req("/go/us-stocks?c=threads-tw-20261118", IPHONE));
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("location"), "https://apps.apple.com/app/id6768116546?pt=128886683&ct=threads-tw-20261118&mt=8");
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("vary"), "User-Agent");
  assert.equal(targetFor("options", "ios", "x-1", "123456"), "https://apps.apple.com/app/id6768116720?pt=123456&ct=x-1&mt=8");
});

test("Android goes to Play with an encoded utm referrer", () => {
  const loc = new URL(onRequest(req("/go/tw-stocks?c=threads-tw-20261118", ANDROID)).headers.get("location"));
  assert.equal(loc.origin + loc.pathname, "https://play.google.com/store/apps/details");
  assert.equal(loc.searchParams.get("id"), "com.dappgo.twstocksapp");
  assert.deepEqual(Object.fromEntries(new URLSearchParams(loc.searchParams.get("referrer"))), { utm_source: "threads", utm_medium: "social", utm_campaign: "threads-tw-20261118" });
});

test("desktop goes to the app page with utm, no campaign means direct", () => {
  assert.equal(onRequest(req("/go/number-rpg?c=x-post-1", DESKTOP)).headers.get("location"), "https://dappgo.com/number-rpg/?utm_source=x&utm_medium=social&utm_campaign=x-post-1");
  assert.equal(onRequest(req("/go/options", DESKTOP)).headers.get("location"), "https://dappgo.com/options/?utm_source=link&utm_medium=link&utm_campaign=direct");
});

test("store ids come from assets/store-links.js", () => {
  for (const [slug, store] of [["us-stocks", "us-stocks"], ["tw-stocks", "tw-stocks"], ["options", "options-explorer"], ["number-rpg", "number-rpg"], ["news", "news"], ["number-merge", "number-merge"]]) {
    assert.equal(APPS[slug].store, store);
    if (storeLinks.APPS[store].ios) assert.ok(targetFor(slug, "ios", "x-1").includes(`id${storeLinks.APPS[store].ios}`));
    else assert.ok(!targetFor(slug, "ios", "x-1").startsWith("https://apps.apple.com/"), `${slug} has no iOS app`);
    assert.equal(new URL(targetFor(slug, "android", "x-1")).searchParams.get("id"), storeLinks.APPS[store].android);
  }
});

test("only allowlisted apps; unknown slugs go home; other methods refused", () => {
  assert.deepEqual(Object.keys(APPS).sort(), ["news", "number-merge", "number-rpg", "options", "tw-stocks", "us-stocks"]);
  for (const bad of ["evil", "..", "us-stocks.evil.com", "__proto__", "constructor"]) {
    assert.equal(onRequest({ request: new Request("https://news.dappgo.com/go/x", { headers: { "user-agent": IPHONE } }), params: { app: bad } }).headers.get("location"), "https://dappgo.com/");
  }
  assert.equal(onRequest(req("/go/us-stocks", IPHONE, "POST")).status, 405);
  assert.equal(onRequest(req("/go/us-stocks", IPHONE, "HEAD")).status, 302);
});

test("the location never carries raw input", () => {
  const loc = onRequest(req("/go/us-stocks?c=%0d%0aSet-Cookie:%20a=b", DESKTOP)).headers.get("location");
  assert.ok(!/[\r\n]/.test(loc));
  assert.ok(new URL(loc).searchParams.get("utm_campaign").match(/^[a-z0-9-]+$/));
});

test("News: Android goes to Play with utm, iOS to the App Store, desktop to the web destination; Number Merge is Android-only", () => {
  assert.equal(targetFor("news", "android", "threads-tw-20261119"), "https://play.google.com/store/apps/details?id=com.dappgo.newsapp&referrer=utm_source%3Dthreads%26utm_medium%3Dsocial%26utm_campaign%3Dthreads-tw-20261119");
  assert.equal(targetFor("news", "ios", "threads-tw-20261119", "123456"), "https://apps.apple.com/app/id6824590051?pt=123456&ct=threads-tw-20261119&mt=8");
  assert.equal(targetFor("news", "web", "threads-tw-20261119"), "https://news.dappgo.com/?utm_source=threads&utm_medium=social&utm_campaign=threads-tw-20261119");
  assert.equal(targetFor("number-merge", "android", "ig-reel-20261119"), "https://play.google.com/store/apps/details?id=com.dappgo.numbermerge&referrer=utm_source%3Dig%26utm_medium%3Dsocial%26utm_campaign%3Dig-reel-20261119");
  assert.match(targetFor("number-merge", "web", "direct"), /^https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.dappgo\.numbermerge&utm_source=link/);
});

// ---- ?s=<code>: the source catalogue, the desktop page and the counter ----
import { parseCode, storeTarget, countable } from "../functions/go/[app].js";
import catalogue from "../../data/growth/sources.json" with { type: "json" };
import { qrMatrix } from "../../assets/qr-svg.mjs";
import { PAGE_APPS } from "../../assets/go-page.mjs";
import { pageLanguage } from "../functions/go/[app].js";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

function counter() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0003_link_clicks.sql", import.meta.url), "utf8"));
  const pending = [];
  return {
    env: { NEWS_ENGAGEMENT: { prepare: (sql) => ({ bind: (...values) => ({ run: async () => db.prepare(sql).run(...values) }) }) } },
    waitUntil: (promise) => pending.push(promise),
    rows: async () => { await Promise.all(pending); return db.prepare("SELECT code, app, platform, country, via, clicks FROM link_clicks ORDER BY code").all(); },
  };
}

test("the catalogue: at most 8 store groups, every source in one, codes short", () => {
  assert.ok(catalogue.groups.length <= 8);
  for (const [id, source] of Object.entries(catalogue.sources)) {
    assert.match(id, /^[a-z0-9-]{1,16}$/);
    assert.ok(catalogue.groups.includes(source.group), id);
    for (const field of ["channel", "account", "language", "content"]) assert.ok(source[field], `${id}.${field}`);
  }
});

test("codes: known sources keep their content id, everything else is 'other'", () => {
  assert.equal(parseCode("yt-zh.ep012").code, "yt-zh.ep012");
  assert.equal(parseCode("IG-EN").code, "ig-en");
  for (const bad of ["nope", "<x>", "", null, "yt-zh." + "a".repeat(41), "__proto__"]) assert.equal(parseCode(bad).code, "other", String(bad));
});

test("?s= sends each device to its store with the group and the code", () => {
  const ios = onRequest(req("/go/us-stocks?s=yt-zh.ep012", IPHONE));
  assert.equal(ios.headers.get("location"), "https://apps.apple.com/app/id6768116546?pt=128886683&ct=video&mt=8");
  const play = new URL(onRequest(req("/go/options?s=th-zh.p7", ANDROID)).headers.get("location"));
  assert.deepEqual(Object.fromEntries(new URLSearchParams(play.searchParams.get("referrer"))),
    { utm_source: "social-zh", utm_medium: "threads", utm_campaign: "th-zh", utm_content: "th-zh.p7" });
  // A site button names its store; a visitor who came from Threads keeps that group.
  assert.match(onRequest(req("/go/tw-stocks?s=web.tw-hero&p=ios&via=threads", DESKTOP)).headers.get("location"), /ct=social-en/);
  assert.match(onRequest(req("/go/tw-stocks?s=web.tw-hero&p=ios", DESKTOP)).headers.get("location"), /ct=web/);
});

test("desktop gets both stores and a QR code of the short link", async () => {
  const res = onRequest(req("/go/us-stocks?s=yt-en", DESKTOP));
  assert.equal(res.status, 200);
  const html = await res.text();
  for (const part of ["App Store", "Google Play", "<svg", "https://dappgo.com/go/us-stocks?s=yt-en", "noindex", "Scan with your phone", "用手機掃描"]) assert.ok(html.includes(part), part);
  const onlyPlay = await onRequest(req("/go/number-merge?s=web", IPHONE)).text();
  assert.ok(onlyPlay.includes("Google Play") && !onlyPlay.includes("App Store"));
});

test("clicks are counted by code, app, platform, country and day; nothing else is stored", async () => {
  const d1 = counter();
  const hit = (path, ua, extra = {}) => onRequest({ ...req(path, ua), env: d1.env, waitUntil: d1.waitUntil, ...extra });
  hit("/go/us-stocks?s=ig-en", IPHONE);
  hit("/go/us-stocks?s=ig-en", IPHONE);
  hit("/go/options?c=threads-tw-1", ANDROID);
  assert.deepEqual((await d1.rows()).map((r) => ({ ...r })), [
    { code: "ig-en", app: "us-stocks", platform: "ios", country: "XX", via: "", clicks: 2 },
    { code: "legacy.threads-tw-1", app: "options", platform: "android", country: "XX", via: "", clicks: 1 },
  ]);
});

test("bots, headless browsers, our own browsers and HEAD are not counted", () => {
  const ask = (ua, headers = {}, path = "/go/us-stocks?s=ig-en", method = "GET") =>
    countable(new Request(`https://news.dappgo.com${path}`, { method, headers: { "user-agent": ua, ...headers } }));
  assert.equal(ask(IPHONE), true);
  for (const ua of ["facebookexternalhit/1.1", "Twitterbot/1.0", "Mozilla/5.0 HeadlessChrome/141", "curl/8.7.1", ""]) assert.equal(ask(ua), false, ua);
  assert.equal(ask(IPHONE, { cookie: "a=1; dappgo_internal=1" }), false);
  assert.equal(ask(IPHONE, {}, "/go/us-stocks?s=ig-en&internal=1"), false);
  assert.equal(ask(IPHONE, {}, undefined, "HEAD"), false);
});

test("a broken counter does not break the link", () => {
  const env = { NEWS_ENGAGEMENT: { prepare: () => { throw new Error("no such table"); } } };
  assert.equal(onRequest({ ...req("/go/us-stocks?s=ig-en", IPHONE), env }).status, 302);
});

test("the QR encoder fits the longest short link", () => {
  assert.ok(qrMatrix(`https://dappgo.com/go/number-merge?s=${"a".repeat(16)}.${"b".repeat(40)}`));
  assert.equal(qrMatrix("x".repeat(200)), null);
});

test("the page follows the browser's language, loads nothing from outside and exists for every app", async () => {
  assert.equal(pageLanguage("zh-TW,zh;q=0.9", "en"), "zh");
  assert.equal(pageLanguage("en-US,en;q=0.9,zh;q=0.8", "zh"), "en");
  assert.equal(pageLanguage(null, "zh"), "zh");
  assert.equal(pageLanguage("*", "all"), "en");
  for (const app of Object.keys(APPS)) {
    assert.ok(PAGE_APPS[app], app);
    const html = await onRequest(req(`/go/${app}?s=web`, DESKTOP)).text();
    assert.doesNotMatch(html, /(src=|url\()["']?https?:|<script|<link/, app);
    assert.ok(html.includes(PAGE_APPS[app].en[0]) && html.includes(PAGE_APPS[app].zh[0]), app);
  }
});
