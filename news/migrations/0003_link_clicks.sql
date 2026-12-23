-- Clicks on dappgo.com/go/<app>: a count per code, app, platform, country and day. No IP address, no identifier.
CREATE TABLE IF NOT EXISTS link_clicks (
  day TEXT NOT NULL,
  code TEXT NOT NULL,
  app TEXT NOT NULL,
  platform TEXT NOT NULL,
  country TEXT NOT NULL,
  via TEXT NOT NULL DEFAULT '',
  clicks INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, code, app, platform, country, via)
);
