// Copy for the app landing pages. Names and subtitles follow the new store listings
// (GROWTH_20261109/STORE_PAGE_DESIGN.md). Features describe what the apps already do.
// `page` is the campaign page name (assets/store-links.js): web-<page>-<position>.

export const DISCLAIMER = {
  en: "Research and education only. Quotes may be delayed. No brokerage connection or trade execution; not personalized investment advice.",
  zh: "內容僅供研究與學習參考，報價可能有延遲。本服務不串接券商、不代為下單，也不構成個人投資建議。"
};

export const APPS = {
  "tw-stocks": {
    store: "tw-stocks",
    slug: "tw-stocks",
    market: "tw",
    shots: "/assets/screenshots/tw-stocks/22/store",
    page: "tw",
    icon: "/assets/app-icons/tw-stocks-icon-128.webp?v=20261028",
    iconLarge: "/assets/app-icons/tw-stocks-icon.png",
    appId: "6768116538",
    ogImage: { en: "https://dappgo.com/og-brand-en.png", zh: "https://dappgo.com/og-brand-zh.png" },
    ogImageAlt: { en: "DappGo market research and automation", zh: "DappGo 市場研究與自動化" },
    phone: { src: "/assets/screenshots/tw-stocks/22/screen-{lang}-660.webp", width: 660, height: 1434 },
    en: {
      brand: "Taiwan Stocks",
      descriptor: "Taiwan Stock Market",
      subtitle: "TWSE signals, sectors & flows",
      kicker: "Taiwan stocks · iOS & Android",
      title: "Taiwan Stocks: Taiwan Stock Market Signals & Flows | DappGo",
      description: "Taiwan Stocks: after-close research on 100 Taiwan stocks and 5 ETFs, with signal scores, trend charts, institutional flows and AI summary. Research only.",
      about: "After-close research on 100 Taiwan-listed stocks and 5 ETFs (0050, 006208, 0056, 00878, 00919): daily signal scores, trend charts with moving averages, RSI and MACD, a sector rotation map, institutional flows, announcements and AI summary. Not real-time. Free with ads. Optional Remove Ads and DappGo Pro. For information only, not investment advice.",
      features: [
        ["Signal scores and trend charts", "Daily signal scores for 100 Taiwan-listed stocks and 5 ETFs (0050, 006208, 0056, 00878, 00919), with moving averages, RSI and MACD."],
        ["Sector rotation and institutional flows", "A sector rotation map and institutional flows after the close."],
        ["Announcements and AI summary", "Company announcements and AI summary next to the data. Not real-time."]
      ],
      shots: ["Key levels on the price chart", "Is it in its usual range?", "Compare sectors over 5 days", "Set a price alert"]
    },
    zh: {
      brand: "Taiwan Stocks",
      descriptor: "台股訊號・盤後籌碼",
      subtitle: "三大法人、類股輪動、AI 摘要，每日更新",
      kicker: "台股 · iOS 與 Android",
      title: "Taiwan Stocks：台股訊號・盤後籌碼｜DappGo",
      description: "Taiwan Stocks：100 檔台股與 5 檔 ETF 的盤後研究，含每日訊號分數、走勢圖、類股輪動、三大法人籌碼與 AI summary。非即時報價，僅供研究參考。",
      about: "100 檔台股上市股票與 5 檔 ETF（0050、006208、0056、00878、00919）的盤後研究：每日訊號分數、均線／RSI／MACD 走勢圖、類股輪動、三大法人籌碼、公開公告與 AI summary。非即時報價。免費使用含廣告，可選購去廣告或 DappGo Pro。僅供參考，非投資建議。",
      features: [
        ["訊號分數與走勢圖", "100 檔台股上市股票與 5 檔 ETF 的每日訊號分數，附均線、RSI 與 MACD 走勢圖。"],
        ["類股輪動與三大法人", "盤後查看類股輪動與三大法人籌碼。"],
        ["公開公告與 AI summary", "公開公告與 AI summary 和數據放在一起。非即時報價。"]
      ],
      shots: ["價格圖上看關鍵價位", "估值在平常範圍嗎？", "近 5 天產業比一比", "設定到價提醒"]
    }
  },
  "us-stocks": {
    store: "us-stocks",
    slug: "us-stocks",
    market: "us",
    shots: "/assets/screenshots/us-stocks/22/store",
    page: "us",
    icon: "/assets/app-icons/us-stocks-icon-128.webp?v=20261028",
    iconLarge: "/assets/app-icons/us-stocks-icon.png",
    appId: "6768116546",
    ogImage: { en: "https://dappgo.com/og-brand-en.png", zh: "https://dappgo.com/og-brand-zh.png" },
    ogImageAlt: { en: "DappGo market research and automation", zh: "DappGo 市場研究與自動化" },
    phone: { src: "/assets/screenshots/us-stocks/22/screen-{lang}-660.webp", width: 660, height: 1434 },
    en: {
      phoneAlt: "watchlist screen",
      brand: "US Stocks",
      descriptor: "AI Stock Signals",
      subtitle: "Insider, 13F & sector rotation",
      kicker: "US stocks · iOS & Android",
      title: "US Stocks: AI Stock Signals, Insider & 13F | DappGo",
      description: "US Stocks: daily research on 44 reviewed US stocks and ETFs, with technical readings, charts, sector heat map, holdings, insider filings and AI summary commentary.",
      about: "Daily research on 44 reviewed US stocks and ETFs: technical readings, price charts, an 11-sector heat map, institutional holdings, insider filings, options activity and AI summary commentary. Daily closing data, not real-time. Free with ads. Optional Remove Ads and DappGo Pro. For information only, not investment advice.",
      features: [
        ["Technical readings and charts", "Daily technical readings and price charts for 44 reviewed US stocks and ETFs."],
        ["Sectors, holdings and filings", "An 11-sector heat map, institutional holdings, insider filings and options activity."],
        ["AI summary commentary", "Plain-language commentary next to daily closing data. Not real-time."]
      ],
      shots: ["Key levels on the price chart", "Is it in its usual range?", "Compare sectors over 5 days", "Set a price alert"]
    },
    zh: {
      phoneAlt: "自選畫面",
      brand: "US Stocks",
      descriptor: "美股訊號・AI 分析",
      subtitle: "機構持股、內部人交易、產業輪動，每日更新",
      kicker: "美股 · iOS 與 Android",
      title: "US Stocks：美股訊號・AI 分析｜DappGo",
      description: "US Stocks：44 檔精選美股與 ETF的每日研究，含技術面解讀、股價圖表、類股熱圖、機構持股、內部人申報與 AI summary 解析。非即時報價，僅供研究參考。",
      about: "44 檔精選美股與 ETF的每日研究：技術面解讀、股價圖表、11 大類股熱圖、機構持股、內部人申報、選擇權動向與 AI summary 解析。使用每日收盤資料，非即時報價。免費使用含廣告，可選購移除廣告或 DappGo Pro。僅供參考，非投資建議。",
      features: [
        ["技術面解讀與股價圖表", "44 檔精選美股與 ETF的每日技術面解讀與股價圖表。"],
        ["類股、持股與申報", "11 大類股熱圖、機構持股、內部人申報與選擇權動向。"],
        ["AI summary 解析", "以每日收盤資料為基礎的文字解析，非即時報價。"]
      ],
      shots: ["價格圖上看關鍵價位", "估值在平常範圍嗎？", "近 5 天產業比一比", "設定到價提醒"]
    }
  },
  options: {
    store: "options-explorer",
    slug: "options",
    market: "options",
    shots: "/assets/screenshots/options/22/store",
    page: "options",
    icon: "/assets/app-icons/options-icon-128.webp?v=20261028",
    iconLarge: "/assets/app-icons/options-icon.png",
    appId: "6768116720",
    ogImage: { en: "https://dappgo.com/og-options.png", zh: "https://dappgo.com/og-options.png" },
    ogImageAlt: { en: "Options Explorer by DappGo", zh: "DappGo Options Explorer" },
    phone: { src: "/assets/screenshots/options/22/screen-{lang}-660.webp", width: 660, height: 1434 },
    en: {
      phoneAlt: "watchlist screen",
      brand: "Options Explorer",
      descriptor: "Option Chain",
      subtitle: "Put selling, open interest, IV",
      kicker: "US options · iOS & Android",
      title: "Options Explorer: Option Chain, Open Interest & IV | DappGo",
      description: "Options Explorer: compare options on 36 US stocks and ETFs, with open interest, premium, Delta, Theta, implied volatility and model-ranked research.",
      about: "Compare options on 36 supported US stocks and ETFs: quotes with update times, open interest, premium, Delta, Theta, implied volatility, model-ranked research and AI-assisted notes. Read-only, no broker connection. Free with ads. Optional Remove Ads and DappGo Pro. Options carry substantial risk. Not investment advice.",
      features: [
        ["Strikes and expiries side by side", "Quotes with update times, open interest and premium for 36 supported US stocks and ETFs."],
        ["Greeks and implied volatility", "Delta, Theta and implied volatility next to each contract."],
        ["Model-ranked research", "Model-ranked research with AI-assisted notes. Read-only, no broker connection. Options carry substantial risk."]
      ],
      shots: ["Key levels on the price chart", "Is it in its usual range?", "Puts, calls and expected moves", "Set a price alert"]
    },
    zh: {
      phoneAlt: "自選畫面",
      brand: "Options Explorer",
      descriptor: "美股選擇權",
      subtitle: "賣方研究、未平倉量、隱含波動率，每日更新",
      kicker: "美股選擇權 · iOS 與 Android",
      title: "Options Explorer：美股選擇權研究｜DappGo",
      description: "Options Explorer：比較 36 檔美股與 ETF 的選擇權，含未平倉量、權利金、Delta、Theta、隱含波動率、模型排名研究。唯讀研究，不連接券商。",
      about: "比較 36 檔美股與 ETF 的選擇權：報價與更新時間、未平倉量、權利金、Delta、Theta、隱含波動率、模型排名與 AI 輔助解讀。唯讀研究，不連接券商。免費使用含廣告，可選購移除廣告或 DappGo Pro。選擇權風險高，非投資建議。",
      features: [
        ["履約價與到期日並排比較", "36 檔美股與 ETF 的報價與更新時間、未平倉量與權利金。"],
        ["希臘值與隱含波動率", "每個合約附 Delta、Theta 與隱含波動率。"],
        ["模型排名研究", "模型排名與 AI 輔助解讀。唯讀研究，不連接券商。選擇權風險高。"]
      ],
      shots: ["價格圖上看關鍵價位", "估值在平常範圍嗎？", "Put、Call 和預期波動", "設定到價提醒"]
    }
  },
  "news-app": {
    store: "news",
    slug: "news-app",
    page: "news",
    category: "NewsApplication",
    shots: "/assets/screenshots/news/20/store",
    icon: "/assets/app-icons/news-icon-128.webp",
    iconLarge: "/assets/app-icons/news-icon.png",
    appId: "6824590051",
    ogImage: { en: "https://dappgo.com/og-brand-en.png", zh: "https://dappgo.com/og-brand-zh.png" },
    ogImageAlt: { en: "DappGo market research and automation", zh: "DappGo 市場研究與自動化" },
    phone: { src: "/assets/screenshots/news/20/screen-{lang}-660.webp", width: 660, height: 1434 },
    en: {
      brand: "News Markets",
      descriptor: "Stock news, one card at a time",
      subtitle: "US and Taiwan stock news in short cards",
      kicker: "News · iOS & Android",
      title: "News Markets: US and Taiwan stock news in short cards | DappGo",
      description: "News Markets shows US and Taiwan stock news as short cards with a trend chart and the name of the source.",
      about: "Short AI summaries of US and Taiwan stock news, each with a trend chart and the name of the source. Information only.",
      features: [
        ["One card, one stock", "A short summary, the source and a trend chart. Swipe right to like, left to pass."],
        ["US and Taiwan", "Switch between US and Taiwan stock news."],
        ["Your week", "The stories you liked, together in one place."]
      ],
      shots: ["One card, one stock", "US and Taiwan stocks", "Flip for the trend", "Your week, sorted"],
      featuresLede: "Cards, two markets and your week.",
      moreLede: "Our research apps, one per market.",
      ctaLede: "Free on iOS and Android, with ads."
    },
    zh: {
      brand: "News Markets 新聞卡",
      descriptor: "一次看一檔股票",
      subtitle: "美股、台股新聞，短卡片看重點",
      kicker: "新聞 · iOS 與 Android",
      title: "News Markets 新聞卡：美股、台股新聞短卡片｜DappGo",
      description: "News Markets 新聞卡用短卡片呈現美股與台股新聞，附走勢圖與來源名稱。",
      about: "美股、台股新聞的 AI 短摘要，每張附走勢圖和來源名稱。僅供資訊參考。",
      features: [
        ["一張卡，一檔股票", "短摘要、來源和走勢圖在同一張卡上。右滑喜歡，左滑跳過。"],
        ["美股與台股", "美股、台股新聞隨時切換。"],
        ["我的一週", "按過喜歡的新聞收在一起。"]
      ],
      shots: ["一張卡，一檔股票", "美股與台股新聞", "翻面看走勢", "整理好的一週"],
      featuresLede: "卡片、兩個市場，和你的一週。",
      moreLede: "研究類 App，一個市場一個。",
      ctaLede: "iOS 與 Android 免費下載，含廣告。"
    }
  }
};

