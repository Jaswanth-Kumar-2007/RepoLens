# Repo Lens

<p align="center">
  <img src="docs/repolens-banner.svg" alt="Repo Lens — find the work worth doing" width="100%" />
</p>

<p align="center">
  <strong>A contributor compass for GitHub and open-source mentorship.</strong><br />
  Understand a repository before you invest time, track the work you choose, and keep your next contribution moving.
</p>

<p align="center">
  <a href="https://github.com/Jaswanth-Kumar-2007/RepoLens/actions"><img src="https://img.shields.io/badge/build-Vite%20%2B%20TypeScript-646cff?logo=vite&logoColor=white" alt="Vite and TypeScript build" /></a>
  <a href="https://github.com/Jaswanth-Kumar-2007/RepoLens/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-73e0b4?logo=opensourceinitiative&logoColor=101b2c" alt="MIT License" /></a>
  <a href="https://github.com/Jaswanth-Kumar-2007/RepoLens"><img src="https://img.shields.io/badge/platform-Chrome%20%7C%20Edge-101b2c?logo=googlechrome&logoColor=73e0b4" alt="Chrome and Edge" /></a>
</p>

## What Repo Lens does

Repo Lens combines a Manifest V3 Chrome/Edge extension with a responsive companion website. It is designed for contributors who want context before starting work and a calm, useful place to manage the work afterward.

### GitHub intelligence

- Repository contribution signals based on outside-contributor PRs, sampling windows, merged/closed/waiting counts, typical merge time, activity, beginner issues, and sample caveats.
- Issue availability context for closed issues, assignments, linked PRs, recent claims, older claims, and possible comment-based claim signals.
- Own-PR guidance for drafts, requested changes, approvals, failed checks, review bots, and waiting context.
- Maintainer-facing public author context where the evidence supports it.
- Read-only public GitHub API usage with caching, request deduplication, rate-limit handling, retries, partial-data fallback, and last-known results.

### Contributor workspace

- Track GitHub issues and pull requests directly from GitHub or by pasting a URL into the dashboard.
- Keep GitHub state separate from personal progress: Saved, Working on it, PR submitted, and Done.
- Add notes, tags, linked PRs, and program associations.
- Save any HTTP(S) page with an editable title, description, tags, and program association.
- Search, edit, reopen, duplicate-safe save, and delete tracked work and bookmarks.
- Keep signed-out data local; sync through server-validated GitHub OAuth sessions when configured.

### Program preparation

- GSoC guidance with official source links, contribution steps, ideas-page context, and proposal preparation.
- LFX Mentorship guidance with official mentorship sources, prerequisites, and application tasks.
- Outreachy application stages, contribution steps, project links, and a private contribution log workflow.
- General contribution mode and custom program paths with editable links and checklists.
- Shared program/workspace contracts so the extension and website use the same identifiers.

### GitHub productivity tools

- PR diff file collapse/expand, bulk actions, regex matching, added/removed-line folding, whitespace mode, file tree navigation, persistent collapse state, and optional backtick/tilde tab cycling.
- One-click code copying from GitHub code blocks and file views.
- Current-user mention highlighting in issue and PR discussions.
- Copy-page-URL and Focus-search quick actions.

## Visual identity

Repo Lens uses a deep navy interface, mint primary accent, violet secondary actions, and amber status cues. The landing page demonstrates real Repo Lens surfaces while keeping sample data clearly labeled.

## Screenshots

These screenshots were captured from the local Vite build with Microsoft Edge headless mode. The sample records are clearly labeled demo data; no GitHub account is required to view the public landing page.

### Landing page

![Repo Lens landing page](docs/screenshots/landing-page.png)

### Contributor dashboard

![Repo Lens contributor dashboard](docs/screenshots/dashboard-overview.png)

### Responsive mobile layout

![Repo Lens mobile landing page](docs/screenshots/mobile-landing.png)

## Architecture

```text
Repo Lens website (React + TypeScript + Vite)
        │
        ├── shared program/workspace contract
        │
        ├── local browser workspace ── Chrome / Edge MV3 extension
        │                                  │
        │                                  └── read-only GitHub insights
        │
        └── local API / OAuth session ── persistent per-user workspace
```

## Technology stack

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=101b2c" alt="React" />
  <img src="https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Node.js-local_API-5FA04E?logo=nodedotjs&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/GitHub_REST_API-read--only-181717?logo=github&logoColor=white" alt="GitHub REST API" />
  <img src="https://img.shields.io/badge/Chrome%20%7C%20Edge-Manifest%20V3-4285F4?logo=googlechrome&logoColor=white" alt="Chrome and Edge Manifest V3" />
</p>

## Run locally

For production hosting, see [`deployment.md`](deployment.md) for the Vercel frontend and Render API setup.
Release details and the v1.0.0 installation checklist are in [`RELEASE_NOTES.md`](RELEASE_NOTES.md).

### Website

```powershell
cd frontend
npm install
npm run dev
npm run build
npm run lint
```

### Local API

```powershell
cd api
Copy-Item .env.example .env
npm start
```

The local API uses a JSON file adapter under `api/data/` for development. Signed-out clients keep their workspace locally. Configure `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI`, and `SESSION_SECRET` in `.env` to enable GitHub OAuth sync.

### Load the extension unpacked

1. Start the website and API.
2. Open `chrome://extensions` or `edge://extensions`.
3. Enable **Developer mode**.
4. Select **Load unpacked** and choose the `extension/` directory.
5. Visit a public GitHub repository, issue, pull request, or PR diff.

### Package the extension

```powershell
powershell -ExecutionPolicy Bypass -File tools/package-extension.ps1
```

This creates `repolens-extension.zip` with `manifest.json` at the archive root and the required third-party license notice.

## Verification

```powershell
cd frontend
npm run build
npm run lint

cd ../extension
node --test tests/verdict-policy.test.js
node --check background.js
node --check content.js
node --check popup-v2.js
```

The extension checks cover repository sampling, issue signals, PR guidance, caching, and the shared workspace contract.

## Attribution

Repo Lens uses its own branding, wording, icons, website, and extension UI. Third-party license terms are preserved in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). The extension also includes a native MV3 review toolkit and GitHub productivity tools.

## License

Repo Lens is released under the [MIT License](LICENSE). The packaged extension includes the required third-party notice under `licenses/`.
