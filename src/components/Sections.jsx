import React, { useEffect, useState } from "react";
import { Quote, ChevronDown, MessageCircle, Star } from "lucide-react";
import SectionHeading from "./SectionHeading";
import { DEFAULT_TECH_STACKS, fetchTechStacks, techIconSrc } from "../lib/techStack";

const wrap = "md:px-[6%] xl:px-[10%] px-[5%] w-full py-16 sm:py-20 overflow-hidden";
const card = "rounded-2xl border border-white/10 bg-white/5 backdrop-blur-sm p-6 hover:border-teal-400/40 hover:-translate-y-1 transition-all duration-300";

// Tech Stack marquee di bawah hero. Data dari tabel tech_stack
// (menu Tech Stack di admin); seed lib/techStack.js hanya fallback.
export function TechMarquee() {
  const [items, setItems] = useState(DEFAULT_TECH_STACKS);
  useEffect(() => {
    let alive = true;
    fetchTechStacks().then(({ items }) => { if (alive && items.length) setItems(items); });
    return () => { alive = false; };
  }, []);
  if (!items.length) return null;
  const row = (hidden) => (
    <div className="tech-marquee-track" aria-hidden={hidden || undefined}>
      {items.map((stack) => (
        <span key={`${hidden ? "dup-" : ""}${stack.id || stack.name}`}
          className="mx-3 inline-flex shrink-0 items-center gap-2.5 rounded-full border border-white/10 bg-white/5 backdrop-blur-sm px-4 py-2">
          {stack.icon && (
            <img src={techIconSrc(stack.icon)} alt="" loading="lazy" className="h-6 w-6 object-contain"
              onError={(e) => {
                // Ikon dari DB rusak: coba ikon static bawaan nama yang sama,
                // kalau tetap gagal sembunyikan (jangan tampil broken image).
                const seed = DEFAULT_TECH_STACKS.find(
                  (d) => d.name.toLowerCase() === String(stack.name || "").toLowerCase());
                const fallback = seed ? techIconSrc(seed.icon) : "";
                if (fallback && !e.currentTarget.src.endsWith(fallback.replace(/^\./, ""))) {
                  e.currentTarget.src = fallback;
                } else {
                  e.currentTarget.style.display = "none";
                }
              }} />
          )}
          <span className="text-sm font-medium text-slate-200 whitespace-nowrap">{stack.name}</span>
        </span>
      ))}
    </div>
  );
  return (
    <section aria-label="Tech stack" className="w-full overflow-hidden pb-24 pt-0 sm:pb-8 sm:pt-1">
      <div className="tech-marquee flex">
        {row(false)}
        {row(true)}
      </div>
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
      className="fixed bottom-24 right-4 z-50 w-12 h-12 rounded-full bg-[#25d366] text-white shadow-lg flex items-center justify-center hover:-translate-y-0.5 transition-transform"
    >
      <MessageCircle className="w-6 h-6" />
    </a>
  );
}
