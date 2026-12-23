// Podcast and video markup: the homepage "Listen & Watch" block and the /podcast/ pages.
// Input is data/media.json (scripts/build-media.mjs). Deterministic: no clock, no network.
import { esc, ORIGIN, renderPage, localPath } from "./content-shell.mjs";
import { applyStoreLinks } from "./store-links.mjs";

const L = {
  en: {
    latest: "Latest episode", ep: (n) => `Episode ${n}`, epShort: (n) => `Ep ${n}`, listenOn: "Listen on", allEpisodes: "All episodes",
    videos: "Latest videos", subscribe: "Subscribe on YouTube", allVideos: "All videos", shorts: "Shorts", longVideo: "Latest story video", play: (title) => `Play: ${title}`, playNote: "The YouTube player loads only when you press play.",
    podcast: "Podcast", home: "Home", chapters: "Chapters", inEpisode: "In this episode", episodes: "Episodes",
    related: "Daily reports for this period", relatedMarket: "US stocks", app: "Follow these stocks in the app", appName: "US Stocks",
    hit: "Happened", miss: "Did not happen", open: "Open",
    otherShow: "Also in Traditional Chinese", aiNote: "Narrated with an AI voice; every number is checked against DappGo data. For information only, not investment advice.",
    hubLede: "Every Monday and Thursday, about 7 minutes on what US stock headlines said and what prices actually did. Each episode leaves price levels to check next time.",
    previous: "Previous episode", next: "Next episode", seek: "Play from"
  },
  zh: {
    latest: "最新一集", ep: (n) => `第 ${n} 集`, epShort: (n) => `第 ${n} 集`, listenOn: "收聽平台", allEpisodes: "全部集數",
    videos: "最新影片", subscribe: "在 YouTube 訂閱", allVideos: "全部影片", shorts: "Shorts", longVideo: "最新長影片", play: (title) => `播放：${title}`, playNote: "按下播放才會載入 YouTube 播放器。",
    podcast: "播客", home: "首頁", chapters: "本集章節", inEpisode: "本集重點", episodes: "全部集數",
    related: "這段期間的每日報告", relatedMarket: "台股", app: "在 App 追蹤這些股票", appName: "台股 App",
    hit: "成立", miss: "未成立", open: "開啟",
    otherShow: "英文節目", aiNote: "本節目使用 AI 合成語音朗讀，所有數字都經過 DappGo 資料核對。內容僅供參考，非投資建議。",
    hubLede: "每週一、四，約 7 分鐘聊台股新聞說了什麼、股價實際怎麼走。每集留下幾個價位，下一集開頭對答案。",
    previous: "上一集", next: "下一集", seek: "從這裡播放"
  }
};
const MARKET = { en: "us", zh: "tw" };
const APP = { en: { ios: "6768116546", android: "com.dappgo.usstocksapp" }, zh: { ios: "6768116538", android: "com.dappgo.twstocksapp" } };
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
export function longDate(lang, ymd) {
  const [y, m, d] = ymd.split("-").map(Number);
  return lang === "zh" ? `${y} 年 ${m} 月 ${d} 日` : `${MONTHS[m - 1]} ${d}, ${y}`;
}
const shortDate = (ymd) => `${Number(ymd.slice(5, 7))}/${Number(ymd.slice(8, 10))}`;
const isoDuration = (s) => `PT${Math.floor(s / 60)}M${s % 60}S`;
const podPath = (lang, slug = "") => localPath(lang, `/podcast/${slug ? `${slug}/` : ""}`);
// Summary = the feed description up to the "next time" teaser (those levels get their own list).
const summary = (ep) => ep.description.split(/\s*(?:Next time we check:|下次要對答案的事：)/)[0].trim();

/** Cover URL: the small self-hosted copy when build-media made one, else the feed's own image. */
export function coverUrl(media, lang, ep) {
  return (media.local_covers || []).includes(`${lang}/${ep.slug}`) ? `/media/podcast/${lang}/${ep.slug}.webp` : ep.cover;
}
const showCoverUrl = (media, lang) => ((media.local_covers || []).includes(`${lang}/show`) ? `/media/podcast/${lang}/show.webp` : media.podcast[lang].cover);

