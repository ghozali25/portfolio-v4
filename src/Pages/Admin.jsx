import React, { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import Swal from "sweetalert2";
import { Bell, Eye, EyeOff, User, Lock, LayoutDashboard, Mail, Briefcase, Award, Users, Menu, X, LogOut, Search, Sun, Moon, ChevronRight, ChevronLeft, Plus, PanelLeftClose, PanelLeftOpen, PanelLeft, BarChart3, CalendarDays, Globe, MonitorSmartphone, Activity, Timer, MousePointerClick, Radio, Wrench, Layers, Sparkles, Boxes, GraduationCap, Settings, LayoutGrid } from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "../components/ui/table";
import { Badge } from "../components/ui/badge";
import { DEFAULT_TECH_STACKS, fetchTechStacks, techIconSrc } from "../lib/techStack";
import { fetchResume } from "../lib/resume";
import { SECTION_DEFS, DEFAULT_SITE_SETTINGS, fetchSiteSettings, saveSiteSetting, applyFavicon } from "../lib/siteSettings";
import { fetchSiteContent, saveSiteContent, PROJECT_CATEGORIES } from "../lib/siteContent";
import { HERO_PRESETS, DEFAULT_HERO_ANIMATION, fetchHeroAnimation, saveHeroAnimation, detectHeroType, heroNameFromUrl, visibleHeroPresets, HERO_PREVIEW_BOX_CLASS, HERO_PREVIEW_MEDIA_CLASS } from "../lib/heroAnimation";
const DotLottieReact = React.lazy(() => import("@lottiefiles/dotlottie-react").then(m => ({ default: m.DotLottieReact })));

// Education & Experience: struktur sama, label beda
const RESUME_CONFIG = {
  education: { table: "education", label: "Education", titleLabel: "Degree / Program", orgLabel: "Institution", logoLabel: "University Logo", titlePh: "Bachelor of Informatics", orgPh: "University / school name", hasGpa: true },
  experience: { table: "experience", label: "Experience", titleLabel: "Position", orgLabel: "Company", logoLabel: "Company Logo", titlePh: "Data Analyst", orgPh: "Company name" },
};

const PAGE_SIZE = 10;
const paginate = (items, page) => items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
const pageCount = (items) => Math.max(1, Math.ceil(items.length / PAGE_SIZE));
const matches = (q, ...fields) => !q || fields.some((f) => String(f || "").toLowerCase().includes(q.toLowerCase()));

const MAX_PAGE_NUMBERS = 10;
function pageNumbers(page, total) {
  const size = Math.min(MAX_PAGE_NUMBERS, total);
  let start = Math.max(1, Math.min(page - Math.floor(size / 2), total - size + 1));
  return Array.from({ length: size }, (_, i) => start + i);
}

function PageNumbers({ page, total, onPage }) {
  return (
    <div className="flex items-center gap-1">
      {pageNumbers(page, total).map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onPage(n)}
          aria-current={n === page ? "page" : undefined}
          className={
            n === page
              ? "min-w-[40px] min-h-[40px] px-2 rounded-lg bg-blue-600 text-white font-semibold transition"
              : "min-w-[40px] min-h-[40px] px-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition"
          }
        >
          {n}
        </button>
      ))}
    </div>
  );
}

function Pagination({ page, total, count, onPage }) {
  if (count === 0) return null;
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(count, page * PAGE_SIZE);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 text-sm text-slate-500">
      <span>Showing {from}–{to} of {count}</span>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={page === 1} onClick={() => onPage(page - 1)} className="inline-flex items-center gap-1 px-3 min-h-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 transition"><ChevronLeft className="w-4 h-4" /> Prev</button>
        <PageNumbers page={page} total={total} onPage={onPage} />
        <button type="button" disabled={page === total} onClick={() => onPage(page + 1)} className="inline-flex items-center gap-1 px-3 min-h-[40px] rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 transition">Next <ChevronRight className="w-4 h-4" /></button>
      </div>
    </div>
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <div className="relative w-full sm:w-72">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
        className="w-full pl-9 pr-3 min-h-[44px] rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300 transition" />
    </div>
  );
}

// ---- Visitor analytics helpers (plain SVG, no chart library) ----
const dayKey = (d) => {
  const x = new Date(d);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

function lastNDays(n) {
  const days = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    days.push({ key: dayKey(d), label: d.toLocaleDateString("id-ID", { day: "numeric", month: "short" }), count: 0 });
  }
  return days;
}

function topCounts(rows, field, limit = 5) {
  const map = new Map();
  rows.forEach((r) => map.set(r[field] || "-", (map.get(r[field] || "-") || 0) + 1));
  return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count).slice(0, limit);
}

function sessionStats(rows) {
  const by = new Map();
  rows.forEach((r) => {
    const id = r.session_id || "unknown";
    const t = new Date(r.created_at).getTime();
    if (!by.has(id)) by.set(id, { views: 0, first: t, last: t });
    const x = by.get(id); x.views += 1; x.first = Math.min(x.first, t); x.last = Math.max(x.last, t);
  });
  const sessions = [...by.values()];
  const bounce = sessions.length ? sessions.filter((x) => x.views <= 1).length / sessions.length : 0;
  const avgDur = sessions.length ? sessions.reduce((a, x) => a + (x.last - x.first) / 1000, 0) / sessions.length : 0;
  return { users: by.size, sessions: sessions.length, bounce, avgDur, viewsPerSession: sessions.length ? rows.length / sessions.length : 0 };
}
function fmtDur(sec) {
  if (!sec || sec < 1) return "0s";
  const m = Math.floor(sec / 60), s = Math.round(sec % 60);
  return m ? `${m}m ${s}s` : `${s}s`;
}

