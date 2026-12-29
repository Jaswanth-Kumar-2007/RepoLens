# Repo Lens API

Per-user workspace storage and GitHub OAuth sessions. Plain Node (no dependencies), file-backed JSON storage.

```powershell
cd api
Copy-Item .env.example .env   # then fill it in
npm start
npm test
```

## Endpoints

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/health` | liveness + whether OAuth is configured |
| GET | `/api/auth/github/start` | begins GitHub OAuth (signed `repolens_oauth_state` cookie) |
| GET | `/api/auth/github/callback` | always redirects to the website; failures add `?auth_error=` |
| GET | `/api/auth/me` | current session |
| POST | `/api/auth/logout` | clears the session (POST only) |
| GET | `/api/workspace` | `mode: "synced"` with a session, otherwise `mode: "local"` |
| PUT | `/api/workspace` | one change per request (below); requires a session |

`PUT` bodies: `{action:'upsert', item}` (replace/merge a tracked item), `{action:'track', item}` (extension: adds, or only refreshes GitHub facts so progress is never reset), `{action:'delete', id}`, `{bookmark}` / `{action:'save-bookmark', bookmark}`, `{action:'delete-bookmark', id}`, `{programs:[...]}`, and the bulk forms `{items}` / `{bookmarks}`.

## Safety properties

- All input is whitelisted and length-limited (`validate.js`); only http(s) URLs are stored; bodies over 1 MB get 413.
- Writes are serialised and the database file is replaced atomically (`store.js`); an unreadable file is an error, never silently reset.
- Cross-site writes are refused (Origin must be `WEB_ORIGIN` or the extension). Sessions are HMAC-signed, HttpOnly cookies.
- Production (`https` `WEB_ORIGIN` or `NODE_ENV=production`) refuses to start without a 32+ character `SESSION_SECRET`.
- A small per-IP rate limit (240 requests/minute). Behind a proxy such as Render set `TRUST_PROXY=true`.
- `ALLOW_DEV_IDENTITY=true` trusts an `X-User-Id` header. Local testing only.

The JSON file adapter suits a single instance with a persistent disk. Move to a managed database before running several instances.
