# 🐦 Slingshot Siege

An Angry Birds–style physics game in a **single HTML file** — Matter.js physics,
5 levels, 7 bird types, TNT, cloud saves, and GitHub/email sign-in. Built with
**one prompt + iterations** in [ZCode](https://z.ai) on **GLM 5.3** (frontier
open-source model), deployed on Railway, authenticated with Supabase.

**▶ Live demo:** https://slingshot-siege-production.up.railway.app

The starting prompt is in [`PROMPT.md`](PROMPT.md) — copy it, paste it into your
agent, and follow along.

## Play it

Open `angry-birds.html` in any modern browser. That's it — no build step, no
dependencies to install (Matter.js and supabase-js load from CDN, so you need
internet). Drag a bird back from the slingshot and release; tap mid-flight for
abilities. `?demo=1` appended to the URL makes the game play itself.

## What's inside

| File | What it is |
|---|---|
| `angry-birds.html` | The whole game — engine, renderer, audio synth, UI (~1,700 lines) |
| `server.js` + `package.json` | 30-line Node server for cloud deploys (uses `$PORT`) |
| `game-test/harness.js` | Headless regression harness — runs the real game + real physics in node |
| `supabase-setup.mjs` | One-shot Supabase automation (project, auth config, DB + RLS) |
| `SUPABASE.md` | Auth setup checklist (GitHub OAuth + email codes) |
| `PROMPT.md` | The exact prompt that started the build |

Game features: slingshot with trajectory preview · wood/glass/stone/ice/TNT
structures · 7 bird types with tap abilities · helmeted pigs · golden bonus
fruit · 5 levels with 1–3 star scoring · level select with progress save ·
particles, screen shake, procedural sound · mouse + touch.

## Edit it

Open `angry-birds.html` — the code is organized into commented sections
(config, audio, engine, entities, levels, input, particles, rendering, game
state, UI, auth). Levels are plain data arrays; birds and materials are spec
tables. Add a level by appending to `LEVELS`.

Then verify you didn't break anything:

```bash
node game-test/harness.js
```

The harness stubs the DOM, loads the real game with the real Matter.js, and
plays it headless — it should print a full 5-level completion with `errors: 0`.

## Deploy it (Railway)

```bash
npm start                      # local check (http://localhost:8080)
npm i -g @railway/cli
railway login
railway init --name slingshot-siege
railway up
railway domain                 # get your public URL
```

Nixpacks detects the Node start script automatically. Free-tier accounts work
fine — it's one tiny server.

## Add accounts (Supabase)

Auth ships **disabled** (`SUPABASE_URL`/`SUPABASE_ANON_KEY` blank in the game).
To enable GitHub OAuth + email login codes with cloud save sync:

```bash
node supabase-setup.mjs <your-supabase-access-token>
# then follow SUPABASE.md for the 2-minute GitHub OAuth app
```

The script creates the project, points it at your deployed URL, applies the
`user_progress` table with row-level security, and prints the two values to
paste into `angry-birds.html`.

## License

MIT — take it, remix it, ship your own game. A star is appreciated.
