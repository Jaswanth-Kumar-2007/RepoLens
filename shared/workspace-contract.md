# Shared workspace contract

Stable IDs are used across the website, extension, and API:

- GitHub issue: `github:issue:<owner>/<repo>#<number>`
- GitHub pull request: `github:pr:<owner>/<repo>#<number>`
- Bookmark: `bookmark:<normalized-http-url>`

Tracked records keep GitHub facts (`githubState`, `githubRefreshedAt`, `githubError`) separate from personal fields (`stage`, `notes`, `tags`, `linkedPr`, `programIds`). Bookmark saves are idempotent by normalized URL and merge edits into the existing record. The current local JSON adapter accepts record-level upserts/deletes and the production session owner comes from a signed GitHub OAuth session.
