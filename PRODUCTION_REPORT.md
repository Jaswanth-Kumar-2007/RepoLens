# Repo Lens — production-readiness report

Date: 2026-12-29. Scope: `api/`, `frontend/`, `extension/`, packaging and docs. **Nothing was committed or staged.** All changes are in the working tree; review them with `git diff` / `git status`.

## 1. What Repo Lens is for

Repo Lens answers one question for a would-be contributor: **"Is it worth my time to contribute here, and is this issue actually free?"**

- The extension's core (`extension/lib/*`, `background.js`, `issue.js`, `pr.js`, `content.js`) reads public GitHub data and shows a one-line verdict on repo, issue and PR pages. It judges how often outside-contributor PRs get merged, how long reviews take, whether an issue is already claimed, and how to read your own PR's state. It is read-only on GitHub.
- The website and API are the second half. They hold a private workspace (tracked issues/PRs, bookmarks, program checklists) that the extension fills from GitHub pages.

## 2. Does the main work do its job well?

**The verdict engine is the strongest part of the project, and I left it alone.** It does several things carefully:

- It separates outside PRs from maintainers, bots and the assignable team.
- It samples two time windows plus a "still waiting" search, and falls back to a wider search for small repos.
- It caches for 24 hours, de-duplicates in-flight requests, tracks rate limits, and keeps showing the last result when it hits a limit.
- It labels thin samples honestly. The config comments cite an audit against real repos.
- The UI code builds DOM nodes (no `innerHTML`) and is cross-checked by `verdict-policy.test.js`, which passes (3/3).

**Where it could do better** (recommendations, not changed):

1. **GitHub rate limits are the real ceiling.** Without a token, GitHub allows 60 core calls/hour and 10 search calls/minute per IP. One uncached repo verdict costs about 3–4 searches, so browsing 3 new repos in a minute rate-limits. An *optional* personal-access-token field in the popup (stored in `chrome.storage.local`, sent only to `api.github.com`) would raise this to 5,000 calls/hour. It needs a privacy-wording update, because the extension currently promises no identity is sent. I did not add it without your decision.
2. **Test coverage is thin.** Only the verdict policy is tested. `lib/prs.js`, `lib/claims.js`, `lib/mypr.js` and `lib/url.js` hold the judgement logic and have no tests. Adding fixtures from the audited repos mentioned in `config.js` would protect it.
3. **The verdict is a heuristic.** Private org members count as outsiders (the code says so), and the sample is capped at about 100 PRs per window. The panel already says this. Keep that wording prominent.
4. **GitHub's DOM changes without notice.** `content.js` (merge-box text, header text) and the PR tools depend on GitHub's markup. I could not test against live GitHub. Add a smoke test you run before each release.

## 3. What I fixed

### API (`api/`)

| Problem found | Fix |
| --- | --- |
| **Data-loss bug:** a parse error was treated as "empty database", and the next write overwrote every user's data. | `store.js`: unreadable file is an error and is never replaced. |
| Non-atomic, un-serialised read-modify-write; concurrent saves lost each other's changes or corrupted the file. | Serialised queue and atomic temp-file + rename. Tested with 25 concurrent writes. |
| `server.js` was a second, **unauthenticated** server (trusted a client `X-User-Id` header, CORS `*`). | Replaced by a stub that starts the real server. |
| No input validation, no body limit; stored values were later rendered by the site and extension. | `validate.js`: whitelist, length limits, http(s)-only URLs, stage enum, record caps. 1 MB body cap (413). |
| Missing/short `SESSION_SECRET` silently fell back to a public dev secret in production (forgeable sessions). | Production refuses to start without a 32+ character secret. |
| CSRF-adjacent: `SameSite=None` cookie, any origin could try writes. | `PUT` requires `Origin` = site or the extension. Logout is POST-only. |
| OAuth failures returned raw JSON to the user's browser; state tracked in an unbounded in-memory `Map`. | Failures redirect to the site with `?auth_error=`. State is carried by the signed cookie only. |
| Unhandled errors could crash the process; every error returned 400. | Central error handler (4xx vs 5xx), timeouts on GitHub calls, graceful shutdown, security headers, a per-IP rate limit. |
| Extension re-"tracking" an item reset its stage/notes; saving a bookmark again wiped its description. | New `track` / `save-bookmark` actions refresh GitHub facts only. |
| Bookmark deletion from the extension actually deleted a *tracked item* with that id. | Added `delete-bookmark`. |

