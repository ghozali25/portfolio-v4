-- Education & Experience dinamis untuk portofolio hiddenlab.me
-- Jalankan SEKALI di Supabase SQL Editor.
-- Sesudah ini: admin CRUD Education/Experience -> timeline
-- alternating kiri-kanan di halaman publik (About).
-- Tanpa seed: isi riwayatnya sendiri lewat menu admin.

create table if not exists public.education (
  id bigint generated always as identity primary key,
  title text not null,
  organization text not null default '',
  logo text not null default '',
  period text not null default '',
  gpa text not null default '',
  description text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.experience (
  id bigint generated always as identity primary key,
  title text not null,
  organization text not null default '',
  logo text not null default '',
  period text not null default '',
  description text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists education_sort_idx
  on public.education (sort_order asc, created_at asc);
create index if not exists experience_sort_idx
  on public.experience (sort_order asc, created_at asc);

alter table public.education enable row level security;
alter table public.experience enable row level security;

drop policy if exists "education select" on public.education;
create policy "education select"
  on public.education for select
  to anon, authenticated
  using (true);

drop policy if exists "education insert" on public.education;
create policy "education insert"
  on public.education for insert
  to anon, authenticated
  with check (true);

drop policy if exists "education update" on public.education;
create policy "education update"
  on public.education for update
  to anon, authenticated
  using (true) with check (true);

drop policy if exists "education delete" on public.education;
create policy "education delete"
  on public.education for delete
  to anon, authenticated
  using (true);

drop policy if exists "experience select" on public.experience;
create policy "experience select"
  on public.experience for select
  to anon, authenticated
  using (true);

drop policy if exists "experience insert" on public.experience;
create policy "experience insert"
  on public.experience for insert
  to anon, authenticated
  with check (true);

drop policy if exists "experience update" on public.experience;
create policy "experience update"
  on public.experience for update
  to anon, authenticated
  using (true) with check (true);

drop policy if exists "experience delete" on public.experience;
create policy "experience delete"
  on public.experience for delete
  to anon, authenticated
  using (true);

-- Logo perusahaan / university (aman dijalankan ulang)
alter table public.education add column if not exists logo text not null default '';
alter table public.experience add column if not exists logo text not null default '';

-- GPA / IPK education (aman dijalankan ulang)
alter table public.education add column if not exists gpa text not null default '';
