import React, { useEffect, useState } from "react";
import {
  Home, User, FolderGit2, FileText, Mail, Search, Sun, Moon, Github, Linkedin,
} from "lucide-react";

// Dock navigation bawah ala macOS: ikon membesar mengikuti kursor,
// tooltip di atas ikon. Di mobile dock ada di jangkauan jempol,
// jadi navigasi satu tangan tanpa membuka menu hamburger.
const OdooIcon = ({ className }) => (
  <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor" className={className} aria-hidden="true">
    <path d="M21.1002 15.7957c-1.6015 0-2.8997-1.2983-2.8997-2.8998s1.2983-2.8997 2.8997-2.8997c1.6015 0 2.8998 1.2982 2.8998 2.8997 0 1.5999-1.2979 2.8998-2.8998 2.8998zm0-1.2c.9388.0006 1.7003-.7601 1.7008-1.6989.0004-.9388-.7602-1.7003-1.699-1.7007h-.0018c-.9388.0004-1.6994.7619-1.699 1.7007.0005.9381.761 1.6985 1.699 1.699zm-6.0655 1.2c-1.6014 0-2.8997-1.2983-2.8997-2.8998s1.2983-2.8997 2.8997-2.8997c1.6015 0 2.8998 1.2982 2.8998 2.8997 0 1.5999-1.2999 2.8998-2.8998 2.8998zm0-1.2c.9389.0006 1.7003-.7601 1.7008-1.6989.0005-.9388-.7602-1.7003-1.699-1.7007h-.0018c-.9388.0004-1.6994.7619-1.699 1.7007.0005.9381.761 1.6985 1.699 1.699zM11.865 12.858c0 1.6199-1.2979 2.9378-2.8977 2.9378s-2.8998-1.314-2.8998-2.9358 1.1799-2.8597 2.8998-2.8597c.6359 0 1.2239.134 1.6998.484v-1.68a.6.6 0 0 1 1.2 0v4.0537h-.002zm-2.8977 1.7399c.9388.0005 1.7002-.7602 1.7007-1.699.0005-.9388-.7602-1.7003-1.699-1.7007h-.0017c-.9389.0004-1.6995.7619-1.699 1.7007.0004.9381.7608 1.6985 1.699 1.699zm-6.0675 1.1979C1.2983 15.7957 0 14.4974 0 12.8959s1.2983-2.8997 2.8998-2.8997 2.8997 1.2982 2.8997 2.8997c0 1.5999-1.2999 2.8998-2.8998 2.8998zm0-1.2c.9388.0006 1.7002-.7601 1.7007-1.699.0005-.9387-.7602-1.7002-1.699-1.7006h-.0017c-.9388.0004-1.6995.7619-1.699 1.7007.0004.9381.7608 1.6985 1.699 1.699z" />
  </svg>
);

const Dock = ({ theme = "dark", onToggleTheme, settings = {} }) => {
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

  const items = [
    ...sections.map((s) => ({
      key: s.id, label: s.label, icon: s.icon, active: active === s.id,
      onClick: () => goSection(s.id),
    })),
    { key: "sep1", separator: true },
    { key: "github", label: "GitHub", icon: Github, href: "https://github.com/ghozali25" },
    { key: "linkedin", label: "LinkedIn", icon: Linkedin, href: "https://www.linkedin.com/in/ahmadghozali25/" },
    { key: "odoo", label: "Odoo Apps Store", icon: OdooIcon, wide: true, href: "https://apps.odoo.com/apps/modules/browse?author=Ahmad%20Ghozali" },
    { key: "sep2", separator: true },
    {
      key: "search", label: "Search (Ctrl+K)", icon: Search,
      onClick: () => window.dispatchEvent(new Event("open-command-palette")),
    },
    {
      key: "theme", label: theme === "dark" ? "Light mode" : "Night mode",
      icon: theme === "dark" ? Sun : Moon, onClick: onToggleTheme,
    },
  ];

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
          if (item.separator) {
            return <span key={item.key} aria-hidden="true" className="mx-0.5 h-8 w-px self-center bg-white/15" />;
          }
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
                <Icon className={item.wide ? "h-5 w-8" : "h-5 w-5"} />
              </span>
              <span className={`mt-1 h-1 w-1 rounded-full ${item.active ? "bg-teal-400" : "bg-transparent"}`} aria-hidden="true" />
            </>
          );
          const cls = "group relative flex flex-col items-center justify-end outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-xl";
          return item.href ? (
            <a
              key={item.key} href={item.href} target="_blank" rel="noopener noreferrer"
              aria-label={item.label} title={item.label} className={cls}
              onMouseEnter={() => setHover(i)}
            >
              {inner}
            </a>
          ) : (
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
