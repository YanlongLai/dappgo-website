#!/usr/bin/env node
// Render published headlines only. Load and validate both markets before changing any files.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { esc, replaceRegion } from "./lib/home-html.mjs";
import { loadWithExtras } from "./lib/market-data.mjs";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const markets = ["us", "tw"];
const origin = "https://news.dappgo.com";
export const GENERATED = "<!-- dappgo:generated-stock-page -->";
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0;

export function normalizeSymbol(market, value) {
  let symbol = String(value).trim().toUpperCase();
  if (!markets.includes(market)) throw new Error(`Unknown market: ${market}`);
  if (market === "tw") symbol = symbol.replace(/\.TW(?:O)?$/, "");
  if (!/^[A-Z0-9.]{1,10}$/.test(symbol) || /^\.+$/.test(symbol) || (market === "tw" && !/^\d+$/.test(symbol))) {
    throw new Error(`${market}: invalid stock symbol ${JSON.stringify(value)}`);
  }
  return symbol;
}

function newestUnique(items) {
  const seen = new Set();
  return items.sort((a, b) => compare(b.published_at_utc, a.published_at_utc) || compare(a.url, b.url) || compare(a.symbol, b.symbol))
    .filter((item) => !seen.has(item.url) && seen.add(item.url));
}

export function marketNews(market, payload) {
  const symbols = new Set();
  const companies = Object.entries(payload.ticker_data || {}).map(([rawSymbol, ticker]) => {
    const symbol = normalizeSymbol(market, rawSymbol);
    if (symbols.has(symbol)) throw new Error(`${market}: duplicate normalized symbol ${symbol}`);
    symbols.add(symbol);
    const name = String(ticker.name || symbol);
    const stories = newestUnique((ticker.news || [])
      .filter((item) => item.url && /^https:\/\//.test(item.url) && item.published_at_utc)
      .map((item) => ({
        symbol, name, url: String(item.url), source: String(item.source || ""),
        published_at_utc: String(item.published_at_utc), title: String(item.title || ""),
        title_en: item.title_en ? String(item.title_en) : null
      })));
    return { symbol, name, stories, quote: quoteOf(ticker) };
  }).sort((a, b) => compare(a.symbol, b.symbol));
  return {
    market, companies,
    stories: newestUnique(companies.flatMap((company) => company.stories)),
    stockPages: companies.filter((company) => company.stories.length >= 3)
  };
}

// Last price and day move of one ticker, with the date of the bar they belong to. A stale feed, a missing date or a
// nulled move gives null, and the page then shows no numbers.
export function quoteOf(ticker) {
  const finite = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);
  const price = finite(ticker.indicators?.latest_close);
  const day = finite(ticker.price_changes?.["1d_pct"]);
  const history = Array.isArray(ticker.price_history) ? ticker.price_history : [];
  const date = ticker.price_change_session || history.at(-1)?.date;
  if (ticker.price_provenance?.stale === true || !/^\d{4}-\d{2}-\d{2}$/.test(date || "") || price === null || price <= 0 || day === null) return null;
  return { price, day, week: finite(ticker.price_changes?.["5d_pct"]), date };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ymdParts = (ymd) => ymd.split("-").map(Number);
const enDate = (ymd) => { const [, m, d] = ymdParts(ymd); return `${MONTHS[m - 1]} ${d}`; };
const zhDate = (ymd) => { const [, m, d] = ymdParts(ymd); return `${m}/${d}`; };
const pct = (value) => `${value > 0 ? "+" : ""}${value.toFixed(2)}%`;
const money = (market, value) => market === "us"
  ? `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  : `${value.toLocaleString("en-US", { maximumFractionDigits: 2 })} 元`;
// "Tesla Inc." -> "Tesla", "Alphabet Inc. (Class C)" -> "Alphabet": the name people search for.
export const shortName = (name) => {
  const nickname = String(name).match(/\(([^()]+)\)\s*$/)?.[1];
  if (nickname && !/^Class [A-Z]$/i.test(nickname)) return nickname.trim(); // "Space Exploration Technologies Corp. (SpaceX)"
  let short = String(name).replace(/\s*\(Class [A-Z]\)$/i, "");
  for (let i = 0; i < 3; i++) short = short.replace(/,?\s+(Inc\.?|Incorporated|Corp\.?|Corporation|Co\.?|Company|Ltd\.?|Limited|plc|PLC|Holdings?|N\.V\.|S\.A\.|SE|AG|Class [A-Z])$/, "");
  return short.trim() || String(name);
};
const clip = (text, max) => (text.length > max ? `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…` : text);
// Fit a snippet to `max` characters by shortening only the quoted headline, so the date, move and count survive.
// When even a 12-character headline does not fit, `fallback` (the snippet without a headline) is used.
const fitHeadline = (build, headline, max, fallback) => {
  const text = build(clip(headline, Math.max(12, headline.length - Math.max(0, build(headline).length - max))));
  return text.length <= max ? text : fallback;
};
const TITLE_MAX = 70;

/**
 * Search title, meta description and the visible summary of one stock page.
 * The news date is the report's date. A price carries its own bar date, shown separately when it differs
 * (Taiwan morning reports list today's news next to the previous session's prices).
 */
export function stockSearchCopy(model, stock, pointer) {
  const news = pointer.report_date;
  const [year] = ymdParts(news);
  const q = stock.quote;
  const latest = stock.stories[0] ? stock.stories[0].title : "";
  const count = stock.stories.length;
  const sameDay = q && q.date === news;
  if (model.market === "us") {
    const name = shortName(stock.name);
    const price = q ? `${money("us", q.price)}${sameDay ? "" : ` on ${enDate(q.date)}`}` : "";
    const move = q ? `${price}, ${pct(q.day)} on the day${q.week !== null ? ` and ${pct(q.week)} over 5 days` : ""}` : null;
    const tail = ` stock news today, ${enDate(news)}${q ? `: ${money("us", q.price)}, ${pct(q.day)}${sameDay ? "" : ` (${enDate(q.date)})`}` : ""} | DappGo`;
    // Long fund names: the ticker alone keeps the date and move visible in search results.
    const title = `${name} (${stock.symbol})${tail}`.length <= TITLE_MAX ? `${name} (${stock.symbol})${tail}` : `${stock.symbol}${tail}`;
    const summary = `${enDate(news)}, ${year}: ${name} (${stock.symbol}) ${move ? `${move}. ` : ""}${count} news stories, newest first, each linked to its publisher.`;
    const lead = `${name} (${stock.symbol}) news for ${enDate(news)}, ${year}${move ? `: ${move}` : ""}.`;
    const description = fitHeadline((h) => `${lead} Latest: “${h}” ${count} stories with sources.`, latest, 160, clip(`${lead} ${count} stories with sources.`, 160));
    return { title, description, summary };
  }
  const priceLabel = q ? `${sameDay ? "" : `${zhDate(q.date)} `}股價 ${money("tw", q.price)}` : "";
  const move = q ? `${priceLabel}，單日 ${pct(q.day)}${q.week !== null ? `、5 日 ${pct(q.week)}` : ""}` : null;
  const title = `${stock.name} (${stock.symbol}) 股票新聞：${zhDate(news)}${q ? `${sameDay ? " " : "｜"}${priceLabel}（${pct(q.day)}）` : ""}｜DappGo`;
  const summary = `${year}/${zhDate(news)}：${stock.name}（${stock.symbol}）${move ? `${move}。` : ""}共 ${count} 則新聞，由新到舊排列，每則附原文連結。`;
  const lead = `${stock.name}（${stock.symbol}）${zhDate(news)} 新聞${move ? `，${move}` : "整理"}。`;
  const description = fitHeadline((h) => `${lead}最新：「${h}」共 ${count} 則新聞，皆附原文連結。`, latest, 110, clip(`${lead}共 ${count} 則新聞，皆附原文連結。`, 110));
  return { title, description, summary };
}

/** Search title and description of a market landing page (news only, so the report date). */
export function marketSearchCopy(model, pointer) {
  const news = pointer.report_date;
  const [year] = ymdParts(news);
  const count = model.stories.length;
  const companies = model.companies.filter((company) => company.stories.length).length;
  return model.market === "us"
    ? { title: `US stock news today, ${enDate(news)}: ${count} stories by company | DappGo News`,
        description: `US stock news for ${enDate(news)}, ${year}: ${count} published stories across ${companies} companies, newest first, each linked to its publisher.` }
    : { title: `台股新聞：${zhDate(news)} 共 ${count} 則，依公司整理｜DappGo News`,
        description: `${year}/${zhDate(news)} 台股新聞：${companies} 家公司共 ${count} 則已發布新聞，由新到舊排列，每則附原文連結。` };
}

const stockHref = (model, symbol) => model.stockPages.some((company) => company.symbol === symbol)
  ? `/${model.market}/${symbol}/` : `/${model.market}/?stock=${encodeURIComponent(symbol)}`;
// Structured data lists only the newest stories, with the publisher's own headline. The visible list on the page
// stays complete and keeps the translated title; repeating both in JSON-LD doubled the size of every page.
export const JSONLD_ITEMS = 10;
export const PAGE_BUDGET = 40_000;
export const TOTAL_BUDGET = 3_000_000;
const headline = (story) => story.title + (story.title_en && story.title_en !== story.title ? ` (${story.title_en})` : "");

function renderStories(model, stories, pointer, stock) {
  const heading = stock ? `${stock.name} (${stock.symbol}) news / 新聞` : "Latest published headlines / 最新已發布新聞";
  const items = stories.map((story) => `  <li><a rel="noopener" href="${esc(story.url)}">${esc(headline(story))}</a> — ${esc(story.source)} · <time datetime="${esc(story.published_at_utc)}">${esc(story.published_at_utc)}</time> · <a href="${esc(stockHref(model, story.symbol))}">${esc(story.name)} (${esc(story.symbol)})</a></li>`);
  const covered = [...model.companies].filter((company) => company.stories.length)
    .sort((a, b) => b.stories.length - a.stories.length || compare(a.symbol, b.symbol)).slice(0, 10);
  return `<h2>${esc(heading)}</h2>
<p>Published report / 已發布報告：<time datetime="${esc(pointer.generated_at_utc)}">${esc(pointer.report_date)} · ${esc(pointer.generated_at_utc)}</time></p>
<ul>
${items.join("\n")}
</ul>` + (stock ? "" : `
<h3>Most-covered companies / 新聞最多的公司</h3>
<ul>
${covered.map((company) => `  <li><a href="${esc(stockHref(model, company.symbol))}">${esc(company.name)} (${esc(company.symbol)})</a> · ${company.stories.length}</li>`).join("\n")}
</ul>`);
}

function replaceOne(html, pattern, replacement, label) {
  let count = 0;
  const result = html.replace(pattern, (...args) => { count++; return replacement(...args); });
  if (count !== 1) throw new Error(`Expected one ${label}, found ${count}`);
  return result;
}

export function renderNewsPage(template, model, pointer, stock = null) {
  const marketName = model.market === "us" ? "US stock" : "Taiwan stock";
  const zhMarket = model.market === "us" ? "美股" : "台股";
  const stories = stock ? stock.stories : model.stories.slice(0, 30);
  const count = stock ? stories.length : model.stories.length;
  const name = stock ? `${stock.name} (${stock.symbol}) news — DappGo News / ${stock.name} (${stock.symbol}) 新聞` : `DappGo ${marketName} news / ${zhMarket}新聞`;
  // Search copy: the title and snippet answer "<company> stock news today" with the session date and the move.
  const search = stock ? stockSearchCopy(model, stock, pointer) : marketSearchCopy(model, pointer);
  const description = search.description;
  const url = `${origin}/${model.market}/${stock ? `${stock.symbol}/` : ""}`;
  let html = replaceRegion(template, "dappgo:prerender", renderStories(model, stories, pointer, stock));
  html = replaceOne(html, /<meta name="description" content="[^"]*">/g, () => `<meta name="description" content="${esc(description)}">`, "description");
  html = replaceOne(html, /\bdata-stock-pages="[^"]*"/g, () => `data-stock-pages="${esc(model.stockPages.map((company) => company.symbol).join(" "))}"`, "stock-page list");
  html = replaceOne(html, /<title>[\s\S]*?<\/title>/g, () => `<title>${esc(search.title)}</title>`, "title");
  const listed = stories.slice(0, JSONLD_ITEMS);
  const structured = {
    "@context": "https://schema.org", "@type": "CollectionPage", url, name, description,
    inLanguage: ["en", "zh-Hant"], dateModified: pointer.generated_at_utc,
    mainEntity: {
      "@type": "ItemList", numberOfItems: listed.length,
      itemListElement: listed.map((story, index) => ({
        "@type": "ListItem", position: index + 1,
        item: { "@type": "NewsArticle", headline: story.title, url: story.url, datePublished: story.published_at_utc, publisher: { "@type": "Organization", name: story.source } }
      }))
    }
  };
  const json = JSON.stringify(structured).replace(/[<>&\u2028\u2029]/g, (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`);
  html = replaceRegion(html, "dappgo:news-jsonld", `  <script type="application/ld+json">${json}</script>`);
  if (stock) {
    html = replaceOne(html, /<link rel="canonical" href="[^"]*">/g, () => `<link rel="canonical" href="${esc(url)}">`, "canonical");
    html = replaceOne(html, /(<h1\b[^>]*\bdata-company-name[^>]*>)[\s\S]*?(<\/h1>)/g, (_, start, end) => `${start}${esc(stock.name)}${end}<p class="stock-summary" data-stock-summary>${esc(search.summary)}</p>`, "company heading");
    html = html.replace(/\b(href|src)="\.\.\/assets\//g, '$1="/assets/');
    html = html.replace("<!doctype html>", `<!doctype html>\n${GENERATED}`);
    // Per-stock pages are lists of publishers' headlines with no analysis of ours, so they carry no ad code.
    // The market pages keep the loader. replaceOne fails the build if the template ever stops matching.
    html = replaceOne(html, /[ \t]*<script\b[^>]*\bsrc="https:\/\/pagead2\.googlesyndication\.com\/[^"]*"[^>]*><\/script>\n?/g, () => "", "ad loader");
  }
  return html;
}

