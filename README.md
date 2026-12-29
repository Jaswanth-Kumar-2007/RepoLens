<p align="center">
  <img src="docs/repolens-banner.svg" alt="Repo Lens — find the work worth doing" width="100%" />
</p>

<h3 align="center">A contributor compass for GitHub and open-source mentorship.</h3>

Repo Lens helps first-time open-source contributors judge where to contribute, track their work, and prepare for mentorship programs in one place.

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

## 📖 Feature guide

This section describes what each control does in the shipped extension and website.

### Repository insight badge

On a public GitHub repository, Repo Lens adds a compact badge below the repository header. It samples outside-contributor pull requests from two time windows, checks older PRs when the sample is small, and reports:

- merged, closed, and still-waiting outside PRs;
- typical merge time when there are enough merged PRs;
- whether outside activity is recent, quiet, paused, or based on a small sample;
- contribution-guide and good-first-issue links when GitHub exposes them;
- the sample period, sample size, incomplete-search warnings, and team-check caveats.

The badge is not a promise that a PR will be accepted. Current access is shown separately in **Details**:

| Detail | Meaning |
| --- | --- |
| Issue intake | Whether GitHub reports repository Issues enabled or disabled. This is a repository setting, not proof that the current viewer can post. |
| PR submission | Whether the repository policy permits PR creation, restricts it to collaborators, or is unknown. |
| Your viewer access | Usually **Unknown**, because public scans intentionally do not send GitHub cookies or account credentials. |
| Maintainer policy | A link to a detected contribution guide, when available. Requirements are not invented from PR history. |
| Checked | The time the repository settings were read. Stale results are marked Unknown. |

Use the badge's **Refresh** button to run the normal cached worker request again. Rate limits, network failures, partial searches, and stale cached data are explained instead of being converted into an Open result. Historical merges remain historical evidence.

### Issues-list and issue pages

On an issues list, **Show open unassigned issues** opens GitHub's search for open issues with no assignee. It is a starting list, not a guarantee that an issue is free: open the issue to check linked PRs and possible claims. The repository details panel can also link to labelled good-first issues. On an individual issue Repo Lens checks public evidence for:

- open or closed state;
- assignment;
- a linked open or merged PR;
- recent claim-like comments;
- older claim signals with a warning that the claim may be stale;
- recommendations such as checking with a maintainer before starting.

Comment-based claims are labelled as possible signals. Repo Lens does not claim that a comment is an official assignment. It never creates, comments on, assigns, or closes an issue.

### Pull-request pages

On every public pull request page, Repo Lens shows the PR's GitHub state from GitHub's PR endpoint:

| State | What it means |
| --- | --- |
| Open | The PR is open for discussion and review. This does not mean it has been approved. |
| Draft | The PR is open, but its author has marked it as not ready for review. |
| Closed | The PR was closed without merging. |
| Merged | The PR's changes were merged. |

For the signed-in GitHub user's own open PR, Repo Lens also shows guidance when the public facts support it:

- draft or ready-for-review state;
- requested changes;
- approvals and review waits;
- failed checks;
- bot reviews and other review activity;
- a comparison with recent merge waits when there is enough repository evidence;
- maintainer-facing author facts, such as whether this is the author's first PR to the repository, when supported.

These are read-only hints. A PR's GitHub state is separate from **My progress** in the workspace. A PR can be Open on GitHub while your personal stage is Done, and changing your stage does not change the PR on GitHub.

### Track issue and Track PR

On a GitHub issue or PR, the floating Repo Lens action bar provides **Track issue** or **Track PR**. The current page is read again when the button is pressed, so GitHub's in-page navigation does not leave an old record behind.

Tracked records keep two independent states:

- **GitHub state**: Open, Closed, Draft, or Merged, based on GitHub facts;
- **My progress**: Saved, Working on it, PR submitted, or Done, based on your workspace.

Personal notes, tags, optional linked PRs, program associations, and progress are preserved when GitHub data refreshes. The same issue or PR has one stable record, so repeated tracking is idempotent.

You can also paste a public GitHub issue or PR URL into the dashboard. The URL is normalized so an issue cannot accidentally become a PR record.

### Save page and bookmarks

The extension popup's **Save this page** button saves the active HTTP(S) tab. GitHub issue and PR pages also have a **Save page** action. The website can save a URL directly.

Every bookmark supports:

- editable title and description;
- tags;
- optional program association;
- saved date;
- search, reopen, and remove;
- duplicate-safe saving that reopens the existing record without deleting its description.

URLs are restricted to HTTP(S), are stored as text, and are never fetched by the server just because they were saved. Query strings and fragments are retained for documentation and program links.

### Extension popup

The toolbar popup contains:

