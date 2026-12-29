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
npm test

cd ../extension
node --test tests/verdict-policy.test.js
```

Keep all secrets out of Git. The committed `.env.example` files are templates only.

## Real URL values after hosting

The production domains for this deployment are already filled in below. If you later change the Vercel project domain or Render service name, update every matching value before redeploying.

| Value | What to copy | Example shape | Where it is used |
| --- | --- | --- | --- |
| Frontend origin | Vercel **Domains** value, without a path or trailing slash | `https://repo-lens-chi-two.vercel.app` | `WEB_ORIGIN`, GitHub OAuth Homepage URL |
| Backend origin | Render service **onrender.com** URL, without a path or trailing slash | `https://repolens-whz8.onrender.com` | API health checks, extension host permission |
| Frontend API URL | Backend origin plus `/api` | `https://repolens-whz8.onrender.com/api` | Vercel `VITE_API_URL` |
| OAuth callback | Backend origin plus `/api/auth/github/callback` | `https://repolens-whz8.onrender.com/api/auth/github/callback` | `GITHUB_REDIRECT_URI`, GitHub OAuth callback |
| Extension workspace URL | Backend origin plus `/api/workspace` | `https://repolens-whz8.onrender.com/api/workspace` | `extension/repolens-config.js` |

Use `https://repo-lens-chi-two.vercel.app` for the production OAuth app, not a temporary Vercel preview URL. Vercel preview URLs should use a separate Preview `VITE_API_URL` and a separate OAuth app if you need preview login testing.

The real production values will look like this after replacing the example domains:

```text
# Vercel environment variable
VITE_API_URL=https://repolens-whz8.onrender.com/api

# Render environment variables
WEB_ORIGIN=https://repo-lens-chi-two.vercel.app
GITHUB_REDIRECT_URI=https://repolens-whz8.onrender.com/api/auth/github/callback
DATABASE_PATH=/var/data/workspaces.json
```

If Vercel or Render assigns a different project/service name, use that assigned URL exactly. A wrong subdomain, an extra path, or a trailing slash mismatch can break CORS or OAuth.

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
GITHUB_REDIRECT_URI=https://repolens-whz8.onrender.com/api/auth/github/callback
SESSION_SECRET=replace-with-a-long-random-production-secret
WEB_ORIGIN=https://repo-lens-chi-two.vercel.app
ALLOW_DEV_IDENTITY=false
DATABASE_PATH=/var/data/workspaces.json
```

In production the API refuses to start unless `SESSION_SECRET` is at least 32 characters. The built-in rate limiter trusts `X-Forwarded-For` automatically in production (override with `TRUST_PROXY=false`). Do not set `ALLOW_DEV_IDENTITY=true` in production. That option accepts a caller-provided identity and is only for local API testing.

### GitHub OAuth application

Create or edit a GitHub OAuth App in GitHub Developer Settings:

1. Set **Homepage URL** to `https://repo-lens-chi-two.vercel.app`.
2. Set **Authorization callback URL** to `https://repolens-whz8.onrender.com/api/auth/github/callback`.
3. Copy the client ID and client secret into Render. Never put the client secret in Vercel, the extension, or browser JavaScript.

### How to get the GitHub client ID and client secret

The API uses a GitHub **OAuth App** for the â€œSign in with GitHubâ€ flow. Do not create a personal access token for this setup.

#### Create a local-development OAuth App

1. Sign in to GitHub.
2. Open **Settings â†’ Developer settings â†’ OAuth Apps**.
3. Select **New OAuth App** or **Register a new application**.
4. Enter values similar to these:

   ```text
   Application name: Repo Lens Local
   Homepage URL: http://localhost:5173
   Application description: Local Repo Lens development login
   Authorization callback URL: http://localhost:8787/api/auth/github/callback
   ```

5. Select **Register application**.
6. On the application page, copy the **Client ID**. This is `GITHUB_CLIENT_ID`.
7. Select **Generate a new client secret**, complete any GitHub confirmation, and copy the secret immediately. This is `GITHUB_CLIENT_SECRET`.
8. Put both values only in `api/.env` for local development. Do not commit that file or paste the secret into Vercel, the extension, or frontend source.

The local `.env` should contain:

```text
GITHUB_CLIENT_ID=your_local_client_id
GITHUB_CLIENT_SECRET=your_local_client_secret
GITHUB_REDIRECT_URI=http://localhost:8787/api/auth/github/callback
SESSION_SECRET=your_local_session_secret
WEB_ORIGIN=http://localhost:5173
ALLOW_DEV_IDENTITY=false
DATABASE_PATH=./data/workspaces.json
```

