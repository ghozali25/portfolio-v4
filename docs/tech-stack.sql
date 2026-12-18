-- Tech Stack dinamis untuk portofolio hiddenlab.me
-- Jalankan SEKALI di Supabase SQL Editor.
-- Sesudah ini: admin CRUD Tech Stack -> halaman publik render dari tabel ini.

create table if not exists public.tech_stack (
  id bigint generated always as identity primary key,
  name text not null,
  icon text not null default '',
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists tech_stack_sort_idx
  on public.tech_stack (sort_order asc, created_at asc);

alter table public.tech_stack enable row level security;

drop policy if exists "tech_stack select" on public.tech_stack;
create policy "tech_stack select"
  on public.tech_stack for select
  to anon, authenticated
  using (true);

drop policy if exists "tech_stack insert" on public.tech_stack;
create policy "tech_stack insert"
  on public.tech_stack for insert
  to anon, authenticated
  with check (true);

drop policy if exists "tech_stack update" on public.tech_stack;
create policy "tech_stack update"
  on public.tech_stack for update
  to anon, authenticated
  using (true) with check (true);

drop policy if exists "tech_stack delete" on public.tech_stack;
create policy "tech_stack delete"
  on public.tech_stack for delete
  to anon, authenticated
  using (true);

-- Seed awal 17 Tech Stack publik (hanya bila tabel masih kosong)
insert into public.tech_stack (name, icon, sort_order)
select v.name, v.icon, v.sort_order
from (values
  ('Looker', '/looker.svg', 1),
  ('Power BI', '/PowerBI.svg', 2),
  ('Tableau', '/tableau.svg', 3),
  ('Excel', '/excel.svg', 4),
  ('MySQL', '/mysql.svg', 5),
  ('PostgreSQL', '/postgresql.svg', 6),
  ('Google Cloud', '/GCP.svg', 7),
  ('Odoo', '/Odoo.svg', 8),
  ('SAP', '/SAP.svg', 9),
  ('Oracle', '/Oracle.svg', 10),
  ('Typescript', '/typescript.svg', 11),
  ('JavaScript', '/javascript.svg', 12),
  ('Tailwind CSS', '/tailwind.svg', 13),
  ('ReactJS', '/reactjs.svg', 14),
  ('Vite', '/vite.svg', 15),
  ('Node JS', '/nodejs.svg', 16),
  ('Firebase', '/firebase.svg', 17)
) as v(name, icon, sort_order)
where not exists (select 1 from public.tech_stack);
