// Fact-check pages (/factcheck/ and /factcheck/<day>/, plus /zh/…), built by scripts/build-factchecks.mjs
// from data/factchecks/<day>.json. Each item is a claim posted on X that DappGo's AI note writer corrected
// with a Community Note, rewritten as a neutral summary with the names of its source sites.
// Labels come from the tables below, never from the data, so a data file cannot add markup or a category.
import { esc, localPath, renderPage } from "./content-shell.mjs";

export const GENERATOR = "build-factchecks.mjs";
const L = (lang, en, zh) => (lang === "zh" ? zh : en);

// Subcategories inside the 查證 section, in display order. Stocks only holds claims about a listed
// company, a share price or an index; everything else goes under its own topic.
export const CATEGORIES = {
  stocks: { en: "Stocks & companies", zh: "股市與公司" },
  economy: { en: "Economy & crypto", zh: "經濟與加密貨幣" },
  politics: { en: "Politics & government", zh: "政治與政府" },
  world: { en: "World & conflicts", zh: "國際與衝突" },
  society: { en: "Society & disasters", zh: "社會與災害" },
  health: { en: "Health & medicine", zh: "健康與醫療" },
  science_tech: { en: "Science & tech", zh: "科技與科學" },
  entertainment_sports: { en: "Entertainment & sports", zh: "娛樂與體育" }
};

export const CLAIM_TYPES = {
  old_or_out_of_context_media: { en: "Old or out-of-context media", zh: "舊圖或移花接木" },
  ai_or_edited_media: { en: "AI-made or edited media", zh: "AI 生成或修改的圖片影片" },
  fabricated_quote: { en: "Made-up quote", zh: "捏造的引述" },
  wrong_number: { en: "Wrong number", zh: "數字錯誤" },
  false_event: { en: "Event that did not happen", zh: "沒發生的事" },
  missing_context: { en: "Missing key context", zh: "缺少關鍵背景" },
  satire_taken_as_real: { en: "Satire taken as real", zh: "把諷刺當真" },
  other: { en: "Other", zh: "其他" }
};

export const PLATFORMS = { x: { en: "X", zh: "X" } };

// A rounded view count at writing time, only for posts from big accounts (writer's views_bucket).
export const VIEW_BUCKETS = {
  "10k": { en: "10K", zh: "1 萬" },
  "100k": { en: "100K", zh: "10 萬" },
  "1m": { en: "1M", zh: "100 萬" },
  "10m": { en: "10M", zh: "1,000 萬" }
};

// X's embedded post loads only after a reader clicks, so a page shows nothing from X by itself.
export const EMBED_CSP = { script: ["https://platform.twitter.com"], frame: ["https://platform.twitter.com", "https://syndication.twitter.com"] };

const hasEmbeds = (items) => items.some((i) => i.embed_post_id);

// The hub shows the newest days; older days stay on their own pages.
export const HUB_DAYS = 7;

export const dayPath = (day) => `/factcheck/${day}/`;

// Taiwan listings (2330, 2330.TW, 6488.TWO) open the Taiwan stocks app, others the US stocks app.
// There is no per-ticker page on the web yet, so the link opens the app (or its store page).
export const appFor = (ticker) => (/^\d{4,6}(\.TWO?)?$/.test(ticker) ? "tw-stocks" : "us-stocks");

