import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { parseCheck, parsePodcastFeed, parseYouTubeFeed } from "./lib/media-feeds.mjs";
import { renderEpisode, renderListen, renderPodcastHub, relatedReports } from "./lib/media-render.mjs";
import { loadMedia } from "./lib/media-data.mjs";
import { renderAll, root } from "./build-media.mjs";

const notes = (body) => body.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const item = (date, n, extra = "") => `<item>
  <title>Ep ${n} · Title ${n} &amp; more</title>
  <description>Episode ${n}. Summary. Next time we check: levels.</description>
  <content:encoded>${notes(`<p><strong>Opening.</strong></p><p>Covers Thu Dec 3 to Sun Dec 6.</p><p><strong>Chapters</strong></p><ul><li>00:00 Opening</li><li>01:10 Story</li></ul><p><strong>Last time&#x27;s checks: 1 of 2 happened</strong></p><ul><li>✅ Yes: A close below $1</li><li>❌ No: B close above $2</li></ul><p><strong>Next time we check (Thu Dec 10)</strong></p><ul><li>Whether C closes above $3.</li></ul>`)}</content:encoded>
  <enclosure url="https://rss.dappgo.com/en/episodes/${date}.mp3" length="100" type="audio/mpeg" />
  <pubDate>Mon, 07 Dec 2026 12:52:29 GMT</pubDate><itunes:duration>431</itunes:duration><itunes:episode>${n}</itunes:episode>${extra}
</item>`;
const feed = (items) => `<rss><channel><title>DappGo US Stocks Podcast</title><description>Show</description><itunes:image href="https://rss.dappgo.com/en/cover.png" />${items}</channel></rss>`;

test("podcast feed parses chapters, both check lists and only rss.dappgo.com media", () => {
  const show = parsePodcastFeed(feed(item("2026-12-03", 6) + item("2026-12-07", 7)), "en");
  assert.deepEqual(show.episodes.map((e) => e.slug), ["2026-12-07", "2026-12-03"], "newest first");
  const ep = show.episodes[0];
  assert.equal(ep.short_title, "Title 7 & more");
  assert.deepEqual(ep.chapters, [{ t: "00:00", s: 0, name: "Opening" }, { t: "01:10", s: 70, name: "Story" }]);
  assert.equal(ep.checks.last.head, "Last time's checks: 1 of 2 happened");
  assert.deepEqual(ep.checks.last.items, [{ result: "hit", text: "A close below $1" }, { result: "miss", text: "B close above $2" }]);
  assert.deepEqual(ep.checks.next.items, ["Whether C closes above $3."]);
  assert.equal(ep.cover, "https://rss.dappgo.com/en/cover.png", "falls back to the show cover");
  assert.throws(() => parsePodcastFeed(feed(item("2026-12-07", 7).replace("https://rss.dappgo.com/en/episodes", "https://evil.example/x")), "en"), /not a rss\.dappgo\.com URL/);
  assert.throws(() => parsePodcastFeed(feed(""), "en"), /no episodes/);
});

test("check lines lose their emoji and yes/no word in both languages", () => {
  assert.deepEqual(parseCheck("❌ 未成立｜聯茂收盤跌破 467 元"), { result: "miss", text: "聯茂收盤跌破 467 元" });
  assert.deepEqual(parseCheck("✅ 成立｜台玻收盤跌破 65.57 元"), { result: "hit", text: "台玻收盤跌破 65.57 元" });
  assert.deepEqual(parseCheck("plain"), { result: null, text: "plain" });
});

test("YouTube feed: ids validated, newest first, Shorts told apart", () => {
  const entry = (id, date, kind) => `<entry><yt:videoId>${id}</yt:videoId><title>T &amp; ${id}</title><link rel="alternate" href="https://www.youtube.com/${kind}${id}"/><published>${date}+00:00</published></entry>`;
  const channel = parseYouTubeFeed(`<feed><title>DappGo</title>${entry("aaaaaaaaaaa", "2026-12-01T00:00:00", "shorts/")}${entry("bbbbbbbbbbb", "2026-12-09T00:00:00", "watch?v=")}</feed>`, "en");
  assert.deepEqual(channel.items.map((v) => [v.id, v.kind]), [["bbbbbbbbbbb", "video"], ["aaaaaaaaaaa", "short"]]);
  assert.equal(channel.items[0].title, "T & bbbbbbbbbbb");
  assert.throws(() => parseYouTubeFeed(`<entry><yt:videoId>bad"id</yt:videoId></entry>`, "en"), /bad id/);
});

const media = loadMedia();

