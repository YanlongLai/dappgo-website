# Changelog

All notable changes to this project will be documented in this file.

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Versioning: [SemVer](https://semver.org/).

## [Unreleased]

### Changed
- The two custom scores are described in outline on the signals guide and report pages.

### Added
- How DappGo works page (English and Traditional Chinese); About, llms.txt (products, podcasts, YouTube) and the home Organization data now describe DappGo as an AI automation pipeline.

### Changed
- The AI reading guides point readers to the report pages for citation and no longer describe how to download the report data.

### Changed
- The three app pages (English and Traditional Chinese) now carry the approved listing text, four store screenshots and the latest daily report summary; every link to the web dashboards points to them instead.

### Added
- Search presence: an IndexNow key file with a `indexnow` workflow that submits changed pages after each push to `master`; VideoGame structured data and Open Graph tags on the Number RPG pages.
- Shorter titles and descriptions on the daily report pages so search results do not cut them off.
- Number RPG page copy now matches the 1.2.0 game (nine lands, 108 stages, Endless Merge; no towers) in all 12 languages; its hero icon is served as WebP.
- `x-default` alternates on pages that serve both languages from one URL.

### Changed
- Brand W4 "Pulse link" sitewide: navy `#0F1B3D` and amber `#E8A33D` on warm neutrals, Manrope display type (Inter on Chinese pages), the Dapp + pulse + Go logo in every header, flat colour instead of gradients, a navy hero in English and a white hero in Traditional Chinese. New favicon, app icons and share images (banner B1, English and Chinese) come from `scripts/build-brand-assets.py`.
- The Taiwan wire lists the largest companies first (by latest monthly revenue; the TW payload has no market cap), one recent story each, with repeated headlines skipped.
- The United States wire now draws from the ten highest-weight stocks by market cap, one story per stock, newest first.
- Homepage returns to the DappGo blue base (light with system dark mode, deep-blue hero and business band) and gains a live publish-run console, a hero market-field canvas, count-up stats, scroll reveal, cursor spotlight and a scroll progress bar.
- On the wire is split into United States and Taiwan tabs (United States first, choice remembered) and shows the publisher preview image when the engine resolved one; the pulse keeps up to six headlines per market.
- DappGo News uses its submitted app icon; Number Merge is listed as Android-only.

### Added
- Daily report archive at `/reports/` and `/zh/reports/`: one page per session for US stocks, Taiwan stocks and US options, generated from published report payloads (`scripts/build-content.mjs`), refreshed by the pulse workflow.
- Guides (`/guides/`), About, Editorial policy and methodology, AI disclosure and Contact pages in English and Traditional Chinese, with breadcrumbs, shared navigation and sitemap entries.
- Bold homepage redesign ("Markets, compiled daily") showing today's US stocks, Taiwan stocks and US options reports and a mixed US/TW headline wire, each linked into its product.
- `scripts/build-pulse.mjs` derives the ~14 KB `data/pulse.json` from hash-verified data.dappgo.com pointers (fails closed, skips unchanged); `scripts/verify-pulse.mjs` enforces its contract.
- Gitea Actions `homepage-pulse` (runner `dappgo-pulse-host`) refreshes the pulse at 09:20, 20:15, and 22:45 UTC on weekdays and pushes to GitHub master with the `DAPPGO_WEBSITE_PUSH_TOKEN` secret (the `dappgo-website-pulse` fine-grained PAT, which needs Contents: Read and write on this repository); `website-ci` runs the quality gate. GitHub Actions no longer runs the pulse.
- Product screenshots from the current Options Explorer iPhone build for the public product story.

### Changed
- Reworked the homepage into a product-led, mobile-first presentation with a shared DappGo visual system.
- Updated Options Explorer language to describe public market research, the current server pipeline, and clear research-only boundaries.
- Synchronized AI crawler guidance and sitemap metadata with the current public pages and platform status.
- Aligned the gitleaks push gate with the repository's configured `master` branch.

### Fixed
- `llms.txt` now lists US Stocks iOS as available, matching the product catalog.
- Removed stale public claims about GitHub Actions ownership and model-count implementation details.

## [0.1.0] - 2026-05-05

Initial documented release. Backfilled from git history.

### Added
- Initial DappGo B2B website on GitHub Pages.
- SEO scaffolding: Open Graph, Twitter Card, JSON-LD, sitemap, `robots.txt`.
- Google Analytics 4 (G-C9K7KCERPP) + Bing Webmaster Tools verification.
- Favicon + 404 page + Open Graph social-share image.
- Privacy policy and terms pages (App Store submission ready).
- `llms.txt` for AI crawler discovery, including v1 schema URLs and references to the v2 schema repo + MCP server.
- `/options` standalone case-study page with bilingual AI commentary.
- "What's New" section + 3-product subscribe popup.
- Non-intrusive subscribe popup (bottom-right desktop, bottom-sheet mobile).
- Phase 0 backend integration with cumulative security / SEO / UX hardening.
- Case Studies section + clarified AI positioning (not crypto).
- Major website enhancement: process, tech stack, industries, footer.
- Live Backtest Dashboard link (replacing the "Coming Soon" placeholder).
- `[[type:text]]` highlight markers parsed into coloured spans on `/options`.
- Latest daily options report embedded inside the `#options` section.
- `[[u:text]]` underline variant on `/options`.

### Changed
- Subscribe form defaults to English and no longer auto-matches the site UI language.
- Removed flagship section; redesigned popup top accent.

### Fixed
- Fixed `/options` rendering for the current bilingual object-shaped AI commentary payload and aligned freshness checks with the US market date.
- Subscribe CTA always works regardless of dismiss cache.
- Replaced smart quotes with straight quotes in the popup dictionary.
- Lychee link checker: excluded deferred-download fonts and GitHub Pages clean URLs; uses `--root-dir` (absolute) instead of `--base` for local paths; `--base` retained for root-relative paths; skips Google verification HTML; `/terms` excluded from filesystem check.
