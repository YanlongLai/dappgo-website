// Podcast RSS and YouTube channel feeds -> the normalised data/media.json model.
// Pure functions (no network) so tests can run on saved feeds; scripts/build-media.mjs does the fetching.

export const SHOWS = {
  en: {
    name: "DappGo US Stocks Podcast",
    feed: "https://rss.dappgo.com/en/feed.xml",
    apple: "https://podcasts.apple.com/us/podcast/dappgo-us-stocks-podcast/id6836149096",
    spotify: "https://open.spotify.com/show/2iYrfZJ93IDUMTUwZDUCsS",
    tunein: "https://tunein.com/radio/p4879003"
  },
  zh: {
    name: "DappGo 台股播客",
    feed: "https://rss.dappgo.com/zh/feed.xml",
    apple: "https://podcasts.apple.com/us/podcast/id6836148714",
    spotify: "https://open.spotify.com/show/5qoipAJSyD0PS6WMmXWiIU",
    tunein: "https://tunein.com/radio/p4879004"
  }
};

export const CHANNELS = {
  en: { name: "DappGo", id: "UCLSE1kJwvUFS7bqdhUWb_Vw", url: "https://www.youtube.com/@DappGo" },
  zh: { name: "DappGo 繁中", id: "UC9efehdNhqM4P3LJEw_v-pA", url: "https://www.youtube.com/@DappGoTW" }
};
export const channelFeed = (lang) => `https://www.youtube.com/feeds/videos.xml?channel_id=${CHANNELS[lang].id}`;

// Only our own hosts may supply media URLs that end up in src= attributes.
const OWN_MEDIA = /^https:\/\/rss\.dappgo\.com\/(en|zh)\/[\w./-]+$/;
const YT_ID = /^[\w-]{11}$/;

