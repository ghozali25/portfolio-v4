# HiddenLab Portfolio

[English](#english) | [Bahasa Indonesia](#bahasa-indonesia)

![HiddenLab Portfolio](docs/screenshots/portfolio.gif)

| Welcome | Hero |
|---|---|
| ![Welcome screen](docs/screenshots/welcome.png) | ![Hero](docs/screenshots/hero.png) |

| Project detail | Accordion Gallery |
|---|---|
| ![Project detail](docs/screenshots/project-detail.png) | ![Gallery](docs/screenshots/gallery.png) |

---

## English

Here’s the translation of your text to English:  

---

# Portfolio V4  
# Tutorial: Running the Project  

Here’s a simple guide to run this project.  

## Prerequisites  

Ensure that you have already installed:  
- **Node.js**  
---

## Steps to Run the Project  

1. **Install all dependencies:**  

   ```bash  
   npm install  
   ```  
   Or use:  

   ```bash  
   npm install --legacy-peer-deps  
   ```  

2. **Run the project:**  

   ```bash  
   npm run dev  
   ```
   
## Creating a Production Build  

To create a production-ready build:  

1. Run the build command:  

   ```bash  
   npm run build  
   ```  

2. The build files will be saved in the `dist` folder. You can upload this folder to your hosting server.  

---

## Notes  

If you encounter issues while running the project, ensure that:  
- Node.js is correctly installed.  
- You’re in the correct project directory.  
- All dependencies are installed without errors.  

---

## Environment Variables (Supabase)

Create a `.env` file based on `.env.example` and fill with your Supabase project credentials:

```bash
VITE_SUPABASE_URL=your supabase url
VITE_SUPABASE_ANON_KEY=your supabase anon key
```

Restart the dev server after editing `.env`.

---

## App Usage

- The app uses hash-based routing. Main paths:
  - Home: `/#home` (default)
  - Admin: `/#admin`
  - Project detail: `/#project/:id`

- Admin login:
  - Credentials are no longer hardcoded.
  - Username & password are read from the Supabase table `admin_users`.
  - Create accounts via SQL (see **Admin users** section below).

In Admin you can:
- Projects (CRUD + image upload)
- Certificates (CRUD + image upload)
- About photo (upload/replace/delete)
- About summary text (edit/save/delete)
- About CV link (edit/save/delete)
 - Clients list (add/delete logo & name)
 - Contact messages (read/unread status, pagination, bulk delete/mark-as-read)

---

## Supabase Setup

1) Create project in Supabase and get URL + anon key.

2) Storage bucket
- Create bucket named `profile-images` and set it to Public.

3) Tables and schemas (SQL)

```sql
-- projects
create table if not exists public.projects (
  id bigserial primary key,
  "Title" text,
  "Description" text,
  "Link" text,
  "Github" text,
  "TechStack" text[],
  "Features" text[],
  "Img" text,
  created_at timestamp with time zone default now()
);

-- certificates
create table if not exists public.certificates (
  id bigserial primary key,
  "Img" text,
  created_at timestamp with time zone default now()
);

-- portfolio comments
create table if not exists public.portfolio_comments (
  id bigserial primary key,
  content text,
  user_name text,
  profile_image text,
  created_at timestamp with time zone default now(),
  is_pinned boolean default false
);

-- contacts (contact form submissions)
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  message text not null,
  is_read boolean not null default false
);

-- admin users (for /#admin login)
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
```

4) Row Level Security (RLS) policies

Enable RLS for tables (in Table editor > Security). Then add policies. Example permissive public policies:

