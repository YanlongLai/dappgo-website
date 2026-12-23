/*
 * DappGo website analytics gate. One plain file, no dependencies, used instead of the plain gtag snippet:
 *
 *   <script src="/assets/analytics-gate.js"></script>
 *   <script>DappGoAnalyticsGate.loadGoogleAnalytics({ measurementId: 'G-XXXX', consent: { region: ..., answer: ... } });</script>
 *
 * Team and AI sessions open the site once with ?internal=1 (cleared with ?internal=0).
 */
(function (root) {
  'use strict';
  var MARK = 'dappgo_internal';
  var HOSTS = ['dappgo.com', 'www.dappgo.com'];

  // The same rule as the apps: wait until the region is known; Europe ("required") waits for a yes;
  // elsewhere on unless refused. consent = { region: 'required'|'not-required'|'unknown', answer: 'allowed'|'refused'|'none' }
  function consentAllows(consent) {
    if (!consent || consent.answer === 'refused') return false;
    if (consent.region === 'not-required') return true;
    return consent.region === 'required' && consent.answer === 'allowed';
  }

  function shouldLoadAnalytics(input) {
    var i = input || {};
    if (HOSTS.indexOf(String(i.hostname || '').toLowerCase()) === -1) return false;
    if (i.webdriver === true) return false;
    if (/HeadlessChrome/i.test(String(i.userAgent || ''))) return false;
    if (i.internalMark === true || i.internalMark === '1') return false;
    return consentAllows(i.consent);
  }

  // Read ?internal=1 / ?internal=0, keep the mark (localStorage, and a cookie shared by dappgo.com and www),
  // and answer whether this browser is marked. Blocked storage never throws.
  function applyInternalMark(win) {
    var w = win || root;
    var asked = null;
    try {
      var match = /[?&]internal=([01])(?=&|$)/.exec(String(w.location.search || ''));
      if (match) asked = match[1] === '1';
    } catch (e) { /* no location */ }

    if (asked !== null) {
      try {
        if (asked) w.localStorage.setItem(MARK, '1');
        else w.localStorage.removeItem(MARK);
      } catch (e) { /* storage blocked */ }
      try {
        var host = String(w.location.hostname || '');
        var domain = /(^|\.)dappgo\.com$/.test(host) ? '; domain=dappgo.com' : '';
        w.document.cookie = MARK + '=' + (asked ? '1' : '') + '; path=/; max-age=' + (asked ? 34560000 : 0) + '; SameSite=Lax' + domain;
      } catch (e) { /* cookies blocked */ }
      return asked;
    }
    try { if (w.localStorage.getItem(MARK) === '1') return true; } catch (e) { /* storage blocked */ }
    try { return new RegExp('(^|;\\s*)' + MARK + '=1(;|$)').test(String(w.document.cookie || '')); } catch (e) { return false; }
  }

  // Always defines gtag() so inline calls never fail; requests Google's script only for a real visitor.
  // Call it again after a consent answer. Returns true when the script is (already) on the page.
  function loadGoogleAnalytics(options) {
    var w = (options && options.win) || root;
    w.dataLayer = w.dataLayer || [];
    w.gtag = w.gtag || function () { w.dataLayer.push(arguments); };
    var internal = applyInternalMark(w);
    if (w.__dappgoAnalyticsLoaded) return true;
    var nav = w.navigator || {};
    if (!options || !options.measurementId || !shouldLoadAnalytics({
      hostname: w.location && w.location.hostname,
      webdriver: nav.webdriver,
      userAgent: nav.userAgent,
      internalMark: internal,
      consent: options.consent
    })) return false;
    w.__dappgoAnalyticsLoaded = true;
    w.gtag('js', new Date());
    w.gtag('config', options.measurementId);
    var script = w.document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(options.measurementId);
    w.document.head.appendChild(script);
    return true;
  }

  root.DappGoAnalyticsGate = {
    shouldLoadAnalytics: shouldLoadAnalytics,
    applyInternalMark: applyInternalMark,
    loadGoogleAnalytics: loadGoogleAnalytics
  };
})(typeof window !== 'undefined' ? window : globalThis);
