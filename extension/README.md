# Repo Lens browser extension

This Manifest V3 extension is read-only on GitHub. It injects a compact panel on public repository, issue, and pull request pages, uses the public GitHub API through a cached service worker, and provides a toolbar popup for tracked work, bookmarks, and programs.

## Load unpacked

1. Run the website with `cd ../frontend && npm run dev` and the local API with `cd ../api && npm start`.
2. Open `chrome://extensions` or `edge://extensions`.
3. Enable Developer mode, choose **Load unpacked**, and select this `extension` folder.
4. Visit a public GitHub repository, issue, or PR.

The panel degrades to an explanatory error state when GitHub is rate-limited or unavailable. It does not write to GitHub.
