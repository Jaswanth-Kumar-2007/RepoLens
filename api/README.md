# Repo Lens local API

The API provides persistent, per-user workspace storage for local development. It uses a JSON file adapter so the extension-to-dashboard flow can be exercised without external credentials. `X-User-Id` scopes every workspace; replace this header with a verified GitHub session in production.

```powershell
cd api
npm start
```

`GET /api/health` and `GET /api/workspace` are available on port 8787. `PUT /api/workspace` supports tracked-item upserts, tracked-item deletes, bookmark writes, and program selection. The file database is ignored by Git.
