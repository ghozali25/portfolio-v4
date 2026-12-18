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