function chips(show) {
  return `<div class="pod-links">
            <a class="chip" href="${esc(show.apple)}" target="_blank" rel="noopener noreferrer">Apple Podcasts</a>
            <a class="chip" href="${esc(show.spotify)}" target="_blank" rel="noopener noreferrer">Spotify</a>
            <a class="chip" href="${esc(show.tunein)}" target="_blank" rel="noopener noreferrer">TuneIn</a>
            <a class="chip" href="${esc(show.feed)}">RSS</a>
          </div>`;
}

// English readers see the US date; an evening upload is already the next day in UTC.
const videoDay = (lang, utc) => lang === "en" ? new Date(utc).toLocaleDateString("en-CA", { timeZone: "America/New_York" }) : utc.slice(0, 10);

// The newest long video. The link works without JavaScript; home.js swaps in the player only after a click,
// so nothing is requested from YouTube before that (the thumbnail is our own copy).
function longVideo(media, lang) {
  const v = media.longform?.[lang]?.[0];
  if (!v) return "";
  if (!/^[\w-]{11}$/.test(v.id)) throw new Error(`${lang} long video: bad id ${v.id}`);
  const t = L[lang];
  return `
            <div class="feature" data-reveal>
              <a class="feature-play" href="https://www.youtube.com/watch?v=${v.id}" data-play="${v.id}" data-title="${esc(v.title)}" aria-label="${esc(t.play(v.title))}" target="_blank" rel="noopener noreferrer">
                <img src="/media/video/${v.id}.webp" width="1280" height="720" loading="lazy" decoding="async" alt="" />
                <i aria-hidden="true">▶</i>
              </a>
              <p class="pod-kicker">${esc(t.longVideo)} · ${shortDate(videoDay(lang, v.published_utc))} · ${mmss(v.duration_s)}</p>
              <h3 class="pod-title">${esc(v.title)}</h3>
              <p class="feature-note">${esc(t.playNote)}</p>
            </div>`;
}

/** Homepage block (inside <!-- media:listen --> markers). */
export function renderListen(media, lang) {
  const t = L[lang];
  const show = media.podcast[lang];
  const ep = show.episodes[0];
  const channel = media.videos[lang];
  const shorts = channel.items.filter((v) => v.kind === "short").slice(0, 3);
  const pod = podPath(lang);
  return `          <div class="listen-grid">${longVideo(media, lang)}
            <article class="pod" data-reveal>
              <a class="pod-cover" href="${podPath(lang, ep.slug)}" tabindex="-1" aria-hidden="true"><img src="${esc(coverUrl(media, lang, ep))}" width="480" height="480" loading="lazy" decoding="async" alt="" /></a>
              <div class="pod-body">
                <p class="pod-kicker">${esc(t.latest)} · ${esc(t.ep(ep.number))} · ${mmss(ep.duration_s)}</p>
                <h3 class="pod-title"><a href="${podPath(lang, ep.slug)}">${esc(ep.short_title)}</a></h3>
                <audio class="pod-audio" controls preload="none" src="${esc(ep.audio)}"></audio>
                <p class="pod-label">${esc(t.listenOn)}</p>
                ${chips(show)}
                <a class="open-link" href="${pod}">${esc(t.allEpisodes)} <span aria-hidden="true">→</span></a>
              </div>
            </article>
            <div class="vids" data-reveal>
              <p class="pod-kicker">${esc(t.videos)} · ${esc(channel.name)}</p>
              <ul class="vid-row">
${shorts.map((v) => `                <li><a class="vid" href="https://www.youtube.com/shorts/${v.id}" target="_blank" rel="noopener noreferrer"><span class="vid-card"><small>${esc(t.shorts)} · ${shortDate(v.published_utc.slice(0, 10))}</small><b>${esc(v.title)}</b><i aria-hidden="true">▶</i></span></a></li>`).join("\n")}
              </ul>
              <div class="vids-actions">
                <a class="btn btn-accent" href="${esc(channel.url)}?sub_confirmation=1" target="_blank" rel="noopener noreferrer"><span>${esc(t.subscribe)}</span><span aria-hidden="true">↗</span></a>
                <a class="open-link" href="${esc(channel.url)}/shorts" target="_blank" rel="noopener noreferrer">${esc(t.allVideos)} <span aria-hidden="true">↗</span></a>
              </div>
            </div>
          </div>`;
}