Tests: `api/tests/` — 12 passing. They cover auth/forgery, sanitising, origin checks, concurrency, corruption safety, and the extension bridge running against the real API.

### Website (`frontend/`)

| Problem found | Fix |
| --- | --- |
| **Crash:** the dashboard assumed `item.labels.join(...)`, but the extension saves `tags`. Any item tracked from the extension would blank the page. | Records are normalised from both shapes (`lib/workspace.ts`). |
| Hard-coded "Good morning, Jaswanth", a fixed date, fake "+2 this week / 42% / 1 shipped" stats, and a hard-coded second user ("Jaswanth Kumar") in the sidebar. | Real values: signed-in login, today's date, counts computed from data, a checklist the user ticks. |
| Heavy `document.querySelector`/`innerHTML` DOM patching from React effects (fragile, injected unescaped login into HTML). | Replaced by normal React components; text is escaped. |
| Corrupted characters (`""`, `'`, `-` in place of ✓ ✦ → ↗ etc.). | Fixed. |
| Bookmark links built as `https://${url}` (broken for full URLs; unsafe for odd schemes). | `safeHref` allows http(s) only; URLs are normalised on save. |
| Any API error looked like "signed out". Cold-starting Render looked like a broken login. | Separate "can't reach Repo Lens" screen with Retry. OAuth errors are shown. |
| Whole-workspace overwrite on every change (could erase items the extension had just saved). | Per-record optimistic writes with rollback by re-sync. It also refreshes when the tab regains focus. |
| Placeholder controls that did nothing (filter, "⋯", help `?`, search icon); GitHub-scan switch that wrote to the *website's* localStorage, which the extension never reads. | Real stage filter, delete, stage selector. Fake switch removed. The real one is in the extension popup. |
| `window.prompt` for custom programs, which were lost on reload. | Proper dialog; custom paths and checklist ticks persist in the browser. |
| Dead code: login/register pages, empty components, unused CSS/assets, `react-router-dom`. | Removed. |
| 15 `npm audit` findings (2 critical). | `npm audit fix`: 0 vulnerabilities. |
| Accessibility. | Dialogs have roles and Escape; labelled controls; `aria-current`; keyboard-operable program cards; reduced-motion respected. |
| Landing page said "Public data" on a sample panel. | Labelled "Sample data". Dead "Programs" anchor removed. |
| No security headers. | `frontend/vercel.json` adds CSP, nosniff, frame-deny, referrer policy. Update the CSP `connect-src` if the API URL changes. |

### Extension (`extension/`)

| Problem found | Fix |
| --- | --- |
| **HTML injection:** the popup put page titles (attacker-controlled) into `innerHTML`. | The popup builds DOM with `textContent`. |
| Track/Save bar was set up once per full page load. After GitHub's in-page navigation it kept the *previous* issue's id, so the next click saved the wrong item. | The bar re-reads the live page and re-mounts on navigation. |
| PR tools only loaded if the first page was a PR; the toolbar stayed after leaving the PR. "+/− lines" could not be undone; lazily loaded files were never hooked. | Script runs everywhere, shows the toolbar only on review pages, toggles lines, hooks new files, debounced observer. |
| Copy button could copy its own "Copy" text, or duplicate lines. | Fixed. Mutation work is limited to once per frame. |
| Overlapping fixed bars (Track bar vs Repo Lens rail). | Stacked. |
| Local workspace and server were never reconciled. Items saved signed-out were stranded forever. Concurrent local writes could lose one. | Offline queue: saved locally, uploaded on the next signed-in read, cleared on success. |
| Messages with a non-string `type` threw in the worker. | Guarded. |
| Over-broad `tabs` permission. | Replaced by `activeTab` (all the popup needs). Added `minimum_chrome_version`. |
| Fake sample data in the legacy popup; URLs hard-coded in two places. | Legacy files removed. URLs live in `repolens-config.js`. |
| Packaging script listed files by hand (a missing file would ship a broken extension) and wrote backslash zip paths. | Packs everything except tests/docs, validates every file the manifest references, forward-slash zip paths. `repolens-extension.zip` was rebuilt. |

