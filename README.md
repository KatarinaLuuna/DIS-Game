# DIS — Signal Room

A SvelteKit and Phaser surveillance-game prototype. Svelte owns the briefing, mission timer, and result UI. Phaser renders the large aerial map, moving vehicles, and camera controls.

## Run locally

```bash
npm install
npm run dev
```

## Current prototype

- DIS startup animation and grey/orange terminal interface
- A large realistic grayscale aerial map with a winding road, stream, fields, individual trees, and rural buildings
- WASD or touch-drag camera panning, mouse-wheel or pinch zoom, and map-edge bounds
- A subtle idle camera sway to suggest an aircraft feed
- Occasional brief horizontal signal-static bursts
- Zoom range that can pull back to nearly the full map
- Ten moving hand-drawn, oblique vehicle sprites: one matching target and nine decoys
- Vehicle paths follow the visible road, with reversed traffic mirrored to keep the vehicle upright
- The route stays hidden in normal play; append `?routeDebug` to the page URL or press `R` to show the traced road path while tuning it
- Press `T` for a full-screen live route editor: click to place vertices, double-click to finish, drag vertices to move them, click a segment to insert one, and use Delete/Backspace to remove the selected vertex. `C` copies coordinates; the on-screen controls work on touchscreens.
- Tap or click a vehicle to select it, then confirm it against the briefing
- Two-minute mission timer and success, mismatch, and timeout states

## Main files

- `src/routes/+page.svelte` — interface, timer, and mission state
- `src/routes/app.css` — terminal styling and camera HUD
- `src/lib/game/SurveillanceScene.js` — Phaser camera and moving target logic
- `static/maps/north-ridge-real.png` - aerial map artwork
- `static/sprites/oblique-vehicle-atlas.png` - target SUV and pickup sprite frames
- `static/sprites/decoy-vehicle-atlas.png` - sedan and panel van sprite frames
