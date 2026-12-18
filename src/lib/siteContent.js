import { supabase } from "./supabaseClient";

// Konten dinamis tambahan (Services, Testimonials, FAQ, Process,
// availability/WhatsApp/stats) tersimpan di tabel site_settings
// sebagai JSON per key, diedit dari menu "Site Content" di admin.
// Default di bawah tampil sebelum king mengedit / sebelum SQL jalan.
export const DEFAULT_SERVICES = [
  { title: "Odoo Customization", desc: "Tailor Odoo workflows, views, reports, and access rights to how your business actually runs.", icon: "Settings" },
  { title: "Odoo Module Development", desc: "Custom modules built clean and upgrade-safe, from HR and payroll to dashboards and integrations.", icon: "Blocks" },
  { title: "Migration & Upgrade", desc: "Stepwise Odoo version upgrades (14 to 18) with data migration, testing, and a safe rollback plan.", icon: "ArrowUpCircle" },
  { title: "Reports & Dashboards", desc: "Financial reports, KPI dashboards, and analytics views that managers can read at a glance.", icon: "BarChart3" },
  { title: "Data Analytics & BI", desc: "Data cleaning, analysis, and visualization with Excel, SQL, Power BI, Looker, and Tableau.", icon: "LineChart" },
  { title: "Integration & Automation", desc: "Connect Odoo with payment gateways, APIs, and third-party tools, and automate repetitive work.", icon: "PlugZap" },
];

export const DEFAULT_PROCESS = [
  { title: "Discovery", desc: "We discuss your needs, current system, and the result you want to achieve." },
  { title: "Plan & Estimate", desc: "A clear scope, timeline, and cost estimate before any work starts." },
  { title: "Build", desc: "Development in small steps with regular progress updates you can check." },
  { title: "Test & Review", desc: "Testing together on a staging copy, then fixes until it works as agreed." },
  { title: "Deploy & Support", desc: "Go-live assistance, documentation, and support after deployment." },
];

export const DEFAULT_FAQ = [
  { q: "Which Odoo versions do you support?", a: "Mainly Odoo 14 and 18, including custom modules, reports, and stepwise upgrades between versions." },
  { q: "Can you work remotely?", a: "Yes. Most projects are done remotely with regular updates, staging access for review, and clear documentation." },
  { q: "How long does a typical project take?", a: "A small customization can take a few days; a custom module or migration usually takes a few weeks depending on scope. You get an estimate before we start." },
  { q: "Do you provide support after deployment?", a: "Yes, support and small fixes after go-live are available, and every delivery includes notes on what was changed." },
  { q: "How do we start?", a: "Send a message through the contact form or WhatsApp with a short description of your need. I will reply with questions and a plan." },
];

export const DEFAULT_TESTIMONIALS = [];

export const DEFAULT_EXTRAS = {
  availability: true,
  availabilityText: "Available for work",
  whatsapp: "",
  stats: [
    { value: 8, suffix: "+", label: "Years Experience" },
    { value: 49, suffix: "", label: "Projects" },
    { value: 30, suffix: "", label: "Odoo Modules Live" },
    { value: 18, suffix: "", label: "Certificates" },
  ],
};

const KEYS = {
  services: DEFAULT_SERVICES,
  process: DEFAULT_PROCESS,
  faq: DEFAULT_FAQ,
  testimonials: DEFAULT_TESTIMONIALS,
  extras: DEFAULT_EXTRAS,
};

const parse = (v, fallback) => {
  if (v == null) return fallback;
  if (typeof v === "string") { try { return JSON.parse(v); } catch (_) { return fallback; } }
  return v;
};

export async function fetchSiteContent() {
  const out = { ...KEYS };
  try {
    const { data, error } = await supabase
      .from("site_settings")
      .select("key, value")
      .in("key", Object.keys(KEYS).map((k) => `content_${k}`));
    if (error) return { content: out, missing: true };
    (data || []).forEach((row) => {
      const k = row.key.replace(/^content_/, "");
      if (k in KEYS) out[k] = parse(row.value, KEYS[k]);
    });
    return { content: out, missing: false };
  } catch (_) {
    return { content: out, missing: true };
  }
}

export async function saveSiteContent(key, value) {
  const { error } = await supabase
    .from("site_settings")
    .upsert({ key: `content_${key}`, value }, { onConflict: "key" });
  return error || null;
}

export const PROJECT_CATEGORIES = [
  "Odoo Modules", "Dashboards", "Data Analytics", "Migration", "Web Apps", "Other",
];