function seriesLd(lang, show) {
  return {
    "@context": "https://schema.org", "@type": "PodcastSeries", name: show.title, url: ORIGIN + podPath(lang), webFeed: show.feed,
    description: show.description, image: show.cover, inLanguage: lang === "zh" ? "zh-Hant" : "en",
    author: { "@type": "Organization", name: "DappGo", url: ORIGIN }, sameAs: [show.apple, show.spotify, show.tunein]
  };
}

/** /podcast/ (US show, English) and /zh/podcast/ (Taiwan show, Chinese). */
export function renderPodcastHub(media, lang) {
  const t = L[lang];
  const show = media.podcast[lang];
  const ep = show.episodes[0];
  const other = lang === "zh" ? "en" : "zh";
  const crumbs = [{ name: t.home, href: localPath(lang, "/") }, { name: t.podcast }];
  const body = `
      <header class="doc-head ep-head">
        <img class="ep-cover" src="${esc(showCoverUrl(media, lang))}" width="480" height="480" alt="${esc(show.title)}" decoding="async" />
        <div>
          <p class="doc-kicker">${esc(t.podcast)}</p>
          <h1>${esc(show.title)}</h1>
          <p class="doc-lede">${esc(t.hubLede)}</p>
        </div>
      </header>
      <div class="wide">${chips(show)}</div>
      <h2>${esc(t.latest)} · ${esc(t.ep(ep.number))}</h2>
      <p class="ep-latest"><a href="${podPath(lang, ep.slug)}">${esc(ep.short_title)}</a></p>
      <audio class="ep-audio" controls preload="none" src="${esc(ep.audio)}"></audio>
      <h2>${esc(t.episodes)}</h2>
      <ol class="ep-list">
${show.episodes.map((e) => `        <li><a href="${podPath(lang, e.slug)}"><span class="ep-meta">${esc(t.epShort(e.number))} · ${esc(longDate(lang, e.slug))} · ${mmss(e.duration_s)}</span><b>${esc(e.short_title)}</b></a></li>`).join("\n")}
      </ol>
      <p class="note">${esc(t.otherShow)}${lang === "zh" ? "：" : ": "}<a href="${podPath(other)}" hreflang="${other === "zh" ? "zh-Hant" : "en"}">${esc(media.podcast[other].title)}</a></p>
      <p class="note">${esc(t.aiNote)}</p>`;
  return renderPage({
    lang, path: "/podcast/", section: "podcast", ogType: "website", crumbs, body, generator: "build-media.mjs",
    title: lang === "zh" ? `${show.title}｜每週一、四的台股新聞與股價對照` : `${show.title}: US stock news vs. prices, twice a week`,
    description: t.hubLede, jsonld: [seriesLd(lang, show)], ogImage: show.cover
  });
}

/** First day an episode covers: the previous episode's day, or four days back for the first episode. */
export function periodStart(show, index) {
  const prev = show.episodes[index + 1];
  return prev ? prev.slug : new Date(Date.parse(show.episodes[index].slug) - 4 * 864e5).toISOString().slice(0, 10);
}

/** Report pages (same market) whose session falls in [previous episode, this episode). */
export function relatedReports(lang, show, index, reportDates) {
  const ep = show.episodes[index];
  const from = periodStart(show, index);
  return (reportDates[MARKET[lang]] || []).filter((d) => d >= from && d < ep.slug).sort();
}

