# dappgo-website

> **Part of the [DappGo Stocks family](https://github.com/YanlongLai/dappgo-stocks-meta) (14 sibling repos).**
> If you've never worked on this family before, read `~/git/dappgo-stocks-meta/CLAUDE.md` first — it's the canonical entry point.

## Family quick links
- Repo map: `~/git/dappgo-stocks-meta/docs/REPO_MAP.md` — what each repo does
- Dependency flow: `~/git/dappgo-stocks-meta/docs/DEPENDENCY_FLOW.md` — when changing X, also touch Y
- Architecture: `~/git/dappgo-stocks-meta/docs/ARCHITECTURE.md` — data flow + diagrams
- Conventions: `~/git/dappgo-stocks-meta/docs/CONVENTIONS.md` — TS / Python / commit standards

## This repo's role
**Tier 5** | **Static HTML / CSS, GH Pages with custom CNAME `dappgo.com`** | Marketing landing page + AI-discoverability surface. Hosts `index.html`, `options/index.html` (app landing page; old report at `options/report/`), `privacy.html`, `terms.html`, `sitemap.xml`, `robots.txt`, and **`llms.txt`** which lists all CDN endpoints (data.json, manifest.json, weekly_summary.json) for AI crawlers.

- **Inputs**: hand-edited HTML; pulls icons + fonts locally.
- **Outputs**: `https://dappgo.com/` (GH Pages); `llms.txt` consumed by AI crawlers / MCP discovery.
- **When to touch**: marketing copy / new screenshot; new public CDN endpoint exposed (update `llms.txt` AND `sitemap.xml`); privacy / terms / GDPR copy. Number Merge has a separate local-only game data flow and Google AdMob / UMP disclosure; keep its wording aligned with `number-merge-app/docs/app-store-ios-readiness.md`.

## Sibling repos commonly edited together
- `~/git/{tw,us,options}-stocks-daily-report` — when these repos add a new public endpoint (e.g. a future TW `weekly_summary.json`), add it to `llms.txt`.
- `~/git/dappgo-stocks-mcp` — MCP tool catalogue should stay aligned with `llms.txt` URLs.

> If your change here ripples to sibling repos, see `DEPENDENCY_FLOW.md` BEFORE editing.

## Local commands

```bash
./scripts/download-fonts.sh        # refresh local font cache
python3 scripts/build-brand-assets.py  # regenerate favicon, app icons and share images from the W4 logo
# preview locally:
python3 -m http.server 8080        # then open http://localhost:8080
```

## Release

Push to the repository's configured default branch (`master` in this checkout). GitHub Pages auto-deploys; CNAME `dappgo.com` is configured in repo settings.

## Files of note

```
index.html         landing page
og-brand-en.png og-brand-zh.png   share preview cards (banner B1), built by scripts/build-brand-assets.py
scripts/lib/brand.mjs   logo markup, theme colour and display-font preload shared by every page shell
options/index.html app landing pages are generated: node scripts/build-landing-pages.mjs
options/report/    legacy options daily report page
assets/store-links.js  the one place store ids + campaign params live
reports/ zh/reports/   daily report archive, generated: node scripts/build-content.mjs (data in data/reports/<market>/<session>.json)
guides/ about/ editorial-policy/ ai-disclosure/ contact/ (+ zh/…)   generated from scripts/lib/guides-content.mjs
factcheck/ zh/factcheck/   daily fact checks, generated: node scripts/build-factchecks.mjs --import <writingAgent>/data/factchecks (data in data/factchecks/<day>.json); big-account posts get a click-to-load X embed (CSP opened to platform.twitter.com on those pages only); `data/factchecks-selection.json` lists the hand-checked days: the import keeps only the listed ids there, with the listed wording (and `sources`, when listed: only the sites that were opened)
privacy.html       privacy policy
support.html       support FAQs and app-specific troubleshooting
terms.html         terms of service
llms.txt           AI crawler discovery — CDN endpoint catalogue
sitemap.xml        SEO sitemap — indexable HTML pages only (data/text endpoints go in llms.txt only)
robots.txt         crawler rules
CNAME              dappgo.com
```

## Reading pages (report archive, guides, about and policy)

- Never edit the generated HTML. Edit `scripts/lib/guides-content.mjs` (copy), `scripts/lib/report-render.mjs` (archive layout and sentences) or `assets/content/content.css`, then run `node scripts/build-content.mjs`. `--check` runs in the quality gate.
- The archive is refreshed by `.gitea/workflows/pulse.yml` (`build-content.mjs --latest`): it stores the latest hash-verified payload of each market under `data/reports/` and rebuilds the pages and the `content:start … content:end` block of `sitemap.xml`. `scripts/backfill-report-archive.mjs` rebuilds history from the report repositories.
- Archive sentences are templates over one record. Add a sentence only if every number in it comes from the record, and drop it when the field is missing. Do not copy AI commentary or per-ticker verdict labels onto these pages.
- When an engine rule changes (regime thresholds, screen score, options score), update the matching paragraph in `guides-content.mjs` in both languages and its `updated` date.
- The AdSense loader goes only on daily report pages and guides (`ads: true`). Hubs, about/policy/contact, legal, support and app pages stay ad-free; `scripts/content-pages.test.mjs` enforces this.

## Brand (W4, Owner-approved 2026-11-26)

- Navy `#0F1B3D` and amber `#E8A33D` are the only brand colours; neutrals are white, cream `#F7F3EA`, warm gray `#F4F2EE`, slate `#4A5368` and lines `#E4E0D8`. Tokens live at the top of `assets/home/home.css` (home, app and reading pages) and `assets/demo/demo.css` (legal, support, 404, Number RPG shell).
- Amber is a fill and line colour. It is too light for text on white, so text accents use `--brand` (navy in light mode, amber in dark mode).
- English pages use the navy lockup and hero (W4D, Manrope 800); Traditional Chinese pages the white ones (W4A, Inter 800). The switch is `html[lang="zh-Hant"]` in `home.css`.
- Flat colour only: no decorative gradients or coloured glows.

## Rules of thumb

- When exposing a new data or text endpoint (JSON, TXT, Markdown), add it to `llms.txt` only. Do not add it to `sitemap.xml`.
- `sitemap.xml` lists only indexable HTML pages (and their clean-URL equivalents). Never list non-HTML resources there; Search Console reports them as "Discovered – currently not indexed".
- Don't reference internal/private repos in `llms.txt` — public CDN paths only.
- Schema: `llms.txt` references V1 CDN paths; bump when V2 ships (`schema.dappgo.com/v2/`).
