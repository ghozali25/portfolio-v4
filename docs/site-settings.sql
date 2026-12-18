-- Settings tampil/sembunyi seksi halaman publik hiddenlab.me
-- Jalankan SEKALI di Supabase SQL Editor.
-- Sesudah ini: menu Settings di admin bisa hide/show seksi
-- (Hero, About, Portfolio, Experience, Education, Clients,
-- Contact, tab Certificates, tab Tech Stack).
-- Default semua tampil bila barisnya belum ada.

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default 'true'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;

drop policy if exists "site_settings select" on public.site_settings;
create policy "site_settings select"
  on public.site_settings for select
  to anon, authenticated
  using (true);

drop policy if exists "site_settings insert" on public.site_settings;
create policy "site_settings insert"
  on public.site_settings for insert
  to anon, authenticated
  with check (true);

drop policy if exists "site_settings update" on public.site_settings;
create policy "site_settings update"
  on public.site_settings for update
  to anon, authenticated
  using (true) with check (true);

drop policy if exists "site_settings delete" on public.site_settings;
create policy "site_settings delete"
  on public.site_settings for delete
  to anon, authenticated
  using (true);

-- Seed awal: semua seksi tampil (hanya bila belum ada)
insert into public.site_settings (key, value)
values
  ('hero', 'true'::jsonb),
  ('about', 'true'::jsonb),
  ('portfolio', 'true'::jsonb),
  ('experience', 'true'::jsonb),
  ('education', 'true'::jsonb),
  ('clients', 'true'::jsonb),
  ('contact', 'true'::jsonb),
  ('certificates_tab', 'true'::jsonb),
  ('tech_stack_tab', 'true'::jsonb)
on conflict (key) do nothing;