```sql
-- projects
create policy if not exists "public select projects" on public.projects for select using (true);
create policy if not exists "public insert projects" on public.projects for insert with check (true);
create policy if not exists "public update projects" on public.projects for update using (true) with check (true);
create policy if not exists "public delete projects" on public.projects for delete using (true);

-- certificates
create policy if not exists "public select certificates" on public.certificates for select using (true);
create policy if not exists "public insert certificates" on public.certificates for insert with check (true);
create policy if not exists "public delete certificates" on public.certificates for delete using (true);

-- portfolio_comments
create policy if not exists "public select comments" on public.portfolio_comments for select using (true);
create policy if not exists "public insert comments" on public.portfolio_comments for insert using (true) with check (true);
create policy if not exists "public delete comments" on public.portfolio_comments for delete using (true);

-- contacts (used by Contact page + Admin messages)
create policy if not exists "public select contacts" on public.contacts for select using (true);
create policy if not exists "public insert contacts" on public.contacts for insert with check (true);
create policy if not exists "public update contacts" on public.contacts for update using (true) with check (true);
create policy if not exists "public delete contacts" on public.contacts for delete using (true);

-- admin_users (only select needed from frontend)
create policy if not exists "public select admin_users" on public.admin_users for select using (true);
```

5) Storage RLS policies

Storage objects already use RLS. Add policies for the `profile-images` bucket. You can choose broad policies for the whole bucket or restrict to folders. Example policies only for the `about/` folder (photo, summary, cv link):

```sql
-- READ
create policy if not exists "public read about" on storage.objects for select
using (bucket_id = 'profile-images' and name like 'about/%');

-- CREATE
create policy if not exists "public upload about" on storage.objects for insert
with check (bucket_id = 'profile-images' and name like 'about/%');

-- UPDATE
create policy if not exists "public update about" on storage.objects for update
using (bucket_id = 'profile-images' and name like 'about/%')
with check (bucket_id = 'profile-images' and name like 'about/%');

-- DELETE
create policy if not exists "public delete about" on storage.objects for delete
using (bucket_id = 'profile-images' and name like 'about/%');
```

If you want to allow uploads for project and certificate images too (recommended), add similar policies for `projects/%` and `certificates/%`, or create broad policies with `bucket_id = 'profile-images'`.

---

## Run and Build

Development server:
```bash
npm install
npm run dev
```

Production build:
```bash
npm run build
```
Artifacts will be in `dist/`.

---

## Troubleshooting

- 400 StorageApiError with "violates row-level security policy": add the Storage policies above.
- Changes to About not visible: hard refresh or ensure `profile-images` bucket is Public; Admin bumps a cache key so About should update instantly.

---

# HiddenLab Portfolio (Update)

Ahmad Ghozali's personal portfolio — live at **https://hiddenlab.me** (apex and www, DNS via Cloudflare).

The main site is served from his own server (vps1, `/var/www/hiddenlab`, nginx behind Cloudflare). The `gh-pages` branch in this repo is a build mirror updated automatically by GitHub Actions on every push to `master`.

## Features

- **Livelier public page** — scroll-reveal animation (AOS), responsive 1/2/3-column project grid, card hover (lift, shadow, image zoom), unified animated background across sections, navbar shadow on scroll and smooth mobile menu, respects `prefers-reduced-motion`.
- **Projects** — 49 projects (including 30 Odoo Apps Store modules + dashboards), each card with a uniform banner, click opens the detail page.
- **Project detail** — banner is clickable into a full-screen lightbox (close via outside click / X / Escape, prev-next + keyboard arrows); **Accordion Gallery** full width at the very bottom: a row of image panels, hover/click expands a panel, clicking the active panel opens the lightbox. Banner and gallery are separate: the banner never changes when the gallery is clicked, and the banner is not part of the gallery.
- **Admin** (`/#admin`) — manage Projects, Certificates, Clients, Contacts, About photo, summary, and CV. The project form separates **Banner** (single main image) and **Gallery** (multi-upload extra images, per-image preview, remove individually before save). Responsive form for phones.
- **Certificates & Clients** — certificate gallery and client logos from Supabase.
- **Update 2026-12-18** — galleries filled with real screenshots only (module descriptions / the projects themselves, never banners or mockups): 32 of 49 projects, 173 images. The remaining 17 are older non-Odoo projects with only a main image. Project 46 was corrected from the mistaken name "QRIS Payment Static" to its real listing, "QRIS / VA Payment Gateway (Midtrans) for Odoo 14" (`gateway_qris_va`), with 5 real screenshots.

## Tech Stack

- React 18 + Vite 6, React Router (hash routing)
- Tailwind CSS, Framer Motion, AOS, Lucide icons, SweetAlert2
- Supabase (Postgres + Storage bucket `profile-images`) as data backend

