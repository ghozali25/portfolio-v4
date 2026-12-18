import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Search, Home, User, FolderGit2, FileText, Mail, Sun, Moon,
  Download, CornerDownLeft, LayoutGrid,
} from "lucide-react";
import { supabase } from "../lib/supabaseClient";

// Command palette (Ctrl/Cmd+K): jump to any project or section,
// toggle the theme, or download the CV — full keyboard navigation.
const CommandPalette = ({ theme = "dark", onToggleTheme }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [projects, setProjects] = useState([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    const onOpenEvent = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("open-command-palette", onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("open-command-palette", onOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setActive(0);
    document.body.style.overflow = "hidden";
    const t = setTimeout(() => inputRef.current?.focus(), 30);
    if (projects.length === 0) {
      try {
        const cached = JSON.parse(localStorage.getItem("projects") || "[]");
        if (Array.isArray(cached) && cached.length) setProjects(cached);
      } catch (_) { /* ignore */ }
      supabase
        .from("projects")
        .select("id, Title, Category, TechStack")
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .then(({ data }) => { if (data?.length) setProjects(data); })
        .catch(() => { /* cached list stays */ });
    }
    return () => {
      document.body.style.overflow = "";
      clearTimeout(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const goSection = (id) => {
    setOpen(false);
    const target = `#${id}`;
    if (window.location.hash === target) {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    } else {
      window.location.hash = target;
    }
  };

  const downloadCv = async () => {
    setOpen(false);
    let link = "https://drive.google.com/drive/folders/1BOm51Grsabb3zj6Xk27K-iRwI1zITcpo";
    try {
      const { data } = supabase.storage.from("profile-images").getPublicUrl("about/cv_link.txt");
      if (data?.publicUrl) {
        const res = await fetch(`${data.publicUrl}?v=${Date.now()}`, { cache: "no-store" });
        if (res.ok) link = (await res.text())?.trim() || link;
      }
    } catch (_) { /* fallback link */ }
    window.open(link, "_blank", "noopener,noreferrer");
  };

  const actions = useMemo(() => [
    { group: "Navigate", label: "Go to Home", icon: Home, run: () => goSection("Home") },
    { group: "Navigate", label: "Go to About", icon: User, run: () => goSection("About") },
    { group: "Navigate", label: "Go to Portfolio", icon: LayoutGrid, run: () => goSection("Portofolio") },
    { group: "Navigate", label: "Go to Resume", icon: FileText, run: () => goSection("Resume") },
    { group: "Navigate", label: "Go to Contact", icon: Mail, run: () => goSection("Contact") },
    {
      group: "Actions",
      label: theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode",
      icon: theme === "dark" ? Sun : Moon,
      run: () => { setOpen(false); onToggleTheme?.(); },
    },
    { group: "Actions", label: "Download CV", icon: Download, run: downloadCv },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [theme, onToggleTheme]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const match = (text) => !q || text.toLowerCase().includes(q);
    const actionItems = actions.filter((a) => match(a.label));
    const projectItems = projects
      .filter((p) => match(`${p.Title || ""} ${p.Category || ""} ${(p.TechStack || []).join(" ")}`))
      .slice(0, q ? 30 : 8)
      .map((p) => ({
        group: "Projects",
        label: p.Title || "Untitled Project",
        hint: p.Category || (p.TechStack || []).slice(0, 2).join(", "),
        icon: FolderGit2,
        run: () => { setOpen(false); window.location.hash = `#project/${p.id}`; },
      }));
    return [...actionItems, ...projectItems];
  }, [actions, projects, query]);

  useEffect(() => { setActive(0); }, [query]);

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  if (!open) return null;

  const onInputKey = (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, items.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { e.preventDefault(); items[active]?.run(); }
    else if (e.key === "Escape") { e.preventDefault(); setOpen(false); }
  };

  let lastGroup = null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center px-4 pt-[10vh] sm:pt-[14vh]"
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
        onClick={() => setOpen(false)}
        aria-hidden="true"
      />
      <div className="command-palette relative w-full max-w-xl overflow-hidden rounded-2xl border border-teal-500/25 bg-white shadow-[0_24px_60px_-12px_rgba(20,184,166,0.45)] dark:bg-[#0b1220]">
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 dark:border-white/10">
          <Search className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onInputKey}
            placeholder="Search projects, sections, actions..."
            aria-label="Search commands"
            className="h-14 w-full bg-transparent text-base text-slate-900 outline-none placeholder:text-slate-400 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
          <kbd className="hidden shrink-0 rounded border border-slate-300 px-1.5 py-0.5 text-[11px] font-medium text-slate-500 dark:border-white/15 dark:text-slate-400 sm:block">
            ESC
          </kbd>
        </div>

        <div ref={listRef} className="max-h-[52vh] overflow-y-auto p-2" role="listbox" aria-label="Commands">
          {items.length === 0 && (
            <p className="px-3 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No results for "{query}"
            </p>
          )}
          {items.map((item, i) => {
            const showGroup = item.group !== lastGroup;
            lastGroup = item.group;
            const Icon = item.icon;
            return (
              <React.Fragment key={`${item.group}-${item.label}-${i}`}>
                {showGroup && (
                  <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    {item.group}
                  </p>
                )}
                <button
                  type="button"
                  data-index={i}
                  role="option"
                  aria-selected={i === active}
                  onMouseEnter={() => setActive(i)}
                  onClick={item.run}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                    i === active
                      ? "bg-gradient-to-r from-blue-600/15 to-teal-500/15 text-slate-900 dark:text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <Icon className={`h-[18px] w-[18px] shrink-0 ${i === active ? "text-teal-600 dark:text-teal-400" : "text-slate-400 dark:text-slate-500"}`} />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{item.label}</span>
                  {item.hint && (
                    <span className="hidden shrink-0 truncate text-xs text-slate-400 dark:text-slate-500 sm:block">
                      {item.hint}
                    </span>
                  )}
                  {i === active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400" />}
                </button>
              </React.Fragment>
            );
          })}
        </div>

        <div className="hidden items-center gap-4 border-t border-slate-200 px-4 py-2.5 text-[11px] text-slate-400 dark:border-white/10 dark:text-slate-500 sm:flex">
          <span>↑↓ Navigate</span>
          <span>↵ Select</span>
          <span>ESC Close</span>
          <span className="ml-auto">Ctrl + K</span>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
