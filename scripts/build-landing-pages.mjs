#!/usr/bin/env node
// Generate the app landing pages (English + Traditional Chinese) from scripts/lib/landing-content.mjs.
//   /tw-stocks/  /us-stocks/  /options/   and   /zh/tw-stocks/  /zh/us-stocks/  /zh/options/
// installUrl in JSON-LD is the clean store URL (no campaign). Store links come from assets/store-links.js; run with --check to verify committed files are current.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APPS, UI, DISCLAIMER } from "./lib/landing-content.mjs";
import { StoreLinks } from "./lib/store-links.mjs";
import { esc } from "./lib/home-html.mjs";
import { headerCta, headerNav } from "./lib/header.mjs";
import { BRAND_HTML, displayFontPreload, themeColorMeta, zhLinks } from "./lib/brand.mjs";
import { loadRecords } from "./build-content.mjs";
import { renderDay } from "./lib/report-render.mjs";
import { APP_FAQ, faqJsonLd } from "./lib/faq-content.mjs";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://dappgo.com";

export const pagePath = (app, lang) => (lang === "zh" ? `/zh/${app.slug}/` : `/${app.slug}/`);
export const pageFile = (app, lang) => path.join(root, pagePath(app, lang).slice(1), "index.html");
const campaignPage = (app, lang) => (lang === "zh" ? `zh-${app.page}` : app.page);

function badges(app, lang, position) {
  const ui = UI[lang];
  const page = campaignPage(app, lang);
  const link = (os, img, alt, w) =>
    `<a class="badge" data-store="${os}" data-store-position="${position}" href="${esc(StoreLinks.storeUrl(os, app.store, page, position))}" target="_blank" rel="noopener noreferrer"><img src="/assets/store-badges/${img}" alt="${esc(alt)}" width="${w}" height="44" /></a>`;
  return `<div class="store-downloads" aria-label="${esc(app.en.brand)} downloads">${link("ios", "app-store-official.svg", ui.appStoreAlt, 132)}${link("android", "google-play-official.svg", ui.playAlt, 149)}</div>`;
}

function phone(app, lang) {
  const ui = UI[lang];
  const alt = `${app[lang].brand} ${app[lang].phoneAlt || ui.phoneAlt}`;
  const shot = app.phone;
  if (shot.srcset) {
    const { srcset, width, height } = shot;
    return `<figure class="phone" data-reveal><div class="phone-frame"><img src="${srcset}-660.webp" srcset="${srcset}-330.webp 330w, ${srcset}-660.webp 660w, ${srcset}-1320.webp 1320w" sizes="(max-width: 700px) 62vw, 260px" width="${width}" height="${height}" alt="${esc(alt)}" /></div></figure>`;
  }
  const { width, height } = shot;
  return `<figure class="phone" data-reveal><div class="phone-frame"><img src="${shot.src.replace("{lang}", lang)}" width="${width}" height="${height}" alt="${esc(alt)}" /></div></figure>`;
}

function otherApps(app, lang) {
  const ui = UI[lang];
  const items = Object.values(APPS).filter((a) => a.slug !== app.slug).map((a) => `
          <li data-reveal><a class="more-app" href="${pagePath(a, lang)}"><img src="${a.icon}" alt="" width="48" height="48" /><span><b>${esc(a[lang].brand)}</b><small>${esc(a[lang].subtitle)}</small></span><span aria-hidden="true">→</span></a></li>`).join("");
  return `<ul class="more-apps">${items}
        </ul>`;
}

// The newest archived report of this app's market, summarised with the report page's own description.
export function latestReport(app, lang, records = loadRecords()) {
  const record = records[app.market]?.at(-1);
  if (!record) return null;
  const summary = renderDay(lang, record, null, null).match(/<meta name="description" content="([^"]*)"/)[1];
  const base = `${lang === "zh" ? "/zh" : ""}/reports/${app.market}/`;
  return { date: record.session_date, summary, path: `${base}${record.session_date}/`, archive: base };
}

