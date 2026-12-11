# Footy Bridge

A 3D AFL name-chain game. Two pillars show a player's name; type the missing name to build the bridge and send cars across. Rarer answers score more.

## Deploy (Cloudflare Pages)

The game is a single self-contained file: `index.html` (no build step, works offline).

- Framework preset: **None**
- Build command: *(leave empty)*
- Build output directory: `/`

## Source

`src/` holds the unbundled sources (`app.js`, `engine.js`, `gl.js`, `scene.js`, `music.js`, `data.js`, `style.css`, `template.html`) and the build scripts that produce `index.html`. Player data comes from AFL Tables (1970 onwards, plus Legends and Hall of Famers).