/** One episode page. Episodes of the two shows are different programmes: no hreflang pair. */
export function renderEpisode(media, lang, index, reportDates = {}) {
  const t = L[lang];
  const show = media.podcast[lang];
  const ep = show.episodes[index];
  const newer = show.episodes[index - 1];
  const older = show.episodes[index + 1];
  const url = ORIGIN + podPath(lang, ep.slug);
  const cover = coverUrl(media, lang, ep);
  const crumbs = [{ name: t.home, href: localPath(lang, "/") }, { name: t.podcast, href: podPath(lang) }, { name: t.ep(ep.number) }];
  const reports = relatedReports(lang, show, index, reportDates);
  const market = MARKET[lang];
  const checks = [ep.checks.last, ep.checks.next].filter(Boolean);
  const body = `
      <header class="doc-head ep-head">
        <img class="ep-cover" src="${esc(cover)}" width="480" height="480" alt="${esc(show.title)} · ${esc(t.ep(ep.number))}" decoding="async" />
        <div>
          <p class="doc-kicker"><a href="${podPath(lang)}">${esc(show.title)}</a> · ${esc(t.ep(ep.number))}</p>
          <h1>${esc(ep.short_title)}</h1>
          <p class="asof">${ep.covers ? `${esc(ep.covers)} · ` : ""}<b>${mmss(ep.duration_s)}</b> · <time datetime="${ep.published_utc}">${esc(longDate(lang, ep.slug))}</time></p>
        </div>
      </header>
      <audio class="ep-audio wide" id="ep-audio" controls preload="none" src="${esc(ep.audio)}"></audio>
      <div class="wide">${chips(show)}</div>
      <h2>${esc(t.inEpisode)}</h2>
      <p>${esc(summary(ep))}</p>
${ep.chapters.length ? `      <h2>${esc(t.chapters)}</h2>
      <ol class="chapters">
${ep.chapters.map((c) => `        <li><a href="#t=${c.s}" data-seek="${c.s}" aria-label="${esc(t.seek)} ${c.t}"><time>${esc(c.t)}</time><span>${esc(c.name)}</span></a></li>`).join("\n")}
      </ol>` : ""}
${checks.map((c) => `      <h2>${esc(c.head)}</h2>
      <ul class="checks">${c.items.map((i) => typeof i === "string" ? `<li>${esc(i)}</li>` : `<li><span class="check ${i.result || ""}">${esc(i.result === "hit" ? t.hit : i.result === "miss" ? t.miss : "")}</span>${esc(i.text)}</li>`).join("")}</ul>`).join("\n")}
${reports.length ? `      <h2>${esc(t.related)}</h2>
      <ul class="related">${reports.map((d) => `<li><a href="${localPath(lang, `/reports/${market}/${d}/`)}">${esc(t.relatedMarket)} · ${esc(longDate(lang, d))}</a></li>`).join("")}</ul>` : ""}
      <h2>${esc(t.app)}</h2>
      <p class="ep-app">${esc(t.appName)}: <a data-store-position="episode" href="https://apps.apple.com/app/id${APP[lang].ios}">App Store</a> · <a data-store-position="episode" href="https://play.google.com/store/apps/details?id=${APP[lang].android}">Google Play</a></p>
      <nav class="pager wide" aria-label="${esc(t.episodes)}">${older ? `<a href="${podPath(lang, older.slug)}">← ${esc(t.ep(older.number))}</a>` : "<span></span>"}<a href="${podPath(lang)}">${esc(t.allEpisodes)}</a>${newer ? `<a href="${podPath(lang, newer.slug)}">${esc(t.ep(newer.number))} →</a>` : "<span></span>"}</nav>
      <p class="note">${esc(t.aiNote)}</p>
      <script>document.querySelectorAll("[data-seek]").forEach(function (a) { a.addEventListener("click", function (e) { var p = document.getElementById("ep-audio"); e.preventDefault(); p.currentTime = Number(a.dataset.seek); p.play(); }); });</script>`;
  const ld = {
    "@context": "https://schema.org", "@type": "PodcastEpisode", url, name: ep.title, episodeNumber: ep.number,
    datePublished: ep.published_utc, description: ep.description, timeRequired: isoDuration(ep.duration_s), image: ep.cover,
    inLanguage: lang === "zh" ? "zh-Hant" : "en",
    associatedMedia: { "@type": "MediaObject", contentUrl: ep.audio, encodingFormat: "audio/mpeg", duration: isoDuration(ep.duration_s) },
    partOfSeries: { "@type": "PodcastSeries", name: show.title, url: ORIGIN + podPath(lang), webFeed: show.feed }
  };
  const html = renderPage({
    lang, path: `/podcast/${ep.slug}/`, section: "podcast", ogType: "article", crumbs, body, generator: "build-media.mjs",
    alternates: false, langHref: podPath(lang === "zh" ? "en" : "zh"), ogImage: ep.cover,
    title: lang === "zh" ? `${ep.short_title}｜DappGo 台股播客第 ${ep.number} 集` : `${ep.short_title} | DappGo Podcast Ep ${ep.number}`,
    description: summary(ep).length > 160 ? `${summary(ep).slice(0, 157).trimEnd()}…` : summary(ep), jsonld: [ld]
  });
  return applyStoreLinks(html, lang === "zh" ? "zh-podcast" : "podcast");
}

