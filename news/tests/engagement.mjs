import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { randomUUID, webcrypto } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { reportSQL } from '../../scripts/news-ai-report.mjs';

const source = fs.readFileSync(new URL('../functions/api/engagement.js', import.meta.url), 'utf8');
const { onRequestPost, onRequestOptions, validEvent, clientKey, allowRequest, RATE_LIMIT, RATE_WINDOW_MS, CLEANUP_BATCH } = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const event = (overrides = {}) => ({ v: 1, event: 'ai_open', event_id: randomUUID(), visitor_id: randomUUID(), market: 'us', stock: 'AAPL', platform: 'web', language: 'en', ...overrides });
const migration = name => fs.readFileSync(new URL(`../migrations/${name}`, import.meta.url), 'utf8');
function database({ migrations = ['0001_ai_engagement.sql', '0002_ai_open_dedupe.sql'] } = {}) {
  const sql = new DatabaseSync(':memory:');
  for (const name of migrations) sql.exec(migration(name));
  return { sql, binding: {
    prepare(query) { return { bind(...values) { return { query, values }; } }; },
    async batch(statements) {
      sql.exec('BEGIN');
      // D1 binds numbered ?NNN parameters; older node:sqlite (22.14 in CI) cannot, so expand them to plain ?.
      const run = ({ query, values }) => {
        const bound = [];
        const plain = query.replace(/\?(\d+)/g, (_, n) => { bound.push(values[n - 1]); return '?'; });
        return sql.prepare(plain).run(...(bound.length ? bound : values));
      };
      try { const results = statements.map(run); sql.exec('COMMIT'); return results; }
      catch (error) { sql.exec('ROLLBACK'); throw error; }
    },
  } };
}
let ipSeq = 0;
const freshIp = () => `198.51.${(++ipSeq >> 8) & 255}.${ipSeq & 255}`;
function post(body, binding, { origin = 'https://news.dappgo.com', host = 'news.dappgo.com', headers = {}, ip = freshIp(), waitUntil } = {}) {
  return onRequestPost({ request: new Request(`https://${host}/api/engagement`, { method: 'POST', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...(origin ? { origin } : {}), ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env: { NEWS_ENGAGEMENT: binding }, waitUntil });
}
const count = sql => sql.prepare('SELECT COUNT(*) AS count FROM ai_open_events').get().count;

test('web, iOS and Android writes share a bounded schema; one open per daily reader, market and stock', async () => {
  for (const migrations of [['0001_ai_engagement.sql'], ['0001_ai_engagement.sql', '0002_ai_open_dedupe.sql']]) {
    const { sql, binding } = database({ migrations });
    const first = event();
    assert.equal((await post(first, binding)).status, 204);
    assert.equal((await post(first, binding)).status, 204);
    // Same reader, same stock, new event ID: counted once (flood with fresh event IDs cannot inflate opens).
    for (let i = 0; i < 5; i++) assert.equal((await post(event({ visitor_id: first.visitor_id }), binding)).status, 204);
    assert.equal((await post(event({ visitor_id: first.visitor_id, stock: 'MSFT' }), binding)).status, 204);
    assert.equal((await post(event({ visitor_id: first.visitor_id, market: 'tw', stock: 'all', language: 'zh' }), binding)).status, 204);
    assert.equal((await post(event({ visitor_id: first.visitor_id, market: 'us', stock: 'all' }), binding)).status, 204);
    for (const platform of ['ios', 'android']) assert.equal((await post(event({ platform, market: 'tw', stock: '2330', language: 'zh' }), binding, { origin: null })).status, 204);
    const rows = sql.prepare('SELECT * FROM ai_open_events').all();
    assert.equal(rows.length, 6, migrations.join('+'));
    assert.equal(rows.filter(row => row.stock === 'AAPL').length, 1);
    assert.equal(rows.find(row => row.stock === 'AAPL').event_id, first.event_id);
    assert.notEqual(rows[0].visitor_hash, first.visitor_id);
    assert.equal(sql.prepare('SELECT COUNT(DISTINCT visitor_hash) AS readers FROM ai_open_events').get().readers, 3);
    const daily = sql.prepare(reportSQL(7).split(';')[0]).all();
    assert.equal(daily.find(row => row.stock === 'AAPL').anonymous_readers, 1);
    assert.equal(daily.find(row => row.stock === 'AAPL').opens, 1);
    sql.close();
  }
});

test('migration 0002 collapses existing repeat opens and enforces the natural key', () => {
  const { sql } = database({ migrations: ['0001_ai_engagement.sql'] });
  const insert = sql.prepare("INSERT INTO ai_open_events VALUES (?, ?, ?, 'us', ?, 'web', 'en', ?)");
  insert.run('a', '2026-12-01', 1, 'AAPL', 'r1'); insert.run('b', '2026-12-01', 2, 'AAPL', 'r1');
  insert.run('c', '2026-12-01', 3, 'MSFT', 'r1'); insert.run('d', '2026-12-02', 4, 'AAPL', 'r1'); insert.run('e', '2026-12-01', 5, 'AAPL', 'r2');
  sql.exec(migration('0002_ai_open_dedupe.sql'));
  assert.deepEqual(sql.prepare('SELECT event_id FROM ai_open_events ORDER BY event_id').all().map(row => row.event_id), ['a', 'c', 'd', 'e']);
  assert.throws(() => insert.run('f', '2026-12-01', 6, 'AAPL', 'r1'), /UNIQUE/);
  sql.exec(migration('0002_ai_open_dedupe.sql'));
  assert.equal(count(sql), 4);
  sql.close();
});

test('per-IP throttle returns 429 before any D1 work; IPv6 shares a /64 budget', async () => {
  let prepared = 0;
  const { sql, binding } = database();
  const spy = { prepare(query) { prepared++; return binding.prepare(query); }, batch: statements => binding.batch(statements) };
  const ip = '203.0.113.77';
  for (let i = 0; i < RATE_LIMIT; i++) assert.equal((await post(event(), spy, { ip })).status, 204);
  const before = prepared;
  const limited = await post(event(), spy, { ip });
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get('retry-after'), '60');
  assert.equal((await post('{invalid', spy, { ip })).status, 429);
  assert.equal(prepared, before);
  assert.equal(count(sql), RATE_LIMIT);
  // Other clients are unaffected.
  assert.equal((await post(event(), spy, { ip: '203.0.113.78' })).status, 204);
  // Rotating the interface ID inside one /64 does not reset the budget.
  for (let i = 0; i < RATE_LIMIT; i++) assert.equal((await post(event(), spy, { ip: `2001:db8:1:2::${(i + 1).toString(16)}` })).status, 204);
  assert.equal((await post(event(), spy, { ip: '2001:db8:1:2:ffff:ffff:ffff:ffff' })).status, 429);
  assert.equal((await post(event(), spy, { ip: '2001:db8:1:3::1' })).status, 204);
  sql.close();
});

test('throttle helpers: key normalisation, window reset and bounded memory', () => {
  assert.equal(clientKey('192.0.2.1'), '4:192.0.2.1');
  assert.equal(clientKey('::ffff:192.0.2.1'), '4:192.0.2.1');
  assert.equal(clientKey('2001:DB8:0001:0002:aaaa::1'), '6:2001:db8:1:2::/64');
  assert.equal(clientKey('2001:db8:1:2::'), '6:2001:db8:1:2::/64');
  assert.equal(clientKey('2001:db8::1'), '6:2001:db8:0:0::/64');
  assert.equal(clientKey('::1'), '6:0:0:0:0::/64');
  for (const bad of [null, '', 'not-an-ip', '1::2::3', '2001:db8', '<script>']) assert.equal(clientKey(bad), 'unknown');
  const store = new Map();
  const options = { limit: 2, windowMs: 1000, maxKeys: 3 };
  assert.equal(allowRequest('a', 0, store, options), true);
  assert.equal(allowRequest('a', 10, store, options), true);
  assert.equal(allowRequest('a', 20, store, options), false);
  assert.equal(allowRequest('a', 1000, store, options), true);
  for (const key of ['b', 'c', 'd', 'e']) allowRequest(key, 1001, store, options);
  assert.equal(store.size, 3);
  assert.equal(store.has('a'), false);
  assert.equal(RATE_WINDOW_MS, 60_000);
});

test('unknown fields, bad identifiers, symbol injection and unsupported platforms never write', async () => {
  const { sql, binding } = database();
  for (const changes of [{ search: 'private search' }, { stock: "AAPL'; DROP TABLE ai_open_events" }, { stock: 'aapl' }, { stock: 'A'.repeat(17) }, { platform: 'other' }, { market: 'uk' }, { language: 'fr' }, { event: 'impression' }, { v: 2 }, { event_id: [randomUUID()] }, { visitor_id: 'device-identifier' }]) {
    assert.equal(validEvent(event(changes)), false);
    assert.equal((await post(event(changes), binding)).status, 400);
  }
  assert.equal((await post('{invalid', binding)).status, 400);
  assert.equal((await post(event(), binding, { origin: null })).status, 400);
  assert.equal(sql.prepare('SELECT COUNT(*) AS count FROM ai_open_events').get().count, 0);
  sql.close();
});

test('origin, privacy headers, previews, payload limits and unavailable storage isolate analytics failures', async () => {
  const { sql, binding } = database();
  assert.equal((await post(event(), binding, { origin: 'https://other.example' })).status, 403);
  assert.equal((await post(event(), binding, { headers: { dnt: '1' } })).status, 204);
  assert.equal((await post(event(), binding, { headers: { 'sec-gpc': '1' } })).status, 204);
  assert.equal((await post(event(), binding, { host: '1234abcd.dappgo-news.pages.dev', origin: 'https://1234abcd.dappgo-news.pages.dev' })).status, 204);
  assert.equal((await post('x'.repeat(1025), binding)).status, 413);
  assert.equal((await post(event(), binding, { headers: { 'content-length': '1025' } })).status, 413);
  assert.equal((await post(event(), binding, { headers: { 'content-type': 'text/plain' } })).status, 415);
  assert.equal((await post(event(), undefined)).status, 503);
  assert.equal((await post(event(), { prepare() { throw Error('storage unavailable'); } })).status, 503);
  assert.equal((await post(event(), binding, { headers: { 'content-length': 'abc' } })).status, 413);
  assert.equal(sql.prepare('SELECT COUNT(*) AS count FROM ai_open_events').get().count, 0);
  assert.equal(onRequestOptions({ request: new Request('https://news.dappgo.com/api/engagement', { method: 'OPTIONS', headers: { origin: 'https://news.dappgo.com' } }) }).headers.get('access-control-allow-origin'), 'https://news.dappgo.com');
  sql.close();
});

test('expired events are removed occasionally, off the response path, in bounded batches; report ranges reject SQL injection', async () => {
  const { sql, binding } = database();
  const insert = sql.prepare("INSERT INTO ai_open_events VALUES (?, '2000-01-01', 0, 'us', 'AAPL', 'web', 'en', ?)");
  for (let i = 0; i < CLEANUP_BATCH + 50; i++) insert.run(randomUUID(), `old-${i}`);
  const random = Math.random;
  try {
    Math.random = () => 0.5;
    let batches = 0;
    const counting = { prepare: query => binding.prepare(query), batch: statements => { batches++; return binding.batch(statements); } };
    await post(event(), counting);
    assert.equal(batches, 1, 'a normal write runs only the insert');
    assert.equal(count(sql), CLEANUP_BATCH + 51);
    Math.random = () => 0;
    const deferred = [];
    assert.equal((await post(event(), binding, { waitUntil: promise => deferred.push(promise) })).status, 204);
    assert.equal(deferred.length, 1);
    await Promise.all(deferred);
    assert.equal(count(sql), 52);
    // A cleanup failure never changes the response.
    const failing = { prepare: query => binding.prepare(query), batch: statements => statements[0].query.startsWith('DELETE') ? Promise.reject(Error('busy')) : binding.batch(statements) };
    assert.equal((await post(event(), failing)).status, 204);
  } finally { Math.random = random; }
  for (const days of [0, 91, 1.5, '7; DROP TABLE ai_open_events']) assert.throws(() => reportSQL(days));
  sql.close();
});

const clientSource = fs.readFileSync(new URL('../assets/engagement.js', import.meta.url), 'utf8');
const flush = async () => { for (let i = 0; i < 10; i++) await Promise.resolve(); };
function clientFixture({ navigator = {}, failStorage = false, getterThrows = false } = {}) {
  const values = new Map(); const calls = []; let date = new Date('2026-10-22T18:00:00Z');
  const storage = { getItem: key => { if (failStorage) throw Error('restricted'); return values.get(key) || null; }, setItem: (key, value) => { if (failStorage) throw Error('restricted'); values.set(key, value); }, removeItem: key => values.delete(key) };
  const scope = { navigator, crypto: webcrypto, AbortController, setTimeout, clearTimeout, fetch: async (_url, options) => { calls.push(JSON.parse(options.body)); return { status: 204 }; } };
  if (getterThrows) Object.defineProperty(scope, 'localStorage', { get() { throw Error('blocked getter'); } }); else scope.localStorage = storage;
  vm.runInNewContext(clientSource, scope);
  const client = scope.DappGoNewsEngagement.createClient({ now: () => date });
  return { client, calls, values, nextDay() { date = new Date('2026-10-23T18:00:00Z'); } };
}

test('web anonymous IDs are daily, event IDs are unique and the payload matches ingestion', async () => {
  const app = clientFixture(); const topic = { market: 'us', stock: 'BRK-B', language: 'en' };
  app.client.recordOpen(topic); app.client.recordOpen(topic); await flush();
  assert.equal(app.calls.length, 2); assert.ok(app.calls.every(validEvent));
  assert.equal(app.calls[0].visitor_id, app.calls[1].visitor_id);
  assert.notEqual(app.calls[0].event_id, app.calls[1].event_id);
  app.nextDay(); app.client.recordOpen(topic); await flush();
  assert.notEqual(app.calls[0].visitor_id, app.calls[2].visitor_id);
  app.client.setEnabled(false); app.client.recordOpen(topic); await flush();
  assert.equal(app.calls.length, 3); assert.equal(app.values.has('dappgo-news-reader-day-v1'), false);
});

test('browser privacy signals override opt-in; unavailable localStorage cannot break reading', async () => {
  for (const navigator of [{ doNotTrack: '1' }, { globalPrivacyControl: true }]) {
    const app = clientFixture({ navigator }); app.client.setEnabled(true); app.client.recordOpen({ market: 'tw', stock: '2330', language: 'zh' }); await flush(); assert.equal(app.calls.length, 0);
  }
  for (const options of [{ failStorage: true }, { getterThrows: true }]) {
    const app = clientFixture(options); app.client.recordOpen({ market: 'tw', stock: '2330', language: 'zh' }); await flush(); assert.equal(app.calls.length, 1);
  }
});
