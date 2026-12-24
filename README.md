# DisGame

A small SvelteKit prototype for a document inspection game. The first playable loop presents an applicant passport, shows the day’s entry rule, and lets the player admit or deny entry. Decisions update the shift score and reveal a short explanation before the next applicant.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build, run `npm run build`.

## Project structure

- `src/routes/+page.svelte` — inspection desk and decision loop
- `src/routes/app.css` — responsive visual style
- `src/lib/cases.js` — sample applicants and daily rule
- `svelte.config.js` / `vite.config.js` — SvelteKit and Vite setup

## Next steps

1. Replace sample cases with the game’s actual story and document rules.
2. Add a title screen, shift summary, and persistent save data.
3. Split documents and rule checks into reusable components as the flow grows.
4. Connect the GitHub repository to Vercel and deploy with the default SvelteKit build settings.
