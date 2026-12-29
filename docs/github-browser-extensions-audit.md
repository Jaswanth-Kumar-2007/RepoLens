# GitHub Browser Extensions collection audit

Reference: https://github.com/collections/github-browser-extensions

The collection includes navigation tools such as Octotree, review helpers such as Pretty Pull Requests and Do Not Merge WIP, mention highlighting, code-copy helpers, notifications, repository metadata, omnibox commands, hovercards, and interface simplification.

Repo Lens now adds the useful low-risk contributor/reviewer features:

- Native PR review controls from the Pretty Pull Requests audit: file folding, regex collapse, line-type folding, whitespace mode, file tree, and tab cycling.
- Code-block copy buttons for GitHub file views, comments, and markdown.
- Current-user mention highlighting in issue and pull request discussions when GitHub exposes the signed-in login locally.
- A small Repo Lens quick-actions rail with Copy page URL and Focus search.

Features intentionally not copied from the collection:

- Notifications, Gmail integrations, omnibox commands, and broad host permissions require additional authentication and privacy scope.
- Fun visualizers and personal-name substitutions do not improve the contributor workflow.
- Large navigation replacements are outside the current core loop; Repo Lens already provides tracked work, bookmarks, program guidance, and a focused PR file tree.

All additions are read-only on GitHub and use native MV3 content scripts. No third-party collection code or dependencies were copied.
