# Repo Lens v1.0.0

Repo Lens v1.0.0 is the first release of the contributor workspace: a Chrome and Edge Manifest V3 extension plus a responsive website for understanding GitHub projects, tracking contribution work, saving useful pages, and preparing for open-source mentorship programs.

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