function reportSection(app, lang) {
  const ui = UI[lang];
  const report = latestReport(app, lang);
  if (!report) return "";
  return `
      <section class="section" id="report" aria-labelledby="report-title">
        <div class="wrap">
          <header class="section-head" data-reveal>
            <span class="index">03</span>
            <h2 id="report-title">${esc(ui.reportTitle)}</h2>
            <p><time datetime="${report.date}">${report.date}</time></p>
          </header>
          <p class="report-summary" data-reveal>${report.summary}</p>
          <p class="report-links" data-reveal><a href="${report.path}">${esc(ui.reportRead)} →</a> <a href="${report.archive}">${esc(ui.reportAll)}</a></p>
        </div>
      </section>
`;
}

function shots(app, lang) {
  return app[lang].shots.map((alt, i) => `
          <li data-reveal style="--i:${i}"><img src="${app.shots}-${lang}-${i + 1}.webp" width="660" height="1434" loading="lazy" alt="${esc(`${app[lang].brand}: ${alt}`)}" /></li>`).join("");
}

function faqSection(app, lang) {
  const items = APP_FAQ[app.slug][lang].map(([q, a]) => `
          <dt>${esc(q)}</dt>
          <dd>${esc(a)}</dd>`).join("");
  return `
      <section class="section" id="faq" aria-labelledby="faq-title">
        <div class="wrap">
          <header class="section-head" data-reveal>
            <span class="index">0${app.market ? 4 : 3}</span>
            <h2 id="faq-title">${lang === "zh" ? "常見問題" : "Questions"}</h2>
            <p><a href="${lang === "zh" ? "/zh" : ""}/data-and-ai/">${lang === "zh" ? "資料來源與 AI 使用政策" : "Data sources and AI use policy"}</a></p>
          </header>
          <dl class="faq-list">${items}
          </dl>
        </div>
      </section>
`;
}