export const UI = {
  en: {
    htmlLang: "en",
    ogLocale: "en_US",
    ogLocaleAlt: "zh_TW",
    langName: "中文",
    langLabel: "切換至繁體中文",
    home: "Home",
    navApps: "Apps",
    skip: "Skip to content",
    homeLabel: "DappGo home",
    heroDownload: "Download",
    shotsTitle: "On the screen",
    shotsLede: "Screens from the current App Store listing.",
    aboutTitle: "About the app",
    reportTitle: "Latest daily report",
    reportRead: "Read the full report",
    reportAll: "All reports",
    featuresTitle: "What you get",
    featuresLede: "Three things the app does every trading day.",
    updatedTitle: "Updated daily",
    updatedBody: "Reports are rebuilt after each market close and published to the app and the report archive. Report dates and data sources are shown in the app.",
    moreTitle: "More from DappGo",
    moreLede: "The same daily research, one app per market.",
    ctaTitle: "Get {brand}",
    ctaLede: "Free on iOS and Android, with ads. Prefer a browser? Every daily report is also in the archive on this site.",
    appStoreAlt: "Download on the App Store",
    playAlt: "Get it on Google Play",
    legalNav: "Legal and support",
    support: "Support",
    privacy: "Privacy",
    terms: "Terms",
    phoneAlt: "dashboard screen",
    disclaimerLabel: "Disclaimer"
  },
  zh: {
    htmlLang: "zh-Hant",
    ogLocale: "zh_TW",
    ogLocaleAlt: "en_US",
    langName: "EN",
    langLabel: "Switch to English",
    home: "首頁",
    navApps: "App",
    skip: "跳至主要內容",
    homeLabel: "DappGo 首頁",
    heroDownload: "下載",
    shotsTitle: "畫面",
    shotsLede: "目前 App Store 上架畫面。",
    aboutTitle: "關於這個 App",
    reportTitle: "最新每日報告",
    reportRead: "閱讀完整報告",
    reportAll: "全部報告",
    featuresTitle: "你會得到",
    featuresLede: "每個交易日，App 都會幫你整理這三件事。",
    updatedTitle: "每日更新",
    updatedBody: "每個市場收盤後重新產出報告，同步發布到 App 與本站的報告檔案庫。報告日期與資料來源會顯示在 App 內。",
    moreTitle: "DappGo 的其他 App",
    moreLede: "同樣的每日研究，每個市場一個 App。",
    ctaTitle: "下載 {brand}",
    ctaLede: "iOS 與 Android 免費下載，含廣告。想先用瀏覽器看？每日報告也收錄在本站檔案庫。",
    appStoreAlt: "Download on the App Store",
    playAlt: "Get it on Google Play",
    legalNav: "法律與支援",
    support: "支援",
    privacy: "隱私權政策",
    terms: "服務條款",
    phoneAlt: "儀表板畫面",
    disclaimerLabel: "免責聲明"
  }
};
