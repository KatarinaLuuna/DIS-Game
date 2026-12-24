# DIS — Signal Room

A SvelteKit and Phaser surveillance-game prototype. Svelte owns the briefing, mission timer, and result UI. Phaser renders the large aerial map, moving vehicles, and camera controls.

## Run locally

```bash
npm install
npm run dev
```

## Current prototype

- DIS startup animation and grey/orange terminal interface
- A large grayscale rural map with roads, a stream, fields, trees, and buildings
- WASD or touch-drag camera panning, mouse-wheel or pinch zoom, and map-edge bounds
- Separate moving utility-vehicle target and civilian decoy sprites
- Tap or click a vehicle to select it, then confirm it against the briefing
- Two-minute mission timer and success, mismatch, and timeout states

## Main files

- `src/routes/+page.svelte` — interface, timer, and mission state
- `src/routes/app.css` — terminal styling and camera HUD
- `src/lib/game/SurveillanceScene.js` — Phaser camera and moving target logic
- `static/maps/north-ridge.svg` — large map artwork
- `static/sprites/` — target vehicle artwork
