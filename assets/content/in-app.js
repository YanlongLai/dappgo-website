// Lessons opened from the DappGo apps carry ?in=app. This marks the page (learn.css then hides the download
// block and slims the header and footer) and keeps the parameter on links to other lessons. Loaded in <head>
// without defer so the page never flashes the web layout. Without the parameter, or without JavaScript,
// the page is the normal one; the canonical address never carries it.
(function () {
  "use strict";
  if (new URLSearchParams(location.search).get("in") !== "app") return;
  document.documentElement.classList.add("in-app");
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("a[href]").forEach(function (a) {
      var url = new URL(a.getAttribute("href"), location.href);
      if (url.origin !== location.origin || !/^(\/zh)?\/learn\//.test(url.pathname)) return;
      url.searchParams.set("in", "app");
      a.setAttribute("href", url.pathname + url.search + url.hash);
    });
  });
})();
