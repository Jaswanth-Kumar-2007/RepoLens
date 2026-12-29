<p align="center">
  <img src="docs/repolens-banner.svg" alt="Repo Lens — find the work worth doing" width="100%" />
</p>

<h3 align="center">A contributor compass for GitHub and open-source mentorship.</h3>

<p align="center">
  Understand a repository <em>before</em> you invest time, track the work you choose,<br />
  and keep your next contribution moving.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=101b2c" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Node.js-API-5FA04E?logo=nodedotjs&logoColor=white" alt="Node.js API" />
  <img src="https://img.shields.io/badge/Chrome%20%7C%20Edge-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white" alt="Manifest V3" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-73e0b4?logoColor=101b2c" alt="MIT License" /></a>
</p>

<p align="center">
  <a href="#-features">Features</a> ·
  <a href="#-screenshots">Screenshots</a> ·
  <a href="#-quick-start">Quick start</a> ·
  <a href="#-architecture">Architecture</a> ·
  <a href="#-verification">Verification</a> ·
  <a href="deployment.md">Deployment</a>
</p>

---

## ✨ What it does

Repo Lens pairs a **Manifest V3 Chrome/Edge extension** with a **companion website**.

| | |
| --- | --- |
| 🔎 **Before you contribute** | A one-line verdict on GitHub: does this repo merge outside PRs, how long do reviews take, is this issue already taken? |
| 🗂️ **While you contribute** | A private workspace for the issues and PRs you track, pages you bookmark, and the program you are preparing for. |
| 🧭 **Across programs** | Guided checklists for GSoC, LFX, Outreachy, Season of Docs, MLH, Hacktoberfest and your own custom paths. |

The extension is **read-only on GitHub**, works without an account, and caches aggressively to respect GitHub's rate limits.

## 🚀 Features

### 🔎 GitHub intelligence (extension)

- **Repository verdict** from outside-contributor PRs: merged / closed / waiting counts, typical time to merge, activity, beginner issues, and sample-size caveats.
- **Paused detection**: a repo that merged outside PRs before but has had none in the last 14 days is flagged *PAUSED* instead of *OPEN*.
- **Issue availability**: closed, assigned, linked PRs, recent and stale claims, and comment-based claim signals.
- **Your own PRs**: drafts, requested changes, approvals, failed checks, review bots, and how long is normal to wait.
- **Maintainer context** for a PR's author, only where the evidence supports it.
- **Careful networking**: public API only, request de-duplication, rate-limit awareness, retries, partial-data fallback, and last-known results.

### 🗂️ Contributor workspace (website + extension)

- **Track** issues and PRs from GitHub (one click) or by pasting a URL. GitHub state stays separate from *your* progress: `Saved → Working on it → PR submitted → Done`.
- **Bookmark** any web page with a title, description and tags. Saves are idempotent and never overwrite your edits.
- **Search, filter, update and delete** everything from the dashboard or the toolbar popup.
- **Signed in**: your workspace syncs through GitHub OAuth. **Signed out** (extension): saves stay in the browser and upload at your next sign-in.

### 🧭 Program preparation

- Official links, contribution steps and proposal guidance for GSoC, LFX Mentorship, Outreachy, Google Season of Docs, MLH Fellowship, Hacktoberfest and Rails Girls Summer of Code.
- Tickable checklist with real progress, and **custom programs** with your own link and steps.

### 🧰 GitHub productivity tools (extension)

