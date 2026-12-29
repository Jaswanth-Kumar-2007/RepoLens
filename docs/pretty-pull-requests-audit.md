# Pretty Pull Requests feature audit

Reference checkout: `https://github.com/brentyates/prettypullrequests`

Reference commit inspected: `bfc19daba7dbb12efc92dced53f86cac00f0c7d3`

Useful features carried into Repo Lens as a fresh Manifest V3 implementation:

- Collapse or expand individual changed files by clicking their header.
- Collapse all, expand all, and collapse files matching a regular expression.
- Hide added or removed lines while reviewing a diff.
- Toggle GitHub whitespace mode.
- Browse changed files in a compact file tree and jump to a file.
- Persist collapsed files for the current review URL.
- Optional backtick/tilde tab cycling through PR review tabs.

Repo Lens implements these in `extension/repolens-pr-tools.js` and `extension/pr-tools.css`. The old extension was Manifest V2 and depended on jQuery/jstree, so those dependencies were not copied into the shipped extension. Repo Lens keeps the behavior while using native DOM APIs, MV3 content scripts, and the Repo Lens visual identity.
