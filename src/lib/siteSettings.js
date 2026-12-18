import { supabase } from "./supabaseClient";

// Toggle tampil/sembunyi seksi halaman publik, diatur dari menu
// Settings di admin, tersimpan di tabel Supabase site_settings
// (key-value). Default semua tampil; sebelum SQL dijalankan / tabel
// belum ada, halaman publik tetap tampil penuh seperti semula.
export const SECTION_DEFS = [
  { key: "hero", label: "Hero (Home)", desc: "Opening section at the top", group: "Page Sections" },
  { key: "tech_marquee", label: "Tech Stack Marquee", desc: "Scrolling tech stack below the hero", group: "Page Sections" },
  { key: "about", label: "About", desc: "About me and statistics", group: "Page Sections" },
  { key: "portfolio", label: "Portfolio", desc: "Portfolio Showcase (all tabs)", group: "Page Sections" },
  { key: "experience", label: "Experience", desc: "Work experience timeline", group: "Page Sections" },
  { key: "education", label: "Education", desc: "Education timeline", group: "Page Sections" },
  { key: "clients", label: "Clients", desc: "Our Clients card in the Contact section", group: "Page Sections" },
  { key: "testimonials", label: "Testimonials", desc: "Client testimonials (shown when filled)", group: "Page Sections" },
  { key: "faq", label: "FAQ", desc: "Frequently asked questions", group: "Page Sections" },
  { key: "contact", label: "Contact", desc: "Get in Touch form", group: "Page Sections" },
  { key: "github_tab", label: "GitHub Project Tab", desc: "GitHub Project tab in Portfolio (contributor projects)", group: "Portfolio Tabs" },
  { key: "certificates_tab", label: "Certificates Tab", desc: "Certificates tab in Portfolio", group: "Portfolio Tabs" },
];

export const DEFAULT_SITE_SETTINGS = {
  ...Object.fromEntries(SECTION_DEFS.map((d) => [d.key, true])),
  // Brand: nama header kiri + favicon, sama di front end dan admin,
  // diganti dari menu Settings admin.
  brand_name: "Ali",
  brand_favicon: "",
};

// Terapkan favicon dari admin ke tab browser (front end + admin).
export function applyFavicon(url) {
  if (!url || typeof document === "undefined") return;
  document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="shortcut icon"]').forEach((el) => { el.href = url; });
}

const toBool = (v) => !(v === false || v === "false" || v === 0);

// Ambil setting dari Supabase. Bila tabel belum ada, kembalikan
// default (semua tampil) + missing=true untuk pemberitahuan admin.
export async function fetchSiteSettings() {
  try {
    const { data, error } = await supabase.from("site_settings").select("key, value");
    if (error) return { settings: { ...DEFAULT_SITE_SETTINGS }, missing: true };
    const settings = { ...DEFAULT_SITE_SETTINGS };
    (data || []).forEach((row) => {
      if (row.key in settings) settings[row.key] = typeof settings[row.key] === "string" ? String(row.value ?? "") : toBool(row.value);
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
