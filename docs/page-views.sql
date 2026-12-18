-- GA-style visitor analytics for the portfolio admin dashboard.
-- Run ONCE in the Supabase SQL Editor (combined: creates the table
-- if missing, and adds country/browser/os/session_id if the table
-- already exists from the earlier version).
-- No IP address or personal data is stored.

create table if not exists public.page_views (
  id bigint generated always as identity primary key,
  path text not null,
  referrer text not null default 'direct',
  device text not null default 'desktop',
  country text not null default 'Unknown',
  browser text not null default 'Other',
  os text not null default 'Other',
  session_id text not null default 'unknown',
  created_at timestamptz not null default now()
);

alter table public.page_views add column if not exists country text not null default 'Unknown';
alter table public.page_views add column if not exists browser text not null default 'Other';
alter table public.page_views add column if not exists os text not null default 'Other';
alter table public.page_views add column if not exists session_id text not null default 'unknown';

create index if not exists page_views_created_at_idx
  on public.page_views (created_at desc);

alter table public.page_views enable row level security;

drop policy if exists "page_views insert" on public.page_views;
create policy "page_views insert"
  on public.page_views for insert
  to anon, authenticated
  with check (true);

drop policy if exists "page_views select" on public.page_views;
create policy "page_views select"
  on public.page_views for select
  to anon, authenticated
  using (true);
