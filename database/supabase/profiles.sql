-- VexoraPulse Supabase Schema (profiles + Row-Level Security)
-- Run in Supabase SQL Editor.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role text not null check (role in ('rider', 'ambulance', 'hospital_er', 'control_room', 'analyst')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Users can read only their own profile row
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Users can insert only their own profile row
create policy "profiles_insert_own"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

-- Users can update only their own profile row
create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);
