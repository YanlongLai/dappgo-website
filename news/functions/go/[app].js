// news.dappgo.com/go/<app>?s=<code> (dappgo.com/go/<app>/ forwards here): one link per app.
// The code names the source (data/growth/sources.json); it decides the App Store ct and the Play referrer,
// and each visit is counted by code, app, platform, country and day: no IP address, no identifier.
// Desktop gets a page with both stores and a QR code. ?p=ios|android picks a store (site buttons).
//
// The older ?c=<campaign> links keep working as before.
// iOS -> App Store (pt/ct campaign tokens), Android -> Play (utm referrer),
// everything else -> the app's dappgo.com page. dappgo.com/go/<app>/ forwards here.
// Store ids, the App Store provider token and the source/campaign rules come from
// assets/store-links.js, the single source of truth for store links on dappgo.com.
import storeLinks from "../../../assets/store-links.js";
import catalogue from "../../../data/growth/sources.json" with { type: "json" };
import { goPage } from "../../../assets/go-page.mjs";

const { APPS: STORE_APPS, APPLE_PROVIDER_TOKEN, normalizeCampaign, normalizeSource } = storeLinks;

// Public link slug -> store-links key and landing page. Only these slugs are served.
export const APPS = Object.freeze({
  "us-stocks": { store: "us-stocks", web: "https://dappgo.com/us-stocks/" },
  "tw-stocks": { store: "tw-stocks", web: "https://dappgo.com/tw-stocks/" },
  "options": { store: "options-explorer", web: "https://dappgo.com/options/" },
  "number-rpg": { store: "number-rpg", web: "https://dappgo.com/number-rpg/" },
  // News has both stores; Number Merge is Android-only (iOS and desktop go to the web destination).
  "news": { store: "news", web: "https://news.dappgo.com/" },
  "number-merge": { store: "number-merge", web: "https://play.google.com/store/apps/details?id=com.dappgo.numbermerge" },
});

const DEFAULT_CAMPAIGN = "direct";

/** Bounded [a-z0-9-] slug of at most 40 characters (App Store ct limit); "direct" when empty. */
export function sanitizeCampaign(value) {
  return normalizeCampaign(typeof value === "string" ? value : "") || DEFAULT_CAMPAIGN;
}

/** utm_source from the campaign's first segment via the shared alias table ("threads", "ig", "x", …). */
export function sourceOf(campaign) {
  return normalizeSource(campaign.split("-")[0]) || "link";
}

/** "ios" | "android" | "web" from the User-Agent. iPadOS desktop-mode UAs fall back to web. */
export function platformOf(userAgent) {
  const ua = String(userAgent ?? "");
  if (/\b(iPhone|iPad|iPod)\b/.test(ua)) return "ios";
  if (/\bAndroid\b/i.test(ua)) return "android";
  return "web";
}

export function targetFor(app, platform, campaign, providerToken = APPLE_PROVIDER_TOKEN) {
  const entry = Object.hasOwn(APPS, app) ? APPS[app] : null;
  if (!entry) return "https://dappgo.com/";
  const ids = STORE_APPS[entry.store];
  const utm = new URLSearchParams({
    utm_source: sourceOf(campaign),
    utm_medium: campaign === DEFAULT_CAMPAIGN ? "link" : "social",
    utm_campaign: campaign,
  });
  if (platform === "ios" && ids.ios) {
    const url = new URL(`https://apps.apple.com/app/id${ids.ios}`);
    if (providerToken) url.searchParams.set("pt", providerToken);
    url.searchParams.set("ct", campaign);
    url.searchParams.set("mt", "8");
    return url.href;
  }
  if (platform === "android" && ids.android) {
    const url = new URL("https://play.google.com/store/apps/details");
    url.searchParams.set("id", ids.android);
    url.searchParams.set("referrer", utm.toString());
    return url.href;
  }
  const url = new URL(entry.web);
  for (const [key, value] of utm) url.searchParams.set(key, value);
  return url.href;
}

const AUTOMATED = /bot\b|bot\/|crawl|spider|slurp|preview|facebookexternalhit|meta-externalagent|whatsapp|telegram|discord|headless|lighthouse|curl\/|wget|python|node-fetch|axios|okhttp|go-http/i;