#### Create the production OAuth App

Use a separate OAuth App for production so local credentials and production credentials are not mixed:

```text
Application name: Repo Lens
Homepage URL: https://repo-lens-chi-two.vercel.app
Authorization callback URL: https://repolens-whz8.onrender.com/api/auth/github/callback
```

Copy its **Client ID** and newly generated **Client secret** into the Render service as `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`. The production callback must match exactly in both places:

```text
GITHUB_REDIRECT_URI=https://repolens-whz8.onrender.com/api/auth/github/callback
```

If you add a custom frontend or API domain later, update the OAuth App and the matching Render variables before redeploying. A callback mismatch produces a GitHub redirect or `redirect_uri_mismatch` error.

#### Generate `SESSION_SECRET`

`SESSION_SECRET` signs the `repolens_session` cookie. Generate it locally and paste the output into Render; do not use the example value.

PowerShell with Node.js:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

PowerShell with OpenSSL:

```powershell
openssl rand -base64 32
```

Use a different secret for local, preview, and production. Changing the production secret signs out existing users, which is expected after a credential rotation.

#### Verify the credentials

Start the API locally:

```powershell
cd api
npm start
```

Open `http://localhost:8787/api/health`. It should return `ok: true`; after the OAuth variables are loaded it should also return `authConfigured: true`.

To test the login flow locally, open `http://localhost:5173`, start the GitHub sign-in action, approve the requested `read:user` access, and confirm GitHub returns to:

```text
http://localhost:5173
```

The client secret remains on the API server. The browser receives only the server-validated session cookie.

After the deploy finishes, open:

```text
https://repolens-whz8.onrender.com/api/health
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
VITE_API_URL=https://repolens-whz8.onrender.com/api
```

The Render service URL for this deployment is `https://repolens-whz8.onrender.com`. Do not include `/api` in `WEB_ORIGIN`; include `/api` only in `VITE_API_URL`.

Redeploy after adding or changing a `VITE_` variable. Vite embeds these values into the browser bundle at build time; they are not server secrets.

Open the generated Vercel URL and verify:

- the landing page loads;
- `?view=dashboard` opens the dashboard (or the sign-in gate);
- the dashboard shows a clear "can't reach Repo Lens" screen with a retry button if the API is asleep or down;
- the browser network panel shows requests going to the Render API URL rather than `localhost`.

If a custom domain is added, change `WEB_ORIGIN` and the GitHub OAuth **Homepage URL** to that domain, then redeploy the API and website.

## 4. Production extension configuration

The extension's API and dashboard URLs live in one file, `extension/repolens-config.js`:

```js
apiBase: 'https://repolens-whz8.onrender.com/api',
dashboardUrl: 'https://repo-lens-chi-two.vercel.app/?view=dashboard',
```

Change both values if you rename the Render service or Vercel project, then make sure `extension/manifest.json` lists the API origin in `host_permissions`:

```json
"host_permissions": [
  "https://github.com/*",
  "https://api.github.com/*",
  "https://repolens-whz8.onrender.com/*"
]
```

For local development, temporarily point `apiBase` at `http://localhost:8787/api` and add `http://localhost:8787/*` to `host_permissions`; revert both before packaging. Repackage from the repository root:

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

The API already sends `SameSite=None; Secure` when `WEB_ORIGIN` is an https URL and `SameSite=Lax` for local development. If a browser still rejects the cookie, it is blocking third-party cookies for `onrender.com`; the durable fix is to serve the API from a subdomain of the website's domain (for example `api.example.com`). Never weaken the cookie by removing `HttpOnly`.

## 6. Smoke-test checklist

Run this checklist against the deployed URLs:

- [ ] `https://repolens-whz8.onrender.com/api/health` returns a successful health response.
- [ ] The Vercel landing page loads over HTTPS.
- [ ] The dashboard shows the sign-in gate when signed out and your workspace after GitHub sign-in.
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

Check `apiBase` in `extension/repolens-config.js`, `manifest.json` host permissions, the extension service worker console, and the API CORS response. Rebuild the ZIP after every production endpoint change.

## References

- [Vercel Vite deployment](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel build settings](https://vercel.com/docs/builds)
- [Render web services](https://render.com/docs/web-services)
- [Render Node deployment](https://render.com/docs/deploy-node-express-app)
- [Render environment variables](https://render.com/docs/configure-environment-variables)
- [Render persistent disks](https://render.com/docs/disks)
- [GitHub: creating an OAuth App](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app)
- [GitHub: authenticating with an OAuth App](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authenticating-to-the-rest-api-with-an-oauth-app)


