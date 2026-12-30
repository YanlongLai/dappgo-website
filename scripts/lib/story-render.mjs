// The public learn stories: scripts/stories/{en,zh}/<slug>.src is the story page as approved (prototype
// markup); this turns it into /learn/<slug>/ and /zh/learn/<slug>/. The "further reading" cards are
// built from LESSONS, so only published stories are ever linked.
// To publish another story: copy its two pages to scripts/stories/, its cover to assets/learn/<slug>-cover.png,
// add one LESSONS entry at its reading-order position, add the NEXT_ASK teasers the build asks for and the
// llms.txt lines, then run node scripts/build-content.mjs.
import fs from "node:fs";
import { ASSET_VERSION, esc, GA_SNIPPET, localPath, NAV_MENU_SCRIPT, ORIGIN, UI } from "./content-shell.mjs";
import { zhLinks } from "./brand.mjs";
import { learnLinks, LESSONS, NEXT_ASK, US_LESSONS } from "./guides-content.mjs";

const read = (lang, slug, us) => fs.readFileSync(new URL(`../stories/${lang}/${us ? "us/" : ""}${slug}.src`, import.meta.url), "utf8");
export const coverPath = (slug) => `/assets/learn/${slug}-cover.png`;
export const IN_APP_SCRIPT = `<script src="/assets/content/in-app.js?v=${ASSET_VERSION}"></script>`;

// The homepage block: the three newest lessons (same date: the later one in LESSONS first).
export function renderHomeLearn(lang) {
  const t = lang === "zh" ? { h: "學習", all: "全部課程" } : { h: "Learn", all: "All lessons" };
  const latest = [...LESSONS].reverse().sort((a, b) => b.published.localeCompare(a.published)).slice(0, 3);
  const items = latest.map((l) => `            <li><a href="${localPath(lang, l.path)}"><span>${esc(l.tag[lang])}</span><b>${esc(l[lang][0])}</b></a></li>`).join("\n");
  return `      <section class="learn-home" aria-labelledby="learn-title">
        <div class="wrap">
          <h2 id="learn-title">${t.h}</h2>
          <ul>
${items}
          </ul>
          <a class="open-link" href="${localPath(lang, "/learn/")}">${t.all} <span aria-hidden="true">→</span></a>
        </div>
      </section>`;
}
const TEXT = {
  en: { next: "Next story", go: "Read the next story", learn: "Learn", tw: "See the Taiwan example →", us: "See the US example →" },
  zh: { next: "下一篇", go: "讀下一篇", learn: "學習", tw: "看台股的例子 →", us: "看美股的例子 →" }
};

// One quiet app line under the lede, so a phone reader meets the app before the end of the story.
// It reuses the two store links of the end block, counted separately (position "top").
const APP_NAME = { "6768116538": { en: "Taiwan stocks", zh: "台股" }, "6768116546": { en: "US stocks", zh: "美股" }, "6768116720": { en: "US options", zh: "美股選擇權" } };
const TOP_APP_STYLE = `<style>.doc .top-app{font-size:15px;line-height:1.6;color:var(--muted);margin:0 0 14px}.top-app a{display:inline-flex;align-items:center;min-height:44px;margin-right:16px;font-weight:600}.os-ios .top-app [data-store="android"],.os-android .top-app [data-store="ios"]{display:none}</style>`;

// The options stories carry no phone detection of their own; without it both store links show.
const OS_SCRIPT = `<script>(function(c,u){if(/Android/.test(u))c.add("os-android");else if(/iPhone|iPad|iPod/.test(u)||/Macintosh/.test(u)&&navigator.maxTouchPoints>1)c.add("os-ios")})(document.documentElement.classList,navigator.userAgent)</script>`;

function topApp(lang, html, path) {
  const link = (store) => html.match(new RegExp(`<a data-store="${store}" data-store-position="end" href="([^"]*)"`))?.[1];
  const [ios, android] = [link("ios"), link("android")];
  const market = APP_NAME[ios?.match(/\/id(\d+)/)?.[1]];
  if (!market || !android) throw new Error(`story page ${path}: end store links not found`);
  const top = (href) => href.replace(/-end(?=&|%26|$)/g, "-top");
  const lead = lang === "zh" ? `DappGo ${market.zh} App，免費下載（含廣告）：` : `DappGo ${market.en} app, free with ads:`;
  const a = (store, href, label) => `<a data-store="${store}" data-store-position="top" href="${top(href)}" rel="noopener">${label}</a>`;
  return `<p class="top-app">${lead}<br />${a("ios", ios, "App Store →")}${a("android", android, "Google Play →")}</p>`;
}