function BarChart({ data }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  const W = 720, H = 200, padB = 22, padT = 14;
  const bw = W / data.length;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label="Visits per day">
      {data.map((d, i) => {
        const h = Math.max(d.count ? 4 : 1, ((H - padB - padT) * d.count) / max);
        const x = i * bw + bw * 0.18;
        const y = H - padB - h;
        return (
          <g key={d.key}>
            <rect x={x} y={y} width={bw * 0.64} height={h} rx="3" className="fill-blue-500">
              <title>{`${d.label}: ${d.count} visits`}</title>
            </rect>
            {d.count > 0 && <text x={x + bw * 0.32} y={y - 4} textAnchor="middle" fontSize="10" className="fill-slate-500">{d.count}</text>}
            {(data.length <= 14 || i % 5 === 0 || i === data.length - 1) && (
              <text x={x + bw * 0.32} y={H - 6} textAnchor="middle" fontSize="9" className="fill-slate-400">{d.label}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

function RankList({ title, icon: Icon, items, total }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-4"><Icon className="w-4 h-4 text-blue-600" /> {title}</h3>
      {items.length === 0 ? <p className="text-sm text-slate-500">No data yet.</p> : (
        <ul className="space-y-3">
          {items.map((it) => (
            <li key={it.name}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="truncate text-slate-700">{it.name}</span>
                <span className="shrink-0 font-semibold text-slate-800">{it.count}</span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-slate-100 overflow-hidden">
                <div className="h-full rounded-full bg-blue-500" style={{ width: `${total ? Math.max(3, (it.count / total) * 100) : 0}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}


const DONUT_COLORS = ["#2563eb","#06b6d4","#f59e0b","#10b981","#0d9488","#0284c7","#f97316","#64748b"];
function DonutChart({ title, items, total }) {
  const data = items.slice(0, 6);
  const sum = data.reduce((a,i)=>a+i.count,0) || total || 1;
  let acc = 0;
  const R = 52, C = 2*Math.PI*R;
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <h3 className="text-sm font-semibold text-slate-800 mb-4">{title}</h3>
      {data.length===0 ? <p className="text-sm text-slate-500">No data yet.</p> : (
      <div className="flex items-center gap-5">
        <svg viewBox="0 0 140 140" className="w-[120px] h-[120px] shrink-0 -rotate-90" role="img" aria-label={title}>
          <circle cx="70" cy="70" r={R} fill="none" strokeWidth="18" className="stroke-slate-100" />
          {data.map((it,i)=>{
            const frac = it.count/sum; const dash = frac*C; const off = -acc*C; acc += frac;
            return <circle key={it.name} cx="70" cy="70" r={R} fill="none" stroke={DONUT_COLORS[i%DONUT_COLORS.length]} strokeWidth="18" strokeDasharray={`${Math.max(dash-2,0)} ${C-dash+2}`} strokeDashoffset={off}><title>{`${it.name}: ${it.count}`}</title></circle>;
          })}
        </svg>
        <ul className="flex-1 min-w-0 space-y-2 text-sm">
          {data.map((it,i)=>(
            <li key={it.name} className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{background:DONUT_COLORS[i%DONUT_COLORS.length]}} />
              <span className="flex-1 truncate text-slate-700">{it.name}</span>
              <span className="font-semibold text-slate-800">{it.count}</span>
              <span className="text-slate-400 text-xs w-10 text-right">{Math.round(it.count/sum*100)}%</span>
            </li>))}
        </ul>
      </div>)}
    </div>
  );
}
function SimpleTable({ title, head, rows }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <h3 className="text-sm font-semibold text-slate-800 mb-3">{title}</h3>
      {rows.length===0 ? <p className="text-sm text-slate-500">No data yet.</p> : (
      <div className="overflow-x-auto"><table className="w-full text-sm">
        <thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">{head.map((h,i)=><th key={h} className={`py-2 pr-3 font-medium ${i===head.length-1?"text-right":""}`}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r,i)=>(
          <tr key={i} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
            {r.map((c,j)=><td key={j} className={`py-2 pr-3 ${j===r.length-1?"text-right font-semibold text-slate-800":"text-slate-700"}`}>{c}</td>)}
          </tr>))}
        </tbody>
      </table></div>)}
    </div>
  );
}

// ---- Skills helpers: frequency from projects' TechStack / Features ----
function skillCounts(projects, field, limit = 10) {
  const map = new Map();
  (projects || []).forEach((pr) => {
    const arr = Array.isArray(pr[field]) ? pr[field] : String(pr[field] || "").split(",");
    [...new Set(arr.map((x) => String(x).trim()).filter(Boolean))].forEach((name) =>
      map.set(name, (map.get(name) || 0) + 1));
  });
  return [...map.entries()].map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, limit);
}
const normTech = (v) => String(v || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const TECH_ALIASES = { powerbi: "powerbi", reactjs: "react", react: "react", nodejs: "node", node: "node", googlecloud: "gcp", gcp: "gcp", tailwindcss: "tailwind", tailwind: "tailwind", typescript: "typescript", ts: "typescript", javascript: "javascript", js: "javascript", postgresql: "postgres", postgres: "postgres" };
const techKey = (v) => TECH_ALIASES[normTech(v)] || normTech(v);
function projectCountForTech(projects, name) {
  const key = techKey(name);
  return (projects || []).filter((pr) => {
    const arr = Array.isArray(pr.TechStack) ? pr.TechStack : String(pr.TechStack || "").split(",");
    return arr.some((x) => techKey(x) === key);
  }).length;
}
function SkillBars({ title, icon: Icon, items, total, suffix = "projects" }) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-4"><Icon className="w-4 h-4 text-blue-600" /> {title}</h3>
      {items.length === 0 ? <p className="text-sm text-slate-500">No data yet.</p> : (
        <ul className="space-y-3">
          {items.map((it) => (
            <li key={it.name} className="grid grid-cols-[minmax(90px,140px)_1fr_64px] items-center gap-3 text-sm">
              <span className="truncate text-slate-700" title={it.name}>{it.name}</span>
              <span className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                <span className="block h-full rounded-full bg-blue-500" style={{ width: `${Math.max(4, (it.count / max) * 100)}%` }} />
              </span>
              <span className="text-right font-semibold text-slate-800">{it.count} <span className="font-normal text-slate-400">{suffix}</span></span>
            </li>
          ))}
        </ul>
      )}
      {total > 0 && <p className="mt-4 text-xs text-slate-400">From {total} projects</p>}
    </div>
  );
}


// Auto background remove (client-side): flood-fill from image edges over
// near-uniform light background, make it transparent, return PNG File.
// SVG/GIF and failures fall back to the original file.
async function removeImageBackground(file) {
  try {
    if (!file || /svg|gif/i.test(file.type)) return file;
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1024 / Math.max(bmp.width, bmp.height));
    const w = Math.max(1, Math.round(bmp.width * scale)), h = Math.max(1, Math.round(bmp.height * scale));
    const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(bmp, 0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h), d = img.data;
    // background reference = average of 4 corners
    const corners = [0, (w-1)*4, (h-1)*w*4, ((h-1)*w + w-1)*4];
    const bg = [0,1,2].map(c => corners.reduce((a,i)=>a+d[i+c],0)/4);
    const bgAlpha = corners.reduce((a,i)=>a+d[i+3],0)/4;
    if (bgAlpha < 200) return file; // already transparent
    const dist = (i) => Math.hypot(d[i]-bg[0], d[i+1]-bg[1], d[i+2]-bg[2]);
    const HARD = 42, SOFT = 90;
    const seen = new Uint8Array(w*h), stack = [];
    const push = (x,y) => { const k=y*w+x; if (x<0||y<0||x>=w||y>=h||seen[k]) return; seen[k]=1; if (dist(k*4) < SOFT) stack.push(k); };
    for (let x=0;x<w;x++){ push(x,0); push(x,h-1); }
    for (let y=0;y<h;y++){ push(0,y); push(w-1,y); }
    let removed = 0;
    while (stack.length) {
      const k = stack.pop(), i = k*4, dd = dist(i);
      if (dd <= HARD) { d[i+3] = 0; removed++; }
      else { d[i+3] = Math.round(d[i+3] * (dd-HARD)/(SOFT-HARD)); removed++; }
      const x = k % w, y = (k/w)|0;
      push(x+1,y); push(x-1,y); push(x,y+1); push(x,y-1);
    }
    if (!removed) return file;
    ctx.putImageData(img, 0, 0);
    const blob = await new Promise(r => canvas.toBlob(r, "image/png"));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".png", { type: "image/png" });
  } catch { return file; }
}


// Editor daftar generik untuk Site Content (faq/testimonials):
// tiap item = field teks, tambah/hapus baris, simpan JSON ke site_settings.
const CONTENT_DEFS = [
  { key: "testimonials", label: "Testimonials", fields: [["quote", "Quote"], ["name", "Name"], ["role", "Role"], ["company", "Company"], ["rating", "Rating 1-5"], ["avatar", "Avatar URL (optional)"]] },
  { key: "faq", label: "FAQ", fields: [["q", "Question"], ["a", "Answer"]] },
];

function ContentListEditor({ def, items, onSave, saving }) {
  const [rows, setRows] = useState(items || []);
  useEffect(() => { setRows(items || []); }, [items]);
  const blank = Object.fromEntries(def.fields.map(([k]) => [k, ""]));
  const setField = (i, k, v) => setRows((prev) => prev.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <h2 className="text-lg font-semibold text-slate-800">{def.label}</h2>
        <button type="button" onClick={() => setRows((prev) => [...prev, { ...blank }])}
          className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition">
          <Plus className="w-4 h-4" /> Add
        </button>
      </div>
      {rows.length === 0 && <p className="text-sm text-slate-500">No items yet. The section stays hidden on the public page until filled.</p>}
      <div className="space-y-4">
        {rows.map((row, i) => (
          <div key={i} className="rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Item {i + 1}</span>
              <button type="button" onClick={() => setRows((prev) => prev.filter((_, j) => j !== i))}
                className="px-3 min-h-[36px] rounded-lg bg-red-50 text-red-600 hover:bg-red-100 text-sm font-medium transition">Delete</button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {def.fields.map(([k, label]) => (
                <label key={k} className={k === "desc" || k === "quote" || k === "a" ? "md:col-span-2" : ""}>
                  <span className="block text-sm text-slate-600 mb-1">{label}</span>
                  {k === "desc" || k === "quote" || k === "a" ? (
                    <textarea value={row[k] || ""} onChange={(e) => setField(i, k, e.target.value)} rows={3}
                      className="w-full p-3 min-h-[84px] resize-y text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60" />
                  ) : (
                    <input value={row[k] || ""} onChange={(e) => setField(i, k, e.target.value)}
                      className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60" />
                  )}
                </label>
              ))}
            </div>
          </div>
        ))}
      </div>
      <button type="button" disabled={saving} onClick={() => onSave(def.key, rows.filter((r) => def.fields.some(([k]) => String(r[k] || "").trim())))}
        className="mt-4 px-6 py-3 min-h-[48px] rounded-xl bg-gradient-to-r from-[#2563eb] to-[#0d9488] text-white text-sm font-medium disabled:opacity-60">
        {saving ? "Saving..." : `Save ${def.label}`}
      </button>
    </div>
  );
}


function ExtrasEditor({ extras, onSave, saving }) {
  const [form, setForm] = useState(extras);
  useEffect(() => { setForm(extras); }, [extras]);
  const inputCls = "w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60";
  return (
    <div className="mt-4 space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label><span className="block text-sm text-slate-600 mb-1">WhatsApp Number</span>
          <input value={form.whatsapp || ""} onChange={(e) => setForm((p) => ({ ...p, whatsapp: e.target.value }))} placeholder="62812xxxxxxx" className={inputCls} /></label>
      </div>
      <button type="button" disabled={saving} onClick={() => onSave({ whatsapp: form.whatsapp || "" })}
        className="px-6 py-3 min-h-[48px] rounded-xl bg-gradient-to-r from-[#2563eb] to-[#0d9488] text-white text-sm font-medium disabled:opacity-60">
        {saving ? "Saving..." : "Save WhatsApp"}
      </button>
    </div>
  );
}


// Auto-convert upload gambar ke WebP (maks lebar 1600, kualitas 0.82).
// GIF/SVG/WebP dan sertifikat tidak diubah.
const toWebp = async (file) => {
  if (!file || !/^image\/(png|jpe?g|bmp)$/i.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / bmp.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d").drawImage(bmp, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((r) => canvas.toBlob(r, "image/webp", 0.82));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, ".webp"), { type: "image/webp" });
  } catch { return file; }
};

const EMPTY_PROJECT_FORM = { Title: "", Description: "", Link: "", Github: "", Embed: "", EmbedEnabled: true, TechStack: "", Features: "", Img: null, Category: "", Featured: false, Role: "", Year: "", Client: "", Problem: "", Solution: "", Result: "", Metrics: "" };

const Admin = () => {
  // Auth
  const [isAuthed, setIsAuthed] = useState(() => localStorage.getItem("admin_auth") === "1");
  const [loginForm, setLoginForm] = useState({ user: "", pass: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Desktop sidebar: "full" | "mini" (icons only) | "hidden". Mobile keeps the drawer.
  const [sidebarMode, setSidebarMode] = useState(() => {
    const saved = localStorage.getItem("admin_sidebar");
    return ["full", "mini", "hidden"].includes(saved) ? saved : "full";
  });
  const setSidebarModeSaved = (mode) => { localStorage.setItem("admin_sidebar", mode); setSidebarMode(mode); };
  const sidebarMini = sidebarMode === "mini";
  const sidebarHidden = sidebarMode === "hidden";
  const [activeSection, setActiveSection] = useState("dashboard");
  // Settings tampil/sembunyi seksi publik (tabel site_settings)
  const [siteSettings, setSiteSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [settingsMissing, setSettingsMissing] = useState(false);
  const [savingSetting, setSavingSetting] = useState(null);
  const [githubUsername, setGithubUsername] = useState("ghozali25");
  const [brandName, setBrandName] = useState("Ali");
  const [brandFavicon, setBrandFavicon] = useState("");
  const [savingBrand, setSavingBrand] = useState(false);
  const [heroAnim, setHeroAnim] = useState(DEFAULT_HERO_ANIMATION);
  const [savingHero, setSavingHero] = useState(false);
  const [heroLink, setHeroLink] = useState("");
  const [heroLinkName, setHeroLinkName] = useState("");
  const [siteContent, setSiteContent] = useState(null);
  const [savingContent, setSavingContent] = useState(null);
  // Visitor analytics: null = loading, "missing" = table not created yet
  const [pageViews, setPageViews] = useState(null);
  const [chartDays, setChartDays] = useState(14);
  // null = list view; "project" | "client" | "certificate" = form view
  const [formView, setFormView] = useState(null);
  const [dark, setDark] = useState(() => localStorage.getItem("admin_theme") === "dark");
  const toggleDark = () => setDark((d) => { localStorage.setItem("admin_theme", d ? "light" : "dark"); return !d; });
  const [search, setSearch] = useState({ projects: "", clients: "", certificates: "", contacts: "", techstack: "", education: "", experience: "" });
  const [listPage, setListPage] = useState({ projects: 1, clients: 1, certificates: 1, techstack: 1, education: 1, experience: 1 });
  const setSearchFor = (key) => (v) => { setSearch((prev) => ({ ...prev, [key]: v })); setListPage((prev) => ({ ...prev, [key]: 1 })); if (key === "contacts") setContactsPage(1); };
  const setPageFor = (key) => (pg) => setListPage((prev) => ({ ...prev, [key]: pg }));
  const contentRef = useRef(null);
  const scrollContentTop = () => contentRef.current?.scrollTo({ top: 0 });
  const goSection = (id) => {
    setActiveSection(id);
    setFormView(null);
    setSidebarOpen(false);
    // Each menu is its own view; only the content container scrolls,
    // the sidebar never moves.
    requestAnimationFrame(scrollContentTop);
  };

  useEffect(() => { loadSiteSettings(); }, []);
  useEffect(() => {
    if (isAuthed) {
      loadData();
    }
  }, [isAuthed]);

  // Realtime analytics refresh while the dashboard is open.
  useEffect(() => {
    if (!isAuthed || activeSection !== "dashboard") return;
    const t = setInterval(() => loadPageViews(), 60000);
    return () => clearInterval(t);
  }, [isAuthed, activeSection]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const username = (loginForm.user || "").trim();
    const password = loginForm.pass || "";

    if (!username || !password) {
      Swal.fire("Login failed", "Username and password are required", "warning");
      return;
    }

    try {
      const { data, error } = await supabase
        .from('admin_users')
        .select('id, username')
        .eq('username', username)
        .eq('password', password)
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error(error);
        Swal.fire("Error", "Failed to contact the auth server", "error");
        return;
      }

      if (!data) {
        Swal.fire("Login failed", "Incorrect username or password", "error");
        return;
      }

      localStorage.setItem("admin_auth", "1");
      setIsAuthed(true);
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "An error occurred while logging in", "error");
    }
  };

  const startEditCertificate = (c) => {
    setEditingCertificateId(c.id);
    setCertificateLink(c.Link || "");
    setCertificateImg(null);
    if (certificatePreview && certificatePreview.startsWith("blob:")) URL.revokeObjectURL(certificatePreview);
    setCertificatePreview(c.Img || "");
    scrollContentTop();
  };

  const saveEditCertificate = async (e) => {
    e.preventDefault();
    if (!editingCertificateId) return;
    setIsSavingCertificate(true);
    try {
      let ImgUrl;
      if (certificateImg) {
        const filePath = `certificates/${Date.now()}_${certificateImg.name}`;
        const { error: upErr } = await supabase.storage.from('profile-images').upload(filePath, certificateImg, { upsert: true, cacheControl: '0' });
        if (upErr) throw upErr;
        const { data: pub } = await supabase.storage.from('profile-images').getPublicUrl(filePath);
        ImgUrl = pub?.publicUrl;
      }
      const payload = { Link: (certificateLink || null) };
      Object.assign(payload, caseStudyPayload());
      if (ImgUrl) payload.Img = ImgUrl;
      const { error: updErr } = await supabase.from('certificates').update(payload).eq('id', editingCertificateId);
      if (updErr) throw updErr;
      Swal.fire('Updated', 'Certificate updated', 'success');
      setFormView(null);
      setEditingCertificateId(null);
      setCertificateImg(null);
      setCertificateLink("");
      if (certificatePreview) { URL.revokeObjectURL(certificatePreview); setCertificatePreview(""); }
      const input = document.getElementById('certificate-input');
      if (input) input.value = "";
      await loadCertificates();
    } catch (err) {
      console.error(err);
      Swal.fire('Error', 'Failed to update certificate', 'error');
    } finally {
      setIsSavingCertificate(false);
    }
  };

  const deleteCvLink = async () => {
    const res = await Swal.fire({ title: 'Delete CV link?', icon: 'warning', showCancelButton: true });
    if (!res.isConfirmed) return;
    try {
      await supabase.storage.from('profile-images').remove(['about/cv_link.txt']);
      setCvLink("");
      if (typeof window !== 'undefined') localStorage.setItem('about_version', String(Date.now()));
      Swal.fire('Deleted', 'CV link removed', 'success');
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Failed to delete CV link', 'error');
    }
  };

  const loadCvLink = async () => {
    try {
      const { data: list, error: listErr } = await supabase.storage.from('profile-images').list('about', { limit: 100 });
      if (listErr) { console.warn(listErr.message); }
      const has = (list || []).some((f) => f.name === 'cv_link.txt');
      if (!has) { setCvLink(""); return; }
      const { data } = supabase.storage.from('profile-images').getPublicUrl('about/cv_link.txt');
      const url = data?.publicUrl ? `${data.publicUrl}?v=${Date.now()}` : '';
      if (!url) { setCvLink(""); return; }
      const res = await fetch(url, { cache: 'no-store' });
      const text = await res.text();
      setCvLink((text || "").trim());
    } catch (e) {
      console.error(e);
    }
  };

  const saveCvLink = async () => {
    setCvSaving(true);
    try {
      // Basic validation: must be a PDF link (ends with .pdf) or Google Drive URL
      const isPdf = /\.pdf(\?|#|$)/i.test(cvLink || '');
      const isDrive = /https?:\/\/drive\.google\.com\//i.test(cvLink || '');
      if (!isPdf && !isDrive) {
        Swal.fire('Invalid format', 'Please enter a link to a PDF file (for example, a Google Drive link to a PDF).', 'warning');
        return;
      }
      const blob = new Blob([cvLink || ""], { type: 'text/plain' });
      const { error: upErr } = await supabase.storage.from('profile-images').upload('about/cv_link.txt', blob, { upsert: true, contentType: 'text/plain', cacheControl: '0' });
      if (upErr) throw upErr;
      if (typeof window !== 'undefined') localStorage.setItem('about_version', String(Date.now()));
      Swal.fire('Success', 'CV link saved', 'success');
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Failed to save CV link', 'error');
    } finally {
      setCvSaving(false);
    }
  };

  const saveAboutSummary = async () => {
    setAboutSummarySaving(true);
    try {
      const blob = new Blob([aboutSummary || ""], { type: 'text/plain' });
      const { error: upErr } = await supabase.storage.from('profile-images').upload('about/summary.txt', blob, { upsert: true, contentType: 'text/plain', cacheControl: '0' });
      if (upErr) throw upErr;
      if (typeof window !== 'undefined') localStorage.setItem('about_version', String(Date.now()));
      Swal.fire('Success', 'About summary saved', 'success');
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Failed to save about summary', 'error');
    } finally {
      setAboutSummarySaving(false);
    }
  };

  const deleteAboutSummary = async () => {
    const res = await Swal.fire({ title: 'Delete about summary?', icon: 'warning', showCancelButton: true });
    if (!res.isConfirmed) return;
    try {
      await supabase.storage.from('profile-images').remove(['about/summary.txt']);
      setAboutSummary("");
      if (typeof window !== 'undefined') localStorage.setItem('about_version', String(Date.now()));
      Swal.fire('Deleted', 'About summary removed', 'success');
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Failed to delete about summary', 'error');
    }
  };

  const loadAboutSummary = async () => {
    try {
      const { data: list, error: listErr } = await supabase.storage.from('profile-images').list('about', { limit: 100 });
      if (listErr) { console.warn(listErr.message); }
      const hasSummary = (list || []).some((f) => f.name === 'summary.txt');
      if (!hasSummary) { setAboutSummary(""); return; }
      const { data } = supabase.storage.from('profile-images').getPublicUrl('about/summary.txt');
      const url = data?.publicUrl ? `${data.publicUrl}?v=${Date.now()}` : '';
      if (!url) { setAboutSummary(""); return; }
      const res = await fetch(url, { cache: 'no-store' });
      const text = await res.text();
      setAboutSummary(text || "");
    } catch (e) {
      console.error(e);
    }
  };

  // About photo handlers
  const uploadAboutPhoto = async (file) => {
    if (!file) return;
    setAboutUploading(true);
    try {
      const path = 'about/profile.png';
      const { error: upErr } = await supabase.storage.from('profile-images').upload(path, file, { upsert: true, contentType: file.type, cacheControl: '0' });
      if (upErr) throw upErr;
      const { data } = supabase.storage.from('profile-images').getPublicUrl(path);
      setAboutPhotoUrl(data?.publicUrl ? `${data.publicUrl}?v=${Date.now()}` : "");
      if (aboutPreviewUrl) { URL.revokeObjectURL(aboutPreviewUrl); setAboutPreviewUrl(""); }
      setAboutSelectedFile(null);
      if (typeof window !== 'undefined') localStorage.setItem('about_version', String(Date.now()));
      Swal.fire('Success', 'About photo updated', 'success');
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Failed to upload about photo', 'error');
    } finally {
      setAboutUploading(false);
    }
  };

  const deleteAboutPhoto = async () => {
    const res = await Swal.fire({ title: 'Delete about photo?', icon: 'warning', showCancelButton: true });
    if (!res.isConfirmed) return;
    try {
      await supabase.storage.from('profile-images').remove(['about/profile.png']);
      setAboutPhotoUrl("");
      if (typeof window !== 'undefined') localStorage.setItem('about_version', String(Date.now()));
      Swal.fire('Deleted', 'About photo removed', 'success');
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Failed to delete about photo', 'error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("admin_auth");
    setIsAuthed(false);
  };

  // Project form state
  const [projectForm, setProjectForm] = useState({ ...EMPTY_PROJECT_FORM });
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [projects, setProjects] = useState([]);
  const [editingProjectId, setEditingProjectId] = useState(null);

  // Certificate form state
  const [certificateImg, setCertificateImg] = useState(null);
  const [certificateLink, setCertificateLink] = useState("");
  const [isSavingCertificate, setIsSavingCertificate] = useState(false);
  const [certificates, setCertificates] = useState([]);
  const [editingCertificateId, setEditingCertificateId] = useState(null);

  // About photo state
  const [aboutPhotoUrl, setAboutPhotoUrl] = useState("");
  const [aboutUploading, setAboutUploading] = useState(false);
  const [aboutSummary, setAboutSummary] = useState("");
  const [aboutSummarySaving, setAboutSummarySaving] = useState(false);
  const [cvLink, setCvLink] = useState("");
  const [cvSaving, setCvSaving] = useState(false);
  const [projectImgPreview, setProjectImgPreview] = useState("");
  // Bumping this key remounts the uncontrolled file input, clearing the
  // previously chosen filename the browser keeps in it between saves/edits.
  const [projectImgInputKey, setProjectImgInputKey] = useState(0);
  // Gallery: existing URLs kept in form + newly chosen files (with blob previews)
  const [galleryExisting, setGalleryExisting] = useState([]);
  const [galleryNew, setGalleryNew] = useState([]); // [{file, preview}]
  const [galleryInputKey, setGalleryInputKey] = useState(0);
  const [certificatePreview, setCertificatePreview] = useState("");
  const [aboutSelectedFile, setAboutSelectedFile] = useState(null);
  const [aboutPreviewUrl, setAboutPreviewUrl] = useState("");

  // Clients state
  const [clientImg, setClientImg] = useState(null);
  const [clientName, setClientName] = useState("");
  const [clients, setClients] = useState([]);
  const [isSavingClient, setIsSavingClient] = useState(false);
  const [clientPreview, setClientPreview] = useState("");
  const [editingClientId, setEditingClientId] = useState(null);
  // Tech Stack state (dinamis dari tabel tech_stack)
  const [techStacks, setTechStacks] = useState(DEFAULT_TECH_STACKS);
  const [techStackMissing, setTechStackMissing] = useState(false);
  const [techName, setTechName] = useState("");
  const [techIcon, setTechIcon] = useState(null);
  const [techSort, setTechSort] = useState("");
  const [techPreview, setTechPreview] = useState("");
  const [editingTechId, setEditingTechId] = useState(null);
  const [isSavingTech, setIsSavingTech] = useState(false);
  // Education & Experience state (dinamis dari tabel education/experience)
  const [resumeData, setResumeData] = useState({ education: { items: [], missing: false }, experience: { items: [], missing: false } });
  const [resumeForm, setResumeForm] = useState({ title: "", organization: "", period: "", gpa: "", description: "", sort_order: "" });
  const [editingResumeId, setEditingResumeId] = useState(null);
  const [isSavingResume, setIsSavingResume] = useState(false);
  const [resumeLogo, setResumeLogo] = useState(null);
  const [resumeLogoPreview, setResumeLogoPreview] = useState("");
  const [resumeLogoRemoved, setResumeLogoRemoved] = useState(false);
  // Contacts state
  const [contacts, setContacts] = useState([]);
  const [contactsPage, setContactsPage] = useState(1);
  const [selectedContactIds, setSelectedContactIds] = useState([]);

  const handleProjectChange = (e) => {
    const { name, value, files, type, checked } = e.target;
    if (type === "checkbox") { setProjectForm((prev) => ({ ...prev, [name]: checked })); return; }
    if (name === "Img") {
      const file = files?.[0] || null;
      setProjectForm((prev) => ({ ...prev, Img: file }));
      if (file) {
        const url = URL.createObjectURL(file);
        setProjectImgPreview((prev) => {
          if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
          return url;
        });
      } else {
        // No new file chosen: when editing, fall back to the project's
        // existing image preview instead of clearing it.
        setProjectImgPreview((prev) => {
          if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
          const current = editingProjectId
            ? projects.find((p) => String(p.id) === String(editingProjectId))?.Img || ""
            : "";
          return current;
        });
      }
    } else {
      setProjectForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleGalleryChange = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setGalleryNew((prev) => [...prev, ...files.map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
    setGalleryInputKey((k) => k + 1); // allow picking more / same files again
  };

  const removeGalleryExisting = (url) => setGalleryExisting((prev) => prev.filter((u) => u !== url));

  const removeGalleryNew = (idx) => setGalleryNew((prev) => {
    const item = prev[idx];
    if (item?.preview) URL.revokeObjectURL(item.preview);
    return prev.filter((_, i) => i !== idx);
  });

  // Upload newly chosen gallery files, return final URL array (existing kept + new)
  const uploadGallery = async () => {
    const urls = [...galleryExisting];
    for (const { file: rawFile } of galleryNew) {
      const file = await toWebp(rawFile);
      const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const filePath = `projects/gallery/${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${safe}`;
      const { error: upErr } = await supabase.storage.from('profile-images').upload(filePath, file, { upsert: true, cacheControl: '0' });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from('profile-images').getPublicUrl(filePath);
      if (pub?.publicUrl) urls.push(pub.publicUrl);
    }
    return urls;
  };

  // Insert/update with Gallery; if the column does not exist yet, retry
  // without it so saving still works before the SQL is run.
  const saveProjectRow = async (payload, isUpdate) => {
    const run = (pl) => isUpdate
      ? supabase.from('projects').update(pl).eq('id', Number(editingProjectId))
      : supabase.from('projects').insert([pl]);
    let { error } = await run(payload);
    if (error && /gallery|column|category|featured|problem|solution|result|role|year|client|metrics|embed/i.test(error.message || "")) {
      console.warn("New project columns do not exist in Supabase yet, saving without them. Run docs/case-study.sql first.", error.message);
      const { Gallery, Category, Featured, Role, Year, Client, Problem, Solution, Result, Metrics, Embed, ...rest } = payload;
      ({ error } = await run(rest));
      if (!error) Swal.fire("Case study not saved yet", "The project was saved, but the new case-study columns do not exist in Supabase yet. Run docs/case-study.sql in the SQL Editor, then edit again.", "warning");
    }
    return error;
  };

  const resetProjectForm = () => {
    setProjectForm({ ...EMPTY_PROJECT_FORM });
    setEditingProjectId(null);
    setProjectImgPreview((prev) => {
      if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      return "";
    });
    setProjectImgInputKey((k) => k + 1);
    setGalleryExisting([]);
    setGalleryNew((prev) => { prev.forEach((g) => g.preview && URL.revokeObjectURL(g.preview)); return []; });
    setGalleryInputKey((k) => k + 1);
  };

  const caseStudyPayload = () => ({
    Category: projectForm.Category || "",
    Featured: !!projectForm.Featured,
    Role: projectForm.Role || "",
    Year: projectForm.Year || "",
    Client: projectForm.Client || "",
    Problem: projectForm.Problem || "",
    Solution: projectForm.Solution || "",
    Result: projectForm.Result || "",
    Metrics: projectForm.Metrics ? projectForm.Metrics.split(",").map((x) => x.trim()).filter(Boolean) : [],
    Embed: (() => { const u = (projectForm.Embed || "").trim().replace(/^off:/i, ""); return u && projectForm.EmbedEnabled === false ? `off:${u}` : u; })(),
  });

  const onCreateProject = async (e) => {
    e.preventDefault();
    if (!projectForm.Title || !projectForm.Description || !projectForm.Img) {
      Swal.fire("Required", "Title, Description, and Image are required", "warning");
      return;
    }

    setIsSavingProject(true);
    try {
      // Upload image to Supabase Storage
      const imgFile = await toWebp(projectForm.Img);
      const filePath = `projects/${Date.now()}_${imgFile.name}`;
      const { error: upErr } = await supabase.storage.from('profile-images').upload(filePath, imgFile, { upsert: true, cacheControl: '0' });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from('profile-images').getPublicUrl(filePath);
      const ImgUrl = pub?.publicUrl;

      // Prepare arrays
      const TechStack = projectForm.TechStack
        ? projectForm.TechStack.split(",").map((s) => s.trim()).filter(Boolean)
        : [];
      const Features = projectForm.Features
        ? projectForm.Features.split(",").map((s) => s.trim()).filter(Boolean)
        : [];

      const Gallery = await uploadGallery();
      const insErr = await saveProjectRow({
        Title: projectForm.Title,
        Description: projectForm.Description,
        Link: projectForm.Link,
        Github: projectForm.Github || "",
        TechStack,
        Features,
        Img: ImgUrl,
        Gallery,
        ...caseStudyPayload(),
      }, false);
      if (insErr) {
        Swal.fire("Error", (insErr.message || "Failed to create project") + "\nHint: Make sure the RLS INSERT policy for the 'projects' table allows public access.", "error");
        throw insErr;
      }

      Swal.fire("Success", "Project created", "success");
      setFormView(null);
      resetProjectForm();
      await loadProjects();
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "Failed to create project", "error");
    } finally {
      setIsSavingProject(false);
    }
  };

  const onCreateCertificate = async (e) => {
    e.preventDefault();
    if (!certificateImg) {
      Swal.fire("Required", "Certificate image is required", "warning");
      return;
    }
    setIsSavingCertificate(true);
    try {
      const filePath = `certificates/${Date.now()}_${certificateImg.name}`;
      const { error: upErr } = await supabase.storage.from('profile-images').upload(filePath, certificateImg, { upsert: true, cacheControl: '0' });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from('profile-images').getPublicUrl(filePath);
      const ImgUrl = pub?.publicUrl;

      const { error: insErr } = await supabase.from('certificates').insert([{ Img: ImgUrl, Link: (certificateLink || null) }]);
      if (insErr) {
        Swal.fire("Error", (insErr.message || "Failed to add certificate") + "\nHint: Make sure the RLS INSERT policy for the 'certificates' table allows public access.", "error");
        throw insErr;
      }

      Swal.fire("Success", "Certificate added", "success");
      setFormView(null);
      setCertificateImg(null);
      setCertificateLink("");
      if (certificatePreview) { URL.revokeObjectURL(certificatePreview); setCertificatePreview(""); }
      const input = document.getElementById("certificate-input");
      if (input) input.value = "";
      await loadCertificates();
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "Failed to add certificate", "error");
    } finally {
      setIsSavingCertificate(false);
    }
  };

  // Loaders

  // Auto-fetch PR GitHub king -> upsert project Category GitHub.
  const syncGithubProjects = async () => {
    const ghUser = (siteSettings.github_username || githubUsername || "ghozali25").trim();
    try {
      Swal.fire({ title: "Syncing GitHub PRs...", allowOutsideClick: false, didOpen: () => Swal.showLoading() });
      const items = [];
      for (let page = 1; page <= 3; page += 1) {
        const res = await fetch(`https://api.github.com/search/issues?q=author:${ghUser}+type:pr&per_page=100&page=${page}`);
        if (!res.ok) throw new Error(`GitHub API ${res.status}`);
        const data = await res.json();
        items.push(...(data.items || []));
        if ((data.items || []).length < 100) break;
      }
      const map = new Map();
      items.forEach((it) => {
        const full = it.repository_url.split("/repos/")[1];
        if (!full || full.startsWith(`${ghUser}/`)) return;
        const r = map.get(full) || { full, total: 0, merged: 0 };
        r.total += 1;
        if (it.pull_request?.merged_at) r.merged += 1;
        map.set(full, r);
      });
      const { data: existing } = await supabase.from("projects").select("id,Github").eq("Category", "GitHub");
      const byUrl = new Map((existing || []).map((x) => [(x.Github || "").toLowerCase(), x.id]));
      let inserted = 0; let updated = 0;
      for (const r of map.values()) {
        const url = `https://github.com/${r.full}`;
        const metrics = [`${r.merged} merged PRs`];
        const features = [`${r.total} pull requests`, `${r.merged} merged`];
        const id = byUrl.get(url.toLowerCase());
        if (id) {
          await supabase.from("projects").update({ Metrics: metrics, Features: features }).eq("id", id);
          updated += 1;
        } else {
          await supabase.from("projects").insert([{
            Title: r.full.split("/")[1],
            Description: `Open-source contributions to ${r.full} — ${r.merged} of ${r.total} pull requests merged.`,
            Img: `https://opengraph.githubassets.com/1/${r.full}`,
            Link: `https://github.com/${r.full}/pulls?q=is%3Apr+author%3A${ghUser}`,
            Github: url, Category: "GitHub", Role: "Contributor", Year: "2026",
            Metrics: metrics, Features: features, TechStack: [], Gallery: [],
          }]);
          inserted += 1;
        }
      }
      await loadProjects();
      Swal.fire("GitHub synced", `${inserted} new, ${updated} updated.`, "success");
    } catch (e) {
      Swal.fire("Sync failed", e.message || "GitHub API error", "error");
    }
  };

  const loadProjects = async () => {
    const { data, error } = await supabase.from('projects').select('*').order('created_at', { ascending: false }).order('id', { ascending: false });
    if (error) { console.error(error); return; }
    setProjects(data || []);
  };

  const loadCertificates = async () => {
    const { data, error } = await supabase.from('certificates').select('*').order('created_at', { ascending: false }).order('id', { ascending: false });
    if (error) { console.error(error); return; }
    setCertificates(data || []);
  };

  const loadClients = async () => {
    const { data, error } = await supabase.from('clients').select('*').order('created_at', { ascending: true });
    if (error) { console.error(error); return; }
    setClients(data || []);
  };

  const loadTechStacks = async () => {
    const { items, missing } = await fetchTechStacks();
    setTechStacks(items);
    setTechStackMissing(missing);
  };

  const loadResume = async (key) => {
    const res = await fetchResume(RESUME_CONFIG[key].table);
    setResumeData((prev) => ({ ...prev, [key]: res }));
  };

  const loadContacts = async () => {
    const { data, error } = await supabase.from('contacts').select('*').order('created_at', { ascending: false });
    if (error) { console.error(error); return; }
    setContacts(data || []);
    setContactsPage(1);
    setSelectedContactIds([]);
  };

  const loadAboutPhoto = async () => {
    try {
      // Check if file exists by listing folder
      const { data: list, error: listErr } = await supabase.storage.from('profile-images').list('about', { limit: 100 });
      if (listErr) { console.warn(listErr.message); }
      const hasProfile = (list || []).some((f) => f.name === 'profile.png');
      if (hasProfile) {
        const { data } = supabase.storage.from('profile-images').getPublicUrl('about/profile.png');
        setAboutPhotoUrl(data?.publicUrl ? `${data.publicUrl}?v=${Date.now()}` : "");
      } else {
        setAboutPhotoUrl("");
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadPageViews = async () => {
    try {
      const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('page_views')
        .select('path, referrer, device, country, browser, os, session_id, created_at')
        .gte('created_at', since)
        .order('created_at', { ascending: true })
        .limit(10000);
      if (error) { setPageViews("missing"); return; }
      // Total all-time count (head request, no rows transferred)
      const { count } = await supabase.from('page_views').select('id', { count: 'exact', head: true });
      setPageViews({ rows: data || [], total: count ?? (data || []).length });
    } catch (_) {
      setPageViews("missing");
    }
  };

  const loadSiteSettings = async () => {
    const { settings, missing } = await fetchSiteSettings();
    setSiteSettings(settings);
    setSettingsMissing(missing);
    setBrandName(settings.brand_name || "Ali");
    setGithubUsername(settings.github_username || "ghozali25");
    setBrandFavicon(settings.brand_favicon || "");
    applyFavicon(settings.brand_favicon);
  };

  const saveBrandName = async () => {
    const name = brandName.trim() || "Ali";
    setSavingBrand(true);
    const error = await saveSiteSetting("brand_name", name);
    setSavingBrand(false);
    if (error) { Swal.fire("Error", "Failed to save brand name.", "error"); return; }
    setBrandName(name);
    setSiteSettings((prev) => ({ ...prev, brand_name: name }));
    Swal.fire("Saved", "Header name updated on front end and admin.", "success");
  };

  // Favicon di-resize ke 512x512 PNG transparan berbentuk CIRCLE
  // (sudut transparan) supaya browser menyesuaikan ukurannya sendiri
  // di semua viewport (tab, mobile, PWA) dan terbaca di mode
  // terang maupun gelap.
  const uploadBrandFavicon = async (file) => {
    if (!file) return;
    setSavingBrand(true);
    try {
      const bmp = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = 512; canvas.height = 512;
      const ctx = canvas.getContext("2d");
      ctx.beginPath();
      ctx.arc(256, 256, 256, 0, Math.PI * 2);
      ctx.clip();
      const scale = Math.max(512 / bmp.width, 512 / bmp.height);
      const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
      ctx.drawImage(bmp, Math.round((512 - w) / 2), Math.round((512 - h) / 2), w, h);
      const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
      const filePath = `brand/favicon_${Date.now()}.png`;
      const { error: upErr } = await supabase.storage.from("profile-images").upload(filePath, blob, { upsert: true, cacheControl: "0", contentType: "image/png" });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("profile-images").getPublicUrl(filePath);
      const error = await saveSiteSetting("brand_favicon", pub.publicUrl);
      if (error) throw error;
      setBrandFavicon(pub.publicUrl);
      setSiteSettings((prev) => ({ ...prev, brand_favicon: pub.publicUrl }));
      applyFavicon(pub.publicUrl);
      Swal.fire("Saved", "Favicon updated as a circle for light and dark mode; it scales automatically for every viewport.", "success");
    } catch (e) {
      Swal.fire("Error", e.message || "Failed to upload favicon.", "error");
    } finally { setSavingBrand(false); }
  };

  const removeBrandFavicon = async () => {
    setSavingBrand(true);
    const error = await saveSiteSetting("brand_favicon", "");
    setSavingBrand(false);
    if (error) { Swal.fire("Error", "Failed to remove favicon.", "error"); return; }
    setBrandFavicon("");
    setSiteSettings((prev) => ({ ...prev, brand_favicon: "" }));
    applyFavicon("");
  };

  const toggleSiteSetting = async (key) => {
    const next = !siteSettings[key];
    setSiteSettings((prev) => ({ ...prev, [key]: next }));
    setSavingSetting(key);
    const error = await saveSiteSetting(key, next);
    setSavingSetting(null);
    if (error) {
      setSiteSettings((prev) => ({ ...prev, [key]: !next }));
      Swal.fire("Error", "Failed to save setting. Make sure docs/site-settings.sql has been run in the Supabase SQL Editor.", "error");
    } else {
      setSettingsMissing(false);
    }
  };

  const loadHeroAnim = async () => { setHeroAnim(await fetchHeroAnimation()); };

  const loadSiteContent = async () => { const { content } = await fetchSiteContent(); setSiteContent(content); };

  const saveContent = async (key, value) => {
    setSavingContent(key);
    const error = await saveSiteContent(key, value);
    setSavingContent(null);
    if (error) { Swal.fire("Error", "Failed to save. Make sure docs/site-settings.sql has been run in the Supabase SQL Editor.", "error"); return; }
    setSiteContent((prev) => ({ ...(prev || {}), [key]: value }));
    Swal.fire({ icon: "success", title: "Saved", timer: 1400, showConfirmButton: false });
  };

  const persistHero = async (value, successTitle) => {
    const prev = heroAnim;
    setHeroAnim(value); setSavingHero(true);
    const error = await saveHeroAnimation(value);
    setSavingHero(false);
    if (error) { setHeroAnim(prev); Swal.fire("Error", "Failed to save hero animation. Make sure docs/site-settings.sql has been run in the Supabase SQL Editor.", "error"); return false; }
    if (successTitle) Swal.fire({ icon: "success", title: successTitle, timer: 1400, showConfirmButton: false });
    return true;
  };

  const chooseHeroItem = (item) =>
    persistHero({ ...heroAnim, preset: item.id, type: item.type, url: item.url, name: item.name }, "Hero animation updated");

  const addHeroItem = async (item) => {
    if ((heroAnim.items || []).some((i) => i.url === item.url)) {
      Swal.fire("Already in list", "That link/file is already in the hero list.", "info"); return false;
    }
    return persistHero({ ...heroAnim, items: [...(heroAnim.items || []), item] }, "Added to hero list");
  };

  const addHeroLink = async () => {
    const url = heroLink.trim();
    if (!/^https?:\/\//i.test(url)) { Swal.fire("Error", "Paste a valid http(s) link to an SVG, GIF, image or Lottie file.", "error"); return; }
    const ok = await addHeroItem({ id: `custom-${Date.now()}`, name: heroLinkName.trim() || heroNameFromUrl(url), type: detectHeroType(url), url });
    if (ok) { setHeroLink(""); setHeroLinkName(""); }
  };

  const deleteHeroItem = async (item) => {
    const res = await Swal.fire({ title: "Delete from list?", text: item.name, icon: "warning", showCancelButton: true, confirmButtonText: "Delete", confirmButtonColor: "#dc2626" });
    if (!res.isConfirmed) return;
    const isPreset = HERO_PRESETS.some((preset) => preset.id === item.id);
    // Preset bawaan dihapus = disembunyikan persisten (hiddenPresets),
    // item buatan king dihapus dari daftar + file Storage-nya.
    const hiddenPresets = isPreset
      ? [...new Set([...(heroAnim.hiddenPresets || []), item.id])]
      : (heroAnim.hiddenPresets || []);
    const items = isPreset ? (heroAnim.items || []) : (heroAnim.items || []).filter((i) => i.id !== item.id);
    const wasActive = heroAnim.preset === item.id;
    const fallback = visibleHeroPresets({ hiddenPresets })[0] || items[0] || HERO_PRESETS[0];
    const value = wasActive
      ? { ...heroAnim, items, hiddenPresets, preset: fallback.id, type: fallback.type, url: fallback.url, name: fallback.name }
      : { ...heroAnim, items, hiddenPresets };
    if (await persistHero(value, "Removed from hero list")) {
      if (!isPreset) {
        const path = getStoragePathFromUrl(item.url);
        if (path) supabase.storage.from("profile-images").remove([path]);
      }
    }
  };

  const uploadHeroAnim = async (file) => {
    if (!file) return;
    const ext = (file.name.split(".").pop() || "").toLowerCase();
    if (!["svg", "gif", "png", "jpg", "jpeg", "webp", "lottie", "json"].includes(ext)) {
      Swal.fire("Error", "Use an SVG, Lottie (.lottie/.json), GIF, PNG, JPG or WebP file.", "error"); return;
    }
    setSavingHero(true);
    try {
      const filePath = `hero/hero-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("profile-images").upload(filePath, file, { upsert: true, cacheControl: "0", contentType: file.type || undefined });
      if (upErr) throw upErr;
      const { data: pub } = supabase.storage.from("profile-images").getPublicUrl(filePath);
      setSavingHero(false);
      await addHeroItem({ id: `custom-${Date.now()}`, name: heroLinkName.trim() || file.name.replace(/\.[a-z0-9]+$/i, ""), type: detectHeroType(file.name), url: pub.publicUrl });
      setHeroLinkName("");
    } catch (e) {
      Swal.fire("Error", e.message || "Failed to upload hero animation.", "error");
    } finally { setSavingHero(false); }
  };

  const loadData = async () => {
    await Promise.all([loadProjects(), loadCertificates(), loadClients(), loadContacts(), loadAboutPhoto(), loadAboutSummary(), loadCvLink(), loadPageViews(), loadTechStacks(), loadResume("education"), loadResume("experience"), loadSiteSettings(), loadHeroAnim(), loadSiteContent()]);
  };

  // Helpers
  const getStoragePathFromUrl = (publicUrl) => {
    if (!publicUrl) return null;
    const marker = '/storage/v1/object/public/profile-images/';
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return null;
    return publicUrl.substring(idx + marker.length);
  };

  // Edit Project
  const startEditProject = (p) => {
    setEditingProjectId(p.id);
    setProjectForm({
      Title: p.Title || "",
      Description: p.Description || "",
      Link: p.Link || "",
      Github: p.Github || "",
      Embed: (p.Embed || "").replace(/^off:/i, ""),
      EmbedEnabled: !/^off:/i.test(p.Embed || ""),
      TechStack: (p.TechStack || []).join(","),
      Features: (p.Features || []).join(","),
      Img: null,
      Category: p.Category || "",
      Featured: !!p.Featured,
      Role: p.Role || "",
      Year: p.Year || "",
      Client: p.Client || "",
      Problem: p.Problem || "",
      Solution: p.Solution || "",
      Result: p.Result || "",
      Metrics: (Array.isArray(p.Metrics) ? p.Metrics : []).join(", "),
    });
    // Show the project's current image; clear any stale chosen file.
    setProjectImgPreview((prev) => {
      if (prev && prev.startsWith("blob:")) URL.revokeObjectURL(prev);
      return p.Img || "";
    });
    setProjectImgInputKey((k) => k + 1);
    setGalleryExisting(Array.isArray(p.Gallery) ? p.Gallery.filter(Boolean) : []);
    setGalleryNew((prev) => { prev.forEach((g) => g.preview && URL.revokeObjectURL(g.preview)); return []; });
    setGalleryInputKey((k) => k + 1);
    scrollContentTop();
  };

  const saveEditProject = async (e) => {
    e.preventDefault();
    if (!editingProjectId) return;
    setIsSavingProject(true);
    try {
      let ImgUrl;
      if (projectForm.Img) {
        const imgFile = await toWebp(projectForm.Img);
        const filePath = `projects/${Date.now()}_${imgFile.name}`;
        const { error: upErr } = await supabase.storage.from('profile-images').upload(filePath, imgFile, { upsert: true, cacheControl: '0' });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('profile-images').getPublicUrl(filePath);
        ImgUrl = pub?.publicUrl;
      }
      const TechStack = projectForm.TechStack ? projectForm.TechStack.split(",").map(s=>s.trim()).filter(Boolean) : [];
      const Features = projectForm.Features ? projectForm.Features.split(",").map(s=>s.trim()).filter(Boolean) : [];
      const payload = {
        Title: projectForm.Title,
        Description: projectForm.Description,
        Link: projectForm.Link,
        Github: projectForm.Github || "",
        TechStack,
        Features,
      };
      Object.assign(payload, caseStudyPayload());
      if (ImgUrl) payload.Img = ImgUrl;
      payload.Gallery = await uploadGallery();
      const updErr = await saveProjectRow(payload, true);
      if (updErr) {
        Swal.fire("Error", (updErr.message || "Failed to update project") + "\nHint: Make sure the RLS UPDATE policy for the 'projects' table allows public access.", "error");
        throw updErr;
      }
      Swal.fire("Updated", "Project updated", "success");
      setFormView(null);
      resetProjectForm();
      await loadProjects();
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "Failed to update project", "error");
    } finally {
      setIsSavingProject(false);
    }
  };

  const deleteProject = async (p) => {
    const res = await Swal.fire({ title: "Delete?", text: p.Title, icon: "warning", showCancelButton: true });
    if (!res.isConfirmed) return;
    // Try remove image from storage (best-effort)
    try {
      const path = getStoragePathFromUrl(p.Img);
      if (path) {
        await supabase.storage.from('profile-images').remove([path]);
      }
    } catch (e) { console.warn('Storage remove failed:', e?.message || e); }

    const { error } = await supabase.from('projects').delete().eq('id', Number(p.id));
    if (error) { console.error(error); Swal.fire("Error", error.message || "Failed to delete project", "error"); return; }
    await loadProjects();
    Swal.fire("Deleted", "Project removed", "success");
  };

  // Delete certificate
  const deleteCertificate = async (c) => {
    const res = await Swal.fire({ title: "Delete certificate?", icon: "warning", showCancelButton: true });
    if (!res.isConfirmed) return;
    // Try remove image from storage (best-effort)
    try {
      const path = getStoragePathFromUrl(c.Img);
      if (path) {
        await supabase.storage.from('profile-images').remove([path]);
      }
    } catch (e) { console.warn('Storage remove failed:', e?.message || e); }

    const { error } = await supabase.from('certificates').delete().eq('id', Number(c.id));
    if (error) { console.error(error); Swal.fire("Error", error.message || "Failed to delete certificate", "error"); return; }
    await loadCertificates();
    Swal.fire("Deleted", "Certificate removed", "success");
  };

  // Create client
  const startEditClient = (c) => {
    setEditingClientId(c.id);
    setClientName(c.Name || "");
    setClientImg(null);
    if (clientPreview && clientPreview.startsWith("blob:")) URL.revokeObjectURL(clientPreview);
    setClientPreview(c.Img || "");
    const input = document.getElementById('client-input'); if (input) input.value = "";
    scrollContentTop();
  };

  const resetClientForm = () => {
    setEditingClientId(null); setClientImg(null); setClientName("");
    if (clientPreview && clientPreview.startsWith("blob:")) URL.revokeObjectURL(clientPreview);
    setClientPreview("");
    const input = document.getElementById('client-input'); if (input) input.value = "";
  };

  const onCreateClient = async (e) => {
    e.preventDefault();
    if (!editingClientId && !clientImg) { Swal.fire("Required", "Client image is required", "warning"); return; }
    setIsSavingClient(true);
    try {
      let ImgUrl;
      if (clientImg) {
        const cleanClient = await removeImageBackground(clientImg);
        const filePath = `clients/${Date.now()}_${cleanClient.name}`;
        const { error: upErr } = await supabase.storage.from('profile-images').upload(filePath, cleanClient, { upsert: true, cacheControl: '0' });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('profile-images').getPublicUrl(filePath);
        ImgUrl = pub?.publicUrl;
      }
      if (editingClientId) {
        const payload = { Name: (clientName || null) };
        Object.assign(payload, caseStudyPayload());
      if (ImgUrl) payload.Img = ImgUrl;
        const { error: updErr } = await supabase.from('clients').update(payload).eq('id', Number(editingClientId));
        if (updErr) { Swal.fire("Error", updErr.message || "Failed to update client", "error"); throw updErr; }
        Swal.fire("Updated", "Client updated", "success");
      } else {
        const { error: insErr } = await supabase.from('clients').insert([{ Img: ImgUrl, Name: (clientName || null) }]);
        if (insErr) { Swal.fire("Error", insErr.message || "Failed to add client", "error"); throw insErr; }
        Swal.fire("Success", "Client added", "success");
      }
      resetClientForm();
      setFormView(null);
      await loadClients();
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "Failed to add client", "error");
    } finally {
      setIsSavingClient(false);
    }
  };

  const deleteClient = async (c) => {
    const res = await Swal.fire({ title: "Delete client?", icon: "warning", showCancelButton: true });
    if (!res.isConfirmed) return;
    try {
      const path = getStoragePathFromUrl(c.Img);
      if (path) await supabase.storage.from('profile-images').remove([path]);
    } catch (e) { console.warn('Storage remove failed:', e?.message || e); }
    const { error } = await supabase.from('clients').delete().eq('id', Number(c.id));
    if (error) { console.error(error); Swal.fire("Error", error.message || "Failed to delete client", "error"); return; }
    await loadClients();
    Swal.fire("Deleted", "Client removed", "success");
  };


  // Tech Stack CRUD
  const resetTechForm = () => {
    setEditingTechId(null); setTechName(""); setTechIcon(null); setTechSort("");
    if (techPreview && techPreview.startsWith("blob:")) URL.revokeObjectURL(techPreview);
    setTechPreview("");
    const input = document.getElementById('tech-input'); if (input) input.value = "";
  };
  const startEditTech = (t) => {
    setEditingTechId(t.id); setTechName(t.name || ""); setTechIcon(null);
    setTechSort(t.sort_order ?? "");
    if (techPreview && techPreview.startsWith("blob:")) URL.revokeObjectURL(techPreview);
    setTechPreview(techIconSrc(t.icon));
    const input = document.getElementById('tech-input'); if (input) input.value = "";
    scrollContentTop();
  };
  const onSaveTech = async (e) => {
    e.preventDefault();
    if (!techName.trim()) { Swal.fire("Required", "Tech stack name is required", "warning"); return; }
    if (!editingTechId && !techIcon) { Swal.fire("Required", "Tech stack icon upload is required", "warning"); return; }
    setIsSavingTech(true);
    try {
      let iconUrl;
      if (techIcon) {
        const cleanIcon = await removeImageBackground(techIcon);
        const filePath = `tech-stack/${Date.now()}_${cleanIcon.name}`;
        const { error: upErr } = await supabase.storage.from('profile-images').upload(filePath, cleanIcon, { upsert: true, cacheControl: '0' });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('profile-images').getPublicUrl(filePath);
        iconUrl = pub?.publicUrl;
      }
      const payload = { name: techName.trim(), sort_order: techSort === "" ? 0 : Number(techSort) };
      if (iconUrl) payload.icon = iconUrl;
      const q = editingTechId
        ? supabase.from('tech_stack').update(payload).eq('id', Number(editingTechId))
        : supabase.from('tech_stack').insert([payload]);
      const { error } = await q;
      if (error) throw error;
      Swal.fire(editingTechId ? "Updated" : "Success", editingTechId ? "Tech stack updated" : "Tech stack added", "success");
      resetTechForm(); setFormView(null);
      await loadTechStacks();
    } catch (err) {
      console.error(err);
      Swal.fire("Error", (err.message || "Failed to save tech stack") + "\nHint: run docs/tech-stack.sql in the Supabase SQL Editor if the tech_stack table does not exist yet.", "error");
    } finally { setIsSavingTech(false); }
  };
  const deleteTech = async (t) => {
    const res = await Swal.fire({ title: "Delete tech stack?", text: t.name, icon: "warning", showCancelButton: true });
    if (!res.isConfirmed) return;
    try {
      const path = getStoragePathFromUrl(t.icon);
      if (path) await supabase.storage.from('profile-images').remove([path]);
    } catch (e) { console.warn('Storage remove failed:', e?.message || e); }
    const { error } = await supabase.from('tech_stack').delete().eq('id', Number(t.id));
    if (error) { Swal.fire("Error", error.message || "Failed to delete tech stack", "error"); return; }
    await loadTechStacks();
    Swal.fire("Deleted", "Tech stack removed", "success");
  };

  // Education & Experience CRUD (generik, key = "education" | "experience")
  const resetResumeForm = () => {
    setEditingResumeId(null);
    setResumeForm({ title: "", organization: "", period: "", gpa: "", description: "", sort_order: "" });
    setResumeLogo(null); setResumeLogoRemoved(false);
    if (resumeLogoPreview && resumeLogoPreview.startsWith("blob:")) URL.revokeObjectURL(resumeLogoPreview);
    setResumeLogoPreview("");
    const input = document.getElementById('resume-logo-input'); if (input) input.value = "";
  };
  const startEditResume = (item) => {
    setEditingResumeId(item.id);
    setResumeForm({
      title: item.title || "", organization: item.organization || "",
      period: item.period || "", gpa: item.gpa || "", description: item.description || "",
      sort_order: item.sort_order ?? "",
    });
    setResumeLogo(null); setResumeLogoRemoved(false);
    if (resumeLogoPreview && resumeLogoPreview.startsWith("blob:")) URL.revokeObjectURL(resumeLogoPreview);
    setResumeLogoPreview(item.logo || "");
    const input = document.getElementById('resume-logo-input'); if (input) input.value = "";
    scrollContentTop();
  };
  const onSaveResume = async (e, key) => {
    e.preventDefault();
    const cfg = RESUME_CONFIG[key];
    if (!resumeForm.title.trim()) { Swal.fire("Required", `${cfg.titleLabel} is required`, "warning"); return; }
    setIsSavingResume(true);
    try {
      let logoUrl;
      if (resumeLogo) {
        const cleanLogo = resumeLogo; // Education/Experience: tanpa auto background remove (keputusan king 2026-12-18), logo disimpan asli
        const filePath = `${key}/${Date.now()}_${cleanLogo.name}`;
        const { error: upErr } = await supabase.storage.from('profile-images').upload(filePath, cleanLogo, { upsert: true, cacheControl: '0' });
        if (upErr) throw upErr;
        const { data: pub } = supabase.storage.from('profile-images').getPublicUrl(filePath);
        logoUrl = pub?.publicUrl;
      }
      const payload = {
        title: resumeForm.title.trim(),
        organization: resumeForm.organization.trim(),
        period: resumeForm.period.trim(),
        description: resumeForm.description.trim(),
        sort_order: resumeForm.sort_order === "" ? 0 : Number(resumeForm.sort_order),
      };
      if (key === "education") {
        const orig = editingResumeId ? resumeData[key].items.find((i) => i.id === editingResumeId) : null;
        if (resumeForm.gpa.trim() || orig?.gpa) payload.gpa = resumeForm.gpa.trim();
      }
      if (logoUrl) payload.logo = logoUrl;
      else if (resumeLogoRemoved) payload.logo = "";
      const { error } = editingResumeId
        ? await supabase.from(cfg.table).update(payload).eq('id', Number(editingResumeId))
        : await supabase.from(cfg.table).insert([payload]);
      if (error) throw error;
      Swal.fire(editingResumeId ? "Updated" : "Success", `${cfg.label} ${editingResumeId ? "updated" : "added"}`, "success");
      resetResumeForm(); setFormView(null);
      await loadResume(key);
    } catch (err) {
      console.error(err);
      Swal.fire("Error", (err.message || `Failed to save ${cfg.label}`) + "\nHint: run docs/education-experience.sql in the Supabase SQL Editor if the table or logo/gpa columns do not exist yet.", "error");
    } finally { setIsSavingResume(false); }
  };
  const deleteResume = async (key, item) => {
    const cfg = RESUME_CONFIG[key];
    const res = await Swal.fire({ title: `Delete ${cfg.label.toLowerCase()}?`, text: item.title, icon: "warning", showCancelButton: true });
    if (!res.isConfirmed) return;
    try {
      const path = getStoragePathFromUrl(item.logo);
      if (path) await supabase.storage.from('profile-images').remove([path]);
    } catch (e) { console.warn('Storage remove failed:', e?.message || e); }
    const { error } = await supabase.from(cfg.table).delete().eq('id', Number(item.id));
    if (error) { Swal.fire("Error", error.message || `Failed to delete ${cfg.label}`, "error"); return; }
    await loadResume(key);
    Swal.fire("Deleted", `${cfg.label} removed`, "success");
  };

  // Contacts helpers
  const filteredContacts = contacts.filter((c) => matches(search.contacts, c.name, c.email, c.message));
  const totalContactsPages = pageCount(filteredContacts);
  const safeContactsPage = Math.min(contactsPage, totalContactsPages);
  const currentContacts = paginate(filteredContacts, safeContactsPage);
  const unreadContactsCount = contacts.filter((c) => !c.is_read).length;

  const toggleSelectContact = (id) => {
    setSelectedContactIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllCurrentContacts = () => {
    const currentIds = currentContacts.map((c) => c.id);
    const allSelected = currentIds.every((id) => selectedContactIds.includes(id));
    if (allSelected) {
      setSelectedContactIds((prev) => prev.filter((id) => !currentIds.includes(id)));
    } else {
      setSelectedContactIds((prev) => Array.from(new Set([...prev, ...currentIds])));
    }
  };

  const handleBulkDeleteContacts = async () => {
    if (!selectedContactIds.length) return;
    const res = await Swal.fire({
      title: 'Delete selected messages?',
      text: `${selectedContactIds.length} messages will be deleted.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Yes, delete',
    });
    if (!res.isConfirmed) return;
    try {
      const { error } = await supabase
        .from('contacts')
        .delete()
        .in('id', selectedContactIds);
      if (error) throw error;
      await loadContacts();
      Swal.fire('Deleted', 'Selected messages removed', 'success');
    } catch (e) {
      console.error(e);
      Swal.fire('Error', e.message || 'Failed to delete messages', 'error');
    }
  };

  const filteredProjects = projects.filter((p) => matches(search.projects, p.Title, p.Description, (p.TechStack || []).join(" ")));
  const filteredClients = clients.filter((c) => matches(search.clients, c.Name));
  const filteredCertificates = certificates.filter((c) => matches(search.certificates, c.Link));
  const filteredTechStacks = techStacks.filter((t) => matches(search.techstack, t.name));
  const filteredResume = (key) => resumeData[key].items.filter((it) => matches(search[key], it.title, it.organization, it.period, it.gpa));
  const sectionLabel = { dashboard: "Dashboard", contacts: "Contact Messages", projects: "Projects", about: "About", clients: "Clients", certificates: "Certificates", techstack: "Tech Stack", education: "Education", experience: "Experience", hero: "Hero Animation", content: "Site Content", settings: "Settings" }[activeSection] || activeSection;
  const formLabel = formView === "project" ? (editingProjectId ? "Edit Project" : "Create Project")
    : formView === "client" ? (editingClientId ? "Edit Client" : "Create Client")
    : formView === "certificate" ? (editingCertificateId ? "Edit Certificate" : "Create Certificate")
    : formView === "techstack" ? (editingTechId ? "Edit Tech Stack" : "Create Tech Stack")
    : formView === "education" ? (editingResumeId ? "Edit Education" : "Create Education")
    : formView === "experience" ? (editingResumeId ? "Edit Experience" : "Create Experience") : null;

  return (
    <div className={isAuthed ? `admin-shell ${dark ? "admin-dark dark" : ""} ` + "h-screen overflow-hidden bg-slate-100 text-slate-800" : `min-h-screen flex ${dark ? "bg-slate-950 text-slate-100" : "bg-slate-100 text-slate-900"}`}>
      {!isAuthed ? (
        <div className="flex w-full flex-col lg:flex-row">
          {/* Brand panel */}
          <aside className="relative flex flex-col justify-between overflow-hidden bg-[#0b2530] px-6 py-8 text-white sm:px-10 lg:w-[44%] lg:px-14 lg:py-12">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.13]" style={{ backgroundImage: "radial-gradient(circle, #5eead4 1px, transparent 1px)", backgroundSize: "26px 26px" }} />
            <div className="relative flex items-center gap-3">
              {brandFavicon ? <img src={brandFavicon} alt="" className="brand-favicon h-10 w-10 rounded-full object-cover" /> : <span className="brand-favicon flex h-10 w-10 items-center justify-center rounded-full bg-teal-500 text-sm font-bold tracking-wide text-white">AG</span>}
              <span className="leading-tight">
                <span className="block font-semibold">{brandName || "Ali"}</span>
                <span className="block text-xs text-teal-100/70">Portfolio admin</span>
              </span>
            </div>
            <div className="relative mt-10 max-w-md lg:mt-0">
              <h1 className="text-2xl font-semibold leading-snug sm:text-3xl">Manage your portfolio in one place.</h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-300">
                Projects, certificates, experience, and site content for Ahmad Ghozali — updated directly, no rebuild of the content needed.
              </p>
              <ul className="mt-6 hidden space-y-2.5 text-sm text-slate-200 lg:block">
                {["Projects with galleries", "Visitor analytics and messages", "Show or hide any section"].map((item) => (
                  <li key={item} className="flex items-center gap-2.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />{item}
                  </li>
                ))}
              </ul>
            </div>
            <a href="/" className="relative mt-10 hidden text-sm text-teal-200 underline-offset-4 hover:underline lg:inline-block">hiddenlab.me</a>
          </aside>

          {/* Sign-in form */}
          <main className="flex flex-1 flex-col px-6 py-6 sm:px-10 lg:px-14 lg:py-10">
            <div className="flex items-center justify-between">
              <a href="/" className={`text-sm font-medium underline-offset-4 hover:underline ${dark ? "text-slate-300" : "text-slate-600"}`}>Back to site</a>
              <button type="button" onClick={toggleDark} aria-label="Toggle dark mode" className={`rounded-lg border p-2 transition ${dark ? "border-slate-700 text-slate-300 hover:bg-slate-800" : "border-slate-300 text-slate-500 hover:bg-white"}`}>{dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}</button>
            </div>
            <div className="flex flex-1 items-center justify-center py-10">
              <div className="w-full max-w-sm">
                <h2 className="text-2xl font-semibold">Sign in</h2>
                <p className={`mt-1.5 text-sm ${dark ? "text-slate-400" : "text-slate-500"}`}>Use your admin account to continue.</p>
                <form onSubmit={handleLogin} className="mt-8 space-y-5">
                  <div>
                    <label htmlFor="admin-username" className="mb-1.5 block text-sm font-medium">Username</label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="admin-username"
                        autoComplete="username"
                        className={`w-full rounded-lg border py-2.5 pl-9 pr-3 text-base outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/25 sm:text-sm ${dark ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500" : "border-slate-300 bg-white placeholder:text-slate-400"}`}
                        placeholder="Your username"
                        value={loginForm.user}
                        onChange={(e)=>setLoginForm({...loginForm, user:e.target.value})}
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="admin-password" className="mb-1.5 block text-sm font-medium">Password</label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="admin-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        className={`w-full rounded-lg border py-2.5 pl-9 pr-10 text-base outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/25 sm:text-sm ${dark ? "border-slate-700 bg-slate-900 text-slate-100 placeholder:text-slate-500" : "border-slate-300 bg-white placeholder:text-slate-400"}`}
                        placeholder="Your password"
                        value={loginForm.pass}
                        onChange={(e)=>setLoginForm({...loginForm, pass:e.target.value})}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 transition hover:text-slate-600"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>
                  <button type="submit" className="w-full rounded-lg bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 active:bg-blue-800">
                    Sign in
                  </button>
                </form>
                <p className={`mt-6 border-t pt-5 text-xs leading-relaxed ${dark ? "border-slate-800 text-slate-500" : "border-slate-200 text-slate-500"}`}>
                  Access is restricted to the site owner. Sessions are stored on this device only.
                </p>
              </div>
            </div>
          </main>
        </div>
      ) : (
      <div className="flex h-screen overflow-hidden">
        {sidebarOpen && <div className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden" onClick={() => setSidebarOpen(false)} />}
        <aside className={`fixed inset-y-0 left-0 z-40 w-64 h-screen shrink-0 bg-white border-r border-slate-200 flex flex-col transition-all duration-300 ${sidebarMini ? "lg:w-20" : "lg:w-64"} ${sidebarHidden ? "lg:-translate-x-full" : "lg:translate-x-0"} ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className={`flex items-center justify-between h-16 border-b border-slate-100 ${sidebarMini ? "px-6 lg:px-0 lg:justify-center" : "px-6"}`}>
            <span className="flex items-center gap-2 text-lg font-bold text-slate-800">{brandFavicon && <img src={brandFavicon} alt="" className="brand-favicon h-7 w-7 rounded-full object-cover" />}<span className={sidebarMini ? "lg:hidden" : ""}>{brandName || "Ali"}</span>{sidebarMini && <span className="hidden lg:inline">{(brandName || "Ali").slice(0, 2).toUpperCase()}</span>}</span>
            <button type="button" onClick={() => setSidebarOpen(false)} className="lg:hidden p-2 rounded-lg hover:bg-slate-100" aria-label="Close menu"><X className="w-5 h-5" /></button>
          </div>
          <nav className={`flex-1 overflow-y-auto py-5 space-y-1 ${sidebarMini ? "px-4 lg:px-3" : "px-4"}`}>
            <p className={`px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 ${sidebarMini ? "lg:hidden" : ""}`}>Menu</p>
            {[
              { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
              { id: "contacts", label: "Contact Messages", icon: Mail, badge: unreadContactsCount },
              { id: "projects", label: "Projects", icon: Briefcase, badge: projects.length },
              { id: "about", label: "About", icon: User },
              { id: "clients", label: "Clients", icon: Users, badge: clients.length },
              { id: "certificates", label: "Certificates", icon: Award, badge: certificates.length },
              { id: "techstack", label: "Tech Stack", icon: Boxes, badge: techStacks.length },
              { id: "experience", label: "Experience", icon: Briefcase, badge: resumeData.experience.items.length },
              { id: "education", label: "Education", icon: GraduationCap, badge: resumeData.education.items.length },
              { id: "hero", label: "Hero Animation", icon: Sparkles },
              { id: "content", label: "Site Content", icon: LayoutGrid },
              { id: "settings", label: "Settings", icon: Settings },
            ].map((item) => (
              <button key={item.id} type="button" onClick={() => goSection(item.id)} title={sidebarMini ? item.label : undefined}
                className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${sidebarMini ? "lg:justify-center lg:px-0" : ""} ${activeSection === item.id ? "bg-blue-50 text-blue-600" : "text-slate-600 hover:bg-slate-50 hover:text-slate-800"}`}>
                <item.icon className="w-5 h-5 shrink-0" />
                <span className={`flex-1 text-left ${sidebarMini ? "lg:hidden" : ""}`}>{item.label}</span>
                {item.badge > 0 && <span className={`min-w-[22px] px-1.5 py-0.5 rounded-full bg-blue-100 text-blue-600 text-[11px] font-semibold text-center ${sidebarMini ? "lg:absolute lg:top-1 lg:right-1 lg:min-w-[18px] lg:h-[18px] lg:px-1 lg:flex lg:items-center lg:justify-center lg:text-[10px]" : ""}`}>{item.badge}</span>}
              </button>
            ))}
          </nav>
          <div className={`border-t border-slate-100 ${sidebarMini ? "p-4 lg:p-3" : "p-4"}`}>
            <button onClick={handleLogout} title={sidebarMini ? "Logout" : undefined} className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-red-50 hover:text-red-600 transition ${sidebarMini ? "lg:justify-center lg:px-0" : ""}`}>
              <LogOut className="w-5 h-5 shrink-0" /> <span className={sidebarMini ? "lg:hidden" : ""}>Logout</span>
            </button>
          </div>
        </aside>

        <div className={`flex-1 min-w-0 h-screen overflow-hidden flex flex-col transition-all duration-300 ${sidebarHidden ? "lg:ml-0" : sidebarMini ? "lg:ml-20" : "lg:ml-64"}`}>
          <header className="shrink-0 z-20 h-16 bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 flex items-center gap-3">
            <button type="button" onClick={() => setSidebarOpen(true)} className="lg:hidden p-2 rounded-lg border border-slate-200 hover:bg-slate-50" aria-label="Open menu"><Menu className="w-5 h-5" /></button>
            <button type="button" onClick={() => setSidebarModeSaved(sidebarMini ? "full" : "mini")} className="hidden lg:inline-flex p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition" aria-label={sidebarMini ? "Expand sidebar" : "Collapse sidebar"} title={sidebarMini ? "Expand sidebar" : "Collapse sidebar"}>{sidebarMini ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}</button>
            <button type="button" onClick={() => setSidebarModeSaved(sidebarHidden ? "full" : "hidden")} className="hidden lg:inline-flex p-2 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 transition" aria-label={sidebarHidden ? "Show sidebar" : "Hide sidebar"} title={sidebarHidden ? "Show sidebar" : "Hide sidebar"}><PanelLeft className={`w-5 h-5 ${sidebarHidden ? "opacity-40" : ""}`} /></button>
            <nav aria-label="Breadcrumb" className="flex-1 min-w-0 flex items-center gap-1.5 text-sm truncate">
              <button type="button" onClick={() => goSection("dashboard")} className="text-slate-500 hover:text-blue-600 transition shrink-0">Admin</button>
              <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
              <button type="button" onClick={() => goSection(activeSection)} className={`${formLabel ? "text-slate-500 hover:text-blue-600" : "font-semibold text-slate-800"} transition truncate`}>{sectionLabel}</button>
              {formLabel && (<><ChevronRight className="w-4 h-4 text-slate-300 shrink-0" /><span className="font-semibold text-slate-800 truncate">{formLabel}</span></>)}
            </nav>
            <button type="button" onClick={toggleDark} aria-label="Toggle dark mode" className="p-2.5 rounded-full border border-slate-200 text-slate-500 hover:bg-slate-50 transition">{dark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}</button>
            <div className="relative p-2 rounded-full border border-slate-200 text-slate-500">
              <Bell className="w-5 h-5" />
              {unreadContactsCount > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-[10px] font-semibold flex items-center justify-center text-white">{unreadContactsCount}</span>}
            </div>
            <button onClick={handleLogout} className="hidden sm:inline-flex items-center gap-2 px-4 min-h-[40px] rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"><LogOut className="w-4 h-4" /> Logout</button>
          </header>

          <main ref={contentRef} className="flex-1 overflow-y-auto w-full"><div className="w-full max-w-[1400px] mx-auto p-4 sm:p-6 space-y-6">
            {activeSection === "dashboard" && (() => {
              const rows = pageViews && pageViews !== "missing" ? pageViews.rows : [];
              const todayKey = dayKey(new Date());
              const viewsToday = rows.filter((r) => dayKey(r.created_at) === todayKey).length;
              const stats = sessionStats(rows);
              const rtRows = rows.filter((r) => Date.now() - new Date(r.created_at).getTime() <= 30 * 60 * 1000);
              const rtStats = sessionStats(rtRows);
              const chart = lastNDays(chartDays);
              const byDay = new Map(chart.map((d) => [d.key, d]));
              rows.forEach((r) => { const d = byDay.get(dayKey(r.created_at)); if (d) d.count += 1; });
              const missing = pageViews === "missing";
              const summary = [
                ["Users", missing ? "–" : stats.users],
                ["Sessions", missing ? "–" : stats.sessions],
                ["Pageviews", missing ? "–" : rows.length],
                ["Today", missing ? "–" : viewsToday],
                ["Projects", projects.length],
                ["Certificates", certificates.length],
                ["Clients", clients.length],
                ["Unread", unreadContactsCount],
              ];
              const techRows = [...techStacks].map((t) => ({ name: t.name, icon: t.icon, count: projectCountForTech(projects, t.name) })).sort((a,b)=>b.count-a.count);
              return (<>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm px-5 py-4 flex flex-wrap items-center gap-x-8 gap-y-3">
                {summary.map(([label,value])=>(
                  <span key={label} className="flex items-baseline gap-2">
                    <b className="text-xl text-slate-800">{value}</b>
                    <span className="text-xs text-slate-500">{label}</span>
                  </span>
                ))}
                <span className="ml-auto flex items-center gap-2 text-xs text-slate-500">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  Realtime: <b className="text-slate-800">{missing ? "–" : rtStats.users}</b> users · <b className="text-slate-800">{missing ? "–" : rtRows.length}</b> pageviews / 30 min
                </span>
              </div>
              {missing ? (
                <div className="bg-white rounded-2xl border border-amber-200 shadow-sm p-5 text-sm text-slate-600">
                  <p className="font-semibold text-slate-800 mb-1">Visitor analytics is not active yet</p>
                  <p>Run the SQL in <code className="px-1 rounded bg-slate-100">docs/page-views.sql</code> once in the Supabase SQL Editor to create the <code className="px-1 rounded bg-slate-100">page_views</code> table.</p>
                </div>
              ) : (<>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800"><BarChart3 className="w-4 h-4 text-blue-600" /> Visits per Day</h3>
                  <div className="flex items-center gap-1">
                    {[7,14,30].map((n)=>(
                      <button key={n} type="button" onClick={()=>setChartDays(n)} className={chartDays===n ? "px-3 min-h-[36px] rounded-lg bg-blue-600 text-white text-sm font-medium transition" : "px-3 min-h-[36px] rounded-lg border border-slate-200 bg-white text-sm hover:bg-slate-50 transition"}>{n} days</button>
                    ))}
                  </div>
                </div>
                {rows.length===0 ? <p className="text-sm text-slate-500">No visits recorded yet.</p> : <BarChart data={chart} />}
              </div>
              <div className="grid md:grid-cols-3 gap-4">
                <DonutChart title="Device" items={topCounts(rows,"device",6)} total={rows.length} />
                <DonutChart title="Browser" items={topCounts(rows,"browser",6)} total={rows.length} />
                <DonutChart title="Country" items={topCounts(rows,"country",6)} total={rows.length} />
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <SimpleTable title="Top Pages" head={["Page","Views"]} rows={topCounts(rows,"path",8).map(i=>[<span className="truncate block max-w-[320px]" title={i.name}>{i.name}</span>, i.count])} />
                <SimpleTable title="Referrer / Source" head={["Source","Views"]} rows={topCounts(rows,"referrer",8).map(i=>[i.name, i.count])} />
                <SimpleTable title="OS" head={["OS","Views"]} rows={topCounts(rows,"os",8).map(i=>[i.name, i.count])} />
                <SimpleTable title="Tech Stack" head={["Tech","Projects"]} rows={techRows.slice(0,10).map(t=>[<span className="flex items-center gap-2"><img src={techIconSrc(t.icon)} alt="" loading="lazy" className="h-5 w-5 object-contain" />{t.name}</span>, t.count])} />
              </div>
              </>)}
              </>);
            })()}

      {activeSection === "contacts" && (<>
      {/* Contacts / Messages */}
      <div id="contacts" className="scroll-mt-24 bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-5">Contact Messages</h2>
        {contacts.length === 0 ? (
          <p className="text-slate-500">No messages yet.</p>
        ) : (
          <>
            <div className="mb-4"><SearchInput value={search.contacts} onChange={setSearchFor("contacts")} placeholder="Search messages..." /></div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3 text-sm">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={handleBulkDeleteContacts}
                  disabled={!selectedContactIds.length}
                  className="px-4 min-h-[44px] rounded-lg bg-red-500/80 active:scale-[.97] transition text-white disabled:opacity-40 disabled:cursor-not-allowed text-xs"
                >
                  Delete Selected ({selectedContactIds.length})
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!selectedContactIds.length) {
                      Swal.fire('Select messages', 'Please select at least one message first.', 'info');
                      return;
                    }
                    try {
                      const { error } = await supabase
                        .from('contacts')
                        .update({ is_read: true })
                        .in('id', selectedContactIds);
                      if (error) throw error;
                      await loadContacts();
                    } catch (e) {
                      console.error(e);
                      Swal.fire('Error', e.message || 'Failed to update messages', 'error');
                    }
                  }}
                  className="px-4 min-h-[44px] rounded-lg bg-white border border-slate-200 text-xs active:scale-[.97] transition disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Mark as read
                </button>
                <span className="text-slate-500 text-xs">
                  Page {safeContactsPage} of {totalContactsPages} (total {filteredContacts.length})
                </span>
              </div>
              <div className="flex gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setContactsPage((p) => Math.max(1, p - 1))}
                  disabled={safeContactsPage === 1}
                  className="px-4 min-h-[44px] rounded-lg bg-white border border-slate-200 disabled:opacity-40 active:scale-[.97] transition"
                >
                  Prev
                </button>
                <PageNumbers page={safeContactsPage} total={totalContactsPages} onPage={setContactsPage} />
                <button
                  type="button"
                  onClick={() => setContactsPage((p) => Math.min(totalContactsPages, p + 1))}
                  disabled={safeContactsPage === totalContactsPages}
                  className="px-4 min-h-[44px] rounded-lg bg-white border border-slate-200 disabled:opacity-40 active:scale-[.97] transition"
                >
                  Next
                </button>
              </div>
            </div>

            <Table className="min-w-[760px]">
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10">
                      <input
                        type="checkbox"
                        className="accent-[#2563eb] w-5 h-5 cursor-pointer"
                        onChange={toggleSelectAllCurrentContacts}
                        checked={
                          currentContacts.length > 0 &&
                          currentContacts.every((c) => selectedContactIds.includes(c.id))
                        }
                      />
                    </TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Message</TableHead>
                    <TableHead className="text-right">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentContacts.map((c) => (
                    <TableRow key={c.id} data-state={selectedContactIds.includes(c.id) ? "selected" : undefined} className="align-top">
                      <TableCell className="align-top">
                        <input
                          type="checkbox"
                          className="accent-[#2563eb] w-5 h-5 cursor-pointer"
                          checked={selectedContactIds.includes(c.id)}
                          onChange={() => toggleSelectContact(c.id)}
                        />
                      </TableCell>
                      <TableCell className="text-slate-500 text-xs align-top whitespace-nowrap">
                        {c.created_at ? new Date(c.created_at).toLocaleString() : '-'}
                      </TableCell>
                      <TableCell className="font-medium text-slate-800 align-top">{c.name}</TableCell>
                      <TableCell className="text-blue-600 break-all align-top">
                        <a href={`mailto:${c.email}`} className="hover:underline">{c.email}</a>
                      </TableCell>
                      <TableCell className="align-top">
                        {c.is_read
                          ? <Badge variant="success">Read</Badge>
                          : <Badge variant="warning">Unread</Badge>}
                      </TableCell>
                      <TableCell className="whitespace-pre-wrap align-top min-w-[200px]">
                        {c.message}
                      </TableCell>
                      <TableCell className="align-top">
                        <div className="flex justify-end gap-2">
                          <button type="button" onClick={async () => {
                            const { error } = await supabase.from('contacts').update({ is_read: !c.is_read }).eq('id', c.id);
                            if (error) { Swal.fire('Error', error.message || 'Failed to update message', 'error'); return; }
                            await loadContacts();
                          }} className="px-3 min-h-[40px] rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition text-sm font-medium whitespace-nowrap">{c.is_read ? 'Mark unread' : 'Mark read'}</button>
                          <button type="button" onClick={async () => {
                            const res = await Swal.fire({ title: 'Delete message?', text: c.name || c.email, icon: 'warning', showCancelButton: true });
                            if (!res.isConfirmed) return;
                            const { error } = await supabase.from('contacts').delete().eq('id', c.id);
                            if (error) { Swal.fire('Error', error.message || 'Failed to delete message', 'error'); return; }
                            await loadContacts();
                            Swal.fire('Deleted', 'Message removed', 'success');
                          }} className="px-3 min-h-[40px] rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition text-sm font-medium">Delete</button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
          </>
        )}
      </div>

      </>)}

      {activeSection === "projects" && (<>
      {/* Project Form */}
      {formView === "project" ? (<>
      <div id="projects" className="scroll-mt-24 bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-5">
          <button type="button" onClick={() => { resetProjectForm(); setFormView(null); }} className="px-4 min-h-[40px] rounded-lg bg-white border border-slate-200 hover:bg-slate-100 transition text-sm font-medium">← Back</button>
          <h2 className="text-lg font-semibold text-slate-800">{editingProjectId ? 'Edit Project' : 'Create Project'}</h2>
        </div>
        <form onSubmit={editingProjectId ? saveEditProject : onCreateProject} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="col-span-1">
            <label className="block text-sm text-slate-600 mb-1">Title</label>
            <input name="Title" value={projectForm.Title} onChange={handleProjectChange} className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition" required />
          </div>
          <div className="col-span-1">
            <label className="block text-sm text-slate-600 mb-1">Link</label>
            <input name="Link" value={projectForm.Link} onChange={handleProjectChange} className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition" />
          </div>
          <div className="col-span-1">
            <label className="block text-sm text-slate-600 mb-1">Github</label>
            <input name="Github" value={projectForm.Github} onChange={handleProjectChange} className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition" />
          </div>
          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm text-slate-600 mb-1">Embed URL (live preview in Quick View)</label>
            <input name="Embed" type="url" value={projectForm.Embed} onChange={handleProjectChange} placeholder="https://odoo18.hiddenlab.me/..." className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition" />
            <label className="mt-2 flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={projectForm.EmbedEnabled !== false} onChange={(e) => setProjectForm((f) => ({ ...f, EmbedEnabled: e.target.checked }))} className="h-4 w-4 accent-teal-600" /> Live Preview enabled</label>
            <p className="mt-1 text-xs text-slate-500">Optional. Shown as an iframe in the project Quick View. If the target site blocks embedding (X-Frame-Options), visitors get an "Open live preview" fallback button instead.</p>
          </div>
          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm text-slate-600 mb-1">Description</label>
            <textarea name="Description" value={projectForm.Description} onChange={handleProjectChange} className="w-full p-3 min-h-[160px] resize-y leading-relaxed text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition" rows={6} required />
          </div>
          <div className="col-span-1">
            <label className="block text-sm text-slate-600 mb-1">Tech Stack</label>
            <input name="TechStack" value={projectForm.TechStack} onChange={handleProjectChange} className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition" placeholder="React,Tailwind,Firebase" />
          </div>
          <div className="col-span-1">
            <label className="block text-sm text-slate-600 mb-1">Features</label>
            <input name="Features" value={projectForm.Features} onChange={handleProjectChange} className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition" placeholder="Auth,Dashboard,etc" />
          </div>
          <div className="col-span-1">
            <label className="block text-sm text-slate-600 mb-1">Category</label>
            <select name="Category" value={projectForm.Category} onChange={handleProjectChange} className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60">
              <option value="">No category</option>
              {PROJECT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="col-span-1 flex items-end pb-1">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" name="Featured" checked={!!projectForm.Featured} onChange={handleProjectChange} className="w-5 h-5 accent-teal-600" />
              Featured (Selected Work)
            </label>
          </div>
          <div className="col-span-1">
            <label className="block text-sm text-slate-600 mb-1">Role</label>
            <input name="Role" value={projectForm.Role} onChange={handleProjectChange} placeholder="Lead Developer" className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60" />
          </div>
          <div className="col-span-1">
            <label className="block text-sm text-slate-600 mb-1">Year</label>
            <input name="Year" value={projectForm.Year} onChange={handleProjectChange} placeholder="2026" className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60" />
          </div>
          <div className="col-span-1">
            <label className="block text-sm text-slate-600 mb-1">Client / Industry</label>
            <input name="Client" value={projectForm.Client} onChange={handleProjectChange} placeholder="Retail / Odoo Apps Store" className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60" />
          </div>
          <div className="col-span-1">
            <label className="block text-sm text-slate-600 mb-1">Metrics (comma separated)</label>
            <input name="Metrics" value={projectForm.Metrics} onChange={handleProjectChange} placeholder="30 modules live, 62% faster closing" className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60" />
          </div>
          {[["Problem", "The Problem"], ["Solution", "The Solution"], ["Result", "The Result"]].map(([name, label]) => (
            <div key={name} className="col-span-1 md:col-span-2">
              <label className="block text-sm text-slate-600 mb-1">{label} (case study)</label>
              <textarea name={name} value={projectForm[name]} onChange={handleProjectChange} rows={3} className="w-full p-3 min-h-[96px] resize-y leading-relaxed text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60" />
            </div>
          ))}
          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm font-semibold text-slate-700 mb-1">Banner</label>
            <input key={projectImgInputKey} name="Img" type="file" accept="image/*" onChange={handleProjectChange} className="w-full min-h-[48px] text-sm file:mr-3 file:min-h-[44px] file:px-4 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 file:cursor-pointer cursor-pointer" />
            {projectImgPreview && (
              <div className="mt-3">
                <img src={projectImgPreview} alt="preview" className="w-48 h-32 object-cover rounded-lg border border-slate-200" />
              </div>
            )}
          </div>
          <div className="col-span-1 md:col-span-2 border-t border-slate-200 pt-4 mt-2">
            <label className="block text-sm font-semibold text-slate-700 mb-1">Gallery</label>
            <input key={galleryInputKey} name="Gallery" type="file" accept="image/*" multiple onChange={handleGalleryChange} className="w-full min-h-[48px] text-sm file:mr-3 file:min-h-[44px] file:px-4 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 file:cursor-pointer cursor-pointer" />
            {(galleryExisting.length > 0 || galleryNew.length > 0) && (
              <div className="mt-3 flex flex-wrap gap-3">
                {galleryExisting.map((url) => (
                  <div key={url} className="relative">
                    <img src={url} alt="gallery" className="w-32 h-24 object-cover rounded-lg border border-slate-200" />
                    <button type="button" onClick={() => removeGalleryExisting(url)} title="Remove from gallery" className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-red-600 text-white text-sm leading-none hover:bg-red-500">×</button>
                  </div>
                ))}
                {galleryNew.map((g, idx) => (
                  <div key={g.preview} className="relative">
                    <img src={g.preview} alt="new gallery image" className="w-32 h-24 object-cover rounded-lg border border-blue-400/50" />
                    <button type="button" onClick={() => removeGalleryNew(idx)} title="Cancel this image" className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-red-600 text-white text-sm leading-none hover:bg-red-500">×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="col-span-1 md:col-span-2 mt-2 flex gap-3">
            <button
              type="submit"
              disabled={isSavingProject}
              className="relative flex-1 sm:flex-none px-6 py-3 min-h-[48px] rounded-xl overflow-hidden text-white disabled:opacity-60 group active:scale-[.98] transition"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-[#2563eb] via-[#06b6d4] to-[#14b8a6] bg-[length:200%_100%] group-hover:bg-[position:100%_0] transition-[background-position] duration-500" />
              <span className="relative z-10">
                {isSavingProject ? (editingProjectId ? "Updating..." : "Saving...") : (editingProjectId ? "Update Project" : "Save Project")}
              </span>
            </button>
            <button type="button" onClick={() => { resetProjectForm(); setFormView(null); }} className="px-6 py-3 min-h-[48px] rounded-xl bg-white border border-slate-200 hover:bg-slate-100 active:scale-[.98] transition">
              Cancel
            </button>
          </div>
        </form>
      </div>

      </>) : (<>
      {/* Project List */}
      <div className="bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-semibold text-slate-800">Projects</h2>
          <button type="button" onClick={syncGithubProjects} className="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-lg border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 transition">Sync GitHub PRs</button>
          <button type="button" onClick={() => { resetProjectForm(); setFormView("project"); scrollContentTop(); }} className="inline-flex items-center gap-1.5 px-5 min-h-[44px] rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"><Plus className="w-4 h-4" /> Add Project</button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <SearchInput value={search.projects} onChange={setSearchFor("projects")} placeholder="Search projects..." />
          <p className="text-xs text-slate-500">{filteredProjects.length} of {projects.length} project</p>
        </div>
        <Table className="min-w-[720px]" containerClassName="-mx-5 sm:-mx-6 px-5 sm:px-6 w-auto">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Project</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Gallery</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginate(filteredProjects, Math.min(listPage.projects, pageCount(filteredProjects))).map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <div className="flex items-center gap-3 min-w-0">
                      {p.Img ? (
                        <img src={p.Img} alt={p.Title} loading="lazy" className="w-20 h-12 shrink-0 object-cover rounded-lg border border-slate-200" />
                      ) : (
                        <div className="w-20 h-12 shrink-0 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center text-[10px] text-slate-400">No image</div>
                      )}
                      <span className="min-w-0">
                          <span className="font-medium text-slate-800 line-clamp-2">{p.Title}</span>
                          {(p.Category || p.Featured) && (
                            <span className="mt-1 flex flex-wrap gap-1">
                              {p.Featured && <Badge>Featured</Badge>}
                              {p.Category && <Badge variant="secondary">{p.Category}</Badge>}
                            </span>
                          )}
                        </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-500"><p className="line-clamp-2 max-w-md">{p.Description}</p></TableCell>
                  <TableCell><Badge variant="secondary">{Array.isArray(p.Gallery) ? p.Gallery.length : 0}</Badge></TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <button onClick={() => { startEditProject(p); setFormView("project"); scrollContentTop(); }} className="px-4 min-h-[40px] rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition text-sm font-medium">Edit</button>
                      <button onClick={() => deleteProject(p)} className="px-4 min-h-[40px] rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition text-sm font-medium">Delete</button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {filteredProjects.length === 0 && <p className="text-slate-500 py-4">{projects.length === 0 ? "No projects yet." : "No matching projects."}</p>}
        <Pagination page={Math.min(listPage.projects, pageCount(filteredProjects))} total={pageCount(filteredProjects)} count={filteredProjects.length} onPage={setPageFor("projects")} />
      </div>
      </>)}
      </>)}

      {activeSection === "about" && (<>
      {/* About Photo */}
      <div id="about" className="scroll-mt-24 bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-5">About Photo</h2>
        <div className="flex flex-col md:flex-row gap-6 items-start">
          <div className="w-40 h-40 rounded-full overflow-hidden border border-slate-200 bg-slate-50 flex items-center justify-center">
            {aboutPhotoUrl ? (
              <img src={aboutPhotoUrl} alt="About" className="w-full h-full object-cover" />
            ) : (
              <span className="text-slate-500 text-sm">No photo</span>
            )}
          </div>
          <div className="flex-1 space-y-3">
            <input
              id="about-photo-input"
              type="file"
              accept="image/*"
              className="w-full min-h-[48px] text-sm file:mr-3 file:min-h-[44px] file:px-4 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 file:cursor-pointer cursor-pointer"
              onChange={(e)=>{
                const file = e.target.files?.[0] || null;
                setAboutSelectedFile(file);
                if (aboutPreviewUrl) { URL.revokeObjectURL(aboutPreviewUrl); }
                if (file) setAboutPreviewUrl(URL.createObjectURL(file)); else setAboutPreviewUrl("");
              }}
              disabled={aboutUploading}
            />
            {aboutPreviewUrl && (
              <div className="mt-2">
                <img src={aboutPreviewUrl} alt="about preview" className="w-32 h-32 object-cover rounded-full border border-slate-200" />
              </div>
            )}
            <div className="flex flex-wrap gap-3">
              <button onClick={() => {
                const el = document.getElementById('about-photo-input');
                if (el) el.click();
              }} className="px-5 min-h-[44px] rounded-xl bg-white border border-slate-200 hover:bg-slate-100 active:scale-[.98] transition" disabled={aboutUploading}>
                Choose File
              </button>
              <button onClick={() => uploadAboutPhoto(aboutSelectedFile)} className="px-5 min-h-[44px] rounded-xl bg-gradient-to-r from-[#2563eb] to-[#14b8a6] text-white disabled:opacity-60 active:scale-[.98] transition" disabled={aboutUploading || !aboutSelectedFile}>
                {aboutUploading ? 'Uploading...' : 'Upload / Replace'}
              </button>
              {aboutPhotoUrl && (
                <button onClick={deleteAboutPhoto} className="px-5 min-h-[44px] rounded-xl bg-red-50 text-red-600 hover:bg-red-100 active:scale-[.98] transition">Delete</button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* About Summary */}
      <div className="bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-5">About Summary</h2>
        <textarea
          rows={8}
          className="w-full p-3 min-h-[220px] resize-y leading-relaxed text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition"
          placeholder="Write the About summary..."
          value={aboutSummary}
          onChange={(e)=>setAboutSummary(e.target.value)}
        />
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            onClick={saveAboutSummary}
            disabled={aboutSummarySaving}
            className="relative px-5 min-h-[44px] rounded-xl overflow-hidden text-white disabled:opacity-60 group active:scale-[.98] transition"
          >
            <span className="absolute inset-0 bg-gradient-to-r from-[#2563eb] via-[#06b6d4] to-[#14b8a6] bg-[length:200%_100%] group-hover:bg-[position:100%_0] transition-[background-position] duration-500" />
            <span className="relative z-10">{aboutSummarySaving ? 'Saving...' : 'Save'}</span>
          </button>
          {aboutSummary && (
            <button onClick={deleteAboutSummary} className="px-5 min-h-[44px] rounded-xl bg-red-50 text-red-600 hover:bg-red-100 active:scale-[.98] transition">Delete</button>
          )}
        </div>
      </div>

      {/* About CV Link (PDF only) */}
      <div className="bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-slate-800 mb-5">About CV (PDF)</h2>
        <input
          type="url"
          placeholder="https://..."
          className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition"
          value={cvLink}
          onChange={(e)=>setCvLink(e.target.value)}
          onPaste={(e)=>{
            const text = (e.clipboardData || window.clipboardData)?.getData('text');
            if (text) { e.preventDefault(); setCvLink(text.trim()); }
          }}
          onDrop={(e)=>{
            e.preventDefault();
            const text = e.dataTransfer?.getData('text/plain');
            if (text) setCvLink(text.trim());
          }}
          spellCheck={false}
          autoComplete="off"
        />
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            onClick={saveCvLink}
            disabled={cvSaving}
            className="relative px-5 min-h-[44px] rounded-xl overflow-hidden text-white disabled:opacity-60 group active:scale-[.98] transition"
          >
            <span className="absolute inset-0 bg-gradient-to-r from-[#2563eb] via-[#06b6d4] to-[#14b8a6] bg-[length:200%_100%] group-hover:bg-[position:100%_0] transition-[background-position] duration-500" />
            <span className="relative z-10">{cvSaving ? 'Saving...' : 'Save'}</span>
          </button>
          {cvLink && (
            <button onClick={deleteCvLink} className="px-5 min-h-[44px] rounded-xl bg-red-50 text-red-600 hover:bg-red-100 active:scale-[.98] transition">Delete</button>
          )}
        </div>
      </div>

      </>)}

      {activeSection === "clients" && (<>
      {/* Clients Form */}
      {formView === "client" ? (<>
      <div id="clients" className="scroll-mt-24 bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-5">
          <button type="button" onClick={() => { resetClientForm(); setFormView(null); }} className="px-4 min-h-[40px] rounded-lg bg-white border border-slate-200 hover:bg-slate-100 transition text-sm font-medium">← Back</button>
          <h2 className="text-lg font-semibold text-slate-800">{editingClientId ? 'Edit Client' : 'Add Client'}</h2>
        </div>
        <form onSubmit={onCreateClient} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-slate-600 mb-1">Client Image</label>
            <input
              id="client-input"
              type="file"
              accept="image/*"
              className="w-full min-h-[48px] text-sm file:mr-3 file:min-h-[44px] file:px-4 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 file:cursor-pointer cursor-pointer"
              onChange={(e)=>{ const file=e.target.files?.[0]||null; setClientImg(file); if (clientPreview && clientPreview.startsWith("blob:")) { URL.revokeObjectURL(clientPreview);} if (file) setClientPreview(URL.createObjectURL(file)); else if (!editingClientId) setClientPreview(""); }}
              required={!editingClientId}
            />
            {clientPreview && (
              <div className="mt-3">
                <img src={clientPreview} alt="preview" className="w-32 h-32 object-contain rounded-lg border border-slate-200 bg-slate-50 p-2" />
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm text-slate-600 mb-1">Client Name</label>
            <input
              type="text"
              value={clientName}
              onChange={(e)=>setClientName(e.target.value)}
              className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition"
              placeholder="Company Name"
            />
          </div>
          <div className="md:col-span-2">
            <button
              type="submit"
              disabled={isSavingClient}
              className="relative flex-1 sm:flex-none px-6 py-3 min-h-[48px] rounded-xl overflow-hidden text-white disabled:opacity-60 group active:scale-[.98] transition"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-[#2563eb] via-[#06b6d4] to-[#14b8a6] bg-[length:200%_100%] group-hover:bg-[position:100%_0] transition-[background-position] duration-500" />
              <span className="relative z-10">{isSavingClient ? 'Saving...' : (editingClientId ? 'Update Client' : 'Save Client')}</span>
            </button>
            <button type="button" onClick={() => { resetClientForm(); setFormView(null); }} className="ml-3 px-6 py-3 min-h-[48px] rounded-xl bg-white border border-slate-200 hover:bg-slate-100 active:scale-[.98] transition">Cancel</button>
          </div>
        </form>
      </div>

      </>) : (<>
      {/* Clients List */}
      <div className="bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-semibold text-slate-800">Clients</h2>
          <button type="button" onClick={() => { resetClientForm(); setFormView("client"); scrollContentTop(); }} className="inline-flex items-center gap-1.5 px-5 min-h-[44px] rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"><Plus className="w-4 h-4" /> Add Client</button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <SearchInput value={search.clients} onChange={setSearchFor("clients")} placeholder="Search clients..." />
          <p className="text-xs text-slate-500">{filteredClients.length} of {clients.length} client</p>
        </div>
        <Table className="min-w-[560px]" containerClassName="-mx-5 sm:-mx-6 px-5 sm:px-6 w-auto">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Client</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginate(filteredClients, Math.min(listPage.clients, pageCount(filteredClients))).map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={c.Img} alt={c.Name || 'Client'} loading="lazy" className="w-14 h-14 shrink-0 object-contain rounded-lg border border-slate-200 bg-slate-50 p-1.5" />
                    <span className="font-medium text-slate-800 truncate">{c.Name || '—'}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => { startEditClient(c); setFormView("client"); scrollContentTop(); }} className="px-4 min-h-[40px] rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition text-sm font-medium">Edit</button>
                    <button onClick={() => deleteClient(c)} className="px-4 min-h-[40px] rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition text-sm font-medium">Delete</button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filteredClients.length === 0 && <p className="text-slate-500 py-4">{clients.length === 0 ? "No clients yet." : "No matching clients."}</p>}
        <Pagination page={Math.min(listPage.clients, pageCount(filteredClients))} total={pageCount(filteredClients)} count={filteredClients.length} onPage={setPageFor("clients")} />
      </div>
      </>)}
      </>)}

      {activeSection === "certificates" && (<>
      {/* Certificate Form */}
      {formView === "certificate" ? (<>
      <div id="certificates" className="scroll-mt-24 bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-5">
          <button type="button" onClick={() => { setEditingCertificateId(null); setCertificateImg(null); setCertificateLink(""); setCertificatePreview(""); setFormView(null); }} className="px-4 min-h-[40px] rounded-lg bg-white border border-slate-200 hover:bg-slate-100 transition text-sm font-medium">← Back</button>
          <h2 className="text-lg font-semibold text-slate-800">{editingCertificateId ? 'Edit Certificate' : 'Add Certificate'}</h2>
        </div>
        <form onSubmit={editingCertificateId ? saveEditCertificate : onCreateCertificate} className="grid grid-cols-1 gap-4">
          <div>
            <label className="block text-sm text-slate-600 mb-1">Certificate Image</label>
            <input
              id="certificate-input"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const file = e.target.files?.[0] || null;
                setCertificateImg(file);
                if (certificatePreview) { URL.revokeObjectURL(certificatePreview); }
                if (file) setCertificatePreview(URL.createObjectURL(file)); else setCertificatePreview("");
              }}
              className="w-full min-h-[48px] text-sm file:mr-3 file:min-h-[44px] file:px-4 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 file:cursor-pointer cursor-pointer"
              required={!editingCertificateId}
            />
            {certificatePreview && (
              <div className="mt-3">
                <img src={certificatePreview} alt="preview" className="w-48 h-32 object-cover rounded-lg border border-slate-200" />
              </div>
            )}
          </div>
          <div>
            <label className="block text-sm text-slate-600 mb-1">Credential Link</label>
            <input
              type="url"
              placeholder="https://..."
              className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 focus:border-blue-300/40 transition"
              value={certificateLink}
              onChange={(e)=>setCertificateLink(e.target.value)}
            />
          </div>
          <div className="mt-2">
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={isSavingCertificate}
                className="relative flex-1 sm:flex-none px-6 py-3 min-h-[48px] rounded-xl overflow-hidden text-white disabled:opacity-60 group active:scale-[.98] transition"
              >
                <span className="absolute inset-0 bg-gradient-to-r from-[#2563eb] via-[#06b6d4] to-[#14b8a6] bg-[length:200%_100%] group-hover:bg-[position:100%_0] transition-[background-position] duration-500" />
                <span className="relative z-10">
                  {isSavingCertificate ? (editingCertificateId ? 'Saving...' : 'Saving...') : (editingCertificateId ? 'Update Certificate' : 'Save Certificate')}
                </span>
              </button>
              <button type="button" onClick={()=>{ setEditingCertificateId(null); setCertificateImg(null); setCertificateLink(""); const input = document.getElementById('certificate-input'); if (input) input.value = ""; if (certificatePreview) { URL.revokeObjectURL(certificatePreview); setCertificatePreview(""); } setFormView(null); }} className="px-6 py-3 min-h-[48px] rounded-xl bg-white border border-slate-200 hover:bg-slate-100 active:scale-[.98] transition">Cancel</button>
            </div>
          </div>
        </form>
      </div>

      </>) : (<>
      {/* Certificate List */}
      <div className="bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-semibold text-slate-800">Certificates</h2>
          <button type="button" onClick={() => { setEditingCertificateId(null); setCertificateImg(null); setCertificateLink(""); setCertificatePreview(""); setFormView("certificate"); scrollContentTop(); }} className="inline-flex items-center gap-1.5 px-5 min-h-[44px] rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"><Plus className="w-4 h-4" /> Add Certificate</button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <SearchInput value={search.certificates} onChange={setSearchFor("certificates")} placeholder="Search certificates..." />
          <p className="text-xs text-slate-500">{filteredCertificates.length} of {certificates.length} certificate</p>
        </div>
        <Table className="min-w-[640px]" containerClassName="-mx-5 sm:-mx-6 px-5 sm:px-6 w-auto">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Certificate</TableHead>
              <TableHead>Credential Link</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginate(filteredCertificates, Math.min(listPage.certificates, pageCount(filteredCertificates))).map((c) => (
              <TableRow key={c.id}>
                <TableCell>
                  <img src={c.Img} alt="cert" loading="lazy" className="w-28 h-[72px] object-cover rounded-lg border border-slate-200" />
                </TableCell>
                <TableCell className="text-slate-500">
                  {c.Link ? (
                    <a href={c.Link} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline break-all line-clamp-2 max-w-md">{c.Link}</a>
                  ) : (
                    <Badge variant="outline">No credential link</Badge>
                  )}
                </TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => { startEditCertificate(c); setFormView("certificate"); scrollContentTop(); }} className="px-4 min-h-[40px] inline-flex items-center rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition text-sm font-medium">Edit</button>
                    {c.Link && (
                      <a href={c.Link} target="_blank" rel="noopener noreferrer" className="px-4 min-h-[40px] inline-flex items-center rounded-lg bg-white hover:bg-slate-100 text-sm border border-slate-200 active:scale-[.97] transition">Open</a>
                    )}
                    <button onClick={() => deleteCertificate(c)} className="px-4 min-h-[40px] rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition text-sm font-medium">Delete</button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filteredCertificates.length === 0 && <p className="text-slate-500 py-4">{certificates.length === 0 ? "No certificates yet." : "No matching certificates."}</p>}
        <Pagination page={Math.min(listPage.certificates, pageCount(filteredCertificates))} total={pageCount(filteredCertificates)} count={filteredCertificates.length} onPage={setPageFor("certificates")} />
      </div>
      </>)}
      </>)}

      {activeSection === "techstack" && (<>
      {formView === "techstack" ? (<>
      <div id="techstack" className="scroll-mt-24 bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-5">
          <button type="button" onClick={() => { resetTechForm(); setFormView(null); }} className="px-4 min-h-[40px] rounded-lg bg-white border border-slate-200 hover:bg-slate-100 transition text-sm font-medium">← Back</button>
          <h2 className="text-lg font-semibold text-slate-800">{editingTechId ? 'Edit Tech Stack' : 'Add Tech Stack'}</h2>
        </div>
        <form onSubmit={onSaveTech} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-slate-600 mb-1">Name</label>
            <input type="text" value={techName} onChange={(e)=>setTechName(e.target.value)} required
              className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 transition" placeholder="Odoo" />
          </div>
          <div>
            <label className="block text-sm text-slate-600 mb-1">Sort Order</label>
            <input type="number" value={techSort} onChange={(e)=>setTechSort(e.target.value)}
              className="w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 transition" placeholder="1" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm text-slate-600 mb-1">Icon</label>
            <input id="tech-input" type="file" accept="image/*" required={!editingTechId}
              className="w-full min-h-[48px] text-sm file:mr-3 file:min-h-[44px] file:px-4 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 file:cursor-pointer cursor-pointer"
              onChange={(e)=>{ const file=e.target.files?.[0]||null; setTechIcon(file); if (techPreview && techPreview.startsWith("blob:")) URL.revokeObjectURL(techPreview); if (file) setTechPreview(URL.createObjectURL(file)); else if (!editingTechId) setTechPreview(""); }} />
            {techPreview && <div className="mt-3"><img src={techPreview} alt="preview" className="w-24 h-24 object-contain rounded-lg border border-slate-200 bg-slate-50 p-2" /></div>}
          </div>
          <div className="md:col-span-2">
            <button type="submit" disabled={isSavingTech} className="relative px-6 py-3 min-h-[48px] rounded-xl overflow-hidden text-white disabled:opacity-60 group active:scale-[.98] transition">
              <span className="absolute inset-0 bg-gradient-to-r from-[#2563eb] via-[#06b6d4] to-[#14b8a6]" />
              <span className="relative z-10">{isSavingTech ? 'Saving...' : (editingTechId ? 'Update Tech Stack' : 'Save Tech Stack')}</span>
            </button>
            <button type="button" onClick={() => { resetTechForm(); setFormView(null); }} className="ml-3 px-6 py-3 min-h-[48px] rounded-xl bg-white border border-slate-200 hover:bg-slate-100 transition">Cancel</button>
          </div>
        </form>
      </div>
      </>) : (<>
      <div className="bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-semibold text-slate-800">Tech Stack</h2>
          <button type="button" onClick={() => { resetTechForm(); setFormView("techstack"); scrollContentTop(); }} className="inline-flex items-center gap-1.5 px-5 min-h-[44px] rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"><Plus className="w-4 h-4" /> Add Tech Stack</button>
        </div>
        {techStackMissing && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-600">
            The <code className="px-1 rounded bg-white">tech_stack</code> table does not exist yet — the list below is still the initial seed. Run the SQL in <code className="px-1 rounded bg-white">docs/tech-stack.sql</code> once in the Supabase SQL Editor; after that, CRUD here updates the public page directly.
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <SearchInput value={search.techstack} onChange={setSearchFor("techstack")} placeholder="Search tech stack..." />
          <p className="text-xs text-slate-500">{filteredTechStacks.length} of {techStacks.length} tech stack</p>
        </div>
        <Table className="min-w-[640px]" containerClassName="-mx-5 sm:-mx-6 px-5 sm:px-6 w-auto">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>Tech Stack</TableHead>
              <TableHead>Projects</TableHead>
              <TableHead>Sort Order</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginate(filteredTechStacks, Math.min(listPage.techstack, pageCount(filteredTechStacks))).map((t) => (
              <TableRow key={t.id || t.name}>
                <TableCell>
                  <div className="flex items-center gap-3 min-w-0">
                    <img src={techIconSrc(t.icon)} alt={t.name} loading="lazy" className="w-12 h-12 shrink-0 object-contain rounded-lg border border-slate-200 bg-slate-50 p-1.5" />
                    <span className="font-medium text-slate-800 truncate">{t.name}</span>
                  </div>
                </TableCell>
                <TableCell><Badge variant="outline">{projectCountForTech(projects, t.name)} projects</Badge></TableCell>
                <TableCell className="text-slate-500">{t.sort_order ?? "—"}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => { startEditTech(t); setFormView("techstack"); scrollContentTop(); }} className="px-4 min-h-[40px] rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition text-sm font-medium">Edit</button>
                    <button onClick={() => deleteTech(t)} className="px-4 min-h-[40px] rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition text-sm font-medium">Delete</button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {filteredTechStacks.length === 0 && <p className="text-slate-500 py-4">No matching tech stack entries.</p>}
        <Pagination page={Math.min(listPage.techstack, pageCount(filteredTechStacks))} total={pageCount(filteredTechStacks)} count={filteredTechStacks.length} onPage={setPageFor("techstack")} />
      </div>
      </>)}
      </>)}
      {(activeSection === "education" || activeSection === "experience") && (() => {
        const key = activeSection;
        const cfg = RESUME_CONFIG[key];
        const items = filteredResume(key);
        const all = resumeData[key].items;
        const inputCls = "w-full p-3 min-h-[48px] text-base sm:text-sm rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60 transition";
        if (formView === key) return (
      <div className="scroll-mt-24 bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center gap-3 mb-5">
          <button type="button" onClick={() => { resetResumeForm(); setFormView(null); }} className="px-4 min-h-[40px] rounded-lg bg-white border border-slate-200 hover:bg-slate-100 transition text-sm font-medium">← Back</button>
          <h2 className="text-lg font-semibold text-slate-800">{editingResumeId ? `Edit ${cfg.label}` : `Add ${cfg.label}`}</h2>
        </div>
        <form onSubmit={(e) => onSaveResume(e, key)} className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-slate-600 mb-1">{cfg.titleLabel}</label>
            <input type="text" value={resumeForm.title} onChange={(e)=>setResumeForm({...resumeForm, title:e.target.value})} required className={inputCls} placeholder={cfg.titlePh} />
          </div>
          <div>
            <label className="block text-sm text-slate-600 mb-1">{cfg.orgLabel}</label>
            <input type="text" value={resumeForm.organization} onChange={(e)=>setResumeForm({...resumeForm, organization:e.target.value})} className={inputCls} placeholder={cfg.orgPh} />
          </div>
          <div>
            <label className="block text-sm text-slate-600 mb-1">Period</label>
            <input type="text" value={resumeForm.period} onChange={(e)=>setResumeForm({...resumeForm, period:e.target.value})} className={inputCls} placeholder="2020 — Present" />
          </div>
          {cfg.hasGpa && (
          <div>
            <label className="block text-sm text-slate-600 mb-1">GPA / IPK</label>
            <input type="text" inputMode="decimal" value={resumeForm.gpa} onChange={(e)=>setResumeForm({...resumeForm, gpa:e.target.value})} className={inputCls} placeholder="3.85 / 4.00" />
          </div>
          )}
          <div>
            <label className="block text-sm text-slate-600 mb-1">Sort Order</label>
            <input type="number" value={resumeForm.sort_order} onChange={(e)=>setResumeForm({...resumeForm, sort_order:e.target.value})} className={inputCls} placeholder="1" />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm text-slate-600 mb-1">{cfg.logoLabel}</label>
            <input id="resume-logo-input" type="file" accept="image/*"
              className="w-full min-h-[48px] text-sm file:mr-3 file:min-h-[44px] file:px-4 file:rounded-lg file:border-0 file:bg-slate-100 file:text-slate-700 hover:file:bg-slate-200 file:cursor-pointer cursor-pointer"
              onChange={(e)=>{ const file=e.target.files?.[0]||null; setResumeLogo(file); setResumeLogoRemoved(false); if (resumeLogoPreview && resumeLogoPreview.startsWith("blob:")) URL.revokeObjectURL(resumeLogoPreview); if (file) setResumeLogoPreview(URL.createObjectURL(file)); else if (!editingResumeId) setResumeLogoPreview(""); }} />
            {resumeLogoPreview && (
              <div className="mt-3 flex items-center gap-3">
                <img src={resumeLogoPreview} alt="logo preview" className="h-16 max-w-[160px] object-contain rounded-lg border border-slate-200 bg-slate-50 p-2" />
                <button type="button" onClick={() => { setResumeLogo(null); setResumeLogoRemoved(true); if (resumeLogoPreview.startsWith("blob:")) URL.revokeObjectURL(resumeLogoPreview); setResumeLogoPreview(""); const input = document.getElementById('resume-logo-input'); if (input) input.value = ""; }} className="px-4 min-h-[40px] rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition text-sm font-medium">Remove logo</button>
              </div>
            )}
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm text-slate-600 mb-1">Description</label>
            <textarea rows={6} value={resumeForm.description} onChange={(e)=>setResumeForm({...resumeForm, description:e.target.value})} className={`${inputCls} min-h-[160px] resize-y leading-relaxed`} placeholder="Short description..." />
          </div>
          <div className="md:col-span-2">
            <button type="submit" disabled={isSavingResume} className="relative px-6 py-3 min-h-[48px] rounded-xl overflow-hidden text-white disabled:opacity-60 group active:scale-[.98] transition">
              <span className="absolute inset-0 bg-gradient-to-r from-[#2563eb] via-[#06b6d4] to-[#14b8a6]" />
              <span className="relative z-10">{isSavingResume ? 'Saving...' : (editingResumeId ? `Update ${cfg.label}` : `Save ${cfg.label}`)}</span>
            </button>
            <button type="button" onClick={() => { resetResumeForm(); setFormView(null); }} className="ml-3 px-6 py-3 min-h-[48px] rounded-xl bg-white border border-slate-200 hover:bg-slate-100 transition">Cancel</button>
          </div>
        </form>
      </div>
        );
        return (
      <div className="bg-white shadow-sm rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-semibold text-slate-800">{cfg.label}</h2>
          <button type="button" onClick={() => { resetResumeForm(); setFormView(key); scrollContentTop(); }} className="inline-flex items-center gap-1.5 px-5 min-h-[44px] rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition"><Plus className="w-4 h-4" /> Add {cfg.label}</button>
        </div>
        {resumeData[key].missing && (
          <div className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-600">
            The <code className="px-1 rounded bg-white">{cfg.table}</code> table does not exist yet. Run the SQL in <code className="px-1 rounded bg-white">docs/education-experience.sql</code> once in the Supabase SQL Editor; after that, CRUD here appears directly as the timeline on the public page.
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <SearchInput value={search[key]} onChange={setSearchFor(key)} placeholder={`Search ${cfg.label.toLowerCase()}...`} />
          <p className="text-xs text-slate-500">{items.length} of {all.length} {cfg.label.toLowerCase()}</p>
        </div>
        <Table className="min-w-[720px]" containerClassName="-mx-5 sm:-mx-6 px-5 sm:px-6 w-auto">
          <TableHeader>
            <TableRow className="hover:bg-transparent">
              <TableHead>{cfg.titleLabel}</TableHead>
              <TableHead>{cfg.orgLabel}</TableHead>
              <TableHead>Period</TableHead>
              {cfg.hasGpa && <TableHead>GPA</TableHead>}
              <TableHead>Sort Order</TableHead>
              <TableHead className="text-right">Action</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginate(items, Math.min(listPage[key], pageCount(items))).map((it) => (
              <TableRow key={it.id}>
                <TableCell><span className="font-medium text-slate-800">{it.title}</span></TableCell>
                <TableCell className="text-slate-500">
                  <span className="flex items-center gap-2.5">
                    {it.logo
                      ? <img src={it.logo} alt={it.organization || cfg.label} loading="lazy" className="h-10 max-w-[72px] shrink-0 object-contain rounded-lg border border-slate-200 bg-slate-50 p-1" />
                      : <span className="w-10 h-10 shrink-0 rounded-lg border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-xs font-semibold text-slate-400">{(it.organization || "?").trim().charAt(0).toUpperCase() || "?"}</span>}
                    {it.organization || "—"}
                  </span>
                </TableCell>
                <TableCell>{it.period ? <Badge variant="outline">{it.period}</Badge> : "—"}</TableCell>
                {cfg.hasGpa && <TableCell>{it.gpa ? <Badge variant="success">GPA {it.gpa}</Badge> : "—"}</TableCell>}
                <TableCell className="text-slate-500">{it.sort_order ?? "—"}</TableCell>
                <TableCell>
                  <div className="flex justify-end gap-2">
                    <button onClick={() => { startEditResume(it); setFormView(key); scrollContentTop(); }} className="px-4 min-h-[40px] rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition text-sm font-medium">Edit</button>
                    <button onClick={() => deleteResume(key, it)} className="px-4 min-h-[40px] rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition text-sm font-medium">Delete</button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {items.length === 0 && <p className="text-slate-500 py-4">{all.length === 0 ? `No ${cfg.label.toLowerCase()} entries yet. Click Add ${cfg.label} to add one.` : `No matching ${cfg.label.toLowerCase()} entries.`}</p>}
        <Pagination page={Math.min(listPage[key], pageCount(items))} total={pageCount(items)} count={items.length} onPage={setPageFor(key)} />
      </div>
        );
      })()}
            {activeSection === "hero" && (
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <h2 className="text-lg font-semibold text-slate-800">Hero Animation</h2>
                <p className="text-sm text-slate-500 mt-1">Add a hero by link or file upload — it joins the list below. Then choose which one is shown in the hero section of the public page.</p>
                <div className="mt-5 rounded-xl border border-dashed border-slate-300 p-4">
                  <p className="text-sm font-medium text-slate-800">Add to List</p>
                  <div className="mt-3 grid grid-cols-1 md:grid-cols-[1fr_220px_auto] gap-3">
                    <input value={heroLink} onChange={(e) => setHeroLink(e.target.value)} placeholder="Paste link (SVG / GIF / image / Lottie URL)"
                      className="min-h-[42px] rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-teal-500" />
                    <input value={heroLinkName} onChange={(e) => setHeroLinkName(e.target.value)} placeholder="Name (optional)"
                      className="min-h-[42px] rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-teal-500" />
                    <button type="button" disabled={savingHero || !heroLink.trim()} onClick={addHeroLink}
                      className="min-h-[42px] px-4 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition disabled:opacity-60">Add Link</button>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <label className={`inline-flex min-h-[40px] items-center px-4 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition text-sm font-medium cursor-pointer ${savingHero ? "opacity-60 pointer-events-none" : ""}`}>
                      {savingHero ? "Saving..." : "Upload SVG / GIF / Lottie"}
                      <input type="file" accept=".svg,.lottie,.json,.gif,.png,.jpg,.jpeg,.webp" className="hidden" onChange={(e) => { uploadHeroAnim(e.target.files?.[0]); e.target.value = ""; }} />
                    </label>
                    <span className="text-xs text-slate-500">SVG, GIF, PNG, JPG, WebP or Lottie (.lottie / .json). Added items stay in the list until you delete them.</span>
                  </div>
                </div>
                <div className="mt-5 overflow-x-auto rounded-xl border border-slate-200">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Preview</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {[...visibleHeroPresets(heroAnim), ...(heroAnim.items || [])].map((item) => {
                        const active = heroAnim.preset === item.id;
                        const isPreset = HERO_PRESETS.some((preset) => preset.id === item.id);
                        const typeLabel = item.type === "lottie" ? "Lottie" : (/\.gif($|[?#])/i.test(item.url) ? "GIF" : /\.svg($|[?#])/i.test(item.url) ? "SVG" : "Image");
                        return (
                          <TableRow key={item.id} className={active ? "bg-teal-50/60" : undefined}>
                            <TableCell>
                              <div className={HERO_PREVIEW_BOX_CLASS}>
                                {item.type === "lottie"
                                  ? <React.Suspense fallback={<div className="w-full h-full" aria-hidden="true" />}><DotLottieReact src={item.url} loop autoplay style={{ width: "100%", height: "100%" }} className={HERO_PREVIEW_MEDIA_CLASS} /></React.Suspense>
                                  : <img src={item.url} alt={item.name} loading="lazy" className={`${HERO_PREVIEW_MEDIA_CLASS} mix-blend-multiply`} />}
                              </div>
                            </TableCell>
                            <TableCell>
                              <p className="text-sm font-medium text-slate-800 break-words">{item.name}</p>
                              <p className="text-xs text-slate-500 break-all">{item.desc || item.url}</p>
                            </TableCell>
                            <TableCell><Badge variant="secondary">{typeLabel}{isPreset ? " · Preset" : ""}</Badge></TableCell>
                            <TableCell>{active ? <Badge>Active</Badge> : <span className="text-xs text-slate-400">—</span>}</TableCell>
                            <TableCell>
                              <div className="flex justify-end gap-2">
                                <button type="button" disabled={savingHero || active} onClick={() => chooseHeroItem(item)}
                                  className={`min-h-[40px] px-3 rounded-lg text-sm font-medium transition disabled:opacity-60 ${active ? "bg-teal-50 text-teal-700" : "bg-blue-600 text-white hover:bg-blue-700"}`}>
                                  {active ? "Active" : "Use This"}
                                </button>
                                <button type="button" disabled={savingHero} onClick={() => deleteHeroItem(item)}
                                  className="min-h-[40px] px-3 rounded-lg bg-red-50 text-red-600 text-sm font-medium hover:bg-red-100 transition disabled:opacity-60">Delete</button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                      {visibleHeroPresets(heroAnim).length + (heroAnim.items || []).length === 0 && (
                        <TableRow><TableCell colSpan={5} className="text-center text-sm text-slate-500 py-6">No hero animations in the list. Add one by link or upload above.</TableCell></TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
            {activeSection === "content" && (
              <div className="space-y-6">
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                  <h2 className="text-lg font-semibold text-slate-800">WhatsApp</h2>
                  <p className="text-sm text-slate-500 mt-1">WhatsApp number in international format without + (example 62812xxxxxxx); leave empty to hide the button.</p>
                  {siteContent?.extras && (
                    <ExtrasEditor extras={siteContent.extras} saving={savingContent === "extras"} onSave={(v) => saveContent("extras", v)} />
                  )}
                </div>
                {CONTENT_DEFS.map((def) => (
                  <ContentListEditor key={def.key} def={def} items={siteContent?.[def.key] || []}
                    saving={savingContent === def.key} onSave={saveContent} />
                ))}
              </div>
            )}
            {activeSection === "settings" && (
              <div className="space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <h2 className="text-lg font-semibold text-slate-800">Brand</h2>
                <p className="text-sm text-slate-500 mt-1">Header name (top left) and favicon — the same on the front end and in admin. The favicon is cropped to a circle automatically, works in light and dark mode, and fits every viewport.</p>
                <div className="mt-5 grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="block text-sm text-slate-600 mb-1">Header Name</label>
                    <div className="flex gap-2">
                      <input value={brandName} onChange={(e) => setBrandName(e.target.value)} placeholder="Ali" className="flex-1 min-w-0 px-3 min-h-[40px] rounded-lg border border-slate-200 text-sm" />
                      <button type="button" disabled={savingBrand} onClick={saveBrandName} className="px-4 min-h-[40px] rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition disabled:opacity-50">Save</button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm text-slate-600 mb-1">Favicon</label>
                    <div className="flex items-center gap-3">
                      {brandFavicon && (
                        <span className="flex items-center gap-2" title="Favicon preview: light and dark mode">
                          <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-white"><img src={brandFavicon} alt="favicon preview light mode" className="brand-favicon h-10 w-10 rounded-full object-cover" /></span>
                          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900"><img src={brandFavicon} alt="favicon preview dark mode" className="brand-favicon h-10 w-10 rounded-full object-cover" /></span>
                        </span>
                      )}
                      <input type="file" accept="image/*,.ico,.svg" disabled={savingBrand} onChange={(e) => { uploadBrandFavicon(e.target.files?.[0]); e.target.value = ""; }} className="text-sm min-w-0" />
                      {brandFavicon && <button type="button" disabled={savingBrand} onClick={removeBrandFavicon} className="px-3 min-h-[40px] rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition text-sm font-medium disabled:opacity-50">Remove</button>}
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6">
                <h2 className="text-lg font-semibold text-slate-800">GitHub Username</h2>
                <p className="text-sm text-slate-500 mt-1">Author used by Sync GitHub PRs and the GitHub Project auto-fetch.</p>
                <div className="mt-3 flex gap-2">
                  <input value={githubUsername} onChange={(e) => setGithubUsername(e.target.value)} placeholder="ghozali25" className="flex-1 p-3 min-h-[48px] rounded-xl bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-400/60" />
                  <button type="button" onClick={async () => { const name = githubUsername.trim(); const error = await saveSiteSetting("github_username", name); if (error) { Swal.fire("Error", "Failed to save GitHub username.", "error"); return; } setSiteSettings((prev) => ({ ...prev, github_username: name })); Swal.fire("Saved", "GitHub username updated.", "success"); }} className="px-5 min-h-[48px] rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition">Save</button>
                </div>
                <h2 className="text-lg font-semibold text-slate-800 mt-8">Show on Front End</h2>
                <p className="text-sm text-slate-500 mt-1">On = the section is shown on the public page, off = hidden. Changes are saved immediately.</p>
                {settingsMissing && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-slate-600">
                    The <code className="px-1 rounded bg-white">site_settings</code> table does not exist yet. Run the SQL in <code className="px-1 rounded bg-white">docs/site-settings.sql</code> once in the Supabase SQL Editor; after that, the toggles here apply directly to the public page.
                  </div>
                )}
                {["Page Sections", "Portfolio Tabs"].map((group) => (
                  <div key={group} className="mt-6">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 pb-2">{group}</p>
                    <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
                      {SECTION_DEFS.filter((d) => d.group === group).map((d) => {
                        const on = siteSettings[d.key] !== false;
                        return (
                          <div key={d.key} className="flex items-center gap-4 px-4 py-3.5 bg-white">
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-slate-800">{d.label}</p>
                              <p className="text-xs text-slate-500">{d.desc}</p>
                            </div>
                            <span className={`text-xs font-semibold ${on ? "text-teal-600" : "text-slate-400"}`}>{on ? "Shown" : "Hidden"}</span>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={on}
                              aria-label={`${d.label}: ${on ? "shown" : "hidden"}`}
                              disabled={savingSetting === d.key}
                              onClick={() => toggleSiteSetting(d.key)}
                              className={`relative shrink-0 w-12 h-7 rounded-full transition-colors disabled:opacity-50 ${on ? "bg-gradient-to-r from-blue-600 to-teal-500" : "bg-slate-200"}`}
                            >
                              <span className={`absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all ${on ? "left-6" : "left-1"}`} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
              </div>
            )}
          </div></main>
        </div>
      </div>
      )}
    </div>
  );
};

export default Admin;
