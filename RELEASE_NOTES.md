# Repo Lens v1.1.0

v1.1.0 is a production-hardening and redesign release. It fixes data-loss, security and sign-in problems in the API and website, makes the extension's verdicts more accurate, and gives the website and popup a new 3D "obsidian glass" look.

## Highlights

### More accurate verdicts
- **Paused detection.** A repository that merged outside PRs before but has had none in the last 14 days is now flagged **PAUSED** ("Merged before, but no outside PRs lately") instead of **OPEN**. It costs one extra GitHub search per repo refresh and only fires when the repo was clearly active before and the check is complete.
- **Badge fix.** The state tag (OPEN, QUIET, PAUSED, ...) no longer overlaps the headline; it is now a small pill sized to its text.

### Sign-in that works
- **No more shared rate limit.** The API now limits per real client (via `X-Forwarded-For` in production) with separate read and write budgets, so one busy period can no longer lock everyone out of signing in. A clear "too many requests" screen replaces a misleading error.
- **No more sign-in loop.** The website works in browsers that block third-party cookies: after GitHub sign-in the session is also handed over as a Bearer token. The home page now recognises you ("Open workspace · your-login").

### Website
- New **Features** section on the landing page: nine cards covering the repository verdict, issue availability, PR tracker, tracked work, bookmarks, program guidance, review tools, synced workspace and privacy.
- New **3D design**: an interactive wireframe lens, pointer-driven card tilt, dark glass dashboard and a chrome serif display face. Respects `prefers-reduced-motion`.
- Dashboard rebuilt as typed React components: real stats and greeting, per-record optimistic saves, stage filter and editing, delete, custom programs, persisted checklist progress, accessible dialogs, and a proper "can't reach the server" screen.
- Fixed a crash when items saved from the extension were opened in the dashboard, plus removal of hard-coded names and fake statistics.

### Extension
- Redesigned popup (glass cards, spinning CSS-3D lens mark) that renders page titles as plain text.
- Track / Save buttons always act on the page currently shown, even after GitHub's in-page navigation.
- Offline queue: saves made while signed out are uploaded at the next signed-in sync, and re-tracking never resets your progress.
- PR review tools load on any GitHub page, show only on review pages, and "+/- lines" can be toggled back.
- Smaller permission set: `activeTab` replaces `tabs`.

### API
- Atomic, serialised storage; a corrupt database file is now an error and is never overwritten.
- Input validation and length limits, http(s)-only URLs, 1 MB body limit, Origin checks on writes, logout is POST-only.
- Production refuses to start without a strong `SESSION_SECRET`.
- New record-level actions: `track`, `save-bookmark`, `delete-bookmark`.
- The old unauthenticated `server.js` was replaced by a stub that starts the real server.

## Upgrade notes

1. **Redeploy both the API (Render) and the website (Vercel).** The website now sends a Bearer token that older API versions do not accept.
2. Set a `SESSION_SECRET` of at least 32 characters on the API (a shorter value now prevents startup in production).
3. API and dashboard URLs for the extension live in `extension/repolens-config.js`; the manifest `host_permissions` must match.
4. Reload the extension. Cached verdicts are discarded automatically (cache key `repo:v15`).
5. Optional: `TRUST_PROXY=false` disables trusting `X-Forwarded-For` for rate limiting.

## Verification

- API: 15 automated tests (validation, sessions, Bearer auth, origin checks, per-client rate limits, concurrent writes, corruption safety, extension workspace bridge end to end).
- Extension: verdict tests including the paused state; `node --check` on every file; packaging script validates every file the manifest references.
- Website: production build, ESLint, `npm audit` (0 vulnerabilities), and headless Edge captures of the landing page, features, dashboard, programs, popup and mobile layout.
- Not covered: the extension on live GitHub, the live GitHub OAuth round trip, and phone-width dashboards.

---

# Repo Lens v1.0.0

Repo Lens v1.0.0 was the first release of the contributor workspace: a Chrome and Edge Manifest V3 extension plus a responsive website for understanding GitHub projects, tracking contribution work, saving useful pages, and preparing for open-source mentorship programs.

## Highlights

- Repository contribution insights for public GitHub repositories, including outside-contributor activity, merged and closed pull requests, waiting signals, typical merge-time context, sample-size caveats, contribution guides, and beginner-friendly issues.
- Issue context for assignments, linked pull requests, recent claims, older claim signals, and evidence-based next steps.
- Personal pull-request guidance for drafts, requested changes, approvals, failed checks, review waits, and maintainer-facing public author context.
- Read-only GitHub analysis with caching, retry and rate-limit handling, partial-data fallback, and last-refreshed information.
- Track GitHub issues and pull requests from GitHub or from the dashboard.
- Separate GitHub state from personal progress: Saved, Working on it, PR submitted, and Done.
- Workspace notes, labels, linked pull requests, program associations, and duplicate-safe tracked records.
- Save HTTP(S) pages with editable titles, descriptions, tags, and program associations.
- Search, edit, reopen, and remove tracked work and bookmarks.
- Local signed-out workspace behavior with optional authenticated sync through GitHub OAuth.
- Program guidance for GSoC, LFX Mentorship, Outreachy, general contribution paths, and custom profiles.
- Program checklists, official source links, application tasks, and private contribution-log workflows.
- GitHub pull-request review tools for file collapsing, bulk actions, regex matching, added/removed-line folding, whitespace mode, file-tree navigation, persistent collapsed state, and review-tab cycling.
- GitHub productivity tools for code copying, current-user mention highlighting, page-URL copying, and search focus.
- Responsive Repo Lens landing page and dashboard with deep navy, mint, violet, and amber visual language.
- Custom Repo Lens compass icon set with no reused product branding or icons.
- MIT-licensed project with required third-party license terms included in the release archive.

## Included files

- `repolens-extension.zip` — packaged MV3 extension with `manifest.json` at the archive root.
- `frontend/` — Vite and React companion website.
- `api/` — local Node API for workspace persistence and GitHub OAuth.
- `deployment.md` — Vercel frontend and Render backend deployment instructions.
- `THIRD_PARTY_NOTICES.md` — required third-party license and copyright notice.

## Installation

1. Download `repolens-extension.zip` from this release and unzip it.
2. Open `chrome://extensions` in Chrome or `edge://extensions` in Edge.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the unzipped extension folder.
5. Open a public GitHub repository, issue, or pull request.

The website can be hosted with the instructions in [`deployment.md`](deployment.md). Public GitHub insights work without an account. Workspace synchronization requires the API, GitHub OAuth configuration, and production extension API configuration described there.

## Verification

The v1.0.0 package was verified with:

- frontend TypeScript/Vite production build;
- frontend ESLint checks;
- extension JavaScript syntax checks;
- manifest JSON validation;
- extension ZIP inspection;
- local Edge captures of the landing page, dashboard, and mobile layout.

## Known deployment requirements

- Configure `VITE_API_URL` for the deployed website.
- Configure GitHub OAuth, `WEB_ORIGIN`, `SESSION_SECRET`, and persistent workspace storage on the API service.
- Update the extension workspace API endpoint and host permissions from local development to the deployed API before publishing the extension.
- Use persistent storage or a managed database for production workspace data; a temporary filesystem is not sufficient.

## License

Repo Lens is released under the MIT License. See [`LICENSE`](LICENSE) and [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).
