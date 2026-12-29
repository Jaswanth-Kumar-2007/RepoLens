# Repo Lens website

The companion website provides the Repo Lens landing page and workspace for tracked GitHub work, bookmarks, and contribution-program guidance.

## Run locally

```powershell
npm install
npm run dev
npm run build
npm run lint
```

Run the local persistence API in a second terminal with `cd ../api; npm start`, then load the extension from `../extension` in Chrome or Edge.

The site uses Repo Lens branding, original copy, custom compass icons, and a responsive light/dark visual system. Public repository insights remain available without an account; workspace sync is enabled when the API session is configured.