function swap(html, pattern, value, what) {
  if (!pattern.test(html)) throw new Error(`story page: ${what} not found`);
  return html.replace(pattern, () => value);
}

const titleOf = (html) => html.match(/<title>(.*?) \| DappGo<\/title>/)[1];

function card(lang, lesson) {
  const html = read(lang, lesson.slug, lesson.us);
  const svg = html.match(/<div class="cover">(<svg[\s\S]*?<\/svg>)<\/div>/)[1]
    .replace(/<filter[\s\S]*?<\/filter>/g, "").replace(/<path [^>]*filter="url\([^>]*\/>/g, "")
    .replace(/ role="img" aria-label="[^"]*"/, ' aria-hidden="true" focusable="false"');
  return { svg, title: titleOf(html), href: localPath(lang, lesson.path), tag: lesson.tag[lang] };
}

// Two cards: the next story in reading order (large, with its question) and the one after it.
function related(lang, index) {
  const [next, after] = [1, 2].map((i) => LESSONS[(index + i) % LESSONS.length]).filter((l) => l !== LESSONS[index]);
  if (!next) return "";
  const key = `${LESSONS[index].slug}>${next.slug}`;
  const ask = NEXT_ASK[key]?.[lang];
  if (!ask) throw new Error(`story page: add NEXT_ASK["${key}"] in scripts/lib/guides-content.mjs`);
  const t = TEXT[lang];
  const n = card(lang, next);
  const tag = lang === "zh" ? `${t.next}・${n.tag}` : `${t.next} · ${n.tag}`;
  const big = `<a class="next" href="${n.href}">${n.svg}<span class="txt"><span class="tag">${esc(tag)}</span><span class="ask">${esc(ask)}</span><span class="ttl">${n.title}</span><span class="go">${t.go}</span></span></a>`;
  if (!after || after === next) return big;
  const c = card(lang, after);
  return `${big}\n      <a class="next" style="margin-top:14px" href="${c.href}">${c.svg}<span class="txt"><span class="tag">${esc(c.tag)}</span><span class="ttl">${c.title}</span></span></a>`;
}

// A US story ends with the next US story and the way back to the Taiwan example.
function relatedUs(lang, lesson) {
  const at = US_LESSONS.indexOf(lesson);
  const n = card(lang, US_LESSONS[(at + 1) % US_LESSONS.length]);
  const t = TEXT[lang];
  const tag = lang === "zh" ? `${t.next}・${n.tag}` : `${t.next} · ${n.tag}`;
  return `<a class="next" href="${n.href}">${n.svg}<span class="txt"><span class="tag">${esc(tag)}</span><span class="ttl">${n.title}</span><span class="go">${t.go}</span></span></a>
      <p style="margin-top:18px"><a href="${localPath(lang, lesson.twPath)}">${t.tw}</a></p>`;
}

export function renderStory(lang, lesson) {
  const index = LESSONS.indexOf(lesson);
  const usTwin = lesson.us ? null : US_LESSONS.find((l) => l.slug === lesson.slug);
  const other = lang === "zh" ? "en" : "zh";
  const ui = UI[lang];
  const path = localPath(lang, lesson.path);
  const url = ORIGIN + path;
  const enUrl = ORIGIN + lesson.path;
  const image = ORIGIN + coverPath(lesson.slug);
  let html = read(lang, lesson.slug, lesson.us);
  const title = titleOf(html);
  const description = html.match(/<meta name="description" content="([^"]*)"/)[1];
  const crumbName = html.match(/<li aria-current="page">([^<]*)<\/li>/)[1];

  const ld = [
    {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [[ui.home, ORIGIN + localPath(lang, "/")], [TEXT[lang].learn, ORIGIN + localPath(lang, "/learn/")], [crumbName, url]]
        .map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item }))
    },
    {
      "@context": "https://schema.org", "@type": "Article", headline: title, description, image, inLanguage: ui.htmlLang,
      datePublished: lesson.published, dateModified: lesson.updated, mainEntityOfPage: url,
      author: { "@type": "Organization", name: "DappGo", url: ORIGIN + localPath(lang, "/about/") },
      publisher: { "@type": "Organization", name: "DappGo", url: ORIGIN }
    }
  ].map((o) => `    <script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n");

  html = html.replace(/<!-- Generated by [^>]*-->\r?\n/g, "")
    .replace(/<!doctype html>/i, "<!doctype html>\n<!-- Generated by scripts/build-content.mjs from scripts/stories/; do not edit this file by hand. -->");
  html = swap(html, /<meta name="robots" content="[^"]*" \/>/, `<meta name="robots" content="index, follow" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="en" href="${enUrl}" />
    <link rel="alternate" hreflang="zh-Hant" href="${ORIGIN + localPath("zh", lesson.path)}" />
    <link rel="alternate" hreflang="x-default" href="${enUrl}" />`, "robots meta");
  html = swap(html, /<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:url" content="${url}" />
    <meta property="og:image" content="${image}" />`, "og:image");
  html = swap(html, /<meta property="og:locale" content="[^"]*" \/>/, `<meta property="og:locale" content="${ui.ogLocale}" />
    <meta property="og:locale:alternate" content="${ui.ogLocaleAlt}" />`, "og:locale");
  html = swap(html, /<\/head>/, `    ${usTwin ? `<meta name="dappgo:us" content="${localPath(lang, usTwin.path)}" />\n    ` : ""}${IN_APP_SCRIPT}\n${GA_SNIPPET}\n    ${NAV_MENU_SCRIPT}\n${ld}\n  </head>`, "head end");
  html = html.replace(/(\/assets\/(?:home|content)\/[a-z]+\.css)\?v=[\w-]+/g, `$1?v=${ASSET_VERSION}`);

  // Story links move to their public addresses.
  html = swap(html, /<a class="lang" href="[^"]*"/, `<a class="lang" href="${localPath(other, lesson.path)}"`, "language switch");
  html = swap(html, /<a href="\/prototypes\/teaching\/index\.html">/, `<a href="${localPath(lang, "/learn/")}">`, "learn breadcrumb");
  html = html.replace(/(<a\b[^>]*?\shref=")https:\/\/dappgo\.com\//g, "$1/");

  const cards = lesson.us ? relatedUs(lang, lesson)
    : (usTwin ? `<p><a href="${localPath(lang, usTwin.path)}">${TEXT[lang].us}</a></p>\n      ` : "") + related(lang, index);
  html = swap(html, /<!--related-->/, cards, "further reading");
  const guides = new RegExp(`<a href="(?:https://dappgo\\.com)?${localPath(lang, "/guides/")}"[^>]*>[^<]*</a>`);
  const nav = html.match(/<nav class="nav"[\s\S]*?<\/nav>/)?.[0];
  if (!nav || !guides.test(nav)) throw new Error(`story page ${path}: guides link not found in the header nav`);
  html = html.replace(nav, () => nav.replace(guides, (a) => `${a}\n          <a href="${localPath(lang, "/learn/")}" aria-current="page">${TEXT[lang].learn}</a>`));
  // The same phone menu as the other reading pages.
  html = swap(html, /<nav class="nav"/, '<nav class="nav" id="site-nav"', "header nav id");
  html = swap(html, /<div class="topbar-tools">\s*<a class="lang"[^>]*>[^<]*<\/a>/, `${html.match(/<div class="topbar-tools">\s*<a class="lang"[^>]*>[^<]*<\/a>/)?.[0]}\n          <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="${esc(ui.menu)}"><span></span><span></span></button>`, "menu button");
  // The footer's guides column is also a way back to the lessons.
  html = swap(html, new RegExp(`<nav aria-label="${ui.footGuides}">`), `<nav aria-label="${ui.footGuides}">
            <a href="${localPath(lang, "/learn/")}">${ui.learn}</a>`, "footer guides column");
  // Story styles come inline from the source; the site's own overrides load after them.
  html = swap(html, /<\/head>/, `    <link rel="stylesheet" href="/assets/content/learn.css?v=${ASSET_VERSION}" />\n  </head>`, "head end");
  const top = topApp(lang, html, path);
  html = swap(html, /(<header class="doc-head">[\s\S]*?<\/header>)/, html.match(/<header class="doc-head">[\s\S]*?<\/header>/)?.[0] + `\n      ${top}`, "article header");
  const os = html.includes('c.add("os-ios")') ? "" : `    ${OS_SCRIPT}\n`;
  html = swap(html, /<\/head>/, `${os}    ${TOP_APP_STYLE}\n  </head>`, "head end");
  if (/\/prototypes\//.test(html)) throw new Error(`story page ${path}: still links to a prototype`);
  const page = learnLinks(lang, html);
  return lang === "zh" ? zhLinks(page) : page;
}