const ENTITIES = { lt: "<", gt: ">", quot: '"', apos: "'", amp: "&" };
export function decodeXml(text) {
  return String(text ?? "").replace(/&(#x[0-9a-f]+|#\d+|lt|gt|quot|apos|amp);/gi, (m, e) => {
    if (e[0] === "#") return String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}
const stripTags = (html) => decodeXml(html.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const one = (xml, re) => (xml.match(re) || [])[1];
// itunes:duration is seconds, MM:SS or H:MM:SS.
function durationSeconds(value, label) {
  if (!/^\d+(?::\d{1,2}){0,2}$/.test(value || "")) throw new Error(`${label}: missing or bad itunes:duration ${value}`);
  return value.split(":").reduce((total, part) => total * 60 + Number(part), 0);
}
function requiredInt(value, label) {
  if (!/^\d+$/.test(value || "")) throw new Error(`${label}: missing ${value === undefined ? "value" : value}`);
  return Number(value);
}
const cdata = (s) => (s || "").replace(/^<!\[CDATA\[([\s\S]*)\]\]>$/, "$1");

function ownUrl(url, label) {
  if (!OWN_MEDIA.test(url || "")) throw new Error(`${label}: not a rss.dappgo.com URL: ${url}`);
  return url;
}

// "✅ Yes: Broadcom close below $326.66" / "❌ 未成立｜聯茂收盤跌破 467 元" -> { result, text }.
// The emoji and the yes/no word are dropped; the page shows its own label instead.
export function parseCheck(raw) {
  const text = raw.trim();
  let result = null;
  if (text.startsWith("✅")) result = "hit";
  else if (text.startsWith("❌")) result = "miss";
  const body = text.replace(/^[✅❌]️?\s*/u, "").replace(/^(Yes|No)\s*:\s*|^(成立|未成立)\s*[｜|]\s*/u, "").trim();
  return { result, text: body };
}

function noteSections(html) {
  const sections = [];
  for (const m of html.matchAll(/<p><strong>([\s\S]*?)<\/strong><\/p>\s*<ul>([\s\S]*?)<\/ul>/g)) {
    sections.push({ head: stripTags(m[1]), items: [...m[2].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => stripTags(x[1])) });
  }
  return sections;
}

/** Parse one show's RSS feed. Episodes newest first. */
export function parsePodcastFeed(xml, lang) {
  if (!SHOWS[lang]) throw new Error(`unknown show ${lang}`);
  const channel = xml.split("<item>")[0];
  const show = {
    ...SHOWS[lang],
    title: decodeXml(one(channel, /<title>([\s\S]*?)<\/title>/)),
    description: decodeXml(one(channel, /<description>([\s\S]*?)<\/description>/)),
    cover: ownUrl(one(channel, /<itunes:image href="([^"]+)"/), `${lang} show cover`),
    episodes: []
  };
  for (const item of xml.split("<item>").slice(1)) {
    const label = `${lang} item`;
    const audio = ownUrl(decodeXml(one(item, /<enclosure url="([^"]+)"/)), `${label} enclosure`);
    const slug = one(audio, /\/episodes\/(\d{4}-\d{2}-\d{2})\.mp3$/);
    if (!slug) throw new Error(`${label}: enclosure is not episodes/<date>.mp3: ${audio}`);
    const html = decodeXml(cdata(one(item, /<content:encoded>([\s\S]*?)<\/content:encoded>/) || ""));
    const chapters = [];
    const checks = { last: null, next: null };
    for (const section of noteSections(html)) {
      if (section.items.every((i) => /^\d{1,2}:\d{2}(?::\d{2})? /.test(i))) {
        for (const i of section.items) {
          const [, t, name] = i.match(/^(\S+) (.+)$/);
          chapters.push({ t, s: t.split(":").reduce((a, b) => a * 60 + Number(b), 0), name });
        }
      } else if (/[✅❌]/u.test(section.items.join(""))) {
        checks.last = { head: section.head, items: section.items.map(parseCheck) };
      } else if (/Next time|下一集/.test(section.head)) {
        checks.next = { head: section.head, items: section.items };
      }
    }
    const pubDate = new Date(one(item, /<pubDate>([^<]+)<\/pubDate>/));
    if (Number.isNaN(pubDate.getTime())) throw new Error(`${label} ${slug}: bad pubDate`);
    const title = decodeXml(one(item, /<title>([\s\S]*?)<\/title>/)).trim();
    show.episodes.push({
      slug,
      number: requiredInt(one(item, /<itunes:episode>([^<]*)<\/itunes:episode>/), `${label} ${slug} itunes:episode`),
      title,
      short_title: title.replace(/^Ep \d+ · |^第 \d+ 集｜/, ""),
      description: decodeXml(one(item, /<description>([\s\S]*?)<\/description>/)).trim(),
      lede: stripTags(one(html, /^\s*<p>([\s\S]*?)<\/p>/) || ""),
      covers: stripTags((html.match(/<p>(Covers [^<]+|涵蓋 [^<]+)<\/p>/) || [])[1] || "").replace(/[.。]$/, ""),
      published_utc: pubDate.toISOString().replace(".000Z", "Z"),
      duration_s: durationSeconds(one(item, /<itunes:duration>([^<]*)<\/itunes:duration>/), `${label} ${slug}`),
      audio,
      audio_bytes: Number(one(item, /<enclosure [^>]*length="(\d+)"/)) || null,
      cover: ownUrl(one(item, /<itunes:image href="([^"]+)"/) || show.cover, `${label} cover`),
      chapters,
      checks
    });
  }
  show.episodes.sort((a, b) => b.slug.localeCompare(a.slug) || b.number - a.number);
  if (!show.episodes.length) throw new Error(`${lang} feed has no episodes`);
  return show;
}

/** Parse a YouTube channel Atom feed. Newest first. */
export function parseYouTubeFeed(xml, lang) {
  const items = xml.split("<entry>").slice(1).map((entry) => {
    const id = one(entry, /<yt:videoId>([^<]+)<\/yt:videoId>/);
    if (!YT_ID.test(id || "")) throw new Error(`${lang} video: bad id ${id}`);
    const link = one(entry, /<link rel="alternate" href="([^"]+)"/) || "";
    return {
      id,
      title: decodeXml(one(entry, /<title>([\s\S]*?)<\/title>/)).trim(),
      published_utc: one(entry, /<published>([^<]+)<\/published>/).replace("+00:00", "Z"),
      kind: link.includes("/shorts/") ? "short" : "video"
    };
  });
  items.sort((a, b) => b.published_utc.localeCompare(a.published_utc));
  return { ...CHANNELS[lang], items };
}
