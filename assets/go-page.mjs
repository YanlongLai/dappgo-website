// The page a computer sees at /go/<app>: icon, name, one line, both stores and a QR code of the short link.
// English and Traditional Chinese are both in the page; the switch is CSS only, so changing language
// loads nothing and counts nothing.
import assets from "./go-page-assets.mjs";
import { qrSvg } from "./qr-svg.mjs";

// name: the app's name in the App Store (US and Taiwan storefronts, read 2026-12-23).
export const PAGE_APPS = {
  "us-stocks": { en: ["US Stocks: Daily Stock Signals", "Daily research on US stocks and ETFs."], zh: ["美股訊號：每日 AI 分析", "美股與 ETF 的每日研究。"], zhPath: "/zh/us-stocks/" },
  "tw-stocks": { en: ["TW Stocks: Taiwan Stock Market", "After-close research on Taiwan stocks and ETFs."], zh: ["台股訊號：盤後籌碼分析", "台股與 ETF 的盤後研究。"], zhPath: "/zh/tw-stocks/" },
  options: { en: ["Options Explorer: Put Selling", "Research on options of US stocks and ETFs."], zh: ["美股選擇權：賣方研究", "美股與 ETF 選擇權研究。"], zhPath: "/zh/options/" },
  news: { en: ["News Markets", "US and Taiwan market news, one card at a time."], zh: ["News Markets 新聞卡", "美股與台股新聞，一張一張看。"] },
  "number-rpg": { en: ["Number RPG: 2048 Merge Puzzle", "A number-merging puzzle adventure."], zh: ["Number RPG：2048 數字合成寵物冒險", "合併數字的益智冒險。"] },
  "number-merge": { en: ["Number Merge", "A number-merging puzzle."], zh: ["Number Merge", "合併數字的益智遊戲。"] },
};

const TEXT = {
  en: { lang: "en", scan: "Scan with your phone", more: "Learn more", ios: "Download on the App Store", android: "Get it on Google Play" },
  zh: { lang: "zh-Hant", scan: "用手機掃描", more: "了解更多", ios: "從 App Store 下載", android: "前往 Google Play 下載" },
};

const esc = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const STYLE = `@font-face{font-family:Manrope;src:url(${assets.font}) format("woff2");font-weight:500 800}
:root{color-scheme:light dark;--page:#F4F2EE;--surface:#fff;--ink:#0F1B3D;--muted:#4A5368;--line:#E4E0D8;--accent:#E8A33D}
@media (prefers-color-scheme:dark){:root{--page:#0A1330;--surface:#131F45;--ink:#fff;--muted:#B8C0D4;--line:#26335C}}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px 16px;
background:var(--page);color:var(--ink);font:16px/1.6 system-ui,-apple-system,"PingFang TC","Noto Sans TC",sans-serif;text-align:center}
main{width:100%;max-width:520px;background:var(--surface);border:1px solid var(--line);border-radius:24px;padding:20px 28px 32px}
input{position:absolute;opacity:0;pointer-events:none}
.switch{display:flex;justify-content:flex-end;gap:4px;font-size:13px}
.switch label{padding:4px 12px;border-radius:999px;border:1px solid transparent;color:var(--muted);cursor:pointer}
#en:checked~.switch [for=en],#zh:checked~.switch [for=zh]{border-color:var(--ink);background:var(--ink);color:var(--surface);font-weight:600}
#en:focus-visible~.switch [for=en],#zh:focus-visible~.switch [for=zh]{outline:2px solid var(--accent)}
.lang{display:none}#en:checked~.lang-en,#zh:checked~.lang-zh{display:block}
.icon{width:88px;height:88px;border-radius:20px;border:1px solid var(--line);margin:8px auto 0;display:block}
h1{font-family:Manrope,system-ui,"PingFang TC","Noto Sans TC",sans-serif;font-weight:800;font-size:24px;line-height:1.3;margin:16px 0 6px;text-wrap:balance}
p{margin:0;color:var(--muted);text-wrap:balance}
.stores{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin:24px 0}
.stores a{display:flex;align-items:center;height:44px;border-radius:8px}.stores img{display:block;height:44px;width:auto}
/* Google's Chinese PNG carries its own clear space (the badge is 77% of the file's height). */
.stores img[src^="data:image/png"]{height:57px}
.scan{border-top:1px solid var(--line);padding-top:20px}
.scan svg{display:block;width:148px;height:148px;margin:0 auto 8px;border-radius:12px;border:1px solid var(--line)}
.scan p{font-size:14px}
a:focus-visible{outline:2px solid var(--accent);outline-offset:3px}
.more{display:inline-block;margin-top:14px;font-size:14px;color:var(--muted)}
@media (max-width:420px){main{padding:16px 12px 28px}.stores{gap:8px}.stores a{height:40px}.stores img{height:40px}.stores img[src^="data:image/png"]{height:52px}}`;

/** options: app, language ("en" or "zh"), link (the short link), web (the app's page), stores ([["ios", url], ...]). */
export function goPage({ app, language, link, web, stores }) {
  const info = PAGE_APPS[app];
  const qr = qrSvg(link, `QR code: ${link}`);
  const block = (key) => {
    const [name, line] = info[key];
    const text = TEXT[key];
    const more = key === "zh" && info.zhPath ? `https://dappgo.com${info.zhPath}` : web;
    const badges = stores.map(([platform, href]) =>
      `<a href="${esc(href)}"><img src="${assets.badges[key][platform]}" alt="${text[platform]}"></a>`).join("");
    return `<div class="lang lang-${key}" lang="${text.lang}"><h1>${esc(name)}</h1><p>${esc(line)}</p><div class="stores">${badges}</div>
<div class="scan">${qr}<p>${text.scan}</p><a class="more" href="${esc(more)}">${text.more}</a></div></div>`;
  };
  const checked = (key) => (key === language ? " checked" : "");
  return `<!doctype html>
<html lang="${TEXT[language].lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${esc(info[language][0])} · DappGo</title>
<style>${STYLE}</style></head>
<body><main><input type="radio" name="lang" id="en"${checked("en")}><input type="radio" name="lang" id="zh"${checked("zh")}>
<nav class="switch" aria-label="Language"><label for="en">EN</label><label for="zh">繁中</label></nav>
<img class="icon" src="${assets.icons[app]}" alt="" width="88" height="88">
${block("en")}
${block("zh")}
</main></body></html>`;
}