### Design pass (3D redesign)

| Area | Change |
| --- | --- |
| Theme | New `frontend/src/theme.css`: obsidian glass surfaces, chrome serif display type (Bodoni Moda), mint/violet light. Inspired by the mood of batsy.pages.dev (palette and tone only; no code or assets copied). |
| 3D scene | `components/LensScene.tsx`: dependency-free canvas wireframe lens (3 gyro rings, core, 46 orbiting nodes), follows the pointer, pauses when the tab is hidden, still frame under reduced motion. Used on the landing and sign-in screens. |
| Card tilt | `lib/useTilt.ts`: one delegated listener gives cards perspective tilt and a pointer-following highlight (disabled on touch and reduced motion). |
| Popup | `extension/popup.css` rewritten: glass cards that tilt, a CSS-3D spinning lens mark, restyled controls. Cards were verified to show a hostile title as plain text. |
| On-page panel | Only a faint glow on the mark: the panel is a fixed 28px line that adopts GitHub's own theme colours, so a restyle would shift the page. |
| README + assets | Rewritten README (feature tables, architecture diagram, screenshot grid), animated SVG banner (`docs/repolens-banner.svg`, honours reduced motion), and re-captured screenshots in `docs/screenshots/`. |

### Docs
`deployment.md`, `api/README.md`, `extension/README.md`, `README.md` and `api/.env.example` were updated. The old text referred to a hard-coded localhost endpoint and local-only dashboards that no longer exist.

## 4. Verification run

- `api`: `npm test` — 12/12 pass.
- `extension`: `node --test tests/verdict-policy.test.js` — 3/3 pass; `node --check` passes on every extension file.
- `frontend`: `npm run build` and `npm run lint` — clean; `npm audit` — 0 vulnerabilities.
- Checked in headless Edge against a mock API: landing page (desktop and 500 px wide), dashboard overview / tracked work / programs, and the popup, including data in the legacy and extension shapes. Screenshots in `docs/screenshots/` come from these runs.

## 5. What I could not verify — please check before release

1. **The extension was not loaded in a real browser.** The workspace bridge is tested against the real API in Node, but content-script behaviour on live GitHub (badge, PR tools, Track bar) is untested. Load it unpacked and walk through a repo, an issue, a PR and a PR "Files" page.
2. **The live OAuth round trip** (GitHub → Render → Vercel) was not run. The code paths are covered by tests up to the GitHub call.
3. **Mobile layout:** checked at 500 px wide only (landing). The dashboard on a phone, and anything narrower, is unchecked.
4. The interactive dashboard flows (add dialog, delete, stage change) were type-checked and reasoned through but not clicked through in a browser.
5. The 3D tilt and lens-follow effects need a real mouse; headless screenshots only show them at rest. Check performance on a low-end laptop.
6. Bookmarks view and the add/custom-program dialogs were restyled but not screenshotted.

## 6. Remaining risks and recommendations

- **Storage:** a single JSON file is fine for one Render instance with a persistent disk. Free Render instances sleep (the first request after idle is slow) and have no persistent disk. Move to Postgres before real users.
- **Third-party cookies:** the site (Vercel) and API (Render) are different sites. Browsers that block third-party cookies will break sign-in. The reliable fix is to serve both under one registrable domain (`app.example.com` / `api.example.com`).
- **Secrets:** `api/.env` holds live-looking GitHub OAuth credentials. It is git-ignored and not tracked, but rotate the client secret if that file was ever shared.
- **Tracked binary:** `repolens-extension.zip` is committed; consider building it in CI/releases instead.
- **Privacy policy:** the store listing needs one (workspace data goes to your API when signed in).
- **Duplicated program data:** `shared/programs.json` is not actually used by the website (its copy is hard-coded in `frontend/src/data/programs.ts`). I did not import it, because Vercel builds from `frontend/` and could not see a file outside it. Move the data into the frontend or restructure the build.
- Checklist ticks and custom programs are per-browser, not synced. The API only stores the selected program name.
- Admin items outside this task: the in-memory rate limiter is per instance; there is no automated backup of the JSON file.
