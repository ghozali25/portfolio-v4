import React, { useMemo, useState } from "react";
import { BarChart3, TrendingUp, CalendarRange, Sigma } from "lucide-react";
import SectionHeading from "./SectionHeading";

// Interactive mini dashboard: bukti data analyst yang bisa dicoba
// pengunjung langsung — ganti kategori/metrik, KPI + grafik batang
// + donut berubah real-time. Data contoh, murni frontend.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];
const DATA = {
  Retail: { revenue: [182, 196, 210, 198, 232, 258], orders: [1240, 1310, 1425, 1360, 1580, 1745] },
  "Food & Beverage": { revenue: [96, 104, 118, 126, 121, 139], orders: [2860, 3010, 3340, 3520, 3410, 3890] },
  Services: { revenue: [141, 138, 152, 167, 175, 191], orders: [420, 405, 448, 492, 515, 560] },
};
const CATEGORIES = ["All", ...Object.keys(DATA)];
const DONUT_COLORS = ["#2563eb", "#14b8a6", "#38bdf8"];

const MiniDashboard = () => {
  const [category, setCategory] = useState("All");
  const [metric, setMetric] = useState("revenue");

  const series = useMemo(() => {
    if (category !== "All") return DATA[category][metric];
    return MONTHS.map((_, i) =>
      Object.values(DATA).reduce((sum, d) => sum + d[metric][i], 0));
  }, [category, metric]);

  const total = series.reduce((a, b) => a + b, 0);
  const avg = total / series.length;
  const growth = ((series[series.length - 1] - series[0]) / series[0]) * 100;
  const bestIdx = series.indexOf(Math.max(...series));
  const max = Math.max(...series);

  const shares = Object.entries(DATA).map(([name, d], i) => ({
    name,
    value: d[metric].reduce((a, b) => a + b, 0),
    color: DONUT_COLORS[i],
  }));
  const shareTotal = shares.reduce((a, s) => a + s.value, 0);
  let donutOffset = 25; // mulai dari atas
  const donutSegments = shares.map((s) => {
    const pct = (s.value / shareTotal) * 100;
    const seg = { ...s, pct, dash: `${pct} ${100 - pct}`, offset: donutOffset };
    donutOffset -= pct;
    return seg;
  });

  const fmt = (v) => (metric === "revenue" ? `$${Math.round(v)}k` : Math.round(v).toLocaleString("en-US"));
  const kpis = [
    { label: metric === "revenue" ? "Total Revenue" : "Total Orders", value: fmt(total), icon: Sigma },
    { label: "Monthly Average", value: fmt(avg), icon: BarChart3 },
    { label: "Growth Jan → Jun", value: `${growth >= 0 ? "+" : ""}${growth.toFixed(1)}%`, icon: TrendingUp },
    { label: "Best Month", value: `${MONTHS[bestIdx]} · ${fmt(series[bestIdx])}`, icon: CalendarRange },
  ];

  const pill = (active) =>
    `rounded-full px-3.5 py-1.5 text-sm font-medium transition active:scale-95 ${
      active
        ? "bg-gradient-to-r from-[#2563eb] to-[#0d9488] text-white shadow-[0_6px_18px_rgba(20,184,166,0.35)]"
        : "border border-slate-300 dark:border-white/15 text-slate-600 dark:text-slate-300 hover:border-teal-400/60 hover:text-teal-600 dark:hover:text-teal-300"
    }`;

  return (
    <section id="Dashboard" className="md:px-[6%] xl:px-[10%] px-[5%] w-full py-16 sm:py-20 overflow-hidden">
      <SectionHeading
        title="Interactive Dashboard"
        subtitle="A live sample of my data work — switch the category or metric and watch it update."
      />

      <div
        className="mt-10 rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900/80 p-5 sm:p-7 shadow-xl"
        data-aos="fade-up"
      >
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((c) => (
            <button key={c} type="button" onClick={() => setCategory(c)} className={pill(category === c)}>
              {c}
            </button>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-slate-300 dark:bg-white/15 sm:block" aria-hidden="true" />
          {["revenue", "orders"].map((m) => (
            <button key={m} type="button" onClick={() => setMetric(m)} className={pill(metric === m)}>
              {m === "revenue" ? "Revenue" : "Orders"}
            </button>
          ))}
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-4">
              <kpi.icon className="h-5 w-5 text-teal-500" />
              <p className="mt-2 text-xl font-bold text-slate-900 dark:text-white sm:text-2xl">{kpi.value}</p>
              <p className="mt-0.5 text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{kpi.label}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_240px]">
          {/* Bar chart */}
          <div>
            <div className="flex h-48 items-end gap-2 sm:gap-3" role="img"
              aria-label={`${metric} by month for ${category}: ${series.map((v, i) => `${MONTHS[i]} ${fmt(v)}`).join(", ")}`}>
              {series.map((v, i) => (
                <div key={MONTHS[i]} className="flex flex-1 flex-col items-center gap-2">
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">{fmt(v)}</span>
                  <div
                    className={`w-full max-w-14 rounded-t-lg transition-all duration-700 ease-out ${
                      i === bestIdx
                        ? "bg-gradient-to-t from-[#0d9488] to-[#2dd4bf]"
                        : "bg-gradient-to-t from-[#2563eb] to-[#38bdf8]"
                    }`}
                    style={{ height: `${Math.max(6, (v / max) * 150)}px` }}
                  />
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">{MONTHS[i]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Donut share */}
          <div className="flex items-center gap-4 lg:flex-col lg:justify-center">
            <svg viewBox="0 0 42 42" className="h-32 w-32 shrink-0 -rotate-0" role="img" aria-label="Category share">
              <circle cx="21" cy="21" r="15.915" fill="none" strokeWidth="5"
                className="stroke-slate-200 dark:stroke-white/10" />
              {donutSegments.map((s) => (
                <circle
                  key={s.name} cx="21" cy="21" r="15.915" fill="none"
                  stroke={s.color} strokeWidth="5"
                  strokeDasharray={s.dash} strokeDashoffset={s.offset}
                  className="transition-all duration-700 ease-out"
                />
              ))}
            </svg>
            <ul className="space-y-1.5 text-sm">
              {donutSegments.map((s) => (
                <li key={s.name} className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} aria-hidden="true" />
                  {s.name}
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{s.pct.toFixed(0)}%</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-5 text-xs text-slate-400 dark:text-slate-500">
          Sample sales data for demonstration. In production I build this on Odoo, Power BI, Looker, or Tableau with your real data.
        </p>
      </div>
    </section>
  );
};

export default MiniDashboard;
