/*
 * The one place that starts visit statistics on dappgo.com: Google Analytics, and Cloudflare Web Analytics. Who is counted is decided by the shared rule in
 * analytics-gate.js (@dappgo/web-analytics-gate, copied unchanged): the real host only, no automated browser,
 * no ?internal=1 browser, and Europe only after "Allow". This file supplies what the rule asks for:
 *   - region: from Cloudflare's /cdn-cgi/trace on our own host. No answer: unknown, Analytics stays off.
 *   - answer: the stored choice. "Do Not Track", Global Privacy Control and the in-app view (?in=app, counted
 *     by the apps with their own consent) count as refused.
 * Cloudflare's counter follows the same decision. While Cloudflare still injects it by itself, we leave it alone.
 * Cloudflare's counter is never loaded in Europe (nor when the region is unknown), as its own auto-install does.
 * With data-google="off" on the script tag, a page gets only Cloudflare's counter (News and a few plain pages).
 * The reason is kept in window.dappgoAnalytics.state, so it can be checked in the console.
 */
(function () {
  "use strict";

  var ID = "G-C9K7KCERPP";
  var GATE = "/assets/analytics-gate.js?v=20261223";
  var CHOICE = "dappgo_analytics_consent";
  var BEACON = "https://static.cloudflareinsights.com/beacon.min.js";
  var BEACON_TOKEN = "29bfa5b199cc41bbae2bd3c051c09890"; // public: it is in every page Cloudflare serves
  // The GDPR area, as Google's consent form in the apps treats it: EEA, United Kingdom, Switzerland, with the
  // EU territories that have their own country code.
  var EUROPE = (
    "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE " +
    "IS LI NO GB CH AX GF GP MQ RE YT MF"
  ).split(" ");

  var api = (window.dappgoAnalytics = { state: "checking", choose: choose, ask: ask });

  function read(key) {
    try { return window.localStorage.getItem(key); } catch (error) { return null; }
  }
  function write(key, value) {
    try {
      if (value === null) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, value);
    } catch (error) { /* storage blocked: the choice lasts for this page only */ }
  }

  var query = new URLSearchParams(window.location.search);
  var region = "unknown";
  var loaded = false;
  var tag = document.currentScript;
  var googleOff = !!tag && tag.getAttribute("data-google") === "off";

  function answer() {
    if (navigator.doNotTrack === "1" || navigator.globalPrivacyControl === true) return "refused";
    if (query.get("in") === "app") return "refused";
    var stored = read(CHOICE);
    return stored === "yes" ? "allowed" : stored === "no" ? "refused" : "none";
  }

  // Would this browser be counted if it said yes? Then, and only then, it is worth asking.
  function countable() {
    return passes({ region: "required", answer: "allowed" });
  }

  // The shared rule knows dappgo.com. News is our site too, for Cloudflare's counter only.
  function passes(consent) {
    var gate = window.DappGoAnalyticsGate;
    var host = window.location.hostname;
    return gate.shouldLoadAnalytics({
      hostname: googleOff && host === "news.dappgo.com" ? "dappgo.com" : host,
      webdriver: navigator.webdriver,
      userAgent: navigator.userAgent,
      internalMark: gate.applyInternalMark(window),
      consent: consent
    });
  }

  function apply() {
    var consent = { region: region, answer: answer() };
    if (googleOff) {
      var counted = region === "not-required" && passes(consent);
      if (counted) countWithCloudflare();
      api.state = counted ? "on" : "off";
      return;
    }
    if (window.DappGoAnalyticsGate.loadGoogleAnalytics({ measurementId: ID, consent: consent })) {
      loaded = true;
      api.state = "on";
      if (region === "not-required") countWithCloudflare();
      return;
    }
    if (!countable()) api.state = "off: not a counted browser";
    else if (consent.answer === "refused") api.state = "off: refused";
    else if (region === "unknown") api.state = "off: region unknown";
    else { api.state = "off: waiting for consent"; ask(); }
    if (region === "required" && consent.answer !== "allowed") dropCookies();
  }

  // Never twice: not beside the script Cloudflare injects, and not on a second call.
  function countWithCloudflare() {
    if (document.querySelector('script[src*="static.cloudflareinsights.com/beacon"]')) return;
    var script = document.createElement("script");
    script.defer = true;
    script.src = BEACON;
    // Our own address: cloudflareinsights.com refuses this site's counts (404, no CORS header).
    script.setAttribute("data-cf-beacon", JSON.stringify({ token: BEACON_TOKEN, send: { to: "/cdn-cgi/rum" } }));
    document.head.appendChild(script);
  }

  function dropCookies() {
    var host = window.location.hostname.replace(/^www\./, "");
    document.cookie.split(";").forEach(function (part) {
      var name = part.split("=")[0].trim();
      if (!/^_ga(_|$)/.test(name)) return;
      var gone = name + "=; Max-Age=0; path=/";
      document.cookie = gone;
      document.cookie = gone + "; domain=." + host;
    });
  }

  function choose(value) {
    write(CHOICE, value);
    var bar = document.getElementById("dappgo-consent");
    if (bar) bar.remove();
    if (value !== "yes") {
      dropCookies();
      // The gate does not unload a running script; a reload does.
      if (loaded) { window.location.reload(); return; }
    }
    apply();
  }

  function ask() {
    if (document.getElementById("dappgo-consent")) return;
    if (!document.body) { document.addEventListener("DOMContentLoaded", ask); return; }
    var root = document.documentElement;
    var zh = /^zh/i.test(root.getAttribute("data-lang") || root.lang || "");
    var text = zh
      ? { say: "可以用 Google Analytics 的 Cookie 統計造訪嗎？您按「允許」前，不會傳送資料給 Google Analytics。", more: "隱私權政策", no: "不允許", yes: "允許", label: "造訪統計" }
      : { say: "May we use Google Analytics cookies to count visits? Nothing goes to Google Analytics unless you press Allow.", more: "Privacy policy", no: "Don't allow", yes: "Allow", label: "Visit statistics" };

    var bar = document.createElement("section");
    bar.id = "dappgo-consent";
    bar.setAttribute("aria-label", text.label);
    bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:12px;z-index:2147483000;max-width:560px;margin:0 auto;padding:14px 16px;border-radius:12px;background:#fff;color:#0f1b3d;border:1px solid #c9cfdc;box-shadow:0 8px 30px rgba(0,0,0,.25);font:15px/1.5 system-ui,-apple-system,sans-serif;text-align:left";

    var say = document.createElement("p");
    say.style.cssText = "margin:0 0 10px;color:#0f1b3d;font:inherit";
    say.textContent = text.say + " ";
    var more = document.createElement("a");
    more.href = "/privacy?lang=" + (zh ? "zh#website-analytics" : "en#website-analytics-en");
    more.textContent = text.more;
    more.style.cssText = "color:#0f1b3d;text-decoration:underline";
    say.appendChild(more);

    var row = document.createElement("div");
    row.style.cssText = "display:flex;gap:10px";
    [["no", text.no], ["yes", text.yes]].forEach(function (choice) {
      var button = document.createElement("button");
      button.type = "button";
      button.textContent = choice[1];
      button.setAttribute("data-consent", choice[0]);
      // Both answers look the same.
      button.style.cssText = "flex:1;min-height:44px;border-radius:8px;border:1px solid #0f1b3d;background:#fff;color:#0f1b3d;font:600 15px/1 system-ui,-apple-system,sans-serif;cursor:pointer";
      button.addEventListener("click", function () { choose(choice[0]); });
      row.appendChild(button);
    });
    bar.appendChild(say);
    bar.appendChild(row);
    document.body.appendChild(bar);
  }

  // "Change my choice" buttons (privacy page).
  document.addEventListener("click", function (event) {
    var button = event.target.closest && event.target.closest("[data-analytics-choice]");
    if (button) { event.preventDefault(); ask(); }
  });

  function start() {
    // Cloudflare answers on our own host with the visitor's country. No other request, nothing stored.
    fetch("/cdn-cgi/trace", { cache: "no-store" })
      .then(function (response) { return response.ok ? response.text() : ""; })
      .catch(function () { return ""; })
      .then(function (body) {
        var found = /^loc=([A-Z]{2})$/m.exec(body);
        if (found && found[1] !== "XX") region = EUROPE.indexOf(found[1]) === -1 ? "not-required" : "required";
        apply();
      });
  }

  // The gate after the page, so it does not compete with first paint.
  function inject() {
    var script = document.createElement("script");
    script.src = GATE;
    script.onload = start;
    document.head.appendChild(script);
  }
  if (document.readyState === "complete") inject();
  else window.addEventListener("load", inject);
})();
