import React, { useEffect, useRef, useState } from "react";
import {
  Settings, Blocks, ArrowUpCircle, BarChart3, LineChart, PlugZap,
  Wrench, Quote, ChevronDown, MessageCircle, Star,
} from "lucide-react";
import SectionHeading from "./SectionHeading";

const ICONS = { Settings, Blocks, ArrowUpCircle, BarChart3, LineChart, PlugZap, Wrench };

const wrap = "md:px-[6%] xl:px-[10%] px-[5%] w-full py-16 sm:py-20 overflow-hidden";
const card = "rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-6 hover:border-teal-400/40 hover:-translate-y-1 transition-all duration-300";

export function Services({ items = [] }) {
  if (!items.length) return null;
  return (
    <section id="Services" className={wrap}>
      <SectionHeading title="Services" subtitle="What I can build and improve for your business." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
        {items.map((s, i) => {
          const Icon = ICONS[s.icon] || Wrench;
          return (
            <div key={i} className={card} data-aos="fade-up" data-aos-delay={(i % 3) * 110}>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#2563eb] to-[#14b8a6] flex items-center justify-center">
                <Icon className="w-6 h-6 text-white" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-white">{s.title}</h3>
              <p className="mt-2 text-sm text-gray-400 leading-relaxed">{s.desc}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Counter({ value, suffix }) {
  const ref = useRef(null);
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf;
    const io = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      const start = performance.now(), dur = 1400, target = Number(value) || 0;
      const tick = (t) => {
        const p = Math.min(1, (t - start) / dur);
        setShown(Math.round(target * (1 - Math.pow(1 - p, 3))));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [value]);
  return <span ref={ref}>{shown}{suffix || ""}</span>;
}

export function StatsCounter({ stats = [] }) {
  if (!stats.length) return null;
  return (
    <section className="md:px-[6%] xl:px-[10%] px-[5%] w-full pb-4" aria-label="Key numbers">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm px-4 py-6">
        {stats.map((s, i) => (
          <div key={i} className="text-center">
            <p className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-[#2563eb] to-[#14b8a6] bg-clip-text text-transparent">
              <Counter value={s.value} suffix={s.suffix} />
            </p>
            <p className="mt-1 text-xs sm:text-sm text-gray-400">{s.label}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Process({ items = [] }) {
  if (!items.length) return null;
  return (
    <section id="Process" className={wrap}>
      <SectionHeading title="How I Work" subtitle="A clear process from first message to go-live and support." />
      <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mt-10">
        {items.map((s, i) => (
          <li key={i} className={card} data-aos="fade-up" data-aos-delay={i * 90}>
            <p className="text-3xl font-bold bg-gradient-to-r from-[#2563eb] to-[#14b8a6] bg-clip-text text-transparent">
              {String(i + 1).padStart(2, "0")}
            </p>
            <h3 className="mt-3 font-semibold text-white">{s.title}</h3>
            <p className="mt-2 text-sm text-gray-400 leading-relaxed">{s.desc}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Testimonials({ items = [] }) {
  if (!items.length) return null;
  return (
    <section id="Testimonials" className={wrap}>
      <SectionHeading title="Testimonials" subtitle="What clients and colleagues say about working with me." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 mt-10">
        {items.map((t, i) => (
          <figure key={i} className={card} data-aos="fade-up" data-aos-delay={(i % 3) * 110}>
            <Quote className="w-6 h-6 text-teal-400" />
            <blockquote className="mt-3 text-sm text-gray-300 leading-relaxed">{t.quote}</blockquote>
            <figcaption className="mt-4 flex items-center gap-3">
              {t.avatar
                ? <img src={t.avatar} alt={t.name} loading="lazy" className="w-11 h-11 rounded-full object-cover border border-white/10" />
                : <span className="w-11 h-11 rounded-full bg-gradient-to-br from-[#2563eb] to-[#14b8a6] flex items-center justify-center text-white font-semibold">{(t.name || "?").slice(0, 1)}</span>}
              <span className="min-w-0">
                <span className="block font-semibold text-white truncate">{t.name}</span>
                <span className="block text-xs text-gray-400 truncate">{t.role}{t.company ? ` · ${t.company}` : ""}</span>
              </span>
              {Number(t.rating) > 0 && (
                <span className="ml-auto flex shrink-0" aria-label={`${t.rating} of 5 stars`}>
                  {Array.from({ length: Math.min(5, Number(t.rating)) }).map((_, j) => (
                    <Star key={j} className="w-4 h-4 text-amber-400 fill-amber-400" />
                  ))}
                </span>
              )}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

export function Faq({ items = [] }) {
  const [open, setOpen] = useState(0);
  if (!items.length) return null;
  return (
    <section id="Faq" className={wrap}>
      <SectionHeading title="Frequently Asked Questions" subtitle="Quick answers before we start working together." />
      <div className="max-w-3xl mx-auto mt-10 space-y-3">
        {items.map((f, i) => (
          <div key={i} className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm overflow-hidden">
            <button
              type="button"
              onClick={() => setOpen(open === i ? -1 : i)}
              aria-expanded={open === i}
              className="w-full flex items-center justify-between gap-4 text-left px-5 py-4 font-medium text-white"
            >
              {f.q}
              <ChevronDown className={`w-5 h-5 shrink-0 text-teal-400 transition-transform duration-300 ${open === i ? "rotate-180" : ""}`} />
            </button>
            {open === i && <p className="px-5 pb-5 text-sm text-gray-400 leading-relaxed">{f.a}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}

export function WhatsAppButton({ number }) {
  const digits = String(number || "").replace(/[^0-9]/g, "");
  if (!digits) return null;
  return (
    <a
      href={`https://wa.me/${digits}?text=${encodeURIComponent("Hello Ahmad, I saw your portfolio and would like to discuss a project.")}`}
      target="_blank" rel="noopener noreferrer"
      aria-label="Chat on WhatsApp" title="Chat on WhatsApp"
      className="fixed bottom-20 right-5 z-50 w-12 h-12 rounded-full bg-[#25d366] text-white shadow-lg flex items-center justify-center hover:-translate-y-0.5 transition-transform"
    >
      <MessageCircle className="w-6 h-6" />
    </a>
  );
}
