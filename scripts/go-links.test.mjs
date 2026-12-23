import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";

const window = { location: { search: "", pathname: "/" } };
vm.runInNewContext(readFileSync("assets/go-links.js", "utf8"), { window, URL, URLSearchParams });
const go = (href, path = "/") => window.dappgoGoLink(href, path);

test("store links become short links that keep the store, the place and the visitor's channel", () => {
  assert.equal(go("https://apps.apple.com/app/id6768116538?pt=128886683&ct=web-tw-hero&mt=8"),
    "https://dappgo.com/go/tw-stocks?s=web.tw-hero&p=ios");
  assert.equal(go("https://play.google.com/store/apps/details?id=com.dappgo.usstocksapp&referrer=utm_source%3Dthreads%26utm_medium%3Dlearn-ma-card"),
    "https://dappgo.com/go/us-stocks?s=web.learn-ma-card&p=android&via=threads");
  assert.equal(go("https://apps.apple.com/us/app/number-rpg/id6827756398", "/number-rpg/"),
    "https://dappgo.com/go/number-rpg?s=web.number-rpg&p=ios");
});

test("other links are left alone", () => {
  for (const href of ["https://dappgo.com/", "https://apps.apple.com/app/id1", "https://play.google.com/store/apps/dev?id=x", "not a url"]) assert.equal(go(href), null, href);
});

test("every store link on the site can be turned into a short link", async () => {
  const { execFileSync } = await import("node:child_process");
  const found = execFileSync("git", ["grep", "-hoE", 'href="https://(apps\\.apple\\.com|play\\.google\\.com/store/apps/details)[^"]*"', "--", "*.html"], { encoding: "utf8", maxBuffer: 1 << 26 });
  const missed = found.split("\n").filter(Boolean).map((line) => line.slice(6, -1).replace(/&amp;/g, "&")).filter((href) => !go(href));
  assert.deepEqual([...new Set(missed)], []);
});

test("every page with a store button loads go-links.js", async () => {
  const { execFileSync } = await import("node:child_process");
  const pages = execFileSync("git", ["grep", "-lE", 'href="https://(apps\\.apple\\.com|play\\.google\\.com/store/apps/details)', "--", "*.html"], { encoding: "utf8" });
  // go/ pages only forward; prototypes/ are not part of the site.
  const missing = pages.split("\n").filter((page) => page && !/^(go|prototypes)\//.test(page) && !readFileSync(page, "utf8").includes("/assets/go-links.js"));
  assert.deepEqual(missing, []);
});
