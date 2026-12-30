// Frequently asked questions: one company-wide list and one per stock app, in English and Traditional Chinese.
// Answers are plain text so the same strings fill the pages, the FAQPage structured data and llms-full.txt.
// Every claim restates the live store listings (checked 2026-12-03) or the published policies;
// update it when a price, coverage or schedule changes. Say what is offered, not how it is made.

const PRO_EN = "DappGo Pro is an optional auto-renewing subscription that unlocks the full valuation pages and removes ads: US$4.99 per month or US$29.99 per year, with a 1-week free trial for eligible new subscribers. Prices vary by country and are shown in the app before you buy.";
const PRO_ZH = "DappGo Pro 是可選的自動續訂訂閱，解鎖完整估值頁面並移除廣告：每月 US$4.99 或每年 US$29.99，符合資格的新訂閱者有 1 週免費試用。各國價格不同，購買前會在 App 內顯示。";
const ADS_EN = `The apps are free with ads. A one-time Remove Ads purchase removes ads permanently in the app you buy it in. ${PRO_EN}`;
const ADS_ZH = `App 免費使用，含廣告。一次性的「移除廣告」購買，可在購買的那個 App 內永久移除廣告。${PRO_ZH}`;
const ADVICE_EN = "No. It is research and educational material. DappGo is not a broker or an investment adviser, the apps do not place trades, and nothing is tailored to your circumstances.";
const ADVICE_ZH = "不是。內容是研究與教育資料。DappGo 不是券商或投資顧問，App 不代為下單，內容也不是針對你的狀況量身訂做。";

export const COMPANY_FAQ = {
  en: [
    ["What is DappGo?", "DappGo builds AI automation that turns data into published research, audio and video without manual work in day-to-day production; a person reviews and approves software releases. The stock apps, the news app and the podcasts are products of it, and DappGo also makes mobile games."],
    ["How often is it updated?", "The reports are rebuilt on trading days, and each one shows the session it describes and the time it was generated. Podcast episodes are published on Mondays and Thursdays."],
    ["Is the data real-time?", "No. The research uses end-of-day or delayed market data. Do not use it as a live quote service."],
    ["Is this investment advice?", ADVICE_EN],
    ["How do I remove ads?", ADS_EN],
    ["Which markets are covered?", "US stocks, Taiwan stocks and US options. Each app page states how many names its report covers."],
    ["Where does the data come from?", "Market data providers and exchange data, public company filings and announcements, and publishers' news headlines."],
    ["Does DappGo use AI?", "Yes. Some text, audio and video are produced with AI. AI-written content can be wrong, and none of it is personal advice."]
  ],
  zh: [
    ["DappGo 是什麼？", "DappGo 打造 AI 自動化流程，把資料變成發布出去的研究、聲音與影片，日常製作不需要人工操作；軟體版本發布由人審查與核准。股票 App、新聞 App 與 Podcast 都是它的產品，DappGo 也開發手機遊戲。"],
    ["多久更新一次？", "報告在交易日重新產生，每份都標示所描述的交易日與產生時間。Podcast 每週一、四更新。"],
    ["資料是即時的嗎？", "不是。研究使用收盤或延遲的市場資料，請勿當作即時報價服務。"],
    ["這是投資建議嗎？", ADVICE_ZH],
    ["怎麼移除廣告？", ADS_ZH],
    ["涵蓋哪些市場？", "美股、台股與美股選擇權。各 App 頁面列出該報告涵蓋的檔數。"],
    ["資料從哪裡來？", "市場資料供應來源與交易所資料、公開的公司申報文件與公告，以及媒體的新聞標題。"],
    ["DappGo 有使用 AI 嗎？", "有。部分文字、聲音與影片由 AI 產生。AI 產生的內容可能有錯，且都不是個人化建議。"]
  ]
};

