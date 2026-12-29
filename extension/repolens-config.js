// Where the Repo Lens website and API live. The only place these URLs are written
// down in the extension (the manifest's host_permissions must list the API origin).
(function (root) {
  'use strict';
  root.RepoLensConfig = Object.freeze({
    apiBase: 'https://repolens-whz8.onrender.com/api',
    dashboardUrl: 'https://repo-lens-chi-two.vercel.app/?view=dashboard',
  });
})(globalThis);