## Data (Supabase)

Main tables: `projects`, `certificates`, `clients`, `contacts`.

Gallery column on projects (array of image URLs, jsonb):

```sql
alter table public.projects
  add column if not exists "Gallery" jsonb not null default '[]'::jsonb;
```

Run once in the Supabase SQL Editor before using the Gallery feature in admin. The site keeps working before this SQL is run; the gallery just is not saved yet.

## Run Locally

```bash
npm install
```

Create a `.env` file (do not commit it):

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon/publishable key>
```

Then:

```bash
npm run dev     # development
npm run build   # production build to dist/
```

## Update on Server (vps1)

The server repo (`/var/www/hiddenlab`) is on branch `main` with history separate from GitHub, so updates are taken per file from `master`, not merge/pull:

```bash
cd /var/www/hiddenlab
git fetch origin && git checkout origin/master -- src/
sudo npm run build
```

After building, hard refresh (Ctrl+Shift+R) if the browser still holds old assets. Note: `npm install`/`npm run build` on the server use `sudo` because `node_modules` is owned by root.

## Mirror Deploy (gh-pages)

Workflow `.github/workflows/deploy.yml` runs on every push to `master` (also scheduled and manual via workflow_dispatch): builds with Supabase env, then publishes `dist/` to the `gh-pages` branch and deploys GitHub Pages. This is only a mirror — the main live site stays on vps1, DNS does not point to GitHub Pages.

---

## Bahasa Indonesia

Berikut terjemahan teks Anda ke Bahasa Indonesia:

---

# Portfolio V4
# Tutorial: Menjalankan Proyek

Berikut panduan sederhana untuk menjalankan proyek ini.

## Prasyarat

Pastikan Anda sudah memasang:
- **Node.js**
---

## Langkah Menjalankan Proyek

1. **Pasang semua dependensi:**

   ```bash
   npm install
   ```
   Atau gunakan:

   ```bash
   npm install --legacy-peer-deps
   ```

2. **Jalankan proyek:**

   ```bash
   npm run dev
   ```

## Membuat Build Produksi

Untuk membuat build siap produksi:

1. Jalankan perintah build:

   ```bash
   npm run build
   ```

2. File build akan tersimpan di folder `dist`. Anda dapat mengunggah folder ini ke server hosting Anda.

---

## Catatan

Bila mengalami masalah saat menjalankan proyek, pastikan:
- Node.js terpasang dengan benar.
- Anda berada di direktori proyek yang benar.
- Semua dependensi terpasang tanpa error.

---

## Environment Variables (Supabase)

Buat file `.env` berdasarkan `.env.example` dan isi dengan kredensial proyek Supabase Anda:

```bash
VITE_SUPABASE_URL=your supabase url
VITE_SUPABASE_ANON_KEY=your supabase anon key
```

Restart dev server sesudah mengedit `.env`.

---

## Penggunaan Aplikasi

- Aplikasi memakai hash-based routing. Jalur utama:
  - Home: `/#home` (default)
  - Admin: `/#admin`
  - Detail proyek: `/#project/:id`

- Login admin:
  - Kredensial tidak lagi hardcoded.
  - Username & password dibaca dari tabel Supabase `admin_users`.
  - Buat akun via SQL (lihat bagian **Admin users** di bawah).

Di Admin Anda dapat:
- Projects (CRUD + upload gambar)
- Certificates (CRUD + upload gambar)
- Foto About (upload/ganti/hapus)
- Teks ringkasan About (edit/simpan/hapus)
- Link CV About (edit/simpan/hapus)
 - Daftar Clients (tambah/hapus logo & nama)
 - Pesan Contact (status dibaca/belum, pagination, hapus massal/tandai dibaca)

---

## Setup Supabase

1) Buat proyek di Supabase dan ambil URL + anon key.

2) Bucket Storage
- Buat bucket bernama `profile-images` dan set ke Public.

3) Tabel dan skema (SQL)

