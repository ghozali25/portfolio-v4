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
  const [bouncing, setBouncing] = useState(null);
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
    { id: "Home", label: "Home", icon: Home, visible: show("hero"), tint: "linear-gradient(145deg,#38bdf8,#2563eb)" },
    { id: "About", label: "About", icon: User, visible: show("about"), tint: "linear-gradient(145deg,#2dd4bf,#0f766e)" },
    { id: "Portofolio", label: "Portfolio", icon: FolderGit2, visible: show("portfolio"), tint: "linear-gradient(145deg,#60a5fa,#1d4ed8)" },
    { id: "Resume", label: "Resume", icon: FileText, visible: show("experience") || show("education"), tint: "linear-gradient(145deg,#5eead4,#0d9488)" },
    { id: "Contact", label: "Contact", icon: Mail, visible: show("contact") || show("clients"), tint: "linear-gradient(145deg,#22d3ee,#0369a1)" },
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
    key: s.id, label: s.label, icon: s.icon, tint: s.tint, active: active === s.id,
    onClick: () => { setBouncing(s.id); setTimeout(() => setBouncing(null), 650); goSection(s.id); },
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
    return baseIcon + 12 * t * t;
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
                className={`dock-item flex items-center justify-center rounded-[12px] ${bouncing === item.key ? "dock-bounce" : ""}`}
                ref={(el) => { itemRefs.current[i] = el; }}
                style={{ width: baseSize(), height: baseSize(), background: item.tint }}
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
            <React.Fragment key={item.key}>
            {i === items.length - 1 && items.length > 1 && <span className="dock-divider" aria-hidden="true" />}
            <button
              type="button" onClick={item.onClick}
              aria-label={item.label} title={item.label} className={cls}
            >
              {inner}
            </button>
            </React.Fragment>
          );
        })}
      </div>
    </nav>
  );
};

export default Dock;
