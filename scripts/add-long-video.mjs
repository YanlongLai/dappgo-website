// Put a published long story video at the top of the home page of one language.
//   node scripts/add-long-video.mjs <en|zh> <youtube id> <title> <seconds> <cover image>
// Writes data/longform.json and media/video/<id>.webp, then renders the pages. Needs cwebp. Commit what it changes.
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

export function addEntry(list, { lang, ...item }) {
  if (!["en", "zh"].includes(lang)) throw new Error(`language must be en or zh, not ${lang}`);
  if (!/^[\w-]{11}$/.test(item.id)) throw new Error(`not a YouTube video id: ${item.id}`);
  if (!item.title || !Number.isInteger(item.duration_s) || item.duration_s <= 0) throw new Error("need a title and a length in whole seconds");
  return { ...list, [lang]: [item, ...(list[lang] || []).filter((v) => v.id !== item.id)] };
}

function main([lang, id, title, seconds, cover]) {
  if (!cover) throw new Error("usage: add-long-video.mjs <en|zh> <youtube id> <title> <seconds> <cover image>");
  const file = path.join(root, "data/longform.json");
  const published_utc = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
  const next = addEntry(JSON.parse(fs.readFileSync(file, "utf8")), { lang, id, title, published_utc, duration_s: Number(seconds) });
  execFileSync("cwebp", ["-quiet", "-q", "80", "-resize", "1280", "720", cover, "-o", path.join(root, "media/video", `${id}.webp`)]);
  fs.writeFileSync(file, `${JSON.stringify(next, null, 2)}\n`);
  for (const script of ["build-media.mjs", "build-zh-home.mjs"]) execFileSync("node", [path.join(root, "scripts", script)], { stdio: "inherit" });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