```sql
-- projects
create table if not exists public.projects (
  id bigserial primary key,
  "Title" text,
  "Description" text,
  "Link" text,
  "Github" text,
  "TechStack" text[],
  "Features" text[],
  "Img" text,
  created_at timestamp with time zone default now()
);

-- certificates
create table if not exists public.certificates (
  id bigserial primary key,
  "Img" text,
  created_at timestamp with time zone default now()
);

-- portfolio comments
create table if not exists public.portfolio_comments (
  id bigserial primary key,
  content text,
  user_name text,
  profile_image text,
  created_at timestamp with time zone default now(),
  is_pinned boolean default false
);

-- contacts (contact form submissions)
create table if not exists public.contacts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  message text not null,
  is_read boolean not null default false
);

-- admin users (for /#admin login)
create table if not exists public.admin_users (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  password text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
```

4) Kebijakan Row Level Security (RLS)

Aktifkan RLS untuk tabel (di Table editor > Security). Lalu tambahkan kebijakan. Contoh kebijakan publik permisif:

```sql
-- projects
create policy if not exists "public select projects" on public.projects for select using (true);
create policy if not exists "public insert projects" on public.projects for insert with check (true);
create policy if not exists "public update projects" on public.projects for update using (true) with check (true);
create policy if not exists "public delete projects" on public.projects for delete using (true);

-- certificates
create policy if not exists "public select certificates" on public.certificates for select using (true);
create policy if not exists "public insert certificates" on public.certificates for insert with check (true);
create policy if not exists "public delete certificates" on public.certificates for delete using (true);

-- portfolio_comments
create policy if not exists "public select comments" on public.portfolio_comments for select using (true);
create policy if not exists "public insert comments" on public.portfolio_comments for insert using (true) with check (true);
create policy if not exists "public delete comments" on public.portfolio_comments for delete using (true);

-- contacts (used by Contact page + Admin messages)
create policy if not exists "public select contacts" on public.contacts for select using (true);
create policy if not exists "public insert contacts" on public.contacts for insert with check (true);
create policy if not exists "public update contacts" on public.contacts for update using (true) with check (true);
create policy if not exists "public delete contacts" on public.contacts for delete using (true);

-- admin_users (only select needed from frontend)
create policy if not exists "public select admin_users" on public.admin_users for select using (true);
```

5) Kebijakan RLS Storage

Objek Storage sudah memakai RLS. Tambahkan kebijakan untuk bucket `profile-images`. Anda dapat memilih kebijakan luas untuk seluruh bucket atau membatasi ke folder. Contoh kebijakan hanya untuk folder `about/` (foto, ringkasan, link cv):

```sql
-- READ
create policy if not exists "public read about" on storage.objects for select
using (bucket_id = 'profile-images' and name like 'about/%');

-- CREATE
create policy if not exists "public upload about" on storage.objects for insert
with check (bucket_id = 'profile-images' and name like 'about/%');

-- UPDATE
create policy if not exists "public update about" on storage.objects for update
using (bucket_id = 'profile-images' and name like 'about/%')
with check (bucket_id = 'profile-images' and name like 'about/%');

-- DELETE
create policy if not exists "public delete about" on storage.objects for delete
using (bucket_id = 'profile-images' and name like 'about/%');
```

Bila ingin mengizinkan upload gambar proyek dan sertifikat juga (direkomendasikan), tambahkan kebijakan serupa untuk `projects/%` dan `certificates/%`, atau buat kebijakan luas dengan `bucket_id = 'profile-images'`.

---

## Run dan Build

Development server:
```bash
npm install
npm run dev
```

Build produksi:
```bash
npm run build
```
Artefak akan ada di `dist/`.

---

## Troubleshooting

- 400 StorageApiError dengan "violates row-level security policy": tambahkan kebijakan Storage di atas.
- Perubahan About tidak terlihat: hard refresh atau pastikan bucket `profile-images` Public; Admin menaikkan cache key sehingga About harusnya langsung ter-update.

---

# HiddenLab Portfolio

Portofolio pribadi Ahmad Ghozali — live di **https://hiddenlab.me** (apex dan www, DNS via Cloudflare).