function itemHtml(lang, item) {
  const cat = CATEGORIES[item.category];
  const type = CLAIM_TYPES[item.claim_type] || CLAIM_TYPES.other;
  const platform = PLATFORMS[item.platform] || PLATFORMS.x;
  const t = (field) => esc(item[`${field}_${lang === "zh" ? "zh" : "en"}`]);
  const tickers = item.tickers.length
    ? `\n          <p class="fc-tickers">${item.tickers
        .map((tk) => {
          const app = appFor(tk);
          const label = L(lang, app === "tw-stocks" ? "Follow in DappGo Taiwan Stocks" : "Follow in DappGo US Stocks", app === "tw-stocks" ? "用 DappGo 台股 App 追蹤" : "用 DappGo 美股 App 追蹤");
          return `<a class="chip" href="/go/${app}/?c=web-factcheck"><b>${esc(tk)}</b>&nbsp;${esc(label)}</a>`;
        })
        .join(" ")}</p>`
    : "";
  const related = item.related_tickers.length ? `<span>${esc(L(lang, "Related", "相關代號"))}：${item.related_tickers.map(esc).join(", ")}</span>` : "";
  return `        <li class="fc-item" data-cat="${item.category}" id="fc-${item.id}">
          <p class="fc-meta"><span class="fc-cat">${esc(cat[lang])}</span><span>${esc(type[lang])}</span><span>${esc(L(lang, "Source", "來源"))}：${esc(platform[lang])}</span>${related}</p>
          <h3>${t("title")}</h3>
          <p class="fc-claim"><b>${esc(L(lang, "Claim", "說法"))}</b>${t("claim")}</p>
          <p class="fc-fact"><b>${esc(L(lang, "What the sources show", "查證結果"))}</b>${t("fact")}</p>
          <p class="fc-sources">${esc(L(lang, "Sources", "資料來源"))}：${item.sources.map(esc).join(", ")}</p>${postBlock(lang, item)}${tickers}
        </li>`;
}

function postBlock(lang, item) {
  if (!item.embed_post_id) return "";
  const bucket = VIEW_BUCKETS[item.views_bucket];
  const views = bucket
    ? `\n            <p class="fc-views">${esc(L(lang, `Over ${bucket.en} views when this was checked`, `查證時這則貼文已超過 ${bucket.zh}次瀏覽`))}</p>`
    : "";
  return `
          <div class="fc-post" data-post="${item.embed_post_id}">${views}
            <p class="fc-post-actions"><button type="button" class="chip fc-load" hidden>${esc(L(lang, "Show the original post here", "在這裡顯示原貼文"))}</button> <a href="https://x.com/i/status/${item.embed_post_id}" target="_blank" rel="noopener nofollow">${esc(L(lang, "See the original post on X", "在 X 上查看原貼文"))}</a></p>
            <p class="fc-post-note">${esc(L(lang, "The post, its pictures and videos load from X only when you ask; X may then record your visit.", "原貼文和圖片影片要點了才會從 X 載入；載入後 X 可能會記錄你的瀏覽。"))}</p>
            <div class="fc-embed"></div>
          </div>`;
}

function embedScript(lang, items) {
  if (!hasEmbeds(items)) return "";
  return `
      <script>
        (function () {
          var loading = null;
          function widgets() {
            if (window.twttr && window.twttr.widgets) return Promise.resolve(window.twttr);
            if (!loading) loading = new Promise(function (ok, fail) {
              var s = document.createElement("script");
              s.src = "https://platform.twitter.com/widgets.js";
              s.async = true;
              s.onload = function () { window.twttr && window.twttr.widgets ? ok(window.twttr) : fail(); };
              s.onerror = fail;
              document.head.appendChild(s);
            });
            return loading;
          }
          document.querySelectorAll(".fc-post").forEach(function (box) {
            var button = box.querySelector(".fc-load");
            button.hidden = false;
            button.addEventListener("click", function () {
              button.disabled = true;
              widgets().then(function (twttr) {
                return twttr.widgets.createTweet(box.dataset.post, box.querySelector(".fc-embed"), { dnt: true, lang: "${lang === "zh" ? "zh-tw" : "en"}" });
              }).then(function (el) {
                button.hidden = true;
                if (!el) box.querySelector(".fc-embed").textContent = "${lang === "zh" ? "X 上已看不到這則貼文。" : "This post is no longer available on X."}";
              }).catch(function () { button.disabled = false; });
            });
          });
        })();
      </script>`;
}

