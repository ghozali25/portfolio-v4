-- Visitor analytics for the portfolio admin dashboard.
-- Run once in the Supabase SQL Editor.
-- Until this runs, the site works normally and the dashboard
-- simply shows the setup notice instead of visitor numbers.

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  path text not null,
  referrer text not null default 'direct',
  device text not null default 'desktop',
  created_at timestamptz not null default now()
);

create index if not exists page_views_created_at_idx
  on public.page_views (created_at desc);

alter table public.page_views enable row level security;

-- Public visitors may only record a view (no reading).
drop policy if exists "page_views insert" on public.page_views;
create policy "page_views insert"
  on public.page_views for insert
  to anon, authenticated
  with check (true);

-- Reading is allowed with the anon key because the admin panel
-- itself authenticates against admin_users, not Supabase Auth.
-- The table holds no personal data (path, referrer host, device).
drop policy if exists "page_views select" on public.page_views;
create policy "page_views select"
  on public.page_views for select
  to anon, authenticated
  using (true);
