-- Top Server community profiles for the Sword x Staff ML Power Optimizer.
-- All writes go through the server-side /api/top-server route (secret key),
-- which runs the physics plausibility / outlier gate first. Clients only read.

create table if not exists public.top_server_profiles (
  id uuid primary key default gen_random_uuid(),
  device_token_hash text not null,
  character_name text not null check (char_length(character_name) between 2 and 32),
  server_tag text not null check (server_tag ~ '^S[1-9][0-9]{0,3}$'),
  class_branch text not null check (class_branch in ('knight', 'duelist', 'sorcerer', 'sage')),
  spend_tier text not null check (spend_tier in ('f2p', 'light', 'mid', 'whale')),
  level int not null check (level between 1 and 180),
  server_day int not null check (server_day between 1 and 400),
  combat_power bigint not null check (combat_power between 1000 and 150000000),
  stats jsonb not null,
  loadout jsonb not null default '{}'::jsonb,
  effective_dps_score double precision not null,
  cp_efficiency_score double precision not null,
  is_verified boolean not null default true,
  updated_at timestamptz not null default now(),
  unique (device_token_hash, server_tag, class_branch)
);

create index if not exists top_server_profiles_verified_dps_idx
  on public.top_server_profiles (effective_dps_score desc)
  where is_verified = true;

create index if not exists top_server_profiles_filter_idx
  on public.top_server_profiles (class_branch, server_tag, spend_tier)
  where is_verified = true;

alter table public.top_server_profiles enable row level security;

create policy "allow_public_read_verified"
  on public.top_server_profiles
  for select
  to anon, authenticated
  using (is_verified = true);

-- No insert/update/delete policies or grants for anon/authenticated:
-- only the server-side secret key (which bypasses RLS) may write.
revoke all on public.top_server_profiles from anon, authenticated;

-- Column-level read grant (device hash is never readable by clients).
grant select (
  id, character_name, server_tag, class_branch, spend_tier, level, server_day,
  combat_power, stats, loadout, effective_dps_score, cp_efficiency_score,
  is_verified, updated_at
) on public.top_server_profiles to anon, authenticated;

create view public.public_leaderboard_profiles
with (security_invoker = true) as
select
  id, character_name, server_tag, class_branch, spend_tier, level, server_day,
  combat_power, stats, loadout, effective_dps_score, cp_efficiency_score,
  is_verified, updated_at
from public.top_server_profiles
where is_verified = true;

grant select on public.public_leaderboard_profiles to anon, authenticated;
