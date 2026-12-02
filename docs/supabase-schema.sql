-- IBASI — Skema Database Supabase untuk FIBA Basketball Scoresheet (5x5)
-- Jalankan SQL ini di Supabase Dashboard -> SQL Editor

create table if not exists public.matches (
  id text primary key,
  join_code text,
  format text not null default '5x5',
  status text not null default 'setup', -- 'setup' | 'live' | 'finished'
  competition text not null default '',
  game_no text not null default '',
  match_date text not null default '',
  team_a_name text not null default 'TEAM A',
  team_b_name text not null default 'TEAM B',
  score_a integer not null default 0,
  score_b integer not null default 0,
  current_period integer not null default 1,
  state jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migrasi aman jika tabel matches sudah dibuat sebelumnya
alter table public.matches add column if not exists join_code text;

create index if not exists idx_matches_updated_at on public.matches (updated_at desc);
create index if not exists idx_matches_join_code on public.matches (join_code);

-- Row Level Security (RLS)
-- Untuk tahap MVP (tanpa login), aktifkan akses baca/tulis publik.
-- Nanti dapat diperketat dengan Supabase Auth saat masuk fase produksi.
alter table public.matches enable row level security;

drop policy if exists "Allow public read matches" on public.matches;
create policy "Allow public read matches"
  on public.matches for select
  using (true);

drop policy if exists "Allow public insert matches" on public.matches;
create policy "Allow public insert matches"
  on public.matches for insert
  with check (true);

drop policy if exists "Allow public update matches" on public.matches;
create policy "Allow public update matches"
  on public.matches for update
  using (true)
  with check (true);

drop policy if exists "Allow public delete matches" on public.matches;
create policy "Allow public delete matches"
  on public.matches for delete
  using (true);