function filterBar(lang, items) {
  const counts = {};
  for (const item of items) counts[item.category] = (counts[item.category] || 0) + 1;
  const present = Object.keys(CATEGORIES).filter((c) => counts[c]);
  if (present.length < 2) return "";
  const button = (cat, name, n) => `<button type="button" class="chip" data-filter="${cat}" aria-pressed="${cat === "all"}">${esc(name)} <span>${n}</span></button>`;
  return `      <div class="fc-filter" role="group" aria-label="${esc(L(lang, "Filter by topic", "依主題篩選"))}" hidden>
        ${[button("all", L(lang, "All", "全部"), items.length), ...present.map((c) => button(c, CATEGORIES[c][lang], counts[c]))].join("\n        ")}
      </div>
      <script>
        (function () {
          var bar = document.querySelector(".fc-filter");
          if (!bar) return;
          bar.hidden = false;
          function show(cat) {
            if (!bar.querySelector('[data-filter="' + cat + '"]')) cat = "all";
            bar.querySelectorAll("[data-filter]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.filter === cat)); });
            document.querySelectorAll(".fc-item").forEach(function (li) { li.hidden = cat !== "all" && li.dataset.cat !== cat; });
            document.querySelectorAll(".fc-day").forEach(function (day) { day.hidden = !day.querySelector(".fc-item:not([hidden])"); });
          }
          bar.addEventListener("click", function (e) {
            var b = e.target.closest("[data-filter]");
            if (!b) return;
            show(b.dataset.filter);
            history.replaceState(null, "", b.dataset.filter === "all" ? location.pathname : "#" + b.dataset.filter);
          });
          show(location.hash.slice(1) || "all");
        })();
      </script>`;
}

function about(lang) {
  const p = (target) => localPath(lang, target);
  return `      <p class="note">${L(
    lang,
    `Each item comes from a Community Note that DappGo's AI note writer submitted on X after an AI review of its cited sources. A note is not shown on X until raters from different viewpoints find it helpful, so an item here may not appear on X. The summaries are written by AI from the note and name the source sites; they never quote the post or name the account that posted it. For posts from large accounts, a button can load the original post from X, with its pictures and videos, and the item shows its rounded view count when it was checked; posts from smaller accounts, most likely ordinary people, stay text only. See <a href="${p("/ai-disclosure/")}">how we use AI</a> and the <a href="${p("/editorial-policy/")}">editorial policy</a> for corrections.`,
    `每則查證都來自 DappGo 的 AI 註記寫手在 X 上提交的社群註記，提交前都經過 AI 複查引用的來源。註記要由不同立場的評分者都認為有幫助，才會在 X 上顯示，所以這裡的項目不一定出現在 X 上。摘要由 AI 根據註記改寫並列出來源網站，不引用原貼文，也不點名發文帳號。大帳號的貼文可以按按鈕從 X 載入原貼文和圖片影片，並標出查證時的瀏覽量級；一般帳號（多半是一般民眾）的貼文只放文字查證。詳見 <a href="${p("/ai-disclosure/")}">AI 使用說明</a>，更正方式見<a href="${p("/editorial-policy/")}">編輯政策</a>。`
  )}</p>`;
}

function dayBlock(lang, day, heading) {
  return `      <section class="fc-day">
        <h2>${heading}</h2>
        <ul class="fc-list">
${day.items.map((item) => itemHtml(lang, item)).join("\n")}
        </ul>
      </section>`;
}

const crumbsFor = (lang, day) => {
  const p = (target) => localPath(lang, target);
  const home = { name: L(lang, "Home", "首頁"), href: p("/") };
  return day ? [home, { name: L(lang, "Fact checks", "查證"), href: p("/factcheck/") }, { name: day }] : [home, { name: L(lang, "Fact checks", "查證") }];
};

// The series is paused (audit 2026-12-30). Set to "index, follow" and restore the sitemap entries to restart it.
const PAUSED_ROBOTS = "noindex, follow";

/** @param {Array<{date: string, items: object[]}>} days oldest first */
export function renderHub(lang, days) {
  const p = (target) => localPath(lang, target);
  const recent = [...days].reverse().slice(0, HUB_DAYS);
  const items = recent.flatMap((d) => d.items);
  const title = L(lang, "Fact checks: claims on X, checked against sources | DappGo", "查證：X 上流傳的說法與資料來源對照｜DappGo");
  const description = L(
    lang,
    `${items.length} claims from X in the last ${recent.length} days, each with what the sources show, sorted by topic: stocks, economy, politics, world, society, health, tech and entertainment.`,
    `近 ${recent.length} 天 X 上 ${items.length} 則流傳說法與資料來源查證結果，依主題分類：股市、經濟、政治、國際、社會、健康、科技與娛樂。`
  );
  const archive = days.length
    ? `      <h2>${esc(L(lang, "All days", "全部日期"))}</h2>
      <ul class="fc-archive">