// ---- Daily report pages: this period's podcast episode and the Shorts about the report's tickers ----

const REPORT_SHOW = { us: "en", tw: "zh" }; // US stocks -> English show, Taiwan stocks -> Chinese show
// "Tesla (TSLA): …", "AAPL: Apple: …", "台積電 (2330)：…" -> the ticker the Short is about.
export function shortTicker(title) {
  return (String(title).match(/\(([A-Z]{1,5}(?:\.[A-Z])?|\d{4,6})\)/) || String(title).match(/^([A-Z]{1,5}):/) || [])[1] || null;
}

/** The episode whose period holds `session` ([previous episode, this episode)), else null. */
export function episodeForSession(show, session) {
  const eps = show.episodes;
  for (let i = 0; i < eps.length; i++) {
    if (session >= periodStart(show, i) && session < eps[i].slug) return eps[i];
  }
  return null;
}

/** Section for a US or Taiwan daily report page; "" when there is nothing to link. */
export function reportMediaSection(media, lang, market, session, symbols) {
  const showLang = REPORT_SHOW[market];
  if (!media || !showLang) return "";
  const t = L[lang];
  const show = media.podcast[showLang];
  const covering = episodeForSession(show, session);
  const ep = covering || (session >= show.episodes[0].slug ? show.episodes[0] : null);
  const wanted = new Set(symbols.map((s) => String(s).replace(/\.TWO?$/, "")));
  const until = new Date(Date.parse(`${session}T00:00:00Z`) + 3 * 864e5).toISOString().slice(0, 10);
  // The archive keeps every Short ever seen, so a report page keeps its links after the channel feed rolls over.
  // Nearest to the session first, one Short per ticker.
  const seen = new Set();
  const shorts = (media.shorts_archive?.[showLang] || media.videos[showLang]?.items || [])
    .filter((v) => v.kind === "short" && v.published_utc.slice(0, 10) >= session && v.published_utc.slice(0, 10) <= until && wanted.has(shortTicker(v.title)))
    .sort((a, b) => a.published_utc.localeCompare(b.published_utc) || a.id.localeCompare(b.id))
    .filter((v) => !seen.has(shortTicker(v.title)) && seen.add(shortTicker(v.title)))
    .slice(0, 3);
  if (!ep && !shorts.length) return "";
  const inOther = showLang !== lang ? (lang === "zh" ? "（英文節目）" : " (in Chinese)") : "";
  const label = covering ? (lang === "zh" ? "這段期間的播客" : "This period's podcast episode") : t.latest;
  const parts = [];
  if (ep) parts.push(`      <p class="report-pod"><span>${esc(label)}${esc(inOther)}</span> <a href="${podPath(showLang, ep.slug)}">${esc(t.ep(ep.number))} · ${esc(ep.short_title)}</a> · ${mmss(ep.duration_s)}</p>`);
  if (shorts.length) parts.push(`      <ul class="related">${shorts.map((v) => `<li><a href="https://www.youtube.com/shorts/${v.id}" target="_blank" rel="noopener noreferrer">${esc(t.shorts)} · ${esc(v.title)}</a></li>`).join("")}</ul>`);
  return `      <h2>${esc(lang === "zh" ? "收聽與觀看" : "Listen & watch")}</h2>
${parts.join("\n")}
`;
}
