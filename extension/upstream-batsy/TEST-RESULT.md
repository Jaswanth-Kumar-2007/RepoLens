# Imported Batsy verification

Source: https://github.com/KinjalGoswami68/batsy

Pinned commit: `77357ae75a1362d5a6efc2ecb9103f1489849c48`

The untouched upstream checkout was tested before import with:

```powershell
node --test
```

The imported suite reports 231 passing and 4 failing tests. The extension/core behavior tests pass, including repository sampling, outside-contributor classification, cache and rate-limit behavior, issue claims, own-PR guidance, maintainer context, URL parsing, and badge behavior. The four failures are two upstream website color assertions duplicated across the site checks (`colours below the hero` and `every text colour below the hero`). Repo Lens does not ship those upstream website assets or styles; its own landing page is implemented in `frontend/src/landing.css`.