${[...days].reverse().map((d) => `        <li><a href="${p(dayPath(d.date))}">${d.date}</a><span>${esc(L(lang, `${d.items.length} item${d.items.length === 1 ? "" : "s"}`, `${d.items.length} 則`))}</span></li>`).join("\n")}
      </ul>`
    : "";
  const body = `      <header class="doc-head">
        <p class="doc-kicker">${esc(L(lang, "Fact checks", "查證"))}</p>
        <h1>${esc(L(lang, "Fact checks", "查證"))}</h1>
        <p class="doc-lede">${esc(L(lang, `Claims that spread on X, set against what the sources show, sorted by topic. This series is paused; the newest is dated ${recent[0].date}.`, `X 上流傳過的說法，對照資料來源查證，依主題分類。本系列已暫停，最新一篇是 ${recent[0].date}。`))}</p>
      </header>
${filterBar(lang, items)}
${recent.map((d) => dayBlock(lang, d, `<a href="${p(dayPath(d.date))}">${d.date}</a>`)).join("\n")}${embedScript(lang, items)}
${about(lang)}
${archive}`;
  return renderPage({ lang, robots: PAUSED_ROBOTS, path: "/factcheck/", title, description, section: null, ogType: "website", crumbs: crumbsFor(lang), body, generator: GENERATOR, extraCss: ["/assets/content/factcheck.css"], cspExtra: hasEmbeds(items) ? EMBED_CSP : null });
}

export function renderDay(lang, day, prev, next) {
  const p = (target) => localPath(lang, target);
  const title = L(lang, `Fact checks for ${day.date}: ${day.items.length} claims from X | DappGo`, `${day.date} 查證：X 上 ${day.items.length} 則說法｜DappGo`);
  const description = L(lang, `What the sources show about ${day.items.length} claims posted on X on ${day.date}: ${day.items.slice(0, 2).map((i) => i.title_en).join("; ")}.`, `${day.date} X 上 ${day.items.length} 則說法的查證結果：${day.items.slice(0, 2).map((i) => i.title_zh).join("；")}。`);
  const older = prev ? `<a href="${p(dayPath(prev.date))}">← ${prev.date}</a>` : "<span></span>";
  const newer = next ? `<a href="${p(dayPath(next.date))}">${next.date} →</a>` : "<span></span>";
  const body = `      <header class="doc-head">
        <p class="doc-kicker">${esc(L(lang, "Fact checks", "查證"))}</p>
        <h1>${esc(L(lang, `Fact checks for ${day.date}`, `${day.date} 查證`))}</h1>
        <p class="doc-lede">${esc(L(lang, `${day.items.length} claims posted on X, set against what the sources show.`, `X 上 ${day.items.length} 則說法，對照資料來源的查證結果。`))}</p>
      </header>
${filterBar(lang, day.items)}
${dayBlock(lang, day, esc(L(lang, "Claims", "說法")))}${embedScript(lang, day.items)}
${about(lang)}
      <nav class="pager" aria-label="${esc(L(lang, "Other days", "其他日期"))}">${older}<a href="${p("/factcheck/")}">${esc(L(lang, "All fact checks", "全部查證"))}</a>${newer}</nav>`;
  return renderPage({ lang, robots: PAUSED_ROBOTS, path: dayPath(day.date), title, description, section: null, ogType: "article", crumbs: crumbsFor(lang, day.date), body, generator: GENERATOR, extraCss: ["/assets/content/factcheck.css"], cspExtra: hasEmbeds(day.items) ? EMBED_CSP : null });
}
