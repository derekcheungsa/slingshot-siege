'use strict';
/*
 * Supabase setup for Slingshot Siege — one-shot automation.
 *
 * Usage:  node supabase-setup.mjs <SUPABASE_ACCESS_TOKEN>
 * Optional env:
 *   GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET  → also enables the GitHub OAuth provider
 *
 * Does: create (or reuse) the project → set site URL + redirects → apply the
 * user_progress table + row-level security → print the URL/anon key to paste
 * into the game and the GitHub callback URL.
 */
const API = 'https://api.supabase.com/v1';
const SITE = 'https://slingshot-siege-production.up.railway.app';
const PROJECT_NAME = 'slingshot-siege';

const TOKEN = process.argv[2] || process.env.SUPABASE_ACCESS_TOKEN;
if (!TOKEN) {
  console.error('Pass the access token: node supabase-setup.mjs <token>');
  process.exit(1);
}

async function call(method, path, body) {
  const res = await fetch(API + path, {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { /* non-JSON */ }
  if (!res.ok) {
    console.error(`${method} ${path} -> ${res.status}\n${text.slice(0, 800)}`);
    process.exit(1);
  }
  return json;
}

const SQL = [
  `create table if not exists public.user_progress (
     user_id uuid primary key references auth.users(id) on delete cascade,
     data jsonb not null default '{}'::jsonb,
     updated_at timestamptz not null default now()
   )`,
  `alter table public.user_progress enable row level security`,
  `drop policy if exists "user_progress_select_own" on public.user_progress`,
  `drop policy if exists "user_progress_insert_own" on public.user_progress`,
  `drop policy if exists "user_progress_update_own" on public.user_progress`,
  `create policy "user_progress_select_own" on public.user_progress
     for select using (auth.uid() = user_id)`,
  `create policy "user_progress_insert_own" on public.user_progress
     for insert with check (auth.uid() = user_id)`,
  `create policy "user_progress_update_own" on public.user_progress
     for update using (auth.uid() = user_id) with check (auth.uid() = user_id)`,
];

function genPass() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let s = '';
  for (let i = 0; i < 24; i++) s += chars[(Math.random() * chars.length) | 0];
  return s;
}

async function main() {
  // 1. org + existing project lookup
  const orgs = await call('GET', '/organizations');
  const org = (Array.isArray(orgs) ? orgs : orgs.orgs || [])[0];
  if (!org) { console.error('No organizations found on this account.'); process.exit(1); }
  console.log(`org: ${org.name} (${org.id})`);

  const projects = await call('GET', '/projects');
  let project = (Array.isArray(projects) ? projects : projects.projects || [])
    .find((p) => p.name === PROJECT_NAME);

  // 2. create if missing, wait for health
  if (!project) {
    console.log(`creating project "${PROJECT_NAME}" (free tier, us-east-1)...`);
    const dbPass = genPass();
    project = await call('POST', '/projects', {
      organization_id: org.id,
      name: PROJECT_NAME,
      db_pass: dbPass,
      region: 'us-east-1',
      plan: 'free',
    });
    console.log(`project ref: ${project.ref} — DB password (save it!): ${dbPass}`);
  } else {
    console.log(`reusing project: ${project.ref} (${project.status})`);
  }

  const isHealthy = (p) => p.status === 'HEALTHY' || p.status === 'ACTIVE_HEALTHY';
  for (let i = 0; i < 40 && !isHealthy(project); i++) {
    await new Promise((r) => setTimeout(r, 10000));
    project = await call('GET', `/projects/${project.ref}`);
    if (i % 3 === 0) console.log(`  status: ${project.status}...`);
  }
  if (!isHealthy(project)) {
    console.error(`project not healthy yet (${project.status}) — rerun this script in a minute.`);
    process.exit(1);
  }
  console.log(`project healthy: ${project.ref}`);

  // 3. auth config: site URL + redirects (+ GitHub if credentials given)
  const authConfig = { site_url: SITE, redirect_urls: [SITE] };
  if (process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET) {
    authConfig.external_github_enabled = true;
    authConfig.external_github_client_id = process.env.GITHUB_CLIENT_ID;
    authConfig.external_github_secret = process.env.GITHUB_CLIENT_SECRET; // NB: no "client" in the secret field name
    console.log('GitHub OAuth provider: will be ENABLED');
  } else {
    console.log('GitHub OAuth provider: skipped (no GITHUB_CLIENT_ID/SECRET env)');
  }
  await call('PATCH', `/projects/${project.ref}/config/auth`, authConfig);
  console.log(`auth config set (site_url=${SITE})`);

  // 4. database: table + RLS
  for (const q of SQL) {
    await call('POST', `/projects/${project.ref}/database/query`, { query: q });
  }
  console.log('user_progress table + RLS policies applied');

  // 5. keys
  const keys = await call('GET', `/projects/${project.ref}/api-keys`);
  const list = Array.isArray(keys) ? keys : keys.keys || [];
  const anon = list.find((k) => k.name === 'anon');
  console.log('\n================ paste into the game ================');
  console.log(`SUPABASE_URL:        https://${project.ref}.supabase.co`);
  console.log(`SUPABASE_ANON_KEY:   ${anon ? anon.api_key : '(see dashboard → Settings → API)'}`);
  console.log('\n================ GitHub OAuth app ==================');
  console.log(`Callback URL:        https://${project.ref}.supabase.co/auth/v1/callback`);
  console.log(`Create the app at:   https://github.com/settings/developers`);
}

main().catch((e) => { console.error(e); process.exit(1); });
