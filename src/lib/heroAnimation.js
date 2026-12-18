import { supabase } from "./supabaseClient";

// Pilihan animasi/ilustrasi hero, diatur dari menu Hero Animation
// di admin, tersimpan di site_settings key "hero_animation"
// (value jsonb { preset, type, url, name }). Default: animasi
// Lottie yang sekarang. Upload sendiri (SVG/Lottie/GIF/PNG)
// tersimpan di Storage profile-images/hero/.
const BASE = import.meta.env.BASE_URL || "/";

// Ukuran hero animation DITETAPKAN seragam untuk semua tipe
// (Lottie/GIF/SVG/gambar): kotak lebar+tinggi tetap per breakpoint,
// media mengisi kotak dengan object-contain, jadi ganti animasi
// tidak mengubah ukuran dan layout tidak melompat.
export const HERO_MEDIA_BOX_CLASS =
  "relative w-full max-w-[520px] h-[320px] sm:h-[420px] lg:h-[520px] xl:h-[560px] mx-auto shrink-0";
export const HERO_MEDIA_CLASS = "block w-full h-full object-contain bg-transparent";
// Preview tabel admin: kotak tetap yang sama untuk semua baris/tipe.
export const HERO_PREVIEW_BOX_CLASS =
  "h-16 w-24 shrink-0 rounded-lg bg-transparent flex items-center justify-center overflow-hidden";
export const HERO_PREVIEW_MEDIA_CLASS = "block w-full h-full object-contain";
export const HERO_PRESETS = [
  {
    id: "current",
    name: "Current Animation",
    desc: "Lottie character with dashboard windows (default)",
    type: "lottie",
    url: "https://lottie.host/dd30f903-ab97-477a-857c-687a0ed0bdc3/OIFSEihm4U.lottie",
  },
  {
    id: "animated-dashboard",
    name: "Animated Dashboard (Moving)",
    desc: "Animated bars and line chart dashboard",
    type: "image",
    url: `${BASE}hero-anim/dashboard-animated.svg`,
  },
  {
    id: "animated-analytics",
    name: "Animated Analytics (Moving)",
    desc: "Animated donut and line chart analytics",
    type: "image",
    url: `${BASE}hero-anim/analytics-donut-animated.svg`,
  },
  {
    id: "animated-data-analyst",
    name: "Animated Data Analyst (Moving)",
    desc: "Data analyst with animated growth chart",
    type: "image",
    url: `${BASE}hero-anim/data-analyst-animated.svg`,
  },
  // LottieFiles free analytics animations with people (transparent
  // background, direct .lottie files from assets-v2.lottiefiles.com).
  {
    id: "lottie-analytics-character",
    name: "Analytics Character (Lottie)",
    desc: "Two analysts with dashboard charts, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/570fdd06-8658-11ee-bac7-37c8dfd00399/9ExY5Dotkw.lottie",
  },
  {
    id: "lottie-sales-presentation",
    name: "Sales Presentation Analytics (Lottie)",
    desc: "Presenter and analyst with analytics board, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/2656ff48-1167-11ee-8bb8-3f0d29837ea8/L7xIZ8tcc5.lottie",
  },
  {
    id: "lottie-marketing-analytics",
    name: "Marketing Analytics Team (Lottie)",
    desc: "Team around a big analytics dashboard, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/a7952efe-1153-11ee-8450-07d5688708a7/epP9HTDjPo.lottie",
  },
  {
    id: "lottie-woman-statistics",
    name: "Woman Business Statistics (Lottie)",
    desc: "Analyst discovering business statistics, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/62c9d8c4-1180-11ee-8c03-4375fe273ca8/8FqVFAr06i.lottie",
  },
  {
    id: "lottie-data-research",
    name: "Data Analytics and Research (Lottie)",
    desc: "Two analysts researching data charts, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/a3eec42c-1176-11ee-91a4-f72011c8a623/jtPU0IJhEu.lottie",
  },
  {
    id: "lottie-data-techniques",
    name: "Data Analytics Techniques (Lottie)",
    desc: "Analysts working on data charts, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/3cc5f6fe-117f-11ee-8951-97f878212d11/VvxKwbjaiH.lottie",
  },
  {
    id: "lottie-presentation-work",
    name: "Presentation Work Activity (Lottie)",
    desc: "Person presenting charts on a board, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/ea96bdd0-f0e0-11ef-941f-9bf9a7b8e030/rgTvc9Rx2O.lottie",
  },
  {
    id: "lottie-office-accountant",
    name: "Office Accountant (Lottie)",
    desc: "Accountant working at a desk with reports, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/d0c60af4-1177-11ee-b91f-2f7f1763e853/g5gf2Mph6N.lottie",
  },  {
    id: "lottie-team-dashboard",
    name: "Analytics Team Dashboard (Lottie)",
    desc: "Team analyzing a big dashboard screen, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/0f1b3204-117b-11ee-95ef-7f8db45b8bb7/xzyc1xEWDj.lottie",
  },
  {
    id: "lottie-woman-donut-chart",
    name: "Woman Donut Chart Analytics (Lottie)",
    desc: "Woman with laptop beside donut charts, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/26742426-1179-11ee-9cfc-bb3dbaf21098/OV19R9l1tG.lottie",
  },
  {
    id: "lottie-man-growth-charts",
    name: "Man Growth Charts (Lottie)",
    desc: "Man presenting growth and money charts, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/9bbb9346-1182-11ee-83b1-478bbd25a481/z2LGy0iRM8.lottie",
  },
  {
    id: "lottie-analyst-laptop-bars",
    name: "Analyst Laptop Bar Chart (Lottie)",
    desc: "Analyst with laptop sitting on bar chart, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/616aac70-1170-11ee-80cb-2b3cc7331995/5lIzSNDqJ2.lottie",
  },
  {
    id: "lottie-woman-data-charts",
    name: "Woman Data Charts (Lottie)",
    desc: "Woman presenting pie and bar charts, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/b3b3b41e-1151-11ee-93e0-b3047aacc604/9RXqpMOPLq.lottie",
  },
  {
    id: "lottie-data-search-laptop",
    name: "Data Search Laptop (Lottie)",
    desc: "Person searching data on laptop with magnifier, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/93da1cde-118b-11ee-918f-37694729fb16/jTcxlMQ8iF.lottie",
  },
  {
    id: "lottie-man-dashboard-board",
    name: "Man Dashboard Board (Lottie)",
    desc: "Man presenting analytics dashboard board, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/5bd895d8-1175-11ee-a2e8-733e00dffa07/qv1SUvqPDd.lottie",
  },
  {
    id: "lottie-team-presentation-board",
    name: "Team Presentation Board (Lottie)",
    desc: "Two people presenting on analytics board, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/ebc34b96-1177-11ee-84ff-67ca4dbbbbc1/OawB0OQZwb.lottie",
  },
  {
    id: "lottie-woman-bar-chart",
    name: "Woman Bar Chart Report (Lottie)",
    desc: "Woman with laptop beside bar chart report, LottieFiles free",
    type: "lottie",
    url: "https://assets-v2.lottiefiles.com/a/6a7cc23c-1178-11ee-a84c-0bb8a951fa27/ko0a2vrb8v.lottie",
  },
];

