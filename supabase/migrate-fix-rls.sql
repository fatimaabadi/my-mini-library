-- =============================================================================
-- Migration: Fix infinite recursion in RLS policies
-- =============================================================================
-- Run this in Supabase SQL Editor to fix existing DB.
-- Safe to run multiple times (all statements are idempotent).
-- =============================================================================

-- 0. Create the SECURITY DEFINER helper function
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

-- 1. Drop all old policies on profiles
drop policy if exists "Users can read own profile" on profiles;
drop policy if exists "Admins can read all profiles" on profiles;
drop policy if exists "Users can insert own profile" on profiles;
drop policy if exists "Users can update own profile (not role)" on profiles;
drop policy if exists "Admins can update any profile" on profiles;

-- 2. Recreate profiles policies using the helper function
create policy "Users can read own profile"
  on profiles for select
  using (auth.uid() = id);

create policy "Admins can read all profiles"
  on profiles for select
  using (public.get_my_role() = 'admin');

create policy "Users can insert own profile"
  on profiles for insert
  with check (auth.uid() = id);

create policy "Users can update own profile (not role)"
  on profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id and role = public.get_my_role());

create policy "Admins can update any profile"
  on profiles for update
  using (public.get_my_role() = 'admin');

-- 3. Drop all old policies on books
drop policy if exists "Authenticated users can read books" on books;
drop policy if exists "Admin/librarian can insert books" on books;
drop policy if exists "Admin/librarian can update books" on books;
drop policy if exists "Admin/librarian can delete books" on books;

-- 4. Recreate books policies using the helper function
create policy "Authenticated users can read books"
  on books for select
  using (auth.uid() is not null);

create policy "Admin/librarian can insert books"
  on books for insert
  with check (public.get_my_role() in ('admin', 'librarian'));

create policy "Admin/librarian can update books"
  on books for update
  using (public.get_my_role() in ('admin', 'librarian'));

create policy "Admin/librarian can delete books"
  on books for delete
  using (public.get_my_role() in ('admin', 'librarian'));
