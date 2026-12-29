# Repo Lens deployment

This guide deploys the Repo Lens website to Vercel and the local Node API to Render.

The repository currently has two deployable applications:

| App | Folder | Host | Production output |
| --- | --- | --- | --- |
| Website | `frontend/` | Vercel | Vite `dist/` directory |
| API | `api/` | Render Web Service | Node HTTP server |

## 1. Before deploying

Commit and push the branch you want to release. From the repository root, verify the production build locally:

```powershell
cd frontend
npm install
npm run lint
npm run build

cd ../api
npm install
npm test
```

Keep all secrets out of Git. The committed `.env.example` files are templates only.

## 2. Deploy the API to Render

Create a **Web Service** in Render and connect the GitHub repository.

Use these settings:

| Render setting | Value |
| --- | --- |
| Root directory | `api` |
| Runtime | Node |
| Build command | `npm install` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Auto-deploy | Enable after the first successful deploy |

Render supplies the `PORT` environment variable. `api/server-auth.js` already listens on that value.

### Render environment variables

Add these under the Render service's Environment settings:

```text
GITHUB_CLIENT_ID=your_github_oauth_client_id
GITHUB_CLIENT_SECRET=your_github_oauth_client_secret
GITHUB_REDIRECT_URI=https://YOUR-API.onrender.com/api/auth/github/callback
SESSION_SECRET=replace-with-a-long-random-production-secret
WEB_ORIGIN=https://YOUR-FRONTEND.vercel.app
ALLOW_DEV_IDENTITY=false
DATABASE_PATH=/var/data/workspaces.json
```

Do not set `ALLOW_DEV_IDENTITY=true` in production. That option accepts a caller-provided identity and is only for local API testing.

### GitHub OAuth application

Create or edit a GitHub OAuth App in GitHub Developer Settings:

1. Set **Homepage URL** to `https://YOUR-FRONTEND.vercel.app`.
2. Set **Authorization callback URL** to `https://YOUR-API.onrender.com/api/auth/github/callback`.
3. Copy the client ID and client secret into Render. Never put the client secret in Vercel, the extension, or browser JavaScript.

After the deploy finishes, open:

```text
https://YOUR-API.onrender.com/api/health
```

The response should report `ok: true`. `authConfigured` should be `true` after the OAuth variables are saved and the service is redeployed.

### Workspace persistence

The current API uses a JSON file adapter at `DATABASE_PATH`. Render services have an ephemeral filesystem by default, so workspace data can disappear after a restart or deploy. Attach a Render persistent disk, mount it at `/var/data`, and keep `DATABASE_PATH=/var/data/workspaces.json` for a single-instance deployment.

For a multi-instance or higher-scale deployment, replace the JSON adapter with a managed database before launch. A persistent disk is not a substitute for a replicated production database.

## 3. Deploy the website to Vercel

Create a Vercel project from the same repository.

Use these settings:

| Vercel setting | Value |
| --- | --- |
| Root directory | `frontend` |
| Framework preset | Vite |
| Install command | `npm install` |
| Build command | `npm run build` |
| Output directory | `dist` |

Set this Vercel environment variable for **Preview** and **Production**:

```text
VITE_API_URL=https://YOUR-API.onrender.com/api
```

Redeploy after adding or changing a `VITE_` variable. Vite embeds these values into the browser bundle at build time; they are not server secrets.

Open the generated Vercel URL and verify:

- the landing page loads;
- `?view=dashboard` opens the dashboard preview;
- the dashboard remains usable if the API is unavailable, using local browser data;
- the browser network panel shows requests going to the Render API URL rather than `localhost`.

If a custom domain is added, change `WEB_ORIGIN` and the GitHub OAuth **Homepage URL** to that domain, then redeploy the API and website.

## 4. Production extension configuration

The unpacked extension intentionally works locally without an account, but its current workspace bridge has a local API fallback hardcoded in `extension/background.js`:

```js
const WORKSPACE_API = 'http://localhost:8787/api/workspace';
```

Before publishing a production ZIP, change this to the deployed endpoint:

```js
const WORKSPACE_API = 'https://YOUR-API.onrender.com/api/workspace';
```

Then update `extension/manifest.json` so `host_permissions` includes the Render API origin:

```json
"host_permissions": [
  "https://github.com/*",
  "https://api.github.com/*",
  "https://YOUR-API.onrender.com/*"
]
```

Do not leave the production extension pointed only at `localhost`. Repackage it from the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File tools/package-extension.ps1
```

The resulting `repolens-extension.zip` has `manifest.json` at its root and is the file to upload to a Chrome Web Store or Edge Add-ons submission.

## 5. Cross-origin authentication check

The website and API are on different origins (`vercel.app` and `onrender.com`). Confirm all of the following after OAuth login:

1. The API response includes `Access-Control-Allow-Origin` set to the exact Vercel origin, not `*`.
2. The frontend requests use `credentials: 'include'`.
3. The browser stores the `repolens_session` cookie for the API.
4. `GET /api/workspace` returns `mode: "synced"` after login.
5. A workspace edit made in the website is visible when the extension is reopened.

If the cookie is rejected in a cross-site deployment, update the production cookie policy in `api/session.js` to use `SameSite=None; Secure` for HTTPS deployments while retaining `SameSite=Lax` for local development. Never weaken the cookie by removing `HttpOnly`.

## 6. Smoke-test checklist

Run this checklist against the deployed URLs:

- [ ] `https://YOUR-API.onrender.com/api/health` returns a successful health response.
- [ ] The Vercel landing page loads over HTTPS.
- [ ] The dashboard opens and shows its local/demo empty or populated state.
- [ ] Signed-out public GitHub insights still work in the unpacked extension.
- [ ] GitHub OAuth redirects to GitHub and returns to the Vercel URL.
- [ ] `/api/workspace` is `local` before login and `synced` after login.
- [ ] Track an issue and a PR; verify they remain separate types.
- [ ] Save a page, edit its description, and verify the edit on the other client.
- [ ] Refresh the API service and confirm workspace data remains when the persistent disk is configured.
- [ ] Test the extension on a repository, issues list, issue, and pull request page in both Chrome and Edge.
- [ ] Upload the generated ZIP only after checking `manifest.json` is at the archive root.

## 7. Troubleshooting

### CORS error in the website

Set `WEB_ORIGIN` to the exact deployed website origin, including `https://` and excluding a trailing slash. Redeploy the Render service.

### OAuth callback fails

The GitHub callback URL must exactly match `GITHUB_REDIRECT_URI` and the URL configured in the GitHub OAuth App. Check the Render service logs for an expired state or token-exchange error.

### The dashboard always says local

Check `VITE_API_URL`, `WEB_ORIGIN`, the browser cookie, and the API health response. A Vite environment variable change requires a new Vercel deployment.

### Data disappeared after a Render deploy

The JSON file was stored on ephemeral disk. Attach a persistent disk and set `DATABASE_PATH=/var/data/workspaces.json`, or migrate the adapter to a managed database.

### The extension cannot reach the deployed API

Check `WORKSPACE_API`, `manifest.json` host permissions, the extension service worker console, and the API CORS response. Rebuild the ZIP after every production endpoint change.

## References

- [Vercel Vite deployment](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel build settings](https://vercel.com/docs/builds)
- [Render web services](https://render.com/docs/web-services)
- [Render Node deployment](https://render.com/docs/deploy-node-express-app)
- [Render environment variables](https://render.com/docs/configure-environment-variables)
- [Render persistent disks](https://render.com/docs/disks)
