# DIS — Signal Room

A SvelteKit prototype for a timed surveillance and target identification game. On launch, the DIS terminal boots, then starts a two-minute mission clock. Players inspect the aerial camera feed and compare a visual match with the intelligence briefing.

## Run locally

```bash
npm install
npm run dev
```

## Current prototype

- DIS startup animation and grey/orange visual theme
- Responsive surveillance terminal with aerial terrain, camera HUD, crosshairs, and a target lock
- Intelligence briefing panel with vehicle, location, direction, and occupant details
- Two-minute countdown that starts after terminal startup
- Feed recalibration and zoom controls
- Target confirmation and timeout states

## Main files

- `src/routes/+page.svelte` — terminal layout, timer, and mission state
- `src/routes/app.css` — theme, camera feed, HUD, and responsive styling
