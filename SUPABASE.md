# Slingshot Siege — Supabase auth setup

Sign-in for the game: **Continue with GitHub** + **email login codes**, with
stars/best scores synced per-account (table `user_progress`, row-level security
on). The game client is already built — it stays fully playable with auth
hidden until the two config values below are filled in.

## What's already done

- Game client (`angry-birds.html`): sign-in panel (HUD 👤 button), GitHub
  button, email-code flow, cloud save pull/push with best-of-both merge.
  Inactive while `SUPABASE_URL` / `SUPABASE_ANON_KEY` are empty.
- `supabase-setup.mjs`: one-shot automation (creates project, configures auth,
  applies the table + RLS, prints the keys).

## Steps

1. **Access token** — https://supabase.com/dashboard/account/tokens →
   *Generate new token* → paste it to ZCode (or run the script yourself):
   `node supabase-setup.mjs <token>`
2. The script prints `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and the GitHub
   callback URL. ZCode fills the two values into the game and redeploys.
3. **GitHub OAuth app** (~2 min) — https://github.com/settings/developers →
   *New OAuth App*:
   - Application name: `Slingshot Siege`
   - Homepage URL: `https://slingshot-siege-production.up.railway.app`
   - Authorization callback URL: *(the callback URL printed by the script)*
   - Register → copy Client ID → *Generate a new client secret* → copy it.
   - Give both to ZCode (or rerun with
   `GITHUB_CLIENT_ID=... GITHUB_CLIENT_SECRET=... node supabase-setup.mjs <token>`).
4. Done — "Continue with GitHub" goes live on the Railway site.

## Notes

- Email login codes work immediately after step 2 (no external app needed);
  GitHub needs step 3.
- OAuth redirects only work on an http(s) origin — sign in on the Railway URL,
  not from a local `file://` copy.
- Supabase free tier sends built-in emails at a limited rate (a few per hour
  per address) — plenty for a game.
- Redeploying after game edits: `cp angry-birds.html slingshot-siege/` then
  `railway up` from `slingshot-siege/`.
