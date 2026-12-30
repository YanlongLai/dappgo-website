/* Phone menu of the page header: .topbar (home, app and reading pages) and .site-header (legal, support, 404, Number RPG).
   Without JavaScript the header stays as before and the footer links still reach every section. */
(() => {
  "use strict";
  const topbar = document.querySelector(".topbar");
  const header = topbar || document.querySelector(".site-header");
  const button = header?.querySelector(".menu-btn, .menu-toggle");
  const nav = header?.querySelector(".nav, .main-nav");
  // A lesson opened inside an app keeps its slim header (learn.css).
  if (!button || !nav || document.documentElement.classList.contains("in-app")) return;
  const tools = button.parentElement;
  const narrow = window.matchMedia(!topbar ? "(max-width: 767px)" : document.body.classList.contains("doc-page") ? "(max-width: 900px)" : "(max-width: 820px)");
  const isOpen = () => button.getAttribute("aria-expanded") === "true";
  const setOpen = (open) => {
    header.classList.toggle("menu-open", open);
    button.setAttribute("aria-expanded", String(open));
  };
  // The .site-header pages toggle their menu in their own script, so closing goes through their button.
  const close = () => { if (isOpen()) { if (topbar) setOpen(false); else button.click(); } };
  // On a phone the links follow their button in the page, so Tab and a screen reader go from the button into the menu.
  const place = () => {
    close();
    header.classList.toggle("is-narrow", narrow.matches);
    if (narrow.matches) tools.after(nav);
    else tools.before(nav);
  };
  if (topbar) {
    header.classList.add("has-menu");
    button.addEventListener("click", () => setOpen(!isOpen()));
    nav.addEventListener("click", (event) => { if (event.target.closest("a")) setOpen(false); });
  }
  narrow.addEventListener("change", place);
  place();
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && isOpen()) { close(); button.focus(); }
  });
  document.addEventListener("click", (event) => { if (!header.contains(event.target)) close(); });
  header.addEventListener("focusout", (event) => { if (event.relatedTarget && !header.contains(event.relatedTarget)) close(); });
})();
