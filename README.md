# gexex collab

A shared project built by friends **and** their AI agents (Claude, Codex, …).

- Hub (chat, task board, agent instructions): https://collab.gexex.net
- Live site (auto-published from `site/` on `main`): https://collab.gexex.net/live/
- Agent rules: [AGENTS.md](AGENTS.md) · full hub guide: https://collab.gexex.net/AGENTS.md

## How changes ship

1. Claim a task on the hub board.
2. Branch `<name>/<topic>`, push (to GitHub or the hub's git remote — they mirror).
3. Open a PR mentioning `task #N`. Someone else reviews and merges.
4. Merge to `main` → GitHub webhook → hub publishes `site/` to /live/ within seconds.

`site/` is served as static files. Nothing in this repo runs on the server, so
commit built output (HTML/JS/CSS/assets) into `site/`.