/** `<source>` or `<source>.<content>`. A source that is not in the catalogue is counted as "other". */
export function parseCode(value) {
  const match = /^([a-z0-9-]{1,16})(?:\.([a-z0-9-]{1,40}))?$/.exec(String(value ?? "").toLowerCase());
  const known = match && Object.hasOwn(catalogue.sources, match[1]);
  const id = known ? match[1] : "other";
  return { id, code: known && match[2] ? `${id}.${match[2]}` : id, source: catalogue.sources[id] };
}

/** A site button keeps the channel the visitor arrived from (?via=threads), for the store group. */
function groupOf(parsed, via) {
  const channel = { ig: "instagram", fb: "facebook", li: "linkedin", yt: "youtube" }[via] ?? via;
  if (parsed.id !== "web" || !channel) return parsed.source.group;
  return Object.values(catalogue.sources).find((source) => source.channel === channel)?.group ?? parsed.source.group;
}

export function storeTarget(app, platform, parsed, via, providerToken = APPLE_PROVIDER_TOKEN) {
  const ids = STORE_APPS[APPS[app].store];
  const group = groupOf(parsed, via);
  if (platform === "ios" && ids.ios) {
    const url = new URL(`https://apps.apple.com/app/id${ids.ios}`);
    if (providerToken) url.searchParams.set("pt", providerToken);
    url.searchParams.set("ct", group);
    url.searchParams.set("mt", "8");
    return url.href;
  }
  if (platform === "android" && ids.android) {
    const url = new URL("https://play.google.com/store/apps/details");
    url.searchParams.set("id", ids.android);
    url.searchParams.set("referrer", new URLSearchParams({
      utm_source: group, utm_medium: parsed.source.channel, utm_campaign: parsed.id, utm_content: parsed.code,
    }).toString());
    return url.href;
  }
  return null;
}

// The page follows the browser's language; without one, the language of the source.
export function pageLanguage(header, fallback) {
  const preferred = String(header ?? "").trim().split(",")[0].toLowerCase();
  if (preferred.startsWith("zh")) return "zh";
  if (preferred && preferred !== "*") return "en";
  return fallback === "zh" ? "zh" : "en";
}

// The store buttons come back through this function, so that the chosen store is counted.
function storePage(app, parsed, via, request) {
  const query = new URL(request.url).searchParams;
  const keep = { s: parsed.code, r: cameFrom(request, via), ...(via && { via }), ...(query.get("internal") === "1" && { internal: "1" }) };
  const stores = ["ios", "android"]
    .filter((platform) => storeTarget(app, platform, parsed, via))
    .map((platform) => [platform, `?${new URLSearchParams({ ...keep, p: platform })}`]);
  const body = goPage({
    app, stores,
    language: pageLanguage(request.headers.get("accept-language"), parsed.source.language),
    link: `https://dappgo.com/go/${app}?s=${parsed.code}&q=1`, // q=1: counted as a scan
    web: APPS[app].web,
  });
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8", "cache-control": "no-store", vary: "User-Agent, Accept-Language",
      "x-robots-tag": "noindex", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:",
    },
  });
}

// Not counted: previews and bots, headless browsers, and our own browsers (?internal=1 on dappgo.com).
export function countable(request) {
  if (request.method !== "GET") return false;
  const ua = request.headers.get("user-agent") ?? "";
  if (!ua || AUTOMATED.test(ua)) return false;
  if (/(^|;\s*)dappgo_internal=1(;|$)/.test(request.headers.get("cookie") ?? "")) return false;
  return new URL(request.url).searchParams.get("internal") !== "1";
}

export function deviceOf(userAgent) {
  const ua = String(userAgent ?? "");
  if (/iPad/.test(ua)) return "ipad";
  if (/iPhone|iPod/.test(ua)) return "iphone";
  return /Android/i.test(ua) ? "android" : "desktop";
}

export function langOf(header) {
  const first = String(header ?? "").split(",")[0].split(";")[0].trim().toLowerCase();
  if (/^zh\b/.test(first)) return /hant|-tw|-hk|-mo/.test(first) ? "zh-Hant" : "zh-Hans";
  const base = first.split("-")[0];
  return ["en", "ja", "ko"].includes(base) ? base : "other";
}