export function renderSitemap(models) {
  const urls = ["tw", "us"].map((market) => `  <url>\n    <loc>${origin}/${market}/</loc>\n    <changefreq>hourly</changefreq>\n    <priority>0.9</priority>\n  </url>`);
  urls.push(`  <url>\n    <loc>${origin}/contact/</loc>\n  </url>`);
  for (const model of models) {
    for (const stock of model.stockPages) {
      const lastmod = stock.stories[0].published_at_utc.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(lastmod)) throw new Error(`${model.market}/${stock.symbol}: invalid newest story date`);
      urls.push(`  <url>\n    <loc>${origin}/${model.market}/${esc(stock.symbol)}/</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`);
    }
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

const read = (file) => fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null;

function applyChanges(root, updates, removals) {
  if (!updates.length && !removals.length) return;
  const stage = fs.mkdtempSync(path.join(root, ".news-html-stage-"));
  const operations = [];
  const createdDirectories = new Set();
  try {
    // Stage every byte before replacing any published file; backups allow rollback on I/O errors.
    const staged = updates.map(([file, html], index) => {
      const temporary = path.join(stage, `new-${index}`);
      fs.writeFileSync(temporary, html);
      return { file, temporary };
    });
    for (const { file, temporary } of [...staged, ...removals]) {
      const operation = { file, backup: path.join(stage, `old-${operations.length}`), saved: false, installed: false };
      operations.push(operation);
      const directory = path.dirname(file);
      if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory);
        createdDirectories.add(directory);
      }
      if (fs.existsSync(file)) { fs.renameSync(file, operation.backup); operation.saved = true; }
      if (temporary) { fs.renameSync(temporary, file); operation.installed = true; }
    }
    for (const { file } of removals) {
      const directory = path.dirname(file);
      // Keep any manually added files; only remove a generated directory when it is empty.
      if (!fs.readdirSync(directory).length) fs.rmdirSync(directory);
    }
  } catch (error) {
    for (const operation of operations.reverse()) {
      if (operation.installed) fs.unlinkSync(operation.file);
      if (operation.saved) {
        fs.mkdirSync(path.dirname(operation.file), { recursive: true });
        fs.renameSync(operation.backup, operation.file);
      }
    }
    for (const directory of createdDirectories) if (fs.existsSync(directory) && !fs.readdirSync(directory).length) fs.rmdirSync(directory);
    throw error;
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

export async function buildNewsHtml({ root = repositoryRoot, sources, check = false } = {}) {
  // No rendering, cleanup or writes until both immutable payloads have loaded successfully.
  const loaded = sources || Object.fromEntries(await Promise.all(markets.map(async (market) => [market, await loadWithExtras(market)])));
  const models = markets.map((market) => {
    const { pointer, payload } = loaded[market];
    if (!/^\d{4}-\d{2}-\d{2}$/.test(pointer.report_date || "") || !/^\d{4}-\d{2}-\d{2}T.*Z$/.test(pointer.generated_at_utc || "")) throw new Error(`${market}: missing report date or generation time`);
    return { ...marketNews(market, payload), pointer };
  });
  const planned = new Map();
  const removals = [];
  const summary = {};
  for (const model of models) {
    const directory = path.join(root, "news", model.market);
    const landing = path.join(directory, "index.html");
    const template = fs.readFileSync(landing, "utf8");
    planned.set(landing, renderNewsPage(template, model, model.pointer));
    summary[model.market] = { pages: model.stockPages.length, written: 0, removed: 0 };
    for (const stock of model.stockPages) {
      const stockDirectory = path.join(directory, stock.symbol);
      const file = path.join(stockDirectory, "index.html");
      const directoryStat = fs.lstatSync(stockDirectory, { throwIfNoEntry: false });
      if (directoryStat && (!directoryStat.isDirectory() || directoryStat.isSymbolicLink())) throw new Error(`Unsafe stock directory: ${stockDirectory}`);
      const fileStat = fs.lstatSync(file, { throwIfNoEntry: false });
      if (fileStat && (!fileStat.isFile() || fileStat.isSymbolicLink() || !read(file).includes(GENERATED))) throw new Error(`Refusing to overwrite unmarked stock page: ${file}`);
      planned.set(file, renderNewsPage(template, model, model.pointer, stock));
    }
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isDirectory() || model.stockPages.some((stock) => stock.symbol === entry.name)) continue;
      const file = path.join(directory, entry.name, "index.html");
      if (fs.existsSync(file) && fs.lstatSync(file).isFile() && !fs.lstatSync(file).isSymbolicLink() && read(file).includes(GENERATED)) removals.push({ file, market: model.market });
    }
  }
  planned.set(path.join(root, "news/sitemap.xml"), renderSitemap(models));
  // Our own page-weight goals, not platform limits; news/tests/contract.mjs explains the bound and checks the same numbers.
  let bytes = 0;
  for (const [file, html] of planned) {
    const size = Buffer.byteLength(html);
    if (file.endsWith(".html") && size >= PAGE_BUDGET) throw new Error(`${path.relative(root, file)} exceeds the 40 KB page budget (${size} bytes)`);
    bytes += size;
  }
  if (bytes >= TOTAL_BUDGET) throw new Error(`Generated news HTML and sitemap exceed the 3 MB budget (${bytes} bytes)`);
  const updates = [...planned].filter(([file, html]) => read(file) !== html);
  for (const [file] of updates) {
    const match = file.match(/[/\\]news[/\\](us|tw)[/\\][^/\\]+[/\\]index\.html$/);
    if (match) summary[match[1]].written++;
  }
  for (const { market } of removals) summary[market].removed++;
  const changedPaths = [...updates.map(([file]) => file), ...removals.map(({ file }) => file)].map((file) => path.relative(root, file).split(path.sep).join("/")).sort(compare);
  if (!check) applyChanges(root, updates, removals);
  return { summary, changedPaths, bytes, generatedAtUtc: loaded.us.pointer.generated_at_utc };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const { values } = parseArgs({ options: { check: { type: "boolean", default: false }, "generated-at-file": { type: "string" } } });
    const check = values.check;
    if (check && values["generated-at-file"]) throw new Error("--generated-at-file cannot be used with --check");
    const result = await buildNewsHtml({ check });
    // Carry the exact loaded US pointer into the deploy step; never refetch latest.json.
    if (values["generated-at-file"]) fs.writeFileSync(values["generated-at-file"], result.generatedAtUtc + "\n");
    if (check) {
      if (result.changedPaths.length) { console.log(result.changedPaths.join("\n")); process.exitCode = 1; }
    } else {
      console.log(`News HTML: ${markets.map((market) => `${market} ${result.summary[market].written} pages written / ${result.summary[market].removed} removed (${result.summary[market].pages} total)`).join("; ")}; ${result.changedPaths.length} files changed; ${result.bytes} bytes.`);
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
