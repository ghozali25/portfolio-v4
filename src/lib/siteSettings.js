import { supabase } from "./supabaseClient";

// Toggle tampil/sembunyi seksi halaman publik, diatur dari menu
// Settings di admin, tersimpan di tabel Supabase site_settings
// (key-value). Default semua tampil; sebelum SQL dijalankan / tabel
// belum ada, halaman publik tetap tampil penuh seperti semula.
export const SECTION_DEFS = [
  { key: "hero", label: "Hero (Home)", desc: "Opening section at the top", group: "Page Sections" },
  { key: "about", label: "About", desc: "About me and statistics", group: "Page Sections" },
  { key: "portfolio", label: "Portfolio", desc: "Portfolio Showcase (all tabs)", group: "Page Sections" },
  { key: "experience", label: "Experience", desc: "Work experience timeline", group: "Page Sections" },
  { key: "education", label: "Education", desc: "Education timeline", group: "Page Sections" },
  { key: "clients", label: "Clients", desc: "Our Clients card in the Contact section", group: "Page Sections" },
  { key: "services", label: "Services", desc: "Services cards (content from Site Content menu)", group: "Page Sections" },
  { key: "process", label: "How I Work", desc: "Work process steps", group: "Page Sections" },
  { key: "testimonials", label: "Testimonials", desc: "Client testimonials (shown when filled)", group: "Page Sections" },
  { key: "faq", label: "FAQ", desc: "Frequently asked questions", group: "Page Sections" },
  { key: "contact", label: "Contact", desc: "Get in Touch form", group: "Page Sections" },
  { key: "certificates_tab", label: "Certificates Tab", desc: "Certificates tab in Portfolio", group: "Portfolio Tabs" },
  { key: "tech_stack_tab", label: "Tech Stack Tab", desc: "Tech Stack tab in Portfolio", group: "Portfolio Tabs" },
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