export const DEFAULT_HERO_ANIMATION = {
  preset: "current",
  type: "lottie",
  url: HERO_PRESETS[0].url,
  name: HERO_PRESETS[0].name,
  items: [],
  hiddenPresets: [],
};

// Preset statis unDraw sudah dihapus permanen: item lama yang masih
// tersimpan di data (id/nama/url unDraw atau berlabel Static) dibuang
// saat normalize, jadi tidak muncul lagi di admin maupun publik.
export function isStaticHeroItem(item) {
  const id = String(item?.id || "").toLowerCase();
  const name = String(item?.name || "").toLowerCase();
  const url = String(item?.url || "").toLowerCase();
  return id.startsWith("undraw-") || name.includes("undraw") || name.includes("(static)") || url.includes("undraw");
}

// Preset yang belum dihapus king dari admin (hapus preset =
// disembunyikan persisten lewat hiddenPresets di data tersimpan).
export function visibleHeroPresets(value) {
  const hidden = new Set(Array.isArray(value?.hiddenPresets) ? value.hiddenPresets : []);
  return HERO_PRESETS.filter((preset) => !hidden.has(preset.id));
}

// Daftar hero buatan king (link/upload) disimpan persisten di
// value.items pada key yang sama; preset bawaan tetap di kode.
export function detectHeroType(url) {
  const clean = String(url || "").split(/[?#]/)[0].toLowerCase();
  return clean.endsWith(".lottie") || clean.endsWith(".json") ? "lottie" : "image";
}

export function heroNameFromUrl(url) {
  try {
    const last = decodeURIComponent(new URL(url).pathname.split("/").filter(Boolean).pop() || "");
    return last.replace(/\.[a-z0-9]+$/i, "").replace(/[-_]+/g, " ").trim() || "Custom Hero";
  } catch (_) { return "Custom Hero"; }
}

export function normalizeHeroAnimation(value) {
  const hiddenPresets = Array.isArray(value?.hiddenPresets)
    ? value.hiddenPresets.filter((id) => HERO_PRESETS.some((preset) => preset.id === id))
    : [];
  const items = Array.isArray(value?.items)
    ? value.items.filter((i) => i && i.id && i.url && !isStaticHeroItem(i)).map((i) => ({ id: String(i.id), name: i.name || heroNameFromUrl(i.url), type: i.type || detectHeroType(i.url), url: i.url }))
    : [];
  // Kompatibel data lama: custom aktif tunggal masuk daftar.
  if (value?.preset === "custom" && value.url && !isStaticHeroItem(value) && !items.some((i) => i.url === value.url)) {
    items.push({ id: "custom-legacy", name: value.name || heroNameFromUrl(value.url), type: value.type || detectHeroType(value.url), url: value.url });
  }
  const normalized = { ...DEFAULT_HERO_ANIMATION, ...(value || {}), items, hiddenPresets };
  // Yang aktif sudah dihapus (preset disembunyikan / statis unDraw /
  // item tidak ada lagi): pindah ke preset terlihat pertama, lalu
  // item pertama, agar hero publik tidak menampilkan yang terhapus.
  const activeKnown = visibleHeroPresets(normalized).some((preset) => preset.id === normalized.preset)
    || items.some((i) => i.id === normalized.preset);
  if (!activeKnown || isStaticHeroItem(normalized)) {
    const fallback = visibleHeroPresets(normalized)[0] || items[0] || HERO_PRESETS[0];
    return { ...normalized, preset: fallback.id, type: fallback.type, url: fallback.url, name: fallback.name };
  }
  return normalized;
}

export async function fetchHeroAnimation() {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "hero_animation")
      .maybeSingle();
    if (error || !data?.value) return { ...DEFAULT_HERO_ANIMATION };
    return normalizeHeroAnimation(data.value);
  } catch (_) {
    return { ...DEFAULT_HERO_ANIMATION };
  }
}

export async function saveHeroAnimation(value) {
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key: "hero_animation", value }, { onConflict: "key" });
  return error || null;
}
