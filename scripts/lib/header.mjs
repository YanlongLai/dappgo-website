// The site header's links: one list, in one order, for every page type. The home page adds its own section links,
// and legal/support/404 pages (written by hand) are held to this list by scripts/content-pages.test.mjs.
export const HEADER_LINKS = [
  { key: "reports", path: "/reports/", en: "Reports", zh: "每日報告" },
  { key: "guides", path: "/guides/", en: "Guides", zh: "閱讀指南" },
  { key: "learn", path: "/learn/", en: "Learn", zh: "學習" },
  { key: "podcast", path: "/podcast/", en: "Podcast", zh: "播客" },
  { key: "apps", path: "/#products", en: "Apps", zh: "App" },
  { key: "business", path: "/business/", en: "For business", zh: "企業服務" },
  { key: "about", path: "/about/", en: "About", zh: "關於" }
];
const local = (lang, path) => (lang === "zh" ? `/zh${path}` : path);

export const headerNav = (lang, current = null) => HEADER_LINKS
  .map((link) => `<a href="${local(lang, link.path)}"${link.key === current ? ' aria-current="page"' : ""}>${link[lang]}</a>`)
  .join("\n          ");

export const headerCta = (lang) => `<a class="topbar-cta" href="${local(lang, "/#products")}">${lang === "zh" ? "下載 App" : "Get the apps"}</a>`;
