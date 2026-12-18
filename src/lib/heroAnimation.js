import { supabase } from "./supabaseClient";

// Pilihan animasi/ilustrasi hero, diatur dari menu Hero Animation
// di admin, tersimpan di site_settings key "hero_animation"
// (value jsonb { preset, type, url, name }). Default: animasi
// Lottie yang sekarang. Upload sendiri (SVG/Lottie/GIF/PNG)
// tersimpan di Storage profile-images/hero/.
export const HERO_PRESETS = [
  {
    id: "current",
    name: "Current Animation",
    desc: "Lottie character with dashboard windows (default)",
    type: "lottie",
    url: "https://lottie.host/dd30f903-ab97-477a-857c-687a0ed0bdc3/OIFSEihm4U.lottie",
  },
  {
    id: "undraw-dashboard",
    name: "unDraw Dashboard",
    desc: "Person with analytics dashboard illustration",
    type: "image",
    url: "https://cdn.undraw.co/illustrations/dashboard_p93p.svg",
  },
  {
    id: "undraw-data-analysis",
    name: "unDraw Data Analysis",
    desc: "Data analyst with charts illustration",
    type: "image",
    url: "https://cdn.undraw.co/illustration/data-analysis_b7cp.svg",
  },
  {
    id: "undraw-analytics",
    name: "unDraw Analytics",
    desc: "Analytics charts illustration",
    type: "image",
    url: "https://cdn.undraw.co/illustrations/analytics_6mru.svg",
  },
];

export const DEFAULT_HERO_ANIMATION = {
  preset: "current",
  type: "lottie",
  url: HERO_PRESETS[0].url,
  name: HERO_PRESETS[0].name,
};

export async function fetchHeroAnimation() {
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "hero_animation")
      .maybeSingle();
    if (error || !data?.value?.url) return { ...DEFAULT_HERO_ANIMATION };
    return { ...DEFAULT_HERO_ANIMATION, ...data.value };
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
