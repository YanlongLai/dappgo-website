-- Clicks on dappgo.com/go/<app>, kept only as totals: clicks with the same values add up in one row.
-- No IP address, no identifier, no cookie, no full address of the referring page.
CREATE TABLE IF NOT EXISTS link_clicks (
  day TEXT NOT NULL,       -- UTC date
  hour INTEGER NOT NULL,   -- UTC hour, 0-23
  code TEXT NOT NULL,      -- link and button position, e.g. web.tw-hero
  app TEXT NOT NULL,
  device TEXT NOT NULL,    -- iphone, ipad, android, desktop
  country TEXT NOT NULL,
  lang TEXT NOT NULL,      -- zh-Hant, zh-Hans, en, ja, ko, other; "withheld" with Do Not Track / GPC
  ref TEXT NOT NULL,       -- a short list of sites, "other" or "direct"; "withheld" with Do Not Track / GPC
  choice TEXT NOT NULL,    -- auto, page, appstore, play, qr
  clicks INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, hour, code, app, device, country, lang, ref, choice)
) WITHOUT ROWID;
