-- One AI open per anonymous daily reader, market and stock (security audit N3).
-- Repeated opens of the same stock by the same reader on the same day collapse to
-- the earliest row so the unique index can be created; other rows are untouched.
DELETE FROM ai_open_events
WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM ai_open_events GROUP BY day, visitor_hash, market, stock
);
CREATE UNIQUE INDEX IF NOT EXISTS ai_open_reader_stock ON ai_open_events(day, visitor_hash, market, stock);
