// llms-full.txt: overview, products, FAQ and policy as one plain-text file, built from the same
// sources as the pages (guides-content, faq-content, landing-content) so it cannot drift from them.
// English only; it carries no daily figures.
import { learnLinks, PAGES } from "./guides-content.mjs";
import { APP_FAQ } from "./faq-content.mjs";
import { APPS, DISCLAIMER } from "./landing-content.mjs";

const ORIGIN = "https://dappgo.com";
const absolute = (href) => (href.startsWith("/") ? ORIGIN + href : href);

export function toText(html) {
  return html
    .replace(/<a\b[^>]*\shref="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g, (_, href, label) => `${label} (${absolute(href)})`)
    .replace(/<h2[^>]*>/g, "\n### ").replace(/<h3[^>]*>/g, "\n#### ")
    .replace(/<li[^>]*>/g, "\n- ").replace(/<dt[^>]*>/g, "\n- ").replace(/<dd[^>]*>/g, ": ")
    .replace(/<\/(p|h2|h3|ul|ol|table|tr|dl)>/g, "\n").replace(/<\/(td|th)>/g, " | ")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&")
    .split("\n").map((line) => line.trim()).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function page(path) {
  const found = PAGES.find((p) => p.path === path);
  if (!found) throw new Error(`llms-full: no page ${path}`);
  return `## ${found.en.h1}\n\nSource: ${ORIGIN}${path}\n\n${found.en.lede}\n\n${toText(learnLinks("en", found.en.body((href) => href)))}`;
}

export function renderLlmsFull() {
  const products = Object.entries(APPS).map(([key, app]) => {
    const faq = APP_FAQ[app.slug].en.map(([q, a]) => `#### ${q}\n${a}`).join("\n\n");
    return `### ${app.en.brand}\n\nPage: ${ORIGIN}/${app.slug}/\n\n${app.en.about}\n\n${faq}`;
  }).join("\n\n");
  return [
    "# DappGo: full text for language models",
    `> Public pages of ${ORIGIN} in one file. Reading, searching and citing are permitted; model training is not (robots.txt: search=yes, ai-input=yes, ai-train=no). Short index: ${ORIGIN}/llms.txt`,
    page("/how-dappgo-works/"),
    `## Products\n\n${products}`,
    page("/faq/"),
    page("/data-and-ai/"),
    `## Policies\n\n- Editorial policy: ${ORIGIN}/editorial-policy/\n- AI use: ${ORIGIN}/ai-disclosure/`,
    `## Disclaimer\n\n${DISCLAIMER.en}`
  ].join("\n\n") + "\n";
}