1. **GitHub scan** — turn all Repo Lens controls on GitHub pages on or off. Off hides the insight badge, Track/Save page buttons, review toolbar, code-copy buttons, mention highlights, Copy page URL, and Focus search. It does not delete workspace records or disable the popup's own Save this page button.
2. **Account** — see whether the workspace is local or signed in, sign in with GitHub for sync, or sign out.
3. **Tracked work** — open tracked issues and PRs and remove records.
4. **Bookmarks** — open saved pages and remove them.
5. **Programs** — see the selected contribution paths.
6. **Save this page** — save the active HTTP(S) tab with the tab title as the initial bookmark title.
7. **Open dashboard** — open the configured Repo Lens website rather than a localhost development URL in the release package.

The popup displays loading, empty, and service-unavailable states. A success label is shown only after the write completes.

### Focus search and Copy page URL

When GitHub scan is on, the small Repo Lens rail appears on GitHub pages and has two quality-of-life actions:

- **Copy page URL** copies the exact current GitHub URL to the clipboard. The button briefly changes to `Copied` or `Copy failed`.
- **Focus search** finds the search input GitHub currently renders, focuses it, and scrolls it into the middle of the viewport. It supports GitHub's general search field, query-builder search, and repository-filter search. If the current page has no recognized search field, it briefly says `No search here`; it does not create or submit a search.

The rail is read-only and does not collect the search text.

### Code-copy and mention helpers

On GitHub code and rendered file blocks, Repo Lens adds a **Copy** button. It copies only the source lines and avoids copying the button label itself. The button reports success or failure and never sends code to the Repo Lens server.

When GitHub exposes the current user's public login in the page, links mentioning that login are highlighted. This is a local visual cue only.

### Pull-request review toolbar

On PR Files changed, commit, and compare pages, the review toolbar provides:

- **Collapse all** and **Expand all** files;
- click a file header to collapse or expand that file;
- a regular-expression field and **Collapse match** to collapse files whose paths match the expression;
- **+ lines** to hide or show added lines;
- **− lines** to hide or show removed lines;
- **Whitespace** to toggle GitHub's `w=1` whitespace view;
- **File tree** to open a directory/file navigator and jump to a changed file;
- optional `` ` / ~ tabs`` cycling, which lets the backtick and tilde keys move through visible PR tabs when enabled.

Collapsed file paths and the tab-cycle preference are stored locally in the browser. Added/removed-line visibility resets when the page is reloaded. The toolbar follows GitHub's client-side navigation and disappears on non-review pages.

### Dashboard

The website has four workspace views:

- **Overview** — tracked count, saved-page count, shipped contribution count, recently updated work, current program, and checklist progress;
- **Tracked work** — search by title, repository, tags, or notes; filter by personal progress; change progress; open the GitHub item; and stop tracking;
- **Bookmarks** — search title, description, URL, or tags; open a saved page; and remove it;
- **Programs** — select a built-in program or create a custom contribution path.

The dashboard uses real workspace data, not permanent demo values. Signed-out records are labelled local in the interface. After sign-in, local records can be imported into the authenticated workspace, and record-level writes prevent one edit from replacing unrelated newer records.

### Program guidance

Program selection changes the current checklist and guidance rather than only changing a label. Built-in profiles include GSoC, LFX Mentorship, Outreachy, Google Season of Docs, MLH Fellowship, Hacktoberfest, and Rails Girls Summer of Code, each with an official source link and recommended steps. A custom profile can define its own official URL and checklist.

Checklist completion is stored per program, so switching from one program to another does not erase progress. A repository or bookmark can be associated with more than one path. Program deadlines and eligibility should always be confirmed at the linked official source.

### Sign-in, sync, and offline behavior

Public GitHub insight scans do not require Repo Lens sign-in. Sign-in is only needed to sync workspace data between the extension and website.

- GitHub OAuth is handled by the API; client bundles do not contain provider secrets.
- The server derives the workspace owner from the validated session, not from a caller-provided user ID.
- Signed-out extension records stay in `chrome.storage.local`.
- When a user signs in, local tracked records and bookmarks can be uploaded explicitly.
- Writes use record-level actions and stable IDs; duplicate saves do not create duplicates.
- If the API is unavailable, local data remains available and the UI reports the sync failure.
- Sign-out removes the authenticated view from the client; it does not delete local data unless the user removes it.

### Rate limits, cache, and failure states

Repo Lens uses GitHub's public API with `credentials: omit`. It caches repository, team, issue, PR, and guide lookups, deduplicates simultaneous requests, keeps a reserve below GitHub's limit, and retries rate-limited searches after GitHub's reset time.

The extension distinguishes:

- loading and slow responses;
- rate-limited requests;
- unavailable network/API responses;
- partial search results;
- stale cached results;
- missing current access policy;
- archived, disabled-issue, and collaborator-only repositories.

A failed lookup is never interpreted as a closed issue or an open contribution path. Cached results are labelled with the failure and their saved time. The extension's request guard is long enough for multi-request scans; if it expires, the worker may still finish and replace the temporary message, and the badge offers Refresh.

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
cd ../extension; node --test tests/*.test.js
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
