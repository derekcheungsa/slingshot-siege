# The One Prompt

This is the exact prompt that started the whole build — pasted once into
[ZCode](https://z.ai) running **GLM 5.3**. It produced a complete, playable
game in a single response; everything after this prompt was iteration
(new features, deploy, auth).

```text
Build a complete, playable Angry Birds–style physics game as a single self-contained HTML file.
No build step, no local assets — load any libraries from CDN so the game runs by opening the
file in a browser.

## Tech stack
Use Canvas 2D + Matter.js (CDN) for physics. This is a 2D game, so Three.js is unnecessary —
only use it if you can justify why 3D genuinely improves this game.

## Core gameplay
- Slingshot: click/touch-drag the bird back and release to launch. Show a dotted trajectory
  preview while aiming.
- Real physics: gravity, momentum, bounce, and block rotation/toppling.
- Destructible structures made of wood, stone, and glass blocks, each with different
  durability and a distinct visual break effect.
- Enemies ("pigs") that pop when hit hard enough or crushed by falling debris.
- 5 levels with distinct structure layouts and increasing difficulty.
- Limited birds per level; the level is failed if enemies remain when birds run out.
- Scoring: points per block destroyed and enemy popped, plus a bonus for unused birds.
  Award 1–3 stars per level based on score.

## UI / UX
- White/light background theme; colorful, high-contrast foreground objects so the main
  gameplay elements are clearly visible.
- HUD: level number, score, birds remaining, restart and mute buttons.
- Screens: start screen, level complete (with stars + next level), level failed (retry).
- Support both mouse and touch; canvas scales responsively to the window.

## Quality bar
- Smooth 60 FPS with a fixed physics timestep.
- Simple particle effects on impacts and destruction; subtle screen shake on big hits.
- No console errors; no placeholder or dead UI.
- Organize code into clearly commented sections: engine setup, entities, level definitions,
  input, rendering, game state.

When done, give me the full HTML file plus a one-paragraph note on how to run it.
```

## Why this prompt works

- **The tech decision is made for the model** ("Canvas 2D + Matter.js") instead of
  "whichever is best" — vague choices produce hedged output.
- **"Angry Birds–style" is expanded into an explicit mechanic list** — slingshot drag,
  trajectory preview, materials, fail/win conditions, stars. Without this you often get
  a launcher with no game around it.
- **The deliverable is scoped** — "single self-contained HTML file, CDN only".
- **There's an acceptance bar** — 60 FPS, no console errors, working screens — so the
  model has something concrete to verify instead of stopping at "it renders".

Everything shipped afterwards (TNT crates, four extra birds, helmeted pigs, golden fruit,
level select + stars, ice blocks, cloud saves, GitHub/email sign-in) came from short
follow-up prompts — see the README for the feature list.
