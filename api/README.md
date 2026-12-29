# Repo Lens local API

The API provides persistent, per-user workspace storage for local development. It uses a JSON file adapter so the extension-to-dashboard flow can be exercised without an external database. Normal requests derive the owner from the signed `repolens_session` cookie created by the GitHub OAuth callback. Signed-out clients stay local; `ALLOW_DEV_IDENTITY=true` is an explicit local-only escape hatch for API testing.

```powershell
cd api
npm start
```

`GET /api/health`, `GET /api/workspace`, and `PUT /api/workspace` are available on port 8787. The write endpoint supports record-level tracked-item upserts/deletes, bookmark writes, and program selection. `/api/auth/github/start` begins OAuth when `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are configured. The file database is ignored by Git.