export function renderLanding(app, lang) {
  const ui = UI[lang];
  const other = lang === "zh" ? "en" : "zh";
  const c = app[lang];
  const url = ORIGIN + pagePath(app, lang);
  const enUrl = ORIGIN + pagePath(app, "en");
  const zhUrl = ORIGIN + pagePath(app, "zh");
  const storeIos = StoreLinks.APPS[app.store].ios;
  const installUrls = [`https://apps.apple.com/app/id${storeIos}`, `https://play.google.com/store/apps/details?id=${StoreLinks.APPS[app.store].android}`];
  const jsonld = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    name: app.en.brand,
    description: c.description,
    url,
    inLanguage: lang === "zh" ? "zh-Hant" : "en",
    applicationCategory: app.category ?? "FinanceApplication",
    operatingSystem: ["iOS", "Android"],
    installUrl: installUrls,
    publisher: { "@type": "Organization", name: "DappGo", url: ORIGIN }
  }, null, 2).replace(/</g, "\\u003c");

  const features = c.features.map(([h, p], i) => `
          <li class="card spot feature-card" data-reveal style="--i:${i}"><span class="feature-no">0${i + 1}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("");

  const html = `<!doctype html>
<!-- Generated by scripts/build-landing-pages.mjs; edit scripts/lib/landing-content.mjs, not this file. -->
<html lang="${ui.htmlLang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta
      http-equiv="Content-Security-Policy"
      content="default-src 'self'; script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://static.cloudflareinsights.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.google-analytics.com https://*.googletagmanager.com https://*.g.doubleclick.net; connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://*.g.doubleclick.net https://*.google.com https://cloudflareinsights.com; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self' https://docs.google.com"
    />
    <meta name="robots" content="index, follow" />
    ${themeColorMeta(lang)}
    <meta name="apple-itunes-app" content="app-id=${app.appId}, app-argument=${esc(url)}" />
    <meta name="description" content="${esc(c.description)}" />
    <meta name="author" content="DappGo" />
    <link rel="canonical" href="${url}" />
    <link rel="alternate" hreflang="en" href="${enUrl}" />
    <link rel="alternate" hreflang="zh-Hant" href="${zhUrl}" />
    <link rel="alternate" hreflang="x-default" href="${enUrl}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${esc(c.title)}" />
    <meta property="og:description" content="${esc(c.description)}" />
    <meta property="og:image" content="${app.ogImage[lang]}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(app.ogImageAlt[lang])}" />
    <meta property="og:site_name" content="DappGo" />
    <meta property="og:locale" content="${ui.ogLocale}" />
    <meta property="og:locale:alternate" content="${ui.ogLocaleAlt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(c.title)}" />
    <meta name="twitter:description" content="${esc(c.description)}" />
    <meta name="twitter:image" content="${app.ogImage[lang]}" />
    <meta name="twitter:image:alt" content="${esc(app.ogImageAlt[lang])}" />
    <title>${esc(c.title)}</title>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="icon" href="/favicon.ico" type="image/x-icon" sizes="16x16 32x32" />
    <link rel="apple-touch-icon" href="/icons/icon-192.png" />
    <link rel="manifest" href="/site.webmanifest" />
    ${displayFontPreload(lang)}
    <link rel="preload" href="/assets/home/fonts/inter-400-latin.woff2" as="font" type="font/woff2" crossorigin />
    <script src="/assets/analytics.js?v=20261228" defer></script>
    <script src="/assets/go-links.js?v=20261223" defer></script>
    <script src="/assets/nav-menu.js?v=20261230-head" defer></script>
    <script type="application/ld+json">
${jsonld}
    </script>
    <script type="application/ld+json">${JSON.stringify(faqJsonLd(APP_FAQ[app.slug][lang], url, lang)).replace(/</g, "\\u003c")}</script>
    <link rel="stylesheet" href="/assets/home/home.css?v=20261230-head" />
    <link rel="stylesheet" href="/assets/home/landing.css?v=20261230-head" />
    <script>document.documentElement.classList.add("js");</script>
  </head>
  <body class="landing">
    <a class="skip" href="#main">${esc(ui.skip)}</a>
    <div class="progress" data-progress aria-hidden="true"></div>

    <header class="topbar">
      <div class="wrap topbar-inner">
        <a class="brand" href="${lang === "zh" ? "/zh/" : "/"}" aria-label="${esc(ui.homeLabel)}">
          ${BRAND_HTML}
        </a>
        <nav class="nav" id="site-nav" aria-label="Main">
          ${headerNav(lang)}
        </nav>
        <div class="topbar-tools">
          ${headerCta(lang)}
          <a class="lang" href="${pagePath(app, other)}" hreflang="${other === "zh" ? "zh-Hant" : "en"}" lang="${other === "zh" ? "zh-Hant" : "en"}" aria-label="${esc(ui.langLabel)}">${esc(ui.langName)}</a>
          <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="${lang === "zh" ? "選單" : "Menu"}"><span></span><span></span></button>
        </div>
      </div>
    </header>

    <main id="main">
      <section class="hero" id="top">
        <canvas class="hero-canvas" data-hero-canvas aria-hidden="true"></canvas>
        <div class="wrap landing-hero-grid">
          <div class="landing-hero-copy">
            <p class="kicker"><img src="${app.icon}" alt="" width="20" height="20" /><span>${esc(c.kicker)}</span></p>
            <h1 class="hero-title">
              <span>${esc(c.brand)}</span>
              <span class="hero-accent">${esc(c.descriptor)}</span>
            </h1>
            <p class="hero-lede">${esc(c.subtitle)}</p>
            <div class="landing-badges">
              ${badges(app, lang, "hero")}
            </div>
            <p class="stats-note">${esc(DISCLAIMER[lang])}</p>
          </div>
          ${phone(app, lang)}
        </div>
      </section>

      <section class="section" id="features" aria-labelledby="features-title">
        <div class="wrap">
          <header class="section-head" data-reveal>
            <span class="index">01</span>
            <h2 id="features-title">${esc(ui.featuresTitle)}</h2>
            <p>${esc(c.featuresLede ?? ui.featuresLede)}</p>
          </header>
          <ol class="feature-grid">${features}
          </ol>
          <h3 class="about-title" data-reveal>${esc(ui.aboutTitle)}</h3>
          <p class="about-text" data-reveal>${esc(c.about)}</p>${app.market ? `
          <p class="updated" data-reveal><span class="updated-dot" aria-hidden="true"></span><b>${esc(ui.updatedTitle)}</b> ${esc(ui.updatedBody)}</p>` : ""}
        </div>
      </section>

      <section class="section" id="screens" aria-labelledby="screens-title">
        <div class="wrap">
          <header class="section-head" data-reveal>
            <span class="index">02</span>
            <h2 id="screens-title">${esc(ui.shotsTitle)}</h2>
            <p>${esc(ui.shotsLede)}</p>
          </header>
          <ul class="shot-grid">${shots(app, lang)}
          </ul>
        </div>
      </section>
${reportSection(app, lang)}${faqSection(app, lang)}
      <section class="section" id="more" aria-labelledby="more-title">
        <div class="wrap">
          <header class="section-head" data-reveal>
            <span class="index">0${app.market ? 5 : 4}</span>
            <h2 id="more-title">${esc(ui.moreTitle)}</h2>
            <p>${esc(c.moreLede ?? ui.moreLede)}</p>
          </header>
          ${otherApps(app, lang)}
        </div>
      </section>

      <section class="section landing-cta" id="get" aria-labelledby="get-title">
        <div class="wrap" data-reveal>
          <h2 id="get-title">${esc(ui.ctaTitle.replace("{brand}", c.brand))}</h2>
          <p>${esc(c.ctaLede ?? ui.ctaLede)}</p>
          ${badges(app, lang, "footer")}
          <p class="fineprint"><b>${esc(ui.disclaimerLabel)}.</b> ${esc(DISCLAIMER[lang])}</p>
        </div>
      </section>
    </main>

    <footer class="footer">
      <div class="wrap footer-base">
        <span>© 2026 DappGo</span>
        <nav class="footer-links" aria-label="${esc(ui.legalNav)}">
          <a href="/support">${esc(ui.support)}</a>
          <a href="/privacy">${esc(ui.privacy)}</a>
          <a href="/terms">${esc(ui.terms)}</a>
        </nav>
      </div>
    </footer>

    <script src="/assets/store-links.js?v=20261110-src2" defer></script>
    <script src="/assets/home/landing.js?v=20261230-quiet" defer></script>
  </body>
</html>
`;
  return lang === "zh" ? zhLinks(html) : html;
}

// The home pages change with each pulse and the app pages with each report they quote.
export function applyLastmod(xml, pulse, records = loadRecords()) {
  const dates = new Map([["/", pulse.built_at_utc.slice(0, 10)], ["/zh/", pulse.built_at_utc.slice(0, 10)]]);
  for (const app of Object.values(APPS)) for (const lang of ["en", "zh"]) {
    const latest = records[app.market]?.at(-1)?.session_date;
    if (latest) dates.set(pagePath(app, lang), latest);
  }
  return xml.replace(/(<loc>https:\/\/dappgo\.com([^<]*)<\/loc>(?:(?!<\/url>)[\s\S])*?<lastmod>)[^<]*/g,
    (all, head, path) => (dates.has(path) ? head + dates.get(path) : all));
}

export function renderAll() {
  const out = new Map();
  for (const app of Object.values(APPS)) for (const lang of ["en", "zh"]) out.set(pageFile(app, lang), renderLanding(app, lang));
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes("--check");
  let changed = 0;
  for (const [file, html] of renderAll()) {
    const current = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;
    if (current === html) continue;
    if (check) throw new Error(`${path.relative(root, file)} is out of date; run node scripts/build-landing-pages.mjs`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    changed++;
  }
  const sitemapFile = path.join(root, "sitemap.xml");
  const xml = fs.readFileSync(sitemapFile, "utf8");
  const next = applyLastmod(xml, JSON.parse(fs.readFileSync(path.join(root, "data/pulse.json"), "utf8")));
  if (next !== xml) {
    if (check) throw new Error("sitemap.xml dates are out of date; run node scripts/build-landing-pages.mjs");
    fs.writeFileSync(sitemapFile, next);
    changed++;
  }
  console.log(check ? "Landing pages: check passed (6 pages)." : `Landing pages: ${changed} files written.`);
}
