-- =============================================================================
-- Mini Library — Supabase Schema
-- =============================================================================
-- Run this file in Supabase SQL Editor (https://supabase.com/dashboard → SQL Editor).
--
-- BOOTSTRAP ADMIN (after first login):
--   UPDATE profiles SET role = 'admin' WHERE id = '<YOUR_USER_UUID>';
--   Find your UUID in Authentication → Users.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 0. Helper: get current user's role without triggering RLS recursion
-- ---------------------------------------------------------------------------
create or replace function public.get_my_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid()),
    'member'
  )
$$;

-- ---------------------------------------------------------------------------
-- 1. profiles
-- ---------------------------------------------------------------------------
create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  role       text not null default 'member' check (role in ('admin', 'librarian', 'member')),
  full_name  text,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

-- Anyone authenticated can read their own profile
create policy "Users can read own profile"
  on profiles for select
  using (auth.uid() = id);

-- Admins can read all profiles (for the admin page)
create policy "Admins can read all profiles"
  on profiles for select
  using (public.get_my_role() = 'admin');

-- Allow insert so the app can bootstrap a profile row on first login
create policy "Users can insert own profile"
  on profiles for insert
  with check (auth.uid() = id);

-- Users can update their own profile but NOT change their role
create policy "Users can update own profile (not role)"
  on profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = public.get_my_role());

-- Admins can update any profile's role
create policy "Admins can update any profile"
  on profiles for update
  using (public.get_my_role() = 'admin');

-- ---------------------------------------------------------------------------
-- 2. books
-- ---------------------------------------------------------------------------
create table if not exists books (
  id             uuid primary key default gen_random_uuid(),
  title          text not null,
  author         text not null,
  isbn           text not null default '',
  published_year int,
  genre          text not null default 'Other',
  description    text not null default '',
  status         text not null default 'AVAILABLE' check (status in ('AVAILABLE', 'BORROWED')),
  borrower_name  text,
  due_date       text,
  ai_summary     text,
  ai_tags        text[] default '{}',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

alter table books enable row level security;

-- Any authenticated user can read books
create policy "Authenticated users can read books"
  on books for select
  using (auth.uid() is not null);

-- Only admin or librarian can insert
create policy "Admin/librarian can insert books"
  on books for insert
  with check (public.get_my_role() in ('admin', 'librarian'));

-- Only admin or librarian can update
create policy "Admin/librarian can update books"
  on books for update
  using (public.get_my_role() in ('admin', 'librarian'));

-- Only admin or librarian can delete
create policy "Admin/librarian can delete books"
  on books for delete
  using (public.get_my_role() in ('admin', 'librarian'));

-- ---------------------------------------------------------------------------
-- 3. updated_at trigger
-- ---------------------------------------------------------------------------
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists books_updated_at on books;

create trigger books_updated_at
  before update on books
  for each row
  execute function update_updated_at();
