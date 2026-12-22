// Learn pages: no dead internal link, every story reachable from at least two other learn pages,
// only published stories linked, and each story carries its search metadata.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LESSONS } from "./lib/guides-content.mjs";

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
        assert.doesNotMatch(link, /prototypes\/|earnings|bollinger/, `${page} -> ${link}`);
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
    assert.ok(read(`${prefix}/learn/`).includes(`href="${prefix}/factcheck/"`), "fact-check entry");
  });
}