export const APP_FAQ = {
  "us-stocks": {
    en: [
      ["Which stocks does US Stocks cover?", "44 reviewed US stocks and ETFs, plus a sector overview."],
      ["How often is it updated?", "Each US trading day, from end-of-day public data. The report shows its date and generation time."],
      ["Are prices real-time?", "No. Prices and signals use end-of-day public data."],
      ["Where does the data come from?", "Public market data, public company filings including insider and institutional ownership, and publishers' news headlines."],
      ["Is it investment advice?", ADVICE_EN],
      ["How do I remove ads?", ADS_EN]
    ],
    zh: [
      ["US Stocks 涵蓋哪些股票？", "44 檔精選美股與 ETF，以及產業總覽。"],
      ["多久更新一次？", "每個美股交易日，使用收盤公開資料。報告標示日期與產生時間。"],
      ["股價是即時的嗎？", "不是。股價與訊號使用收盤公開資料。"],
      ["資料從哪裡來？", "公開市場資料、公開的公司申報文件（含內部人與機構持股），以及媒體的新聞標題。"],
      ["這是投資建議嗎？", ADVICE_ZH],
      ["怎麼移除廣告？", ADS_ZH]
    ]
  },
  "tw-stocks": {
    en: [
      ["Which stocks does TW Stocks cover?", "100 stocks listed on the Taiwan Stock Exchange and 5 ETFs (0050, 006208, 0056, 00878, 00919). Coverage may change."],
      ["How often is it updated?", "After the Taiwan market close each trading day. The report shows its date and generation time."],
      ["Are prices real-time?", "No. It is not a live quote service."],
      ["Where does the data come from?", "Market and exchange data for TWSE-listed companies, institutional flows, public company announcements and publishers' news headlines."],
      ["Is it investment advice?", ADVICE_EN],
      ["How do I remove ads?", ADS_EN]
    ],
    zh: [
      ["TW Stocks 涵蓋哪些股票？", "100 檔台灣上市股票與 5 檔 ETF（0050、006208、0056、00878、00919），涵蓋範圍可能調整。"],
      ["多久更新一次？", "每個交易日台股收盤後。報告標示日期與產生時間。"],
      ["股價是即時的嗎？", "不是，本服務不提供即時報價。"],
      ["資料從哪裡來？", "台灣上市公司的行情與交易所資料、法人籌碼、公開公告，以及媒體的新聞標題。"],
      ["這是投資建議嗎？", ADVICE_ZH],
      ["怎麼移除廣告？", ADS_ZH]
    ]
  },
  options: {
    en: [
      ["Which symbols does Options Explorer cover?", "36 supported US-listed stocks and ETFs. A coverage notice appears when a symbol or field is unavailable."],
      ["How often is it updated?", "On US trading days. Each quote shows its update time."],
      ["Are quotes real-time?", "No. Market data may be delayed, and availability varies by symbol and trading day."],
      ["Where does the data come from?", "Market data providers, public company filings and publishers' news headlines."],
      ["Is it investment advice?", `${ADVICE_EN} Options involve substantial risk. Rankings, probabilities and annualized rates are model estimates, not forecasts.`],
      ["How do I remove ads?", ADS_EN]
    ],
    zh: [
      ["Options Explorer 涵蓋哪些標的？", "36 檔支援的美國掛牌股票與 ETF。某檔標的或欄位無法取得時會顯示涵蓋提示。"],
      ["多久更新一次？", "美股交易日更新，每筆報價顯示更新時間。"],
      ["報價是即時的嗎？", "不是。市場資料可能延遲，各標的與交易日的可用性不同。"],
      ["資料從哪裡來？", "市場資料供應來源、公開的公司申報文件，以及媒體的新聞標題。"],
      ["這是投資建議嗎？", `${ADVICE_ZH}選擇權風險高；排名、機率與年化報酬是模型估計，不是預測。`],
      ["怎麼移除廣告？", ADS_ZH]
    ]
  },
  "news-app": {
    en: [
      ["Where do the stories come from?", "Each card names its source. The summaries are written with AI."],
      ["Is it free?", "Yes, with ads. A one-time purchase removes them."],
      ["Will it send me notifications?", "Alerts are off by default. You decide."]
    ],
    zh: [
      ["新聞從哪裡來？", "每張卡都標來源。摘要由 AI 整理。"],
      ["要付費嗎？", "免費使用，含廣告；一次性購買即可移除廣告。"],
      ["會一直跳通知嗎？", "通知預設關閉，要不要開由你決定。"]
    ]
  }
};

export const faqJsonLd = (items, url, lang) => ({
  "@context": "https://schema.org", "@type": "FAQPage", url, inLanguage: lang === "zh" ? "zh-Hant" : "en",
  mainEntity: items.map(([name, text]) => ({ "@type": "Question", name, acceptedAnswer: { "@type": "Answer", text } }))
});
