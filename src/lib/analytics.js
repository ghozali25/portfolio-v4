import { supabase } from "./supabaseClient";

// Lightweight, privacy-friendly page-view tracking.
// Stores only: path, referrer host, device type, timestamp.
// No IP, no user agent string, no cookies, no personal data.
// Silently no-ops when the page_views table does not exist yet
// (see docs/page-views.sql) or when the insert is rejected.

const seen = new Set();

function deviceType() {
  const w = window.innerWidth || 0;
  if (/Mobi|Android|iPhone/i.test(navigator.userAgent || "") || w < 768) return "mobile";
  if (/iPad|Tablet/i.test(navigator.userAgent || "") || w < 1024) return "tablet";
  return "desktop";
}

function referrerHost() {
  try {
    if (!document.referrer) return "direct";
    const host = new URL(document.referrer).hostname;
    if (!host || host === window.location.hostname) return "direct";
    return host.replace(/^www\./, "");
  } catch (_) {
    return "direct";
  }
}

export function trackPageView(path) {
  try {
    if (typeof window === "undefined") return;
    const clean = (path || "/").slice(0, 200);
    // One record per path per page load, so React re-renders and
    // hash re-entries do not inflate the numbers.
    if (seen.has(clean)) return;
    seen.add(clean);
    supabase
      .from("page_views")
      .insert([{ path: clean, referrer: referrerHost(), device: deviceType() }])
      .then(({ error }) => {
        if (error) console.debug("page_views tracking skipped:", error.message);
      })
      .catch(() => {});
  } catch (_) {
    /* tracking must never break the page */
  }
}
