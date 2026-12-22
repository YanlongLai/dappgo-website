import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { changedUrls, findKey, sitemapUrls } from "./indexnow-ping.mjs";

test("the site root holds a valid IndexNow key file", () => {
  assert.match(findKey(), /^[a-f0-9]{32}$/);
});

test("only changed sitemap pages are submitted", () => {
  const urls = ["https://dappgo.com/", "https://dappgo.com/support", "https://dappgo.com/guides/", "https://dappgo.com/terms"];
  assert.deepEqual(changedUrls(urls, ["index.html", "support.html", "assets/home/home.css", "news/index.html"]), ["https://dappgo.com/", "https://dappgo.com/support"]);
});

test("the live sitemap is readable", () => {
  // Older daily report pages are not listed (they are noindex), so the floor covers the evergreen pages only.
  assert.ok(sitemapUrls(fs.readFileSync(new URL("../sitemap.xml", import.meta.url), "utf8")).length > 50);
});
