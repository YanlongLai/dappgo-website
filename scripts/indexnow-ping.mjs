#!/usr/bin/env node
// Tell IndexNow (Bing and other participating engines) which dappgo.com pages changed.
//   node scripts/indexnow-ping.mjs --from <sha> [--to <sha>]   pages changed between two commits
//   node scripts/indexnow-ping.mjs --all                       every URL in sitemap.xml
//   add --dry-run to print the URLs without sending.
// The key is public by design: IndexNow proves ownership by fetching /<key>.txt from the site.
// Remote failures only warn, so a search engine outage never fails the default branch.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const HOST = "dappgo.com";

export function findKey(base = root) {
  const name = fs.readdirSync(base).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
  if (!name) throw new Error("no IndexNow key file (<32 hex>.txt) in the site root");
  const key = name.slice(0, -4);
  if (fs.readFileSync(path.join(base, name), "utf8").trim() !== key) throw new Error(`${name} must contain its own name without .txt`);
  return key;
}

export const sitemapUrls = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

// Repository files that can serve a sitemap URL.
export function filesFor(url) {
  const p = new URL(url).pathname.slice(1);
  return p === "" || p.endsWith("/") ? [`${p}index.html`] : [p, `${p}.html`];
}

export function changedUrls(urls, files) {
  const changed = new Set(files);
  return urls.filter((url) => new URL(url).host === HOST && filesFor(url).some((f) => changed.has(f)));
}

async function main(argv) {
  const value = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : null);
  const key = findKey();
  const urls = sitemapUrls(fs.readFileSync(path.join(root, "sitemap.xml"), "utf8"));
  let list = urls;
  if (!argv.includes("--all")) {
    const to = value("--to") || "HEAD";
    let from = value("--from");
    // A new branch or a rewritten history has no usable "before" commit.
    const known = (sha) => { try { execFileSync("git", ["cat-file", "-e", `${sha}^{commit}`], { cwd: root, stdio: "ignore" }); return true; } catch { return false; } };
    if (!from || /^0+$/.test(from) || !known(from)) from = `${to}~1`;
    const files = execFileSync("git", ["diff", "--name-only", "--diff-filter=AMR", from, to], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);
    list = changedUrls(urls, files);
  }
  if (!list.length) return console.log("IndexNow: no sitemap page changed.");
  if (argv.includes("--dry-run")) return console.log(list.join("\n"));
  try {
    const response = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "content-type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: HOST, key, keyLocation: `https://${HOST}/${key}.txt`, urlList: list.slice(0, 10000) }),
      signal: AbortSignal.timeout(30000)
    });
    if (response.status === 200 || response.status === 202) console.log(`IndexNow: ${list.length} URLs accepted (${response.status}).`);
    else console.log(`::warning::IndexNow answered ${response.status} for ${list.length} URLs.`);
  } catch (error) {
    console.log(`::warning::IndexNow request failed: ${error.message}`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main(process.argv.slice(2));
