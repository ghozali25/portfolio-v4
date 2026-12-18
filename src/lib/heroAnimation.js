import { supabase } from "./supabaseClient";

// Pilihan animasi/ilustrasi hero, diatur dari menu Hero Animation
// di admin, tersimpan di site_settings key "hero_animation"
// (value jsonb { preset, type, url, name }). Default: animasi
// Lottie yang sekarang. Upload sendiri (SVG/Lottie/GIF/PNG)
// tersimpan di Storage profile-images/hero/.
const BASE = import.meta.env.BASE_URL || "/";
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
  {
    id: "undraw-dashboard",
    name: "unDraw Dashboard (Static)",
    desc: "Static illustration - person with analytics dashboard",
    type: "image",
    url: "https://cdn.undraw.co/illustrations/dashboard_p93p.svg",
  },
  {
    id: "undraw-data-analysis",
    name: "unDraw Data Analysis (Static)",
    desc: "Static illustration - data analyst with charts",
    type: "image",
    url: "https://cdn.undraw.co/illustration/data-analysis_b7cp.svg",
  },
  {
    id: "undraw-analytics",
    name: "unDraw Analytics (Static)",
    desc: "Static illustration - analytics charts",
    type: "image",
    url: "https://cdn.undraw.co/illustrations/analytics_6mru.svg",
  },
];

export const DEFAULT_HERO_ANIMATION = {
  preset: "current",
  type: "lottie",
  url: HERO_PRESETS[0].url,
  name: HERO_PRESETS[0].name,
  items: [],
};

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
  const items = Array.isArray(value?.items)
    ? value.items.filter((i) => i && i.id && i.url).map((i) => ({ id: String(i.id), name: i.name || heroNameFromUrl(i.url), type: i.type || detectHeroType(i.url), url: i.url }))
    : [];
  // Kompatibel data lama: custom aktif tunggal masuk daftar.
  if (value?.preset === "custom" && value.url && !items.some((i) => i.url === value.url)) {
    items.push({ id: "custom-legacy", name: value.name || heroNameFromUrl(value.url), type: value.type || detectHeroType(value.url), url: value.url });
  }
  return { ...DEFAULT_HERO_ANIMATION, ...(value || {}), items };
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
