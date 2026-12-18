import React, { useEffect, useRef, useState } from "react";
import {
  Home, User, FolderGit2, FileText, Mail,
} from "lucide-react";

// Dock navigation bawah ala macOS: menu saja, ikon membesar
// mengikuti kursor, tooltip di atas ikon. Di mobile dock ada di
// jangkauan jempol, jadi navigasi satu tangan tanpa hamburger.
const Dock = ({ settings = {} }) => {
  const [mouseX, setMouseX] = useState(null);
  const itemRefs = useRef([]);
  const [active, setActive] = useState("Home");
  const show = (key) => settings[key] !== false;

  const goSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      window.scrollTo({ top: el.offsetTop - 80, behavior: "smooth" });
    } else {
      // Dari halaman detail proyek: kembali ke home lalu App
      // men-scroll ke seksi tujuan (deep-link hash).
      window.location.hash = `#${id}`;
    }
  };

  const sections = [
    { id: "Home", label: "Home", icon: Home, visible: show("hero") },
    { id: "About", label: "About", icon: User, visible: show("about") },
    { id: "Portofolio", label: "Portfolio", icon: FolderGit2, visible: show("portfolio") },
    { id: "Resume", label: "Resume", icon: FileText, visible: show("experience") || show("education") },
    { id: "Contact", label: "Contact", icon: Mail, visible: show("contact") || show("clients") },
  ].filter((s) => s.visible);

  useEffect(() => {
    const onScroll = () => {
      const mid = window.scrollY + window.innerHeight / 3;
      let current = "Home";
      sections.forEach((s) => {
        const el = document.getElementById(s.id);
        if (el && el.offsetTop <= mid) current = s.id;
      });
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sections.map((s) => s.id).join(",")]);

  const items = sections.map((s) => ({
    key: s.id, label: s.label, icon: s.icon, active: active === s.id,
    onClick: () => goSection(s.id),
  }));

  // Magnification ala macOS: ukuran ikon membesar mulus mengikuti
  // jarak kursor ke tengah ikon (bukan lompat per item).
  const sizeFor = (i) => {
    const base = 44;
    if (mouseX === null || !itemRefs.current[i]) return base;
    const rect = itemRefs.current[i].getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const dist = Math.abs(mouseX - center);
    const range = 90;
    if (dist > range) return base;
    const t = 1 - dist / range;
    return base + 26 * t * t;
  };

  return (
    <nav
      aria-label="Dock navigation"
      className="fixed bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[96vw]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div
        className="dock-glass flex items-end gap-1.5 sm:gap-2 rounded-[22px] px-2.5 py-2"
        onMouseMove={(e) => setMouseX(e.clientX)}
        onMouseLeave={() => setMouseX(null)}
      >
        {items.map((item, i) => {
          const Icon = item.icon;
          const inner = (
            <>
              <span className="dock-tooltip" role="tooltip">{item.label}</span>
              <span
                className={`flex items-center justify-center rounded-xl transition-all duration-200 ${
                  item.active
                    ? "bg-gradient-to-br from-[#2563eb] to-[#14b8a6] text-white shadow-[0_6px_18px_rgba(20,184,166,0.45)]"
                    : "bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white"
                }`}
                ref={(el) => { itemRefs.current[i] = el; }}
                style={{ width: sizeFor(i), height: sizeFor(i) }}
              >
                <Icon className="h-5 w-5" />
              </span>
              <span className={`mt-1 h-1 w-1 rounded-full ${item.active ? "bg-teal-400" : "bg-transparent"}`} aria-hidden="true" />
            </>
          );
          const cls = "group relative flex flex-col items-center justify-end outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-xl";
          return (
            <button
              key={item.key} type="button" onClick={item.onClick}
              aria-label={item.label} title={item.label} className={cls}
            >
              {inner}
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default Dock;
