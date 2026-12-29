# Repo Lens browser extension

This Manifest V3 extension is read-only on GitHub. It injects a compact panel on public repository, issue, and pull request pages, uses the public GitHub API through a cached service worker, and provides a toolbar popup for tracked work, bookmarks, and programs.

## Load unpacked

1. Run the website with `cd ../frontend && npm run dev` and the local API with `cd ../api && npm start`.
2. Open `chrome://extensions` or `edge://extensions`.
3. Enable Developer mode, choose **Load unpacked**, and select this `extension` folder.
4. Visit a public GitHub repository, issue, or PR.

The panel degrades to an explanatory error state when GitHub is rate-limited or unavailable. It does not write to GitHub.

## Implementation map

Repo Lens ships the pinned Batsy implementation under `upstream-batsy/` unchanged, including its MIT license, fixtures, and tests. The root extension runtime imports that behavior through `background.js`, `config.js`, `lib/`, `ui/`, `issue.js`, and `pr.js`, with visible strings and the badge mark rebranded for Repo Lens. The upstream logic covers contributor classification, two PR sampling windows, waiting and merge-time summaries, activity and beginner-issue links, issue claim signals, own-PR guidance, maintainer context, caching, retry/backoff, and partial-data fallback.

`repolens-actions.js` adds read-only Track issue, Track PR, and Save page actions. `popup-v2.html` and `popup-v2.js` read the local or authenticated workspace instead of hardcoded demo arrays. `LICENSE.batsy` and the complete `upstream-batsy/LICENSE` are included in release artifacts.

Pinned upstream commit: `77357ae75a1362d5a6efc2ecb9103f1489849c48`.

## Pull request review tools

Repo Lens also includes a native MV3 review toolbar inspired by [Pretty Pull Requests](https://github.com/brentyates/prettypullrequests): file collapsing, bulk and regex collapse, added/removed-line folding, whitespace mode, a changed-file tree, persistent collapsed state, and optional backtick/tilde review-tab cycling. See `docs/pretty-pull-requests-audit.md` for the feature audit and reference commit.

The broader [GitHub Browser Extensions collection](https://github.com/collections/github-browser-extensions) also informed the native code-copy buttons, current-user mention highlighting, and quick actions rail. See `docs/github-browser-extensions-audit.md` for the scope decision.