- **PR diffs**: collapse/expand files, regex collapse, fold added or removed lines, whitespace mode, a changed-file tree, remembered collapse state, optional <kbd>`</kbd>/<kbd>~</kbd> tab cycling.
- One-click **copy** on code blocks, highlighted **@mentions of you**, and *Copy page URL* / *Focus search* quick actions.

### 🎨 Design

- A detailed **Features** section on the landing page, and a home page that recognises you once you are signed in.
- Obsidian glass theme with a chrome serif display face and mint/violet light.
- **3D**: an interactive wireframe lens on the landing and sign-in screens, pointer-driven card tilt, and a spinning CSS-3D mark in the popup.
- Respects `prefers-reduced-motion`, keyboard accessible, responsive down to phone widths.

## 📸 Screenshots

> The records below are demo data. No GitHub account is needed to view the public landing page.

<p align="center"><img src="docs/screenshots/landing-page.png" alt="Landing page with the interactive 3D lens" width="100%" /><br /><sub><b>Landing page</b> — interactive 3D lens, glass UI and chrome serif type</sub></p>

<p align="center"><img src="docs/screenshots/features.png" alt="Features section: nine cards describing the verdict, issue availability, PR tracker, tracked work, bookmarks, programs, review tools, sync and privacy" width="100%" /><br /><sub><b>Features</b> — what each part of Repo Lens does, in detail</sub></p>

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/dashboard-overview.png" alt="Dashboard overview" /><br /><sub><b>Dashboard</b> — overview with live stats and checklist</sub></td>
    <td width="50%"><img src="docs/screenshots/tracked-work.png" alt="Tracked work" /><br /><sub><b>Tracked work</b> — stage, filter, notes</sub></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/programs.png" alt="Programs" /><br /><sub><b>Programs</b> — guided contribution paths</sub></td>
    <td width="50%" align="center"><img src="docs/screenshots/extension-popup.png" alt="Extension popup" width="240" />&nbsp;<img src="docs/screenshots/mobile-landing.png" alt="Mobile landing page" width="240" /><br /><sub><b>Extension popup</b> and <b>mobile</b></sub></td>
  </tr>
</table>

## ⚡ Quick start

**Requirements:** Node.js 20+ and Chrome or Edge.

```powershell
# 1. API (GitHub OAuth + workspace storage)
cd api
Copy-Item .env.example .env      # fill in the GitHub OAuth values and SESSION_SECRET
npm start                        # http://localhost:8787

# 2. Website
cd ../frontend
npm install
npm run dev                      # http://localhost:5173
```

**Load the extension**

1. Open `chrome://extensions` or `edge://extensions` and enable **Developer mode**.
2. Choose **Load unpacked** and select the `extension/` folder.
3. Visit a GitHub repository, issue, or pull request.

> For local development point `apiBase` in [`extension/repolens-config.js`](extension/repolens-config.js) at `http://localhost:8787/api` (and add that origin to `host_permissions`). Revert before packaging.

**Package for release**

```powershell
powershell -ExecutionPolicy Bypass -File tools/package-extension.ps1
```

This validates every file the manifest references and writes `repolens-extension.zip` with `manifest.json` at the root and the third-party notice included.

## 🏗️ Architecture

```mermaid
flowchart LR
  GH[(GitHub public API)] -->|read-only, cached| EXT
  subgraph Browser
    EXT[MV3 extension<br/>verdicts · tracking · review tools]
    WEB[Website<br/>React + TypeScript + Vite]
  end
  EXT <-->|workspace + session cookie| API
  WEB <-->|workspace + session cookie| API
  API[Node API<br/>OAuth · validation · atomic JSON store] --> DB[(workspaces.json)]
  API -->|sign in| OAUTH[GitHub OAuth]
```

| Folder | Purpose |
| --- | --- |
| [`extension/`](extension) | MV3 extension: verdict engine (`lib/`), badge UI, popup, workspace bridge, PR/community tools |
| [`frontend/`](frontend) | Website: landing page, dashboard, 3D scene, program data |
| [`api/`](api) | Zero-dependency Node API with tests |
| [`shared/`](shared) | Workspace contract (stable IDs and record shapes) |
| [`tools/`](tools) | Packaging and icon scripts |
| [`docs/`](docs) | Banner, screenshots and audits |

Read more: [API](api/README.md) · [Extension](extension/README.md) · [Workspace contract](shared/workspace-contract.md) · [Deployment](deployment.md) · [Release notes](RELEASE_NOTES.md) · [Production report](PRODUCTION_REPORT.md)

## ✅ Verification

```powershell
cd frontend; npm run lint; npm run build
cd ../api; npm test
cd ../extension; node --test tests/verdict-policy.test.js
```

The API tests cover validation, sessions, origin checks, concurrent writes, corruption safety, and the extension's workspace bridge end to end. The extension tests cover the verdict policy.

## 🔒 Privacy and safety

- The extension never writes to GitHub and sends no identity to the GitHub API (`credentials: 'omit'`).
- Requested permissions: `storage` and `activeTab`; host access only to github.com, api.github.com and the Repo Lens API.
- Workspace data is only sent to the Repo Lens API when you are signed in.

## 🙏 Attribution

Repo Lens uses its own branding, wording, icons, website and extension UI. Third-party license terms are preserved in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md).

## 📄 License

Released under the [MIT License](LICENSE).
