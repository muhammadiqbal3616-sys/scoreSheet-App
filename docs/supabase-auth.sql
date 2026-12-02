-- IBASI — Skema Tabel User & Verifikasi Login Aman (Supabase)
-- Jalankan SQL ini 1 kali di Supabase Dashboard -> SQL Editor

create table if not exists public.app_users (
  id uuid primary key default gen_random_uuid(),
  username text unique not null,
  password_hash text not null,
  display_name text not null default 'Operator IBASI',
  role text not null default 'scorer',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Kunci tabel app_users dengan RLS ketat (tidak ada akses SELECT publik)
alter table public.app_users enable row level security;

-- Fungsi RPC aman untuk verifikasi login (hanya mengembalikan profil jika cocok)
create or replace function public.verify_app_login(
  p_username text,
  p_password_hash text
)
returns table (
  id uuid,
  username text,
  display_name text,
  role text
)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select u.id, u.username, u.display_name, u.role
  from public.app_users u
  where lower(u.username) = lower(trim(p_username))
    and u.password_hash = p_password_hash
    and u.is_active = true
  limit 1;
end;
$$;

grant execute on function public.verify_app_login(text, text) to anon, authenticated;

-- Masukkan akun operator acak awal (password disimpan sebagai SHA-256 hash)
insert into public.app_users (username, password_hash, display_name, role)
values (
  'ibasi_op669',
  'a0c9b4c533a4b00982903cbdbc8d802f4db60f78f652274b90156cafd0de478f',
  'Operator IBASI',
  'admin'
)
on conflict (username) do nothing;
