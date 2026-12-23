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
import { qrSvg } from "../../../assets/qr-svg.mjs";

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

const NAMES = { "us-stocks": "US Stocks", "tw-stocks": "TW Stocks", options: "Options Explorer", "number-rpg": "Number RPG", news: "DappGo News", "number-merge": "Number Merge" };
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

function storePage(app, parsed, via, request) {
  const zh = parsed.source.language === "zh" || /^zh/i.test(request.headers.get("accept-language") ?? "");
  const name = NAMES[app];
  const esc = (value) => value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
  const link = `https://dappgo.com/go/${app}?s=${parsed.code}`;
  const buttons = [["ios", "App Store"], ["android", "Google Play"]]
    .map(([platform, label]) => [storeTarget(app, platform, parsed, via), label])
    .filter(([href]) => href)
    .map(([href, label]) => `<a class="store" href="${esc(href)}">${label}</a>`)
    .join("");
  const body = `<!doctype html>
<html lang="${zh ? "zh-Hant" : "en"}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${name} · DappGo</title>
<style>body{margin:0;font:16px/1.6 system-ui,-apple-system,sans-serif;background:#0f1b3d;color:#fff;text-align:center;padding:48px 20px}
.store{display:inline-block;margin:8px;padding:12px 26px;border-radius:999px;background:#fff;color:#0f1b3d;font-weight:600;text-decoration:none}
svg{display:block;margin:28px auto 8px;border-radius:12px;max-width:100%}a.home{color:#cfd6ea}</style></head>
<body><h1>${name}</h1><p>${zh ? "用手機掃描 QR Code，或選擇商店。" : "Scan the code with your phone, or choose a store."}</p>
<div>${buttons}</div>${qrSvg(link, `QR code: ${link}`)}<p><a class="home" href="${esc(APPS[app].web)}">${zh ? "了解更多" : "Learn more"}</a></p></body></html>`;
  return new Response(body, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8", "cache-control": "no-store", vary: "User-Agent, Accept-Language",
      "x-robots-tag": "noindex", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'",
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

// The redirect never waits for the counter and never fails because of it.
function count(context, row) {
  try {
    const db = context.env?.NEWS_ENGAGEMENT;
    if (!db || !countable(context.request)) return;
    const write = db.prepare(
      "INSERT INTO link_clicks (day, code, app, platform, country, via, clicks) VALUES (?, ?, ?, ?, ?, ?, 1) " +
      "ON CONFLICT (day, code, app, platform, country, via) DO UPDATE SET clicks = clicks + 1",
    ).bind(new Date().toISOString().slice(0, 10), row.code, row.app, row.platform,
      context.request.cf?.country ?? "XX", row.via).run().catch(() => undefined);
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
    count(context, { code: `legacy.${campaign}`, app, platform: device, via: "" });
    return redirect(targetFor(app, device, campaign));
  }

  const parsed = parseCode(query.get("s"));
  const via = normalizeSource(query.get("via") ?? "") ?? "";
  const asked = query.get("p");
  count(context, { code: parsed.code, app, platform: device, via });
  const target = storeTarget(app, asked === "ios" || asked === "android" ? asked : device, parsed, via);
  return target ? redirect(target) : storePage(app, parsed, via, request);
}
