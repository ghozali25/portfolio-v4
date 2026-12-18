-- Embed URL for project Quick View live preview (iframe).
-- Run once in the Supabase SQL Editor.
alter table public.projects add column if not exists "Embed" text not null default '';
