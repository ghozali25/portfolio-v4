import { supabase } from "./supabaseClient";

// Lightweight GA-style page-view tracking, privacy-friendly.
// Stores only: path, referrer host, device, browser, OS, country,
// an anonymous random session id (per tab session), timestamp.
// No IP address is stored (the geo lookup response IP is discarded),
// no cookies, no personal data.
// Silently no-ops when the page_views table/columns do not exist yet
// (see docs/page-views.sql) or when the insert is rejected.

const seen = new Set();

function deviceType() {
  const w = window.innerWidth || 0;
  if (/Mobi|Android|iPhone/i.test(navigator.userAgent || "") || w < 768) return "mobile";
  if (/iPad|Tablet/i.test(navigator.userAgent || "") || w < 1024) return "tablet";
  return "desktop";
}

function browserName() {
  const ua = navigator.userAgent || "";
  if (/Edg\//i.test(ua)) return "Edge";
  if (/OPR\/|Opera/i.test(ua)) return "Opera";
  if (/SamsungBrowser/i.test(ua)) return "Samsung Internet";
  if (/Firefox\//i.test(ua)) return "Firefox";
  if (/CriOS|Chrome\//i.test(ua)) return "Chrome";
  if (/Safari\//i.test(ua)) return "Safari";
  return "Other";
}

function osName() {
  const ua = navigator.userAgent || "";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Mac OS X|Macintosh/i.test(ua)) return "macOS";
  if (/Linux/i.test(ua)) return "Linux";
  return "Other";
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

// Anonymous session id: random, lives only in sessionStorage (per tab),
// used to approximate users/sessions/bounce like GA. Not tied to a person.
function sessionId() {
  try {
    let id = sessionStorage.getItem("pv_session");
    if (!id) {
      id = (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`).slice(0, 64);
      sessionStorage.setItem("pv_session", id);
    }
    return id;
  } catch (_) {
    return "unknown";
  }
}

// Country only, via a free no-key geo API with CORS. Cached per session.
// The IP in the response is never stored or sent anywhere.
async function countryName() {
  try {
    const cached = sessionStorage.getItem("pv_country");
    if (cached) return cached;
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch("https://ipwho.is/", { signal: ctrl.signal });
    clearTimeout(t);
    const data = await res.json();
    const country = (data && data.success && data.country) ? String(data.country).slice(0, 60) : "Unknown";
    sessionStorage.setItem("pv_country", country);
    return country;
  } catch (_) {
    return "Unknown";
  }
}

export function trackPageView(path) {
  try {
    if (typeof window === "undefined") return;
    const clean = (path || "/").slice(0, 200);
    if (seen.has(clean)) return;
    seen.add(clean);
    const base = {
      path: clean,
      referrer: referrerHost(),
      device: deviceType(),
      browser: browserName(),
      os: osName(),
      session_id: sessionId(),
    };
    countryName()
      .then((country) => supabase.from("page_views").insert([{ ...base, country }]))
      .then(({ error }) => {
        if (error) console.debug("page_views tracking skipped:", error.message);
      })
      .catch(() => {});
  } catch (_) {
    /* tracking must never break the page */
  }
}