const SITES = {
  google: /(^|\.)google(\.com?)?\.[a-z]{2,3}$/, bing: /(^|\.)bing\.com$/, facebook: /(^|\.)(facebook\.com|fb\.com|fb\.me)$/,
  instagram: /(^|\.)instagram\.com$/, threads: /(^|\.)threads\.(net|com)$/, linkedin: /(^|\.)(linkedin\.com|lnkd\.in)$/,
  x: /(^|\.)(x\.com|twitter\.com|t\.co)$/, youtube: /(^|\.)(youtube\.com|youtu\.be)$/, tiktok: /(^|\.)tiktok\.com$/,
  chatgpt: /(^|\.)(chatgpt\.com|chat\.openai\.com)$/, perplexity: /(^|\.)perplexity\.ai$/, dappgo: /(^|\.)dappgo\.com$/,
};

/** Takes a host name, a full address or a name from the list; only a name from the list ever comes out. */
export function refOf(value) {
  const text = String(value ?? "").trim().toLowerCase();
  if (!text) return "direct";
  if (Object.hasOwn(SITES, text) || text === "direct") return text;
  let host = text;
  try { host = new URL(text.includes("://") ? text : `https://${text}`).hostname; } catch { return "other"; }
  return Object.keys(SITES).find((name) => SITES[name].test(host)) ?? "other";
}

// Where the visitor came from. dappgo.com/go/<app>/ forwards it as ?r=, because the hop would hide it.
// A site button knows better (?via=): the channel the visitor first arrived from.
function cameFrom(request, via) {
  if (via) return refOf({ ig: "instagram", fb: "facebook", li: "linkedin", yt: "youtube" }[via] ?? via);
  const query = new URL(request.url).searchParams;
  return refOf(query.has("r") ? query.get("r") : request.headers.get("referer"));
}

// The redirect never waits for the counter and never fails because of it.
// With Do Not Track or Global Privacy Control the click still counts, without language and referring site.
function count(context, { code, app, choice, via = "" }) {
  try {
    const db = context.env?.NEWS_ENGAGEMENT;
    const { request } = context;
    if (!db || !countable(request)) return;
    const quiet = request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1";
    const now = new Date();
    const write = db.prepare(
      "INSERT INTO link_clicks (day, hour, code, app, device, country, lang, ref, choice, clicks) " +
      "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1) " +
      "ON CONFLICT (day, hour, code, app, device, country, lang, ref, choice) DO UPDATE SET clicks = clicks + 1",
    ).bind(
      now.toISOString().slice(0, 10), now.getUTCHours(), code, app, deviceOf(request.headers.get("user-agent")),
      request.cf?.country ?? "XX", quiet ? "withheld" : langOf(request.headers.get("accept-language")),
      quiet ? "withheld" : cameFrom(request, via), choice,
    ).run().catch(() => undefined);
    context.waitUntil?.(write);
  } catch {
    // No table, no database: the link still works.
  }
}

export function onRequest(context) {
  const { request, params } = context;
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new Response(null, { status: 405, headers: { allow: "GET, HEAD", "cache-control": "no-store" } });
  }
  const app = String(params?.app ?? "").toLowerCase();
  const query = new URL(request.url).searchParams;
  const device = platformOf(request.headers.get("user-agent"));
  const redirect = (location) => new Response(null, {
    status: 302,
    headers: { location, "cache-control": "no-store", vary: "User-Agent", "x-robots-tag": "noindex" },
  });
  if (!Object.hasOwn(APPS, app)) return redirect("https://dappgo.com/");

  if (!query.has("s")) {
    const campaign = sanitizeCampaign(query.get("c"));
    count(context, { code: `legacy.${campaign}`, app, choice: device === "web" ? "page" : "auto" });
    return redirect(targetFor(app, device, campaign));
  }

  const parsed = parseCode(query.get("s"));
  const via = normalizeSource(query.get("via") ?? "") ?? "";
  const asked = query.get("p");
  const picked = asked === "ios" || asked === "android" ? asked : null;
  const target = storeTarget(app, picked ?? device, parsed, via);
  const choice = picked ? (picked === "ios" ? "appstore" : "play")
    : query.get("q") === "1" ? "qr" : target ? "auto" : "page";
  count(context, { code: parsed.code, app, choice, via });
  return target ? redirect(target) : storePage(app, parsed, via, request);
}
