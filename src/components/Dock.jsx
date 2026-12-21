import React, { useEffect, useRef, useState } from "react";
import {
  Home, User, FolderGit2, FileText, Mail,
} from "lucide-react";

// Dock navigation bawah ala macOS: menu saja, ikon membesar
// mengikuti kursor, label teks polos di BAWAH dock (seperti
// "Opened Editor" di apple-dock-06). Di mobile dock ada di
// jangkauan jempol, jadi navigasi satu tangan tanpa hamburger.
const Dock = ({ settings = {} }) => {
  const [mouseX, setMouseX] = useState(null);
  const itemRefs = useRef([]);
  const [active, setActive] = useState("Home");
  const [bouncing, setBouncing] = useState(null);
  // Label bawah dock state-driven (bukan CSS hover saja): desktop
  // berganti saat hover/focus, mobile saat tap dan bertahan sesaat
  // sesudahnya — touch tidak punya hover. Tanpa hover/tap, label
  // menampilkan seksi aktif, seperti "Opened Editor" di dock-06.
  const [tip, setTip] = useState(null);
  const tipTimer = useRef(null);
  const showTip = (key, holdMs = 0) => {
    if (tipTimer.current) clearTimeout(tipTimer.current);
    setTip(key);
    if (holdMs > 0) {
      tipTimer.current = setTimeout(() => setTip(null), holdMs);
    }
  };
  const hideTip = () => {
    if (tipTimer.current) clearTimeout(tipTimer.current);
    setTip(null);
  };
  useEffect(() => () => {
    if (tipTimer.current) clearTimeout(tipTimer.current);
  }, []);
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

  // Tint khas tiap app seperti apple-dock-06: tiap ikon punya warna
  // gradiennya sendiri (bukan satu keluarga warna), glyph Lucide
  // putih di atas tile squircle glossy.
  const sections = [
    { id: "Home", label: "Home", icon: Home, visible: show("hero"), tint: "linear-gradient(160deg,#4cc3ff,#0a6cff)" },
    { id: "About", label: "About", icon: User, visible: show("about"), tint: "linear-gradient(160deg,#5ee06e,#12b76a)" },
    { id: "Portofolio", label: "Portfolio", icon: FolderGit2, visible: show("portfolio"), tint: "linear-gradient(160deg,#5b8cff,#2f4bff)" },
    { id: "Resume", label: "Resume", icon: FileText, visible: show("experience") || show("education"), tint: "linear-gradient(160deg,#ffb340,#ff7a1a)" },
    { id: "Contact", label: "Contact", icon: Mail, visible: show("contact") || show("clients"), tint: "linear-gradient(160deg,#ff7a8a,#f43f5e)" },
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
    onClick: () => { showTip(s.id, 1400); setBouncing(s.id); setTimeout(() => setBouncing(null), 650); goSection(s.id); },
  }));

  // Magnification ala macOS: HANYA ikon yang membesar mulus mengikuti
  // jarak kursor ke tengah ikon (bukan lompat per item). Tile/border
  // dock tetap ukuran dasarnya, tidak ikut membesar — seperti di Mac.
  const baseSize = () =>
    typeof window !== "undefined" && window.innerWidth < 640 ? 40 : 44;
  const iconSizeFor = (i) => {
    // Glyph ~50% tile seperti apple-dock-06 (44px -> ikon 22px).
    const baseIcon = 22;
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
      className="fixed bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-[96vw] flex flex-col items-center md:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div
        className="dock-glass flex items-end gap-1.5 sm:gap-2 rounded-[22px] px-2.5 py-2"
        onMouseMove={(e) => setMouseX(e.clientX)}
        onMouseLeave={() => { setMouseX(null); hideTip(); }}
      >
        {items.map((item, i) => {
          const Icon = item.icon;
          const inner = (
            <>
              <span
                className={`dock-item flex items-center justify-center rounded-[13px] ${bouncing === item.key ? "dock-bounce" : ""}`}
                ref={(el) => { itemRefs.current[i] = el; }}
                style={{ width: baseSize(), height: baseSize(), background: item.tint }}
              >
                <Icon
                  className="dock-glyph transition-all duration-200"
                  strokeWidth={2.2}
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
              onMouseEnter={() => showTip(item.key)}
              onMouseLeave={hideTip}
              onFocus={() => showTip(item.key)}
              onBlur={hideTip}
              onPointerDown={() => showTip(item.key, 1400)}
              aria-label={item.label} className={cls}
            >
              {inner}
            </button>
            </React.Fragment>
          );
        })}
      </div>
      {/* Label teks polos di bawah dock, persis "Opened Editor"
          apple-dock-06: tanpa pill, tanpa panah, rata tengah. */}
      <div className="dock-label" role="tooltip" aria-live="polite">
        {(items.find((item) => item.key === tip) || items.find((item) => item.active) || items[0])?.label}
      </div>
    </nav>
  );
};

export default Dock;
