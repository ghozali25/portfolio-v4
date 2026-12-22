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
// Bentuknya dipaksa CIRCLE (sudut transparan) dengan ring teal supaya
// tetap terbaca di tab bar mode terang maupun gelap, apa pun gambar
// yang di-upload admin (kotak, latar putih, dsb).
//
// Kenapa tidak cukup mengubah href link lama: Chrome Android sering
// mengabaikan mutasi href favicon pada tab yang sudah terbuka, jadi
// elemen link lama DIBUANG dan diganti elemen baru. Gambar diambil
// lewat fetch->blob (bukan <img crossOrigin>) karena salinan cache
// non-CORS dari <img> header membuat load crossOrigin gagal dan
// fallback lama memasang gambar kotak aslinya ke tab.
let faviconToken = 0;
const DEFAULT_FAVICON = "./favicon/favicon-32x32.png?v=ag3";
function setFaviconLinks(href, type) {
  document
    .querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="shortcut icon"]')
    .forEach((el) => el.remove());
  const icon = document.createElement("link");
  icon.rel = "icon";
  if (type) icon.type = type;
  icon.href = href;
  document.head.appendChild(icon);
  const apple = document.createElement("link");
  apple.rel = "apple-touch-icon";
  apple.href = href;
  document.head.appendChild(apple);
}
function circleDataUrl(img) {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.clip();
  const scale = Math.max(size / img.naturalWidth, size / img.naturalHeight);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2 - 5, 0, Math.PI * 2);
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#14b8a6";
  ctx.stroke();
  return canvas.toDataURL("image/png");
}
export function applyFavicon(url) {
  if (typeof document === "undefined") return;
  const token = ++faviconToken;
  if (!url) {
    setFaviconLinks(DEFAULT_FAVICON, "image/svg+xml");
    return;
  }
  const done = (href, type) => { if (token === faviconToken) setFaviconLinks(href, type); };
  const fromBlob = (blob) => {
    const objUrl = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      try { done(circleDataUrl(img), "image/png"); }
      catch (_) { done(DEFAULT_FAVICON, "image/svg+xml"); }
      URL.revokeObjectURL(objUrl);
    };
    img.onerror = () => { URL.revokeObjectURL(objUrl); done(DEFAULT_FAVICON, "image/svg+xml"); };
    img.src = objUrl;
  };
  // Cache-bust + reload: hindari salinan cache non-CORS dari <img> header.
  const bust = url + (url.includes("?") ? "&" : "?") + "favicon-circle=1";
  fetch(bust, { mode: "cors", cache: "reload" })
    .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob(); })
    .then(fromBlob)
    .catch(() => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try { done(circleDataUrl(img), "image/png"); }
        catch (_) { done(DEFAULT_FAVICON, "image/svg+xml"); }
      };
      // Jangan pernah fallback ke gambar kotak asli: tab harus circle.
      img.onerror = () => done(DEFAULT_FAVICON, "image/svg+xml");
      img.src = bust;
    });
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
