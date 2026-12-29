# Repo Lens browser extension

This Manifest V3 extension is read-only on GitHub. It injects a compact panel on public repository, issues-list, issue, and pull request pages, uses the public GitHub API through a cached service worker, and provides a toolbar popup for tracked work, bookmarks, and programs.

## Load unpacked

1. Run the website with `cd ../frontend && npm run dev` and the local API with `cd ../api && npm start`.
2. Open `chrome://extensions` or `edge://extensions`.
3. Enable Developer mode, choose **Load unpacked**, and select this `extension` folder.
4. Visit a public GitHub repository, issue, or PR.

The panel degrades to an explanatory error state when GitHub is rate-limited or unavailable. It does not write to GitHub.

## Implementation map

The extension runtime covers outside-contributor classification, two PR sampling windows, waiting and merge-time summaries, activity and beginner-issue links, issue claim signals, own-PR guidance, maintainer context, caching, retry/backoff, and partial-data fallback. `repolens-actions.js` adds Track issue, Track PR, and Save page actions. `popup-v2.html` and `popup-v2.js` show and edit the local or authenticated workspace. API and dashboard URLs are set in `repolens-config.js`.

Permissions: `storage`, and `activeTab` (only to read the current tab's address when you press **Save this page**). Host access is limited to github.com, api.github.com and the Repo Lens API.

The custom compass icon set is in `icons/`. Required third-party license terms are included in `../THIRD_PARTY_NOTICES.md` and copied into packaged releases.

## Pull request review tools

Repo Lens includes a native MV3 review toolbar: file collapsing, bulk and regex collapse, added/removed-line folding, whitespace mode, a changed-file tree, persistent collapsed state, and optional review-tab cycling. It also includes code-copy buttons, current-user mention highlighting, and quick actions.

## GitHub page tools in detail

### Focus search

The Repo Lens rail includes **Focus search** on GitHub pages. It looks for GitHub's rendered search controls (`input[placeholder*="Search"]`, the query-builder input, and the repository filter), focuses the first matching input, and scrolls it into view. It does not enter text, submit a query, or record the query. On a page without one of those controls it briefly reports **No search here**.

### Copy page URL

**Copy page URL** copies the current `location.href` using the browser clipboard. It reports success or failure in the button and does not send the URL to the API.

### Code and review helpers

Code blocks receive local Copy buttons. The review toolbar on PR file views, commits, and compare pages supports collapsing files, regular-expression file matching, added/removed-line visibility, GitHub whitespace mode, a changed-file tree, remembered collapsed paths, and optional backtick/tilde tab cycling. The toolbar follows GitHub's client-side navigation and is removed from ordinary pages.

### Popup controls

The popup's **GitHub scan** switch controls the GitHub page badge, Track/Save buttons, review toolbar, Copy page URL, Focus search, code-copy buttons, and mention highlights. Turning it off hides these page controls without deleting tracked work or bookmarks. The Tracked work, Bookmarks, and Programs tabs read the workspace bridge, while **Save this page** uses `activeTab` only after the user presses it. **Open dashboard** uses `repolens-config.js` and should point at the deployed website in a release build.

### PR status and issue search

On any public PR page, **Open** means the PR is awaiting a result, **Draft** means the author says it is not ready for review, **Closed** means it ended without a merge, and **Merged** means its changes were merged. This GitHub state is independent of your personal progress in the dashboard. Own PRs can also receive review guidance. The issues-list shortcut opens GitHub's open, unassigned issue search; inspect each issue for a linked PR or claim before starting.

### Status and timeout behavior

The repository badge separates historical PR outcomes from current issue intake, PR policy, viewer-specific access, and maintainer guidance. It shows Unknown for stale or unavailable access evidence. GitHub rate limits and partial results remain visible. A scan can make several sequential public API requests, so the page waits up to the configured message timeout; a slow message does not cancel the worker, and a later result can replace it. Use Refresh in the badge details panel to request the normal flow again.
