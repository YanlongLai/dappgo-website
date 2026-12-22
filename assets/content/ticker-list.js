// Enhances the grouped ticker list on report pages: filter chips, search, tap-to-expand rows on phones.
// Without this script the sectors are still <details> and every figure is in the page.
(function () {
  var root = document.querySelector("[data-tk]");
  if (!root) return;
  var tools = root.querySelector(".tk-tools"), chips = [].slice.call(root.querySelectorAll(".tk-chip"));
  var input = root.querySelector(".tk-search"), empty = root.querySelector(".tk-empty");
  var sectors = [].slice.call(root.querySelectorAll(".tk-sector"));
  var rows = [].slice.call(root.querySelectorAll("tbody tr"));
  var filter = "all", wasOpen = null;
  tools.hidden = false;
  rows.forEach(function (tr) { tr.tabIndex = 0; tr.setAttribute("aria-expanded", "false"); });

  function pass(tr, q) {
    var d1 = parseFloat(tr.getAttribute("data-d1"));
    if (filter === "up" && !(d1 > 0)) return false;
    if (filter === "down" && !(d1 < 0)) return false;
    if (filter === "sig" && tr.getAttribute("data-sig") !== "1") return false;
    return !q || tr.getAttribute("data-q").indexOf(q) !== -1;
  }
  function apply(scroll) {
    var q = input.value.trim().toLowerCase(), shown = 0, first = null;
    if (q && wasOpen === null) wasOpen = sectors.map(function (d) { return d.open; });
    sectors.forEach(function (d, i) {
      var any = 0;
      [].forEach.call(d.querySelectorAll("tbody tr"), function (tr) {
        var ok = pass(tr, q); tr.hidden = !ok; tr.classList.remove("tk-hit");
        if (ok) { any++; if (q && !first) first = tr; }
      });
      d.hidden = any === 0; shown += any;
      if (q) d.open = any > 0;
      else if (wasOpen) d.open = wasOpen[i];
    });
    if (!q) wasOpen = null;
    empty.hidden = shown !== 0;
    if (first) { first.classList.add("tk-hit"); if (scroll) first.scrollIntoView({ block: "center", behavior: "smooth" }); }
  }
  chips.forEach(function (c) {
    c.addEventListener("click", function () {
      filter = c.getAttribute("data-filter");
      chips.forEach(function (x) { x.setAttribute("aria-pressed", x === c ? "true" : "false"); });
      apply(false);
    });
  });
  var timer; input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(function () { apply(true); }, 150); });
  input.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); apply(true); } });
  root.addEventListener("click", function (e) {
    var tr = e.target.closest && e.target.closest("tbody tr"); if (!tr || e.target.closest("a")) return;
    var on = tr.classList.toggle("tk-open"); tr.setAttribute("aria-expanded", on ? "true" : "false");
  });
  root.addEventListener("keydown", function (e) {
    var tr = e.target.closest && e.target.closest("tbody tr");
    if (tr && (e.key === "Enter" || e.key === " ") && e.target === tr) { e.preventDefault(); tr.click(); }
  });
  var saved = null;
  window.addEventListener("beforeprint", function () { saved = sectors.map(function (d) { return d.open; }); sectors.forEach(function (d) { d.open = true; }); });
  window.addEventListener("afterprint", function () { if (saved) sectors.forEach(function (d, i) { d.open = saved[i]; }); saved = null; });
})();
