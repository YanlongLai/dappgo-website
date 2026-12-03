const MAX_BODY_BYTES = 1024;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const STOCK = /^(?:all|[A-Z0-9][A-Z0-9.-]{0,15})$/;
// One event per real AI expand. A person cannot expand more than about one section
// a second, so 60 POSTs a minute per client network leaves room for a shared NAT.
export const RATE_LIMIT = 60;
export const RATE_WINDOW_MS = 60_000;
// Bounds isolate memory; the oldest window is evicted first.
export const RATE_MAX_KEYS = 10_000;
// Expired-row cleanup runs on about 1 in 100 accepted writes, off the response path.
export const CLEANUP_RATE = 0.01;
export const CLEANUP_BATCH = 500;
const RETENTION_DAYS = 90;
const buckets = new Map();

/** Throttle key: IPv4 address, or the /64 prefix of an IPv6 address. */
export function clientKey(ip) {
  const value = String(ip || '').trim().toLowerCase();
  if (!value) return 'unknown';
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(value)) return `4:${value}`;
  if (!/^[0-9a-f:.]+$/.test(value) || !value.includes(':')) return 'unknown';
  // IPv4-mapped IPv6 (::ffff:1.2.3.4) is the IPv4 client.
  const mapped = value.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (mapped) return `4:${mapped[1]}`;
  const halves = value.split('::');
  if (halves.length > 2) return 'unknown';
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const fill = halves.length === 2 ? 8 - head.length - tail.length : 0;
  const groups = [...head, ...Array(Math.max(fill, 0)).fill('0'), ...tail];
  if (groups.length < 4 || groups.slice(0, 4).some(group => !/^[0-9a-f]{1,4}$/.test(group))) return 'unknown';
  return `6:${groups.slice(0, 4).map(group => group.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

/** In-isolate fixed-window counter: no storage read or write per request. */
export function allowRequest(key, now, store = buckets, { limit = RATE_LIMIT, windowMs = RATE_WINDOW_MS, maxKeys = RATE_MAX_KEYS } = {}) {
  let bucket = store.get(key);
  if (!bucket || now - bucket.start >= windowMs || now < bucket.start) {
    store.delete(key);
    bucket = { start: now, count: 0 };
    store.set(key, bucket);
    while (store.size > maxKeys) store.delete(store.keys().next().value);
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

function headersFor(request) {
  const headers = new Headers({ 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'vary': 'Origin' });
  const origin = request.headers.get('origin');
  const own = new URL(request.url).origin;
  // Native requests do not carry Origin. Browser requests stay first-party.
  if (origin === own) {
    headers.set('access-control-allow-origin', origin);
    headers.set('access-control-allow-methods', 'POST, OPTIONS');
    headers.set('access-control-allow-headers', 'Content-Type');
    headers.set('access-control-max-age', '86400');
  }
  return headers;
}

function response(request, status, extra = {}) {
  const headers = headersFor(request);
  for (const [name, value] of Object.entries(extra)) headers.set(name, value);
  return new Response(null, { status, headers });
}

async function readEvent(request) {
  const declared = request.headers.get('content-length');
  if (declared !== null && (!/^\d{1,7}$/.test(declared) || Number(declared) > MAX_BODY_BYTES)) throw 413;
  const reader = request.body?.getReader();
  if (!reader) throw 400;
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > MAX_BODY_BYTES) { await reader.cancel(); throw 413; }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try { return JSON.parse(new TextDecoder().decode(bytes)); } catch { throw 400; }
}

export function validEvent(event) {
  return event && typeof event === 'object' && !Array.isArray(event) &&
    Object.keys(event).sort().join(',') === 'event,event_id,language,market,platform,stock,v,visitor_id' &&
    event.v === 1 && event.event === 'ai_open' && typeof event.event_id === 'string' && UUID.test(event.event_id) && typeof event.visitor_id === 'string' && UUID.test(event.visitor_id) &&
    ['us', 'tw'].includes(event.market) && ['web', 'ios', 'android'].includes(event.platform) &&
    ['zh', 'en'].includes(event.language) && typeof event.stock === 'string' && STOCK.test(event.stock);
}

export function onRequestOptions({ request }) {
  return response(request, request.headers.get('origin') === new URL(request.url).origin ? 204 : 403);
}

// Natural event key: one AI open per anonymous daily reader, market and stock. The
// NOT EXISTS guard dedupes before migration 0002 adds the unique index; after it,
// the index also closes the concurrent-insert race and OR IGNORE absorbs it.
export const INSERT_SQL = 'INSERT OR IGNORE INTO ai_open_events (event_id, day, occurred_at, market, stock, platform, language, visitor_hash) ' +
  'SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8 WHERE NOT EXISTS (SELECT 1 FROM ai_open_events WHERE day = ?2 AND market = ?4 AND stock = ?5 AND visitor_hash = ?8)';
export const CLEANUP_SQL = `DELETE FROM ai_open_events WHERE event_id IN (SELECT event_id FROM ai_open_events WHERE day < ? ORDER BY day LIMIT ${CLEANUP_BATCH})`;

export function cleanupStatement(db, now) {
  const cutoff = new Date(now - RETENTION_DAYS * 86400000).toISOString().slice(0, 10);
  return db.prepare(CLEANUP_SQL).bind(cutoff);
}

export async function onRequestPost({ request, env, waitUntil }) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return response(request, 403);
  const now = Date.now();
  // Throttle before reading the body or touching D1; a 429 never writes.
  if (!allowRequest(clientKey(request.headers.get('cf-connecting-ip')), now)) return response(request, 429, { 'retry-after': String(Math.ceil(RATE_WINDOW_MS / 1000)) });
  if (request.headers.get('dnt') === '1' || request.headers.get('sec-gpc') === '1') return response(request, 204);
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') || '')) return response(request, 415);
  let event;
  try { event = await readEvent(request); } catch (status) { return response(request, typeof status === 'number' ? status : 400); }
  if (!validEvent(event) || (event.platform === 'web' && !origin)) return response(request, 400);
  const host = new URL(request.url).hostname;
  // Preview deployments must never inflate production metrics.
  if (host.endsWith('.pages.dev') && host !== 'dappgo-news.pages.dev') return response(request, 204);
  if (!env.NEWS_ENGAGEMENT) return response(request, 503);
  const db = env.NEWS_ENGAGEMENT;
  const day = new Date(now).toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${day}:${event.visitor_id.toLowerCase()}`));
  const visitor = Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join('');
  try {
    await db.batch([
      db.prepare(INSERT_SQL).bind(event.event_id.toLowerCase(), day, now, event.market, event.stock, event.platform, event.language, visitor),
    ]);
  } catch { return response(request, 503); }
  if (Math.random() < CLEANUP_RATE) {
    // Index-bounded, best effort; never changes the client's response.
    const cleanup = db.batch([cleanupStatement(db, now)]).catch(() => {});
    if (typeof waitUntil === 'function') waitUntil(cleanup); else await cleanup;
  }
  return response(request, 204);
}
