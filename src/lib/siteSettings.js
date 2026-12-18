import { supabase } from "./supabaseClient";

// Toggle tampil/sembunyi seksi halaman publik, diatur dari menu
// Settings di admin, tersimpan di tabel Supabase site_settings
// (key-value). Default semua tampil; sebelum SQL dijalankan / tabel
// belum ada, halaman publik tetap tampil penuh seperti semula.
export const SECTION_DEFS = [
  { key: "hero", label: "Hero (Home)", desc: "Seksi pembuka paling atas", group: "Seksi Halaman" },
  { key: "about", label: "About", desc: "Tentang saya + statistik", group: "Seksi Halaman" },
  { key: "portfolio", label: "Portfolio", desc: "Portfolio Showcase (semua tab)", group: "Seksi Halaman" },
  { key: "experience", label: "Experience", desc: "Timeline pengalaman kerja", group: "Seksi Halaman" },
  { key: "education", label: "Education", desc: "Timeline pendidikan", group: "Seksi Halaman" },
  { key: "clients", label: "Clients", desc: "Kartu Our Clients di seksi Contact", group: "Seksi Halaman" },
  { key: "contact", label: "Contact", desc: "Formulir Get in Touch", group: "Seksi Halaman" },
  { key: "certificates_tab", label: "Tab Certificates", desc: "Tab sertifikat di Portfolio", group: "Tab Portfolio" },
  { key: "tech_stack_tab", label: "Tab Tech Stack", desc: "Tab tech stack di Portfolio", group: "Tab Portfolio" },
];

export const DEFAULT_SITE_SETTINGS = Object.fromEntries(
  SECTION_DEFS.map((d) => [d.key, true])
);

const toBool = (v) => !(v === false || v === "false" || v === 0);

// Ambil setting dari Supabase. Bila tabel belum ada, kembalikan
// default (semua tampil) + missing=true untuk pemberitahuan admin.
export async function fetchSiteSettings() {
  try {
    const { data, error } = await supabase.from("site_settings").select("key, value");
    if (error) return { settings: { ...DEFAULT_SITE_SETTINGS }, missing: true };
    const settings = { ...DEFAULT_SITE_SETTINGS };
    (data || []).forEach((row) => {
      if (row.key in settings) settings[row.key] = toBool(row.value);
    });
    return { settings, missing: false };
  } catch (_) {
    return { settings: { ...DEFAULT_SITE_SETTINGS }, missing: true };
  }
}

export async function saveSiteSetting(key, value) {
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key, value }, { onConflict: "key" });
  return error || null;
}
