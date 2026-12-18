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

  // Magnification ala macOS: HANYA ikon yang membesar mulus mengikuti
  // jarak kursor ke tengah ikon (bukan lompat per item). Tile/border
  // dock tetap ukuran dasarnya, tidak ikut membesar — seperti di Mac.
  const baseSize = () =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 40 : 44;
  const iconSizeFor = (i) => {
    const baseIcon = 20;
    // Mobile/touch: semua ikon sama besar seperti Mac saat diam.
    // Magnification hanya untuk kursor hover desktop.
    if (typeof window === "undefined" || window.innerWidth < 640) return baseIcon;
    if (mouseX === null || !itemRefs.current[i]) return baseIcon;
    const rect = itemRefs.current[i].getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const dist = Math.abs(mouseX - center);
    const range = 90;
    if (dist > range) return baseIcon;
    const t = 1 - dist / range;
    return baseIcon + 14 * t * t;
  };

  return (
    <nav
      aria-label="Dock navigation"
      className="fixed bottom-5 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 max-w-[96vw]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div
        className="dock-glass flex items-end gap-1 sm:gap-1.5 rounded-[20px] px-2 py-1.5"
        onMouseMove={(e) => setMouseX(e.clientX)}
        onMouseLeave={() => setMouseX(null)}
      >
        {items.map((item, i) => {
          const Icon = item.icon;
          const inner = (
            <>
              <span className="dock-tooltip" role="tooltip">{item.label}</span>
              <span
                className={`dock-item flex items-center justify-center rounded-[13px] max-sm:!bg-transparent transition-all duration-200 ${
                  item.active ? "dock-item-active" : ""
                }`}
                ref={(el) => { itemRefs.current[i] = el; }}
                style={{ width: baseSize(), height: baseSize() }}
              >
                <Icon
                  className="transition-all duration-200"
                  style={{ width: iconSizeFor(i), height: iconSizeFor(i) }}
                />
              </span>
              <span className={`dock-dot mt-0.5 h-1 w-1 rounded-full ${item.active ? "dock-dot-active" : ""}`} aria-hidden="true" />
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