Situs utama dilayani dari server sendiri (vps1, folder `/var/www/hiddenlab`, nginx di belakang Cloudflare). Branch `gh-pages` di repo ini adalah cermin hasil build yang diperbarui otomatis oleh GitHub Actions setiap push ke `master`.

![HiddenLab Portfolio](docs/screenshots/portfolio.gif)

| Welcome | Hero |
|---|---|
| ![Welcome screen](docs/screenshots/welcome.png) | ![Hero](docs/screenshots/hero.png) |

| Detail proyek | Accordion Gallery |
|---|---|
| ![Detail proyek](docs/screenshots/project-detail.png) | ![Gallery](docs/screenshots/gallery.png) |

## Fitur

- **Halaman publik lebih hidup** — animasi scroll-reveal (AOS), grid proyek responsif 1/2/3 kolom, hover kartu (lift, shadow, zoom gambar), background animasi menyatu antar-section, navbar dengan shadow saat scroll dan menu mobile halus, menghormati `prefers-reduced-motion`.
- **Projects** — 49 proyek (termasuk 30 modul Odoo Apps Store + dashboard), tiap kartu banner seragam, klik membuka halaman detail.
- **Detail proyek** — banner bisa diklik jadi lightbox full-screen (tutup via klik luar / X / Escape, prev-next + panah keyboard); **Accordion Gallery** full width di paling bawah halaman: panel gambar berderet, hover/klik panel melebar, klik panel aktif membuka lightbox.
- **Admin** (`/#admin`) — kelola Projects, Certificates, Clients, Contacts, foto About, ringkasan, dan CV. Form proyek memisahkan **Banner** (gambar utama tunggal) dan **Gallery** (multi-upload gambar tambahan, preview per gambar, bisa hapus satu-satu sebelum save). Form responsif untuk HP.
- **Certificates & Clients** — galeri sertifikat dan logo klien dari Supabase.
- **Update 18 Des 2026** — gallery terisi screenshot asli saja (description modul / project-nya sendiri, bukan banner atau mockup): 32 dari 49 proyek, 173 gambar. Sisa 17 proyek lama non-Odoo hanya punya gambar utama. Proyek 46 diperbaiki dari nama keliru "QRIS Payment Static" menjadi listing aslinya, "QRIS / VA Payment Gateway (Midtrans) for Odoo 14" (`gateway_qris_va`), dengan 5 screenshot asli.

## Tech Stack

- React 18 + Vite 6, React Router (hash routing)
- Tailwind CSS, Framer Motion, AOS, Lucide icons, SweetAlert2
- Supabase (Postgres + Storage bucket `profile-images`) sebagai backend data

## Data (Supabase)

Tabel utama: `projects`, `certificates`, `clients`, `contacts`.

Kolom gallery pada proyek (array URL gambar, jsonb):

```sql
alter table public.projects
  add column if not exists "Gallery" jsonb not null default '[]'::jsonb;
```

Jalankan sekali di Supabase SQL Editor sebelum memakai fitur Gallery di admin. Situs tetap berjalan sebelum SQL ini dijalankan; gallery hanya belum tersimpan.

## Jalan Lokal

```bash
npm install
```

Buat file `.env` (jangan di-commit):

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon/publishable key>
```

Lalu:

```bash
npm run dev     # development
npm run build   # build produksi ke dist/
```

## Update di Server (vps1)

Repo di server (`/var/www/hiddenlab`) branch-nya `main` dengan sejarah terpisah dari GitHub, jadi update diambil per file dari `master`, bukan merge/pull:

```bash
cd /var/www/hiddenlab
git fetch origin && git checkout origin/master -- src/
sudo npm run build
```

Sesudah build, hard refresh (Ctrl+Shift+R) bila browser masih memegang aset lama. Catatan: `npm install`/`npm run build` di server memakai `sudo` karena `node_modules` milik root.

## Deploy Cermin (gh-pages)

Workflow `.github/workflows/deploy.yml` berjalan setiap push ke `master` (juga terjadwal dan manual via workflow_dispatch): build dengan env Supabase, lalu publish `dist/` ke branch `gh-pages` sekaligus deploy GitHub Pages. Ini hanya cermin — situs live utama tetap di vps1, DNS tidak diarahkan ke GitHub Pages.
