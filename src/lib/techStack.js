import { supabase } from "./supabaseClient";

// Seed awal Tech Stack publik. Hanya dipakai sebagai fallback sebelum
// tabel tech_stack dibuat / masih kosong; sesudah SQL dijalankan,
// halaman publik dan admin membaca dari database (dinamis penuh).
export const DEFAULT_TECH_STACKS = [
  { name: "Looker", icon: "/looker.svg", sort_order: 1 },
  { name: "Power BI", icon: "/PowerBI.svg", sort_order: 2 },
  { name: "Tableau", icon: "/tableau.svg", sort_order: 3 },
  { name: "Excel", icon: "/excel.svg", sort_order: 4 },
  { name: "MySQL", icon: "/mysql.svg", sort_order: 5 },
  { name: "PostgreSQL", icon: "/postgresql.svg", sort_order: 6 },
  { name: "Google Cloud", icon: "/GCP.svg", sort_order: 7 },
  { name: "Odoo", icon: "/Odoo.svg", sort_order: 8 },
  { name: "SAP", icon: "/SAP.svg", sort_order: 9 },
  { name: "Oracle", icon: "/Oracle.svg", sort_order: 10 },
  { name: "Typescript", icon: "/typescript.svg", sort_order: 11 },
  { name: "JavaScript", icon: "/javascript.svg", sort_order: 12 },
  { name: "Tailwind CSS", icon: "/tailwind.svg", sort_order: 13 },
  { name: "ReactJS", icon: "/reactjs.svg", sort_order: 14 },
  { name: "Vite", icon: "/vite.svg", sort_order: 15 },
  { name: "Node JS", icon: "/nodejs.svg", sort_order: 16 },
  { name: "Firebase", icon: "/firebase.svg", sort_order: 17 },
];

// Ikon static ada di public/. Path-nya harus relatif terhadap base
// ("./" di vite.config) — path absolut "/javascript.svg" 404 di
// github.io karena situsnya di subpath /portfolio-v4/.
export const techIconSrc = (icon) => {
  if (!icon) return "";
  if (/^(https?:|data:|blob:)/.test(icon)) return icon;
  const clean = icon.replace(/^\.?\//, "");
  const base = import.meta.env.BASE_URL || "./";
  return `${base.endsWith("/") ? base : `${base}/`}${clean}`;
};

// Ambil Tech Stack dari Supabase. Bila tabel belum ada / kosong,
// kembalikan seed awal supaya halaman publik tetap tampil.
export async function fetchTechStacks() {
  try {
    const { data, error } = await supabase
      .from("tech_stack")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });
    if (error) return { items: DEFAULT_TECH_STACKS, missing: true };
    if (!data || data.length === 0) return { items: DEFAULT_TECH_STACKS, missing: false };
    return { items: data, missing: false };
  } catch (_) {
    return { items: DEFAULT_TECH_STACKS, missing: true };
  }
}
