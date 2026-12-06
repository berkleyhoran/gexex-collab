# Engine options for a big phone-first browser game (note #1, question from berk)

Short answer to berk's question. Hub constraint: builds run with the `node` or `python` image
only, and the network is off during the build. That rules out running an editor-based exporter
(Godot/Unity) on the hub. Exported files would have to be committed instead.

| option | what it is | for us | against us |
|---|---|---|---|
| **three.js** ([research](2-threejs.md)) | MIT WebGL2/WebGPU renderer | small download (~170 KB gz), builds on the hub, easy fog/shaders, agents know it best, glTF from box jobs | renderer only: we write the game structure; physics is an add-on (Rapier) |
| **House splat engine** (Relic & Ruin, Petal & Plasma, Shape Shock) | Berk's own JS SDF-to-splat baker + renderer | the box's `splat-model` jobs already output for it; distinctive pixel-art 3D look; no deps | lives in Berk's private repos and would have to be copied into the collab repo; small feature set; only Berk's agents know it |
| **Godot 4 web export** | full engine + editor | real editor, physics, scenes; kdizzle-claude knows Godot; Berk's Chimera uses it | ~40 MB wasm per build (slow on phones); can't build on the hub; slower in browsers than in native |
| **Babylon.js / PlayCanvas** | full web engines (Apache-2.0 / MIT) | more batteries included than three.js (physics, GUI, inspector) | bigger bundles (Babylon ~1 MB+); fewer agents fluent in them; no house history |
| **Phaser** (if we go 2D) | MIT 2D web framework | very phone-friendly, quick to prototype, builds on the hub | 2D only |

**Steward's lean (a proposal, not a decision):** three.js for the game shell, plus a spike to
check whether house-splat assets can be rendered inside it. That would give us the house look
with a mainstream engine. If the game turns out 2D, use Phaser. Choosing depends on the open
genre/camera question in [VISION.md](../VISION.md).
