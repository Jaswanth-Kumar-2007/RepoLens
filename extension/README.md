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
