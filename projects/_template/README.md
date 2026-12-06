# Project template

Copy this folder to `projects/<your-slug>/` (lowercase, dashes) and edit `collab.json`.
Folders starting with `_` are never built. See https://collab.gexex.net/PROJECTS.md

- No build step (plain HTML/JS): delete the `build` key and put files in `public/`.
- Vite / bundlers: keep `build`, set `base: './'` in vite.config, commit `package-lock.json`.