test("homepage block: own covers only, lazy media, no third-party thumbnails, safe external links", () => {
  for (const lang of ["en", "zh"]) {
    const html = renderListen(media, lang);
    assert.doesNotMatch(html, /ytimg\.com|youtube\.com\/embed|<iframe/, "no YouTube frames or embeds");
    assert.match(html, /<audio[^>]+preload="none"/);
    for (const img of html.match(/<img[^>]+>/g)) assert.match(img, /width="\d+" height="\d+" loading="lazy"/);
    for (const a of html.match(/<a[^>]+target="_blank"[^>]*>/g)) assert.match(a, /rel="noopener noreferrer"/);
    assert.equal((html.match(/class="vid"/g) || []).length, 3);
    assert.doesNotMatch(html, /本週重點|digest/i, "no placeholder slot");
  }
  assert.match(renderListen(media, "zh"), /@DappGoTW/);
  assert.match(renderListen(media, "en"), /href="\/podcast\//);
  assert.match(renderListen(media, "zh"), /href="\/zh\/podcast\//);
});

test("long video card: own thumbnail, plain link until clicked, only for a language that has one", () => {
  const html = renderListen(media, "zh");
  const v = media.longform.zh[0];
  assert.match(html, new RegExp(`href="https://www\\.youtube\\.com/watch\\?v=${v.id}" data-play="${v.id}"`));
  assert.ok(html.includes(`aria-label="播放：${v.title}"`), "the link says what it plays");
  assert.match(renderListen({ ...media, longform: { en: [v] } }, "en"), /aria-label="Play: /);
  assert.ok(fs.existsSync(new URL(`../media/video/${v.id}.webp`, import.meta.url)), "thumbnail is committed");
  assert.doesNotMatch(renderListen({ ...media, longform: {} }, "zh"), /data-play/);
  const evening = { ...v, published_utc: "2026-12-23T02:25:40Z" };
  assert.match(renderListen({ ...media, longform: { en: [evening] } }, "en"), /Latest story video · 12\/22 · /);
  for (const x of media.longform.en) assert.ok(fs.existsSync(new URL(`../media/video/${x.id}.webp`, import.meta.url)), "English thumbnail is committed");
  assert.throws(() => renderListen({ ...media, longform: { zh: [{ ...v, id: "bad" }] } }, "zh"), /bad id/);
});

test("hubs are an hreflang pair; episode pages are self-canonical with no alternate", () => {
  const hub = renderPodcastHub(media, "zh");
  assert.match(hub, /<link rel="canonical" href="https:\/\/dappgo\.com\/zh\/podcast\/" \/>/);
  assert.match(hub, /hreflang="en" href="https:\/\/dappgo\.com\/podcast\/"/);
  assert.match(hub, /"@type":"PodcastSeries"/);
  for (const lang of ["en", "zh"]) {
    const ep = media.podcast[lang].episodes[0];
    const html = renderEpisode(media, lang, 0, {});
    assert.match(html, new RegExp(`<link rel="canonical" href="https://dappgo\\.com${lang === "zh" ? "/zh" : ""}/podcast/${ep.slug}/" />`));
    assert.doesNotMatch(html, /rel="alternate" hreflang/);
    assert.doesNotMatch(html, /og:locale:alternate/);
    assert.match(html, new RegExp(`class="lang" href="${lang === "zh" ? "/podcast/" : "/zh/podcast/"}"`), "language switch goes to the other hub");
    assert.match(html, /"@type":"PodcastEpisode"/);
    assert.doesNotMatch(html, /[✅❌]/u, "check results are text labels");
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    assert.ok(title.length <= 70, title);
    const description = html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert.ok(description.length <= 170, description);
  }
});

test("related reports are the same market's sessions between the previous episode and this one", () => {
  const show = { episodes: [{ slug: "2026-12-07" }, { slug: "2026-12-03" }] };
  assert.deepEqual(relatedReports("zh", show, 0, { tw: ["2026-12-02", "2026-12-03", "2026-12-04", "2026-12-07"] }), ["2026-12-03", "2026-12-04"]);
  assert.deepEqual(relatedReports("en", show, 1, { us: ["2026-11-28", "2026-11-30", "2026-12-02"] }), ["2026-11-30", "2026-12-02"]);
});

test("every episode page, both hubs and the sitemap block are committed and current", () => {
  const { pages, sitemapBlock } = renderAll();
  assert.equal(pages.size, 2 + media.podcast.en.episodes.length + media.podcast.zh.episodes.length);
  for (const [file, html] of pages) assert.equal(fs.readFileSync(file, "utf8"), html, path.relative(root, file));
  assert.ok(fs.readFileSync(path.join(root, "sitemap.xml"), "utf8").includes(sitemapBlock));
});

test("homepage CSP lets the player load audio from rss.dappgo.com (both languages)", () => {
  for (const file of ["index.html", "zh/index.html"]) {
    const csp = fs.readFileSync(path.join(root, file), "utf8").match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/)[1];
    assert.match(csp, /media-src 'self' https:\/\/rss\.dappgo\.com;/, file);
  }
});

test("homepage shows Shorts only, even when a full-length upload is newer", () => {
  const copy = structuredClone(media);
  const short = (n) => ({ id: `short${n}`.padEnd(11, "x"), title: `Short ${n}`, published_utc: `2026-12-0${n}T00:00:00Z`, kind: "short" });
  copy.videos.en.items = [{ id: "videoaaaaaa", title: "Ep 7 · Long", published_utc: "2026-12-09T00:00:00Z", kind: "video" }, short(8), short(7), short(6), short(5)];
  const html = renderListen(copy, "en");
  assert.doesNotMatch(html, /videoaaaaaa|Ep 7 · Long/);
  assert.deepEqual([...html.matchAll(/shorts\/(\w+)"/g)].map((m) => m[1]), ["short8xxxxx", "short7xxxxx", "short6xxxxx"]);
});

test("durations accept seconds, MM:SS and H:MM:SS; a missing number or duration rejects the feed", () => {
  const withDuration = (d) => feed(item("2026-12-07", 7).replace("<itunes:duration>431</itunes:duration>", d));
  assert.equal(parsePodcastFeed(withDuration("<itunes:duration>07:11</itunes:duration>"), "en").episodes[0].duration_s, 431);
  assert.equal(parsePodcastFeed(withDuration("<itunes:duration>1:00:05</itunes:duration>"), "en").episodes[0].duration_s, 3605);
  assert.throws(() => parsePodcastFeed(withDuration(""), "en"), /itunes:duration/);
  assert.throws(() => parsePodcastFeed(feed(item("2026-12-07", 7).replace(/<itunes:episode>7<\/itunes:episode>/, "")), "en"), /itunes:episode/);
});

test("report pages: the episode whose period holds the session, else the latest; Shorts about the report's tickers", async () => {
  const { episodeForSession, shortTicker, reportMediaSection } = await import("./lib/media-render.mjs");
  assert.equal(shortTicker("台積電 (2330)：漲勢撐得住？"), "2330");
  assert.equal(shortTicker("AAPL: Apple: app boom or cost squeeze?"), "AAPL");
  assert.equal(shortTicker("Tesla (TSLA): who holds up?"), "TSLA");
  assert.equal(shortTicker("Merger collapse, AI test: who holds up?"), null);
  const show = { episodes: [{ slug: "2026-12-07" }, { slug: "2026-12-03" }, { slug: "2026-11-30" }] };
  assert.equal(episodeForSession(show, "2026-12-04").slug, "2026-12-07");
  assert.equal(episodeForSession(show, "2026-12-03").slug, "2026-12-07", "an episode covers from the previous episode's day");
  assert.equal(episodeForSession(show, "2026-12-08"), null, "after the newest episode");
  const copy = structuredClone(media);
  copy.shorts_archive.zh = [{ id: "aaaaaaaaaaa", title: "台積電 (2330)：測試？", published_utc: "2026-12-05T01:00:00Z", kind: "short" },
    { id: "bbbbbbbbbbb", title: "聯發科 (2454)：測試？", published_utc: "2026-12-05T01:00:00Z", kind: "short" }];
  const html = reportMediaSection(copy, "zh", "tw", "2026-12-04", ["2330", "2317"]);
  assert.match(html, /這段期間的播客/);
  assert.match(html, /shorts\/aaaaaaaaaaa/);
  assert.doesNotMatch(html, /bbbbbbbbbbb/, "only the report's tickers");
  assert.match(reportMediaSection(copy, "en", "tw", "2026-12-04", ["2330"]), /\(in Chinese\)/);
  assert.equal(reportMediaSection(copy, "en", "options", "2026-12-04", ["SPY"]), "");
});

test("report links: nothing before the first episode's period; Shorts nearest the session, one per ticker, from the archive", async () => {
  const { episodeForSession, reportMediaSection } = await import("./lib/media-render.mjs");
  const show = { episodes: [{ slug: "2026-11-19" }, { slug: "2026-11-12" }] };
  assert.equal(episodeForSession(show, "2026-11-08").slug, "2026-11-12", "four days before the first episode");
  assert.equal(episodeForSession(show, "2026-10-15"), null, "long before the first episode");
  const copy = structuredClone(media);
  const s = (id, title, at) => ({ id: id.padEnd(11, "x"), title, published_utc: at, kind: "short" });
  copy.videos.zh.items = [];
  copy.shorts_archive = { ...copy.shorts_archive, zh: [s("late", "台達電 (2308)：晚？", "2026-12-07T01:00:00Z"), s("dup", "台積電 (2330)：第二則？", "2026-12-06T01:00:00Z"),
    s("near", "台積電 (2330)：最近？", "2026-12-05T01:00:00Z")] };
  const html = reportMediaSection(copy, "zh", "tw", "2026-12-04", ["2330", "2308"]);
  assert.deepEqual([...html.matchAll(/shorts\/(\w+)"/g)].map((m) => m[1]), ["nearxxxxxxx", "latexxxxxxx"]);
});
