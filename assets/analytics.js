/*
 * The one place that loads Google Analytics on dappgo.com.
 *
 * Nothing is sent unless every rule passes:
 *   - the host is exactly dappgo.com or www.dappgo.com (no localhost, no preview address)
 *   - the browser is not automated (navigator.webdriver, HeadlessChrome)
 *   - the browser is not marked as ours (?internal=1 marks it, ?internal=0 clears the mark)
 *   - "Do Not Track" and Global Privacy Control are off
 *   - the page is not the in-app view (?in=app); the apps count those with their own consent
 *   - in the EEA, the UK and Switzerland the visitor pressed "Allow"
 * The reason is kept in window.dappgoAnalytics.state, so it can be checked in the console.
 */
(function () {
  "use strict";

  var ID = "G-C9K7KCERPP";
  var HOSTS = ["dappgo.com", "www.dappgo.com"];
  var MARK = "dappgo_internal";
  var CHOICE = "dappgo_analytics_consent";
  // EEA, United Kingdom, Switzerland. XX (unknown) and T1 (Tor) are asked too.
  var ASK = (
    "AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE " +
    "IS LI NO GB CH XX T1"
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
  if (query.get("internal") === "1") write(MARK, "1");
  if (query.get("internal") === "0") write(MARK, null);

  function blocked() {
    if (HOSTS.indexOf(window.location.hostname) === -1) return "off: not dappgo.com";
    if (navigator.webdriver || /HeadlessChrome/.test(navigator.userAgent)) return "off: automated browser";
    if (read(MARK) === "1" || query.get("internal") === "1") return "off: internal mark";
    if (navigator.doNotTrack === "1" || navigator.globalPrivacyControl === true) return "off: do not track";
    if (query.get("in") === "app") return "off: in-app view";
    return null;
  }

  var loaded = false;
  function load() {
    if (loaded) return;
    loaded = true;
    api.state = "on";
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", ID);
    function inject() {
      var script = document.createElement("script");
      script.async = true;
      script.src = "https://www.googletagmanager.com/gtag/js?id=" + ID;
      document.head.appendChild(script);
    }
    // After the page, so it does not compete with first paint.
    if (document.readyState === "complete") inject();
    else window.addEventListener("load", inject);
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
    if (value === "yes") { load(); return; }
    api.state = "off: not allowed";
    dropCookies();
    // Analytics already running on this page stops with a reload.
    if (loaded) window.location.reload();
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

  var reason = blocked();
  if (reason) { api.state = reason; return; }

  // Cloudflare answers on our own host with the visitor's country. No answer: ask.
  fetch("/cdn-cgi/trace", { cache: "no-store" })
    .then(function (response) { return response.ok ? response.text() : ""; })
    .catch(function () { return ""; })
    .then(function (body) {
      var found = /^loc=([A-Z0-9]{2})$/m.exec(body);
      var country = found ? found[1] : "XX";
      if (ASK.indexOf(country) === -1) { load(); return; }
      var stored = read(CHOICE);
      if (stored === "yes") { load(); return; }
      dropCookies();
      if (stored === "no") { api.state = "off: not allowed"; return; }
      api.state = "off: waiting for consent";
      ask();
    });
})();
