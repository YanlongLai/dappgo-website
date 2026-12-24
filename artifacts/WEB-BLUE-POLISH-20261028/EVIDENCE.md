# Evidence: WEB-BLUE-POLISH-20261028

Captured on 2026-10-28 (UTC) by a Claude desktop session (producer). Owner request: restore the earlier DappGo blue base, drop the Number Merge iOS "Coming soon" chip, add news images where available, split the US and TW wire, rename US to United States, use the submitted DappGo News app icon, and make the site more refined, interactive and technical.

| Criterion | Status | Evidence |
|---|---|---|
| Blue base restored | verified (local) | Tokens come from the pre-redesign site (`#245dde`, `#f6f7f9`, `#e8eefc`). The hero and business band are deep blue. System dark mode follows prefers-color-scheme. Checked at 1280 and 375 px. |
| Number Merge iOS removed | verified | The chip was removed, the catalog no longer has an `ios` entry, and llms.txt says Android only. A new home.test asserts this. |
| Wire split by market | verified | There are United States and Taiwan tabs (role=tablist, arrow keys work, the choice persists). The test asserts the US tab renders no TW links. |
| News images | verified (local) | The builder passes `image_url` only when `image_status == "available"` and the URL is https (the same rule as news.dappgo.com). Images are hotlinked with no-referrer, and a broken image falls back to a symbol tile. CSP img-src now allows https:. Today: 4 of 6 US stories have images. The TW payload has no available images, so TW shows tiles only. |
| United States naming | verified | Tabs, tape, newsroom button and product chips use United States. |
| News icon matches the submitted app | verified | `assets/app-icons/news-icon*.{png,webp}` is derived from dappgo-news-app `ios/.../App-Icon-1024x1024@1x.png`. |
| Interaction/tech polish | verified (local) | Hero canvas (paused offscreen and under reduced motion), publish-run console built from real pulse hashes and coverage, count-up stats, reveal, spotlight, pipeline light-up, scroll progress, nav current-section. |
| Quality gate | verified | `node scripts/quality-gate.mjs` passes. Console errors are limited to the existing AdSense sodar CSP block, which is unrelated to this change. |

## Open
- Resolved 2026-10-28: the scheduled pulse refresh works. See "Resolution of the push failure" below.
- TW payloads carry no usable images. Adding them belongs in the tw-stocks-core news image resolver, outside this repo.
- The worktree coordinator claim was not recorded because the `claim` command now requires a work-item manifest. This is degraded coordination, and no other active claims existed.

## Release reconciliation (2026-10-28)

| Gate | State | Evidence |
|---|---|---|
| Promoted | verified | PR #49 was merged as 54fc1bc7b7797a68a015b368766214e67d325425. All 5 GitHub checks passed (html x2, links x2, gitleaks scan). The links job was failing on master from #47 onward because of a dead Meta privacy URL in number-rpg/privacy; #49 fixed it with `/privacy/policy/`, a URL-only change. |
| Deployed | verified | The GitHub Pages build for 54fc1bc has status `built`. |
| Observed | verified | On dappgo.com (cache-busted), `/`, the home assets, `/data/pulse.json`, the News icon, `/llms.txt` and `/number-rpg/privacy/` return 200. The HTML carries `v=20261028-blue-3`, the wire tabs and the News icon, with no `chip-soon`. In a browser: chip `live` (2026-10-28), 3 market cards, United States and Taiwan tabs with 6 stories each, 4 of 4 publisher images loaded, 5 products, no Number Merge iOS, no horizontal scroll at 1024 px. The only console errors are the existing Cloudflare Insights and AdSense sodar CSP blocks. |
| Rollback | ready | Revert merge 54fc1bc on master. GitHub Pages then redeploys 2b6e37b. |

## Scheduled pulse observation (2026-10-28 09:20 UTC slot)

Checked at 09:37 UTC. Result: **failed at push; the site was not refreshed.**

| Check | State | Evidence |
|---|---|---|
| Gitea run | failed | Gitea homepage-pulse run 1994 (`schedule`, head c7208c2) built and verified the pulse 3 times (`{"ok":true,...,"news":12}`). Every push was rejected: `remote: Permission to YanlongLai/dappgo-website.git denied to YanlongLai.` / `The requested URL returned error: 403`. The run ended with `::error::pulse push failed after 3 attempts`. |
| GitHub master | no pulse commit | `git ls-remote` shows master is still c7208c2 (PR #61). There is no `chore(pulse)` commit by DappGo Pulse. |
| dappgo.com pulse.json | stale | `built_at_utc` 2026-10-28T04:06:06Z. TW `report_date` is 2026-10-28 and `generated_at_utc` is 03:08:40Z. The upstream TW pointer already serves the final report: `tw-final` rev 1, generated 08:39:30Z, hash 1b986e8a. |
| Taiwan card (browser) | stale | The card shows 2026-10-28 "Published Oct 27, 08:08 PM" (PDT = 03:08Z). |

Diagnosis: the secret is present and authenticates (the 403 names the YanlongLai account, and the clone succeeded), but the token cannot write to the repository. The fine-grained token needs `YanlongLai/dappgo-website` under Repository access and **Contents: Read and write**. This is an Owner credential action. After it is fixed, re-run `pulse.yml` with workflow_dispatch and expect `published <sha>`.

## Resolution of the push failure (2026-10-28, re-checked 2026-12-22)

| Step | State | Evidence |
|---|---|---|
| Token permission | fixed by the Owner | The `dappgo-website-pulse` fine-grained token now has Contents: Read and write on this repository. GitHub lists it with no expiration date (2026-12-22). |
| Gitea secret | restored by the Owner | Runs 2038 and 2039 stopped with `DAPPGO_WEBSITE_PUSH_TOKEN is not configured`. The secret was added again at 2026-10-28T22:22:26Z. |
| Runner | back on Gitea | PR #70 moved `homepage-pulse` from GitHub Actions back to the Gitea runner label `dappgo-pulse-host`. |
| Manual run | published | Gitea run 2040 pushed aaea35a68c2c00f484ec1602bd5a68857c5dbd77 as DappGo Pulse; GitHub Pages built it and dappgo.com served it. |
| Scheduled run | success | Gitea run 2046 (2026-10-28 22:45 UTC) ended with `pulse unchanged; nothing to publish`. |
| Re-check | working | 2026-12-22: scheduled run 12236 succeeded, commit d6fc195d, dappgo.com `built_at_utc` 20:15:40Z. |

Do not delete the `dappgo-website-pulse` token or the `DAPPGO_WEBSITE_PUSH_TOKEN` secret: the homepage refresh depends on them.
