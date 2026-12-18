-- Case study + category + featured columns for projects.
-- Run once in the Supabase SQL Editor.
alter table public.projects add column if not exists "Category" text not null default '';
alter table public.projects add column if not exists "Featured" boolean not null default false;
alter table public.projects add column if not exists "Role" text not null default '';
alter table public.projects add column if not exists "Year" text not null default '';
alter table public.projects add column if not exists "Client" text not null default '';
alter table public.projects add column if not exists "Problem" text not null default '';
alter table public.projects add column if not exists "Solution" text not null default '';
alter table public.projects add column if not exists "Result" text not null default '';
alter table public.projects add column if not exists "Metrics" jsonb not null default '[]'::jsonb;

-- Site Content (Services / Process / Testimonials / FAQ / availability /
-- WhatsApp / stats) reuses the site_settings table (docs/site-settings.sql).
-- No extra SQL needed for it.
