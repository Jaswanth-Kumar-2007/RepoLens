# Batsy parity audit

Compared local `C:\Projects\Github Projects\KDE\batsy` at commit `77357ae75a1362d5a6efc2ecb9103f1489849c48` with Repo Lens on `repolens-rebuild`.

The complete Batsy checkout is retained at `extension/upstream-batsy/`, including its runtime, UI, assets, screenshots, site reference, fixtures, tools, tests, README, privacy policy, and MIT license. The shipped Repo Lens extension uses the same core runtime files at the extension root and adds Repo Lens workspace actions around them.

| Batsy capability | Repo Lens implementation |
| --- | --- |
| Outside-contributor classification | `extension/background.js`, `extension/lib/prs.js` |
| Two PR sampling windows and oldest-end spread | `extension/background.js`, `extension/lib/prs.js` |
| Merged, closed, waiting, typical merge time, sample caveats | `extension/lib/verdict.js`, `extension/ui/badge.js` |
| Archived and collaborators-only repositories | `extension/background.js`, `extension/lib/verdict.js` |
| Contribution guide and beginner issue discovery | `extension/background.js`, `extension/lib/verdict.js`, `extension/content.js` |
| Issue assignment, linked PR, recent/old claim signals | `extension/issue.js`, `extension/lib/claims.js` |
| Own PR draft, review, checks, bot, and wait guidance | `extension/pr.js`, `extension/lib/mypr.js` |
| Maintainer-facing author context | `extension/background.js`, `extension/lib/mypr.js` |
| Cache expiry, in-flight request deduplication, retries, rate-limit backoff | `extension/background.js` |
| Partial result and stale-cache fallback | `extension/background.js`, `extension/content.js` |
| Light/dark GitHub-aware badge styling | `extension/ui/badge.css` |
| SPA/Turbo navigation handling | `extension/content.js` |
| Repo Lens tracking, bookmarks, program popup | `extension/repolens-actions.js`, `extension/popup-v2.*`, workspace bridge in `extension/background.js` |

The runtime files are intentionally rebranded only at the visible copy/mark layer. The untouched upstream source remains available for review and its license notices are included in the packaged release.
