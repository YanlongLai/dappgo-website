// data/media.json (written by scripts/build-media.mjs --fetch) plus the self-hosted covers present on disk.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");

export function loadMedia(base = repoRoot) {
  const media = JSON.parse(fs.readFileSync(path.join(base, "data/media.json"), "utf8"));
  media.local_covers = ["en", "zh"].flatMap((lang) => {
    const dir = path.join(base, "media/podcast", lang);
    return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^(\d{4}-\d{2}-\d{2}|show)\.webp$/.test(f)).map((f) => `${lang}/${f.replace(/\.webp$/, "")}`).sort() : [];
  });
  // Long videos are listed by hand (newest first): the channel feed cannot tell them from podcast videos.
  const file = path.join(base, "data/longform.json");
  media.longform = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  return media;
}
