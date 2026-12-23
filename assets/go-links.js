/*
 * Store buttons go through dappgo.com/go/<app>?s=web.<page-position>, so that clicks are counted and labelled
 * from one catalogue. The HTML keeps the direct store link: it is what search engines read and what works
 * without JavaScript. The link is swapped at the moment of the click.
 */
(function () {
  "use strict";
  var APPS = {
    "6768116546": "us-stocks", "com.dappgo.usstocksapp": "us-stocks",
    "6768116538": "tw-stocks", "com.dappgo.twstocksapp": "tw-stocks",
    "6768116720": "options", "com.dappgo.optionsapp": "options",
    "6824590051": "news", "com.dappgo.newsapp": "news",
    "6827756398": "number-rpg", "com.dappgo.numberrpg": "number-rpg",
    "com.dappgo.numbermerge": "number-merge"
  };

  function slug(value) {
    return String(value || "").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "");
  }

  // The short link for a store URL, or null for any other link.
  function shortLink(href, path) {
    var url;
    try { url = new URL(href); } catch (error) { return null; }
    var ios = url.hostname === "apps.apple.com";
    if (!ios && !(url.hostname === "play.google.com" && url.pathname === "/store/apps/details")) return null;
    var id = ios ? (/\/id(\d+)$/.exec(url.pathname) || [])[1] : url.searchParams.get("id");
    var app = APPS[id];
    if (!app) return null;

    // store-links.js wrote <source>-<page-position> (Apple) or utm_source + utm_medium (Play).
    var source = "", place = "";
    if (ios) {
      var ct = /^(web|webapp|threads|fb|ig|li|x|yt|app)-(.+)$/.exec(url.searchParams.get("ct") || "");
      if (ct) { source = ct[1]; place = ct[2]; }
    } else {
      var referrer = new URLSearchParams(url.searchParams.get("referrer") || "");
      source = referrer.get("utm_source") || "";
      place = referrer.get("utm_medium") || "";
    }
    place = slug(place) || slug(path) || "home";
    var out = "https://dappgo.com/go/" + app + "?s=web." + place + "&p=" + (ios ? "ios" : "android");
    if (source && source !== "web") out += "&via=" + encodeURIComponent(source);
    return out;
  }

  if (typeof window === "undefined") return;
  window.dappgoGoLink = shortLink;
  if (!window.document || new URLSearchParams(window.location.search).get("in") === "app") return;
  function swap(event) {
    var anchor = event.target.closest && event.target.closest("a[href]");
    var next = anchor && shortLink(anchor.href, window.location.pathname);
    if (next) anchor.href = next;
  }
  window.document.addEventListener("click", swap, true);
  window.document.addEventListener("auxclick", swap, true);
})();
