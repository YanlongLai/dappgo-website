import { withDevHeaders } from "./dappgo-dev-client.mjs";

// Shared published-market loader. Verify the immutable pointer before using a payload.
export const GATEWAY = "https://data.dappgo.com/v1/markets";
const IMMUTABLE = /^dashboard\/data-[a-f0-9]{12,64}\.json$/;

async function getJson(url) {
  const response = await fetch(url, { headers: withDevHeaders(url, { accept: "application/json" }, "website-scripts") });
  if (!response.ok) throw new Error(`${url} returned ${response.status}`);
  return response.json();
}

export async function load(market) {
  const pointer = await getJson(`${GATEWAY}/${market}/dashboard/latest.json`);
  if (!IMMUTABLE.test(pointer.data_url_v2 || "")) throw new Error(`${market}: pointer has no immutable data_url_v2`);
  const payload = await getJson(`${GATEWAY}/${market}/${pointer.data_url_v2}`);
  if (payload.data_hash !== pointer.hash) throw new Error(`${market}: payload data_hash does not match pointer hash`);
  return { pointer, payload };
}

// The engine publishes a report core-first: numbers now, written text and translations a little later.
// Until `extras_due_at` + 5 minutes the second version may still come; a report without the fields is complete.
export const EXTRAS_GRACE_MS = 5 * 60_000;
export const EXTRAS_WAIT_MS = 5 * 60_000;
export function extrasPending(payload, now = Date.now()) {
  const due = Date.parse(payload?.extras_due_at);
  return payload?.extras_pending === true && Number.isFinite(due) && now < due + EXTRAS_GRACE_MS;
}

// Waits for the second version only when it is due within 5 minutes; otherwise, and after the deadline,
// returns what is published (original titles) and leaves the rebuild to the catch-up cron in pulse.yml.
// The workflow sets DAPPGO_EXTRAS_WAIT_UNTIL (epoch ms) so all build steps share one wait.
export async function loadWithExtras(market, {
  read = load, now = Date.now, interval = 30_000,
  sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  deadline = Number(process.env.DAPPGO_EXTRAS_WAIT_UNTIL) || now() + EXTRAS_WAIT_MS
} = {}) {
  let source = await read(market);
  while (extrasPending(source.payload, now()) && Date.parse(source.payload.extras_due_at) - now() <= EXTRAS_WAIT_MS && now() < deadline) {
    await sleep(Math.min(interval, deadline - now()));
    // A read that fails mid-publication keeps the verified version already held.
    try { source = await read(market); } catch (error) { console.warn(`${market}: refetch failed: ${error.message}`); }
  }
  return source;
}
