(() => {
  "use strict";

  const STALE_HOURS = 96;
  const I18N = {
    en: {
      pageTitle: "DappGo — Daily US & Taiwan stock and options research",
      pageDescription: "Free daily research reports on US stocks, Taiwan stocks and US options. Read on the web or in DappGo’s iOS and Android apps, with news and market context.",
      skip: "Skip to content", homeLabel: "DappGo home", mainNav: "Main", socialNav: "Social", legalNav: "Legal and support",
      briefLabel: "Today’s brief", briefFoot: "{n}/{n} reports verified · {h} headlines", tapeLabel: "Five-day movers across markets", marketLabel: "Market",
      switchLanguage: "切換至繁體中文", languageName: "中文",
      ogImageAlt: "DappGo market research and automation",
      expImageAlt: "Market claim verifier comparing a finance post with an SEC filing",
      coverage: "Coverage", reportDates: "Report dates", researchNote: "Research and education only; not investment advice.",
      navPulse: "Today", navReports: "Reports", navGuides: "Guides", navLearn: "Learn", footReports: "Daily report archive", footGuides: "Guides and methodology", footLearn: "Learn", footAbout: "About DappGo", footEditorial: "Editorial policy", footContact: "Contact", navProducts: "Products", navNews: "News", navPodcast: "Podcast", footPodcast: "Podcast episodes", navBusiness: "For business",
      kicker: "US stocks · Taiwan stocks · Options", heroA: "Your daily", heroB: "market brief.",
      heroLede: "Three reports every trading day: US stocks, Taiwan stocks and US options. Each one is checked, then published to the apps below. Today’s results are on this page.",
      agoMin: "{n} min ago", agoHour: "{n} h ago", updated: "updated {t}",
      heroApps: "Get the apps", ctaPulse: "See today’s report", ctaBusiness: "Automate your workflow",
      statMarkets: "Markets", statCovered: "Tickers covered today", statHeadlines: "Headlines on the wire", statVerified: "Reports verified",
      pulseTitle: "Today’s run", pulseLede: "Straight from the published reports. Each card opens the product that made it.",
      pulseNote: "Research and education only. Quotes may be delayed. No brokerage connection or trade execution; not personalized investment advice.",
      newsTitle: "On the wire", newsLede: "The latest headlines our engines picked up, one market at a time, linked to their source and to the stock in DappGo News.",
      newsUs: "United States newsroom", newsTw: "Taiwan newsroom", tabUs: "United States", tabTw: "Taiwan",
      wireEmpty: "No new headlines for this market yet.",
      listenTitle: "Listen & Watch", listenLede: "A 7-minute podcast every Monday and Thursday, and short videos on the day’s movers. The same checked numbers as the reports.",
      productsTitle: "Where the research lands", productsLede: "See what each app does, then take it with you.",
      experimentsTitle: "Labs & experiments", experimentsLede: "Small projects we build to test a useful idea in public.",
      expLabel: "Hackathon experiment", expTitle: "Market claim verifier",
      expDesc: "Paste a finance post and check its numbers against SEC filings; every checked number links to the filing that proves it.",
      expF1: "Check claims against SEC filings", expF2: "Link every checked number to proof", expF3: "Open source, with published evaluation reports",
      expCta: "Try the experiment", expSource: "View source",
      engineTitle: "How a report gets made",
      p1: "Collect", p1t: "Prices, filings, news and options chains for every ticker in the universe.",
      p2: "Analyze", p2t: "Regime, breadth, valuation ranges, signals and AI readings grounded in the data.",
      p3: "Check", p3t: "Coverage, freshness and an immutable hash before anything is published.",
      p4: "Deliver", p4t: "The same verified payload feeds the mobile apps, newsroom and this page.",
      bizKicker: "Beyond our own products", bizTitle: "Run your workflow<br />like we run markets.",
      bizLede: "The pipeline behind today’s report — collect, analyze, check, deliver — works for your business too. Tell us the process; we’ll find what to automate.",
      bizCta: "Let’s talk",
      b1: "Data, connected.", b1t: "Bring scattered sources into one structured flow, with source context kept.",
      b2: "AI, with a purpose.", b2t: "Summarize, organize or draft — with review and exceptions built in.",
      b3: "Work that keeps moving.", b3t: "Schedules, publishing and monitoring that don’t depend on someone remembering.",
      footTitle: "Stay curious.<br />Stay connected.", footCta: "Get DappGo updates", optionsReport: "Options daily report", support: "Support", privacy: "Privacy", terms: "Terms",
      live: "Live · {date}", stale: "Stale · {date}", staleTag: "Stale", down: "Pulse offline", loading: "Loading",
      mUs: "United States", mTw: "Taiwan", mOpt: "US options",
      nUs: "US Stocks", nTw: "Taiwan Stocks", nOpt: "Options Explorer",
      published: "Published", breadth: "Breadth", adv: "Adv/Dec", gainers: "5D leaders", losers: "5D laggards",
      today: "Today’s leaders", todayDown: "Today’s laggards", optLesson: "How to read the options report",
      open: "Open {name}", unavailable: "Today’s pulse could not be loaded. The apps below still have the latest report.",
      regime: { neutral: "Neutral", mixed: "Mixed", bullish: "Bullish", bearish: "Bearish", risk_on: "Risk-on", risk_off: "Risk-off" },
      ago: { m: "{n}m ago", h: "{n}h ago", d: "{n}d ago" }, moreOn: "{s} in News →", source: "Source",
      web: "Web", ios: "iOS", android: "Android",
      prodOptions: "Valuation ranges, options chains and scored Sell Put / Sell Call setups in one research view.",
      prodUs: "Daily research cards, company news and AI viewpoints across US equities.",
      prodTw: "Taiwan market coverage with local context and a daily research perspective.",
      prodNews: "Company news by market, kept in a clear timeline and linked to each stock.",
      prodRpg: "Grow your pets, face bosses, and explore five lands. Available on iOS and Android.",
      prodMerge: "A different kind of number game. Drop, combine, find your next move.",
      webApp: "Open web app", webUs: "United States news", webTw: "Taiwan news", aboutNews: "About the app", mOptShort: "Options",
      fOpt1: "Valuation ranges by ticker", fOpt2: "Options chains in one view", fOpt3: "Scored Sell Put / Sell Call setups",
      fUs1: "Daily research cards", fUs2: "Company news by stock", fUs3: "AI viewpoints grounded in the data",
      fTw1: "Taiwan market coverage", fTw2: "Local news and context", fTw3: "A daily research perspective",
      fNews1: "United States and Taiwan newsrooms", fNews2: "A clear timeline for each stock", fNews3: "Linked to the source and each stock",
      fMerge1: "Drop a number", fMerge2: "Combine to climb", fMerge3: "Find your next move",
      liveEq: "{n} tickers · {regime}", liveOpt: "{n} tickers today", liveNews: "{n} new headlines today", liveMerge: "On Google Play",
      sourceLine: "Pulse built {built} UTC from data.dappgo.com"
    },
    zh: {
      pageTitle: "DappGo｜每日美股、台股與美股選擇權研究",
      pageDescription: "DappGo 每日整理美股、台股與美股選擇權研究報告，提供市場概況、個股漲跌、選擇權策略與新聞來源連結。可透過網頁或 iOS、Android App 免費閱讀，內容僅供研究與學習參考，不構成投資建議。",
      skip: "跳至主要內容", homeLabel: "DappGo 首頁", mainNav: "主要導覽", socialNav: "社群", legalNav: "法律與支援",
      briefLabel: "今日重點", briefFoot: "{n}/{n} 份報告已驗證 · {h} 則新聞", tapeLabel: "各市場五日漲跌", marketLabel: "市場",
      switchLanguage: "Switch to English", languageName: "EN",
      ogImageAlt: "DappGo 市場研究與自動化",
      expImageAlt: "Market claim verifier 對照財經貼文與 SEC 申報文件",
      coverage: "分析範圍", reportDates: "報告日期", researchNote: "僅供研究與學習參考，不構成投資建議。",
      navPulse: "今日報告", navReports: "報告檔案", navGuides: "閱讀指南", navLearn: "學習", footReports: "每日報告檔案庫", footGuides: "閱讀指南與方法", footLearn: "學習", footAbout: "關於 DappGo", footEditorial: "編輯政策", footContact: "聯絡我們", navProducts: "產品", navNews: "新聞", navPodcast: "播客", footPodcast: "播客節目", navBusiness: "企業服務",
      kicker: "台股・美股・選擇權", heroA: "每天 5 分鐘，", heroB: "看懂市場。",
      heroLede: "每個交易日三份報告：美股、台股、美股選擇權。資料檢查無誤後才發布到下方的 App，這一頁就是今天的結果。",
      agoMin: "{n} 分鐘前", agoHour: "{n} 小時前", updated: "{t}更新",
      heroApps: "下載 App", ctaPulse: "看今天的報告", ctaBusiness: "讓你的工作自動化",
      statMarkets: "市場", statCovered: "今日分析個股", statHeadlines: "新聞則數", statVerified: "資料驗證通過",
      pulseTitle: "今日報告", pulseLede: "以下內容直接來自今天發布的報告，點卡片就能打開對應的 App。",
      pulseNote: "內容僅供研究與學習參考，報價可能有延遲。本服務不串接券商、不代為下單，也不構成個人投資建議。",
      newsTitle: "最新新聞", newsLede: "系統剛抓到的財經新聞，美股、台股分開看。可以點進原文，也能到 DappGo News 看同一檔股票的所有新聞。",
      newsUs: "美股新聞", newsTw: "台股新聞", tabUs: "美股", tabTw: "台股",
      wireEmpty: "這個市場目前還沒有新的新聞。",
      listenTitle: "收聽與觀看", listenLede: "每週一、四約 7 分鐘的台股播客，加上每天的個股短影音。數字和每日報告同一套核對。",
      productsTitle: "我們的產品", productsLede: "直接用網頁開，或下載 App 隨時看。",
      experimentsTitle: "Labs 與實驗專案", experimentsLede: "用小型專案，把有用的想法公開做出來。",
      expLabel: "Hackathon 實驗專案", expTitle: "Market claim verifier",
      expDesc: "貼上一段財經貼文，對照 SEC 申報資料檢查其中的數字；每個查核過的數字都會連到證明它的申報文件。",
      expF1: "對照 SEC 申報資料查核主張", expF2: "每個查核數字都連到證明它的文件", expF3: "開源，並公開評估報告",
      expCta: "試用這個實驗", expSource: "查看原始碼",
      engineTitle: "報告是怎麼產生的",
      p1: "蒐集資料", p1t: "追蹤範圍內每一檔股票的股價、公告、新聞和選擇權資料。",
      p2: "分析", p2t: "判斷大盤多空、漲跌家數、合理價格區間與各種訊號，再由 AI 根據數據寫出重點。",
      p3: "檢查", p3t: "發布前確認資料齊全、夠新，並加上防竄改的驗證碼。",
      p4: "發布", p4t: "同一份檢查過的資料，同步送到網頁、App、新聞網站和這個頁面。",
      bizKicker: "也能用在你的公司", bizTitle: "你的工作，<br />也能自動跑。",
      bizLede: "今天這份報告背後的流程——蒐集、分析、檢查、發布——也能套用在你的業務上。告訴我們你現在怎麼做，我們幫你找出哪些可以自動化。",
      bizCta: "跟我們聊聊",
      b1: "資料不再東一塊西一塊", b1t: "把散在各處的資料整理成一條清楚的流程，並保留每筆資料的來源。",
      b2: "AI 用在對的地方", b2t: "摘要、整理、起草文件，同時保留人工審核與例外處理。",
      b3: "工作自己會跑", b3t: "排程、發布和監控自動進行，不必靠人記得下一步。",
      footTitle: "保持好奇，<br />掌握市場。", footCta: "訂閱 DappGo 最新消息", optionsReport: "選擇權每日報告", support: "客服支援", privacy: "隱私權政策", terms: "服務條款",
      live: "已更新 · {date}", stale: "資料未更新 · {date}", staleTag: "資料未更新", down: "暫時無法載入", loading: "載入中",
      mUs: "美股", mTw: "台股", mOpt: "美股選擇權",
      nUs: "US Stocks", nTw: "Taiwan Stocks", nOpt: "Options Explorer",
      published: "發布於", breadth: "市場廣度", adv: "漲跌家數比", gainers: "5 日漲最多", losers: "5 日跌最多",
      today: "今日漲最多", todayDown: "今日跌最多", optLesson: "如何閱讀選擇權報告",
      open: "打開 {name}", unavailable: "今天的報告暫時載入不了，下方 App 裡仍有最新內容。",
      regime: { neutral: "中性", mixed: "多空分歧", bullish: "偏多", bearish: "偏空", risk_on: "資金偏積極", risk_off: "避險情緒" },
      ago: { m: "{n} 分鐘前", h: "{n} 小時前", d: "{n} 天前" }, moreOn: "{s} 相關新聞 →", source: "來源",
      web: "網頁", ios: "iOS", android: "Android",
      prodOptions: "一個畫面看合理價格區間、選擇權報價，以及評分過的 Sell Put / Sell Call 策略。",
      prodUs: "每天更新的美股研究卡、公司新聞和 AI 觀點。",
      prodTw: "台股每日研究，搭配在地新聞與市場脈絡。",
      prodNews: "依市場整理的公司新聞，用時間軸呈現，並連到每一檔股票。",
      prodRpg: "培育寵物、挑戰頭目，探索五大區域。現已於 iOS 與 Android 上架。",
      prodMerge: "不一樣的數字遊戲：放下數字、合併升級，想好下一步。",
      webApp: "開啟網頁版", webUs: "美股新聞", webTw: "台股新聞", aboutNews: "App 介紹", mOptShort: "選擇權",
      fOpt1: "每檔股票的合理價格區間", fOpt2: "選擇權報價一頁看完", fOpt3: "評分過的 Sell Put / Sell Call 策略",
      fUs1: "每日研究卡", fUs2: "個股公司新聞", fUs3: "根據數據寫成的 AI 觀點",
      fTw1: "每天追蹤台股", fTw2: "在地新聞與市場脈絡", fTw3: "每天一份研究觀點",
      fNews1: "美股、台股新聞分開看", fNews2: "每檔股票的新聞時間軸", fNews3: "直接連到原文與個股頁",
      fMerge1: "放下數字", fMerge2: "合併、不斷升級", fMerge3: "想好下一步",
      liveEq: "今日 {n} 檔 · {regime}", liveOpt: "今日 {n} 檔", liveNews: "今天 {n} 則新新聞", liveMerge: "已在 Google Play 上架",
      sourceLine: "資料更新於 {built} UTC · 來源 data.dappgo.com"
    }
  };

  // Shared store-link helper (assets/store-links.js): global in the browser, require() under Node.
  const StoreLinks = typeof module === "object" && module.exports ? require("../store-links.js") : globalThis.DappGoStoreLinks;
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? "");
  const pct = (v) => (v == null ? "—" : `${v > 0 ? "+" : ""}${v.toFixed(2)}%`);
  const tone = (v) => (v > 0 ? "up" : v < 0 ? "down" : "");
  const ICONS = { "us-stocks": "us-stocks-icon-128.webp?v=20261028", "taiwan-stocks": "tw-stocks-icon-128.webp?v=20261028", "options-explorer": "options-icon-128.webp?v=20261028" };

  // The Chinese homepage links the Chinese app pages.
  const appUrl = (url, lang) => (lang === "zh" ? url.replace(/^https:\/\/dappgo\.com\/(?=(us-stocks|tw-stocks|options)\/)/, "https://dappgo.com/zh/") : url);

  function createPulseRenderer(pulse, lang, stores, now = Date.now()) {
    const t = () => I18N[lang];
    const isStale = (m) => !m || now - Date.parse(m.generated_at_utc) > STALE_HOURS * 3600e3;
    const fmtTime = (iso) => `${iso.slice(0, 10)} ${iso.slice(11, 16)} UTC`;
    const regimeClass = (r) => (/bull|risk_on/.test(r) ? "pill-bull" : /bear|risk_off/.test(r) ? "pill-bear" : /mixed/.test(r) ? "pill-mixed" : "pill-neutral");
    const storeLinks = (id) => `<span class="stores">${(stores[id] || []).map(({ os, url }) => {
      const generated = StoreLinks.retarget(url, lang === "zh" ? "zh-home" : "home", "card");
      const attribution = StoreLinks.getBrowserAttribution?.();
      const href = StoreLinks.withSource(generated, attribution?.source, attribution?.campaign);
      return `<a class="store" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(t()[os])}</a>`;
    }).join("")}</span>`;
    function moverList(title, rows) {
      return `<div><h3>${esc(title)}</h3><ul>${rows.map((r) => `<li><span>${esc(r.symbol)}</span><span class="${tone(r.return_pct)}">${pct(r.return_pct)}</span>${r.name && r.name !== r.symbol ? `<small>${esc(r.name)}</small>` : ""}</li>`).join("")}</ul></div>`;
    }

    function cardHead(label, name, m, productId) {
      const stale = isStale(m);
      const coverage = m.coverage ? `${m.coverage.covered}/${m.coverage.expected}` : "—";
      return `<div class="card-top"><div><div class="card-market"><img src="/assets/app-icons/${ICONS[productId]}" alt="" width="22" height="22" />${esc(label)}</div><div class="card-name">${esc(name)}</div></div>
        <div class="card-date"><b>${esc(m.report_date)}</b>${esc(t().published)} ${esc(fmtTime(m.generated_at_utc))}${stale ? `<br /><span class="pill pill-stale">${esc(t().staleTag)}</span>` : ""}</div><div class="card-coverage">${esc(t().coverage)} ${esc(coverage)}</div></div>`;
    }

    function equityCard(key, productId, label, name) {
      const m = pulse.markets[key];
      const reg = m.regime || "neutral";
      const breadth = Math.round((m.breadth_score ?? 0) * 100);
      const line = lang === "zh" ? m.one_liner.zh || m.one_liner.en : m.one_liner.en || m.one_liner.zh;
      return `<article class="card spot" data-market="${key}">${cardHead(label, name, m, productId)}
        <div class="regime-row"><span class="pill ${regimeClass(reg)}">${esc(t().regime[reg] || reg)}</span>
          <div class="meter"><div class="meter-label"><span>${esc(t().breadth)}</span><span>${breadth}% · ${esc(t().adv)} ${esc(m.advance_decline_ratio ?? "—")}</span></div><div class="meter-bar"><i style="--w:${Math.min(100, Math.max(0, breadth))}%"></i></div></div></div>
        ${line ? `<p class="one-liner">${esc(line)}</p>` : ""}
        <div class="movers">${moverList(t().gainers, m.gainers.slice(0, 4))}${moverList(t().losers, m.losers.slice(0, 4))}</div>
        <div class="card-actions"><a class="open-link" href="${esc(appUrl(m.web_url, lang))}">${esc(fill(t().open, { name }))} <span aria-hidden="true">↗</span></a>${storeLinks(productId)}</div>
      </article>`;
    }

    function optionsCard() {
      const m = pulse.markets.options;
      const name = t().nOpt;
      // No strategy figures on the homepage (annualised return, win probability): a public lesson instead.
      const lesson = `${lang === "zh" ? "/zh" : ""}/guides/how-to-read-the-options-report/`;
      return `<article class="card spot" data-market="options">${cardHead(t().mOpt, name, m, "options-explorer")}
        <p class="one-liner"><a class="open-link" href="${lesson}">${esc(t().optLesson)} <span aria-hidden="true">→</span></a></p>
        <div class="movers">${moverList(t().today, m.gainers.slice(0, 3))}${moverList(t().todayDown, m.losers.slice(0, 3))}</div>
        <div class="card-actions"><a class="open-link" href="${esc(appUrl(m.web_url, lang))}">${esc(fill(t().open, { name }))} <span aria-hidden="true">↗</span></a>${storeLinks("options-explorer")}</div>
      </article>`;
    }

    function wireItem(n, i) {
      // Owner 2026-12-22: Taiwan headlines keep their original Chinese on the English page (the machine translations read badly).
      const keepOriginal = lang === "en" && n.market === "tw";
      const title = lang === "en" && !keepOriginal ? n.title.en || n.title.original : n.title.original;
      const titleLang = keepOriginal && /\p{Script=Han}/u.test(title) ? ' lang="zh-Hant"' : "";
      const label = /^\d+$/.test(n.symbol) && n.name && n.name !== n.symbol ? `${n.name} ${n.symbol}` : n.symbol;
      const media = n.image
        ? `<a class="wire-media" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer" tabindex="-1" aria-hidden="true"><img src="${esc(n.image.url)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" data-symbol="${esc(n.symbol)}" data-label="${esc(label)}" /></a>`
        : `<div class="wire-media ph" aria-hidden="true"><b>${esc(label)}</b><em>${esc(n.source)}</em></div>`;
      return `<li class="spot${i === 0 && n.image ? " feature" : ""}" style="--i:${i}">${media}<div class="wire-body"><div class="wire-meta"><span class="wire-tag">${esc(n.symbol)}</span><span>${esc(n.name && n.name !== n.symbol ? n.name : "")}</span><span>·</span><time datetime="${esc(n.published_at_utc)}">${esc(fmtTime(n.published_at_utc))}</time></div>
          <a class="wire-title"${titleLang} href="${esc(n.url)}" target="_blank" rel="noopener noreferrer">${esc(title)}</a>
          <div class="wire-foot"><span>${esc(n.source)}</span><a href="${esc(n.news_url)}">${esc(fill(t().moreOn, { s: n.symbol }))}</a></div></div></li>`;
    }

    return {
      board: () => equityCard("us", "us-stocks", t().mUs, t().nUs) + equityCard("tw", "taiwan-stocks", t().mTw, t().nTw) + optionsCard(),
      reportDates: () => `${esc(t().reportDates)}: ${[[t().mUs, pulse.markets.us], [t().mTw, pulse.markets.tw], [t().mOpt, pulse.markets.options]].map(([name, m]) => `${esc(name)} <time datetime="${esc(m.report_date)}">${esc(m.report_date)}</time>`).join(" · ")}`,
      wireItems: (market) => {
        const items = pulse.news.filter((n) => n.market === market).slice(0, 6);
        return items.length ? items.map(wireItem).join("") : `<li class="wire-empty">${esc(t().wireEmpty)}</li>`;
      }
    };
  }

  // Node builders import the exact same copy and markup without running browser effects.
  if (typeof module === "object" && module.exports) {
    module.exports = { I18N, esc, fill, createPulseRenderer };
    return;
  }

  const $ = (s) => document.querySelector(s);
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* optional */ } } };
  // Browser-only motion layer; the content itself renders without it (and in the node test harness).
  const browser = typeof window === "object" && typeof window.IntersectionObserver === "function";
  const calm = browser && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;


  const lang = /^\/zh(?:\/|$)/.test(location.pathname) ? "zh" : "en";
  let market = store.get("dg-wire") === "tw" ? "tw" : "us";
  let pulse = null;
  let failed = false;
  const t = () => I18N[lang];

  function applyStatic() {
    document.documentElement.lang = lang === "zh" ? "zh-Hant" : "en";
    document.querySelectorAll("[data-i18n]").forEach((el) => { const v = t()[el.dataset.i18n]; if (typeof v === "string") el.textContent = v; });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => { el.innerHTML = t()[el.dataset.i18nHtml]; });
    document.querySelectorAll("[data-i18n-alt]").forEach((el) => { el.alt = t()[el.dataset.i18nAlt]; });
    document.querySelectorAll("[data-i18n-aria-label]").forEach((el) => { el.setAttribute("aria-label", t()[el.dataset.i18nAriaLabel]); });
    $("[data-lang-toggle]").textContent = t().languageName;
  }

  const isStale = (m) => !m || Date.now() - Date.parse(m.generated_at_utc) > STALE_HOURS * 3600e3;
  function renderer() {
    const stores = {};
    document.querySelectorAll("[data-product]").forEach((product) => {
      stores[product.dataset.product] = [...product.querySelectorAll("a[data-store]")].map((a) => ({ os: a.dataset.store, url: a.href }));
    });
    return createPulseRenderer(pulse, lang, stores);
  }

  // Preserve pre-rendered values; animate only a value that actually changes.
  function countTo(el, value) {
    if (el.textContent === String(value) || !browser || calm || el.dataset.counted) { el.textContent = value; return; }
    el.dataset.counted = "1";
    const [n, suffix] = String(value).match(/^(\d+)(.*)$/)?.slice(1) || [value, ""];
    const target = Number(n);
    if (!Number.isFinite(target)) { el.textContent = value; return; }
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1200);
      el.textContent = `${Math.round(target * (1 - Math.pow(1 - p, 3)))}${suffix}`;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function renderPulse() {
    const chip = $("[data-live-chip]");
    const label = $("[data-live-label]");
    if (failed) {
      chip.dataset.state = "down"; label.textContent = t().down;
      $("[data-board]").innerHTML = `<article class="card"><p class="card-empty">${esc(t().unavailable)}</p></article>`;
      return;
    }
    if (!pulse) { label.textContent = t().loading; return; }
    const markets = Object.values(pulse.markets);
    const latest = markets.map((m) => m.report_date).sort().pop();
    const anyStale = markets.some(isStale);
    chip.dataset.state = anyStale ? "stale" : "live";
    label.textContent = fill(anyStale ? t().stale : t().live, { date: latest });

    $("[data-board]").innerHTML = renderer().board();
    $("[data-report-dates]").innerHTML = renderer().reportDates();
    countTo($("[data-stat-covered]"), markets.reduce((n, m) => n + (m.coverage?.covered || 0), 0));
    countTo($("[data-stat-news]"), pulse.news.length);
    countTo($("[data-stat-verified]"), `${markets.length}/${markets.length}`);
    $("[data-pulse-source]").textContent = fill(t().sourceLine, { built: pulse.built_at_utc.replace("T", " ").replace("Z", "") });

    const tape = [[t().tabUs, "us", pulse.markets.us], [t().tabTw, "tw", pulse.markets.tw], [t().mOptShort, "options", pulse.markets.options]].flatMap(([tag, market, m]) =>
      [...m.gainers, ...m.losers].map((r) => `<a class="tape-item" data-market="${market}" href="${esc(appUrl(m.web_url, lang))}"><em>${esc(tag)}</em>${esc(r.symbol)} <span class="${tone(r.return_pct)}">${pct(r.return_pct)}</span></a>`));
    $("[data-tape]").innerHTML = tape.join("") + tape.join("").replace(/<a /g, '<a aria-hidden="true" tabindex="-1" ');

    renderBrief();
    renderAppLive();
    renderWire();
  }

  function renderWire() {
    // The pulse fixes each tab's order (United States newest first, Taiwan largest company first);
    // the top story becomes the large feature only when it has a publisher image.
    for (const key of ["us", "tw"]) $(`[data-count="${key}"]`).textContent = pulse.news.filter((n) => n.market === key).length;
    $("[data-wire]").innerHTML = renderer().wireItems(market);
    // Recent stories read as "3 h ago"; the exact UTC time stays in the tooltip and the datetime attribute.
    if (browser) document.querySelectorAll("[data-wire] time[datetime]").forEach((el) => {
      const rel = ago(Date.parse(el.dateTime));
      if (rel) { el.title = el.textContent; el.textContent = rel; }
    });
    document.querySelectorAll("[data-wire-tabs] [role=tab]").forEach((tab) => {
      const on = tab.dataset.market === market;
      tab.setAttribute("aria-selected", String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    $("[data-wire-static-tw]").hidden = true;
    moveInk();
  }

  // A broken publisher image falls back to the same symbol tile used for stories without one.
  function imageFallback(event) {
    const img = event.target;
    if (img.tagName !== "IMG" || !img.closest(".wire-media")) return;
    const box = img.closest(".wire-media");
    box.className = "wire-media ph";
    box.innerHTML = `<b>${esc(img.dataset.label || img.dataset.symbol)}</b>`;
  }

  function moveInk() {
    if (!browser) return;
    const tab = document.querySelector(`[data-wire-tabs] [data-market="${market}"]`);
    const ink = document.querySelector(".wire-tab-ink");
    if (!tab || !ink) return;
    ink.style.width = `${tab.offsetWidth}px`;
    ink.style.transform = `translateX(${tab.offsetLeft}px)`;
  }

  function selectMarket(next, focus) {
    if (next === market) return;
    market = next;
    store.set("dg-wire", market);
    if (pulse) renderWire();
    if (focus) document.querySelector(`[data-wire-tabs] [data-market="${market}"]`)?.focus();
  }

  // "12 min ago" / "5 h ago" for anything under 36 hours old; older items keep their date.
  function ago(ms) {
    const min = Math.round((Date.now() - ms) / 60000);
    if (!Number.isFinite(min) || min < 0 || min >= 36 * 60) return "";
    return min < 60 ? fill(t().agoMin, { n: Math.max(1, min) }) : fill(t().agoHour, { n: Math.round(min / 60) });
  }

  // The hero brief: one line per market from the verified pulse (regime, breadth, top mover or top setup).
  function briefRows() {
    const move = (r) => (r ? `<b>${esc(r.symbol)}</b> <span class="${tone(r.return_pct)}">${pct(r.return_pct)}</span>` : "");
    const rows = [["us", t().mUs], ["tw", t().mTw]].map(([key, name], i) => {
      const m = pulse.markets[key];
      const kind = { bullish: "bull", risk_on: "bull", bearish: "bear", risk_off: "bear", mixed: "mixed" }[m.regime] || "neutral";
      const share = m.breadth_score == null ? null : Math.round(m.breadth_score * 100);
      const breadth = share == null ? "" : `<i class="brief-meter" style="--w:${Math.min(100, Math.max(0, share))}%" aria-hidden="true"></i>${esc(t().breadth)} ${share}%`;
      return `<li style="--i:${i}" data-market="${key}"><a href="${esc(appUrl(m.web_url, lang))}"><span class="brief-market">${esc(name)}<time datetime="${esc(m.report_date)}">${esc(m.report_date)}</time></span>`
        + `<span class="pill pill-${kind}">${esc(t().regime[m.regime] || m.regime || "—")}</span><span class="brief-fact">${breadth}</span><span class="brief-move">${move(m.gainers[0])}</span></a></li>`;
    });
    return rows;
  }

  function renderBrief() {
    const n = Object.keys(pulse.markets).length;
    $("[data-brief]").innerHTML = briefRows().join("");
    const newest = Math.max(...Object.values(pulse.markets).map((m) => Date.parse(m.generated_at_utc)));
    const age = browser ? ago(newest) : "";
    $("[data-brief-foot]").textContent = fill(t().briefFoot, { n, h: pulse.news.length }) + (age ? ` · ${fill(t().updated, { t: age })}` : "");
  }

  // One live line per app card, from the same verified pulse as the board.
  function renderAppLive() {
    const set = (key, text) => { const el = $(`[data-app-live="${key}"] span`); if (el) el.textContent = text; };
    for (const key of ["us", "tw"]) {
      const m = pulse.markets[key];
      set(key, fill(t().liveEq, { n: m.coverage?.covered ?? "—", regime: t().regime[m.regime] || m.regime || "—" }));
    }
    // No strategy pick on the homepage: the options line says how many tickers were covered.
    set("options", fill(t().liveOpt, { n: pulse.markets.options.coverage?.covered ?? "—" }));
    set("news", fill(t().liveNews, { n: pulse.news.length }));
  }

  function render() { applyStatic(); renderPulse(); $('[data-app-live="merge"] span').textContent = t().liveMerge; }

  $("[data-lang-toggle]").addEventListener("click", () => { store.set("dg-lang", lang === "zh" ? "en" : "zh"); });
  render();

  const getJson = (url) => fetch(url, { cache: "no-store" }).then((r) => { if (!r.ok) throw new Error(`${url} ${r.status}`); return r.json(); });
  getJson("/data/pulse.json")
    .then((p) => { if (p.schema_version !== "1.0.0" || !p.markets?.us || !p.markets?.tw || !p.markets?.options) throw new Error("pulse schema"); pulse = p; render(); })
    .catch(() => { failed = true; render(); });

  if (!browser) return;

  // Wire tabs: click, arrow keys, remembered per viewer.
  const tabs = $("[data-wire-tabs]");
  tabs.addEventListener("click", (e) => { const tab = e.target.closest("[role=tab]"); if (tab) selectMarket(tab.dataset.market); });
  tabs.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
    e.preventDefault();
    selectMarket(market === "us" ? "tw" : "us", true);
  });
  document.addEventListener("error", imageFallback, true);
  // Long video: build the player on the first click only; a modified click still opens YouTube.
  document.addEventListener("click", (e) => {
    const link = e.target.closest?.("a[data-play]");
    if (!link || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const frame = document.createElement("iframe");
    frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(link.dataset.play)}?autoplay=1&rel=0`;
    frame.title = link.dataset.title;
    frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
    frame.referrerPolicy = "strict-origin-when-cross-origin";
    frame.allowFullscreen = true;
    link.replaceWith(frame);
    frame.focus();
  });
  window.addEventListener("resize", moveInk);
  document.fonts?.ready.then(moveInk);

  // Cursor-following glow on cards.
  document.addEventListener("pointermove", (e) => {
    const el = e.target.closest?.(".spot");
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  }, { passive: true });

  // Reveal sections and light the pipeline as they scroll in.
  const io = new IntersectionObserver((entries) => {
    for (const entry of entries) if (entry.isIntersecting) { entry.target.classList.add("in"); io.unobserve(entry.target); }
  }, { rootMargin: "0px 0px -10% 0px" });
  document.querySelectorAll("[data-reveal], [data-pipeline]").forEach((el) => io.observe(el));
  document.querySelectorAll("[data-pipeline] li").forEach((li, i) => li.style.setProperty("--i", i));

  // Top bar turns solid past the hero; a thin bar shows reading progress; nav marks the current section.
  const topbar = $(".topbar");
  const hero = $(".hero");
  const progress = $("[data-progress]");
  const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
  let ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    topbar.classList.toggle("solid", y > hero.offsetHeight - 80);
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.setProperty("--progress", max > 0 ? (y / max).toFixed(4) : 0);
    let current = null, best = -1;
    for (const a of navLinks) {
      const top = document.querySelector(a.getAttribute("href"))?.offsetTop ?? Infinity;
      if (top - 120 <= y && top > best) { best = top; current = a; }
    }
    navLinks.forEach((a) => a.setAttribute("aria-current", String(a === current)));
  };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  // Hero field: the logo pulse travels along the stats rule, over a dot grid that brightens near the cursor.
  const canvas = $("[data-hero-canvas]");
  const ctx = canvas.getContext?.("2d");
  if (!ctx) return;
  let w = 0, h = 0, dpr = 1, mouse = { x: -999, y: -999 }, visible = true, frame = 0;
  let dot = "184, 192, 212", trace = "232, 163, 61";
  // The logo polyline (4,32 56,32 74,10 96,52 118,4 136,32 196,32) as offsets from its centre and baseline.
  const BLIP = [[-40, 0], [-22, -22], [0, 20], [22, -28], [40, 0]];
  let baseline = 0;
  const size = () => {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Brand colours come from the stylesheet so the field follows the navy (EN) or white (ZH) hero.
    const style = getComputedStyle(canvas);
    dot = style.getPropertyValue("--field-dot").trim() || dot;
    trace = style.getPropertyValue("--field-trace").trim() || trace;
    const rule = hero.querySelector(".hero-stats");
    baseline = rule ? rule.getBoundingClientRect().top - canvas.getBoundingClientRect().top : h * 0.8;
  };
  const draw = (time) => {
    ctx.clearRect(0, 0, w, h);
    const gap = 32;
    for (let x = gap / 2; x < w; x += gap) {
      for (let y = gap / 2; y < h; y += gap) {
        const d = Math.hypot(x - mouse.x, y - mouse.y);
        const glow = Math.max(0, 1 - d / 180);
        ctx.fillStyle = `rgba(${dot}, ${0.08 + glow * 0.55})`;
        ctx.fillRect(x - 0.75 - glow, y - 0.75 - glow, 1.5 + glow * 2, 1.5 + glow * 2);
      }
    }
    // One pulse crosses the hero every 9 seconds; with reduced motion it rests at two thirds.
    const span = w + 240;
    const cx = calm ? w * 0.66 : ((time * span) / 9000) % span - 120;
    const k = Math.min(1.5, Math.max(1, w / 900));
    ctx.strokeStyle = `rgba(${trace}, 0.9)`;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(0, baseline);
    for (const [dx, dy] of BLIP) ctx.lineTo(cx + dx * k, baseline + dy * k);
    ctx.lineTo(w, baseline);
    ctx.stroke();
    if (!calm && visible) frame = requestAnimationFrame(draw);
  };
  size();
  window.addEventListener("resize", () => { size(); if (calm) draw(0); });
  hero.addEventListener("pointermove", (e) => { const r = canvas.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; if (calm) draw(0); }, { passive: true });
  hero.addEventListener("pointerleave", () => { mouse = { x: -999, y: -999 }; });
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(frame);
    if (visible) frame = requestAnimationFrame(draw);
  }).observe(hero);
  if (calm) draw(0);
})();
