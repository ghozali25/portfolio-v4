import React, { useEffect, useState } from "react";
import {
  Home, User, FolderGit2, FileText, Mail,
} from "lucide-react";

// Dock navigation bawah ala macOS: menu saja, ikon membesar
// mengikuti kursor, tooltip di atas ikon. Di mobile dock ada di
// jangkauan jempol, jadi navigasi satu tangan tanpa hamburger.
const Dock = ({ settings = {} }) => {
  const [hover, setHover] = useState(-1);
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

  const scaleFor = (i) => {
    if (hover < 0) return 1;
    const d = Math.abs(i - hover);
    return d === 0 ? 1.35 : d === 1 ? 1.15 : 1;
  };

  return (
    <nav
      aria-label="Dock navigation"
      className="fixed bottom-3 left-1/2 -translate-x-1/2 z-50 max-w-[96vw]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div
        className="flex items-end gap-1 sm:gap-1.5 rounded-2xl border border-white/15 bg-slate-900/70 dark:bg-slate-900/70 px-2 py-2 shadow-[0_16px_40px_rgba(2,6,23,0.45)] backdrop-blur-xl"
        onMouseLeave={() => setHover(-1)}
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
                style={{
                  width: 40, height: 40,
                  transform: `scale(${scaleFor(i)})`,
                  transformOrigin: "bottom center",
                }}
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
              onMouseEnter={() => setHover(i)}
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
