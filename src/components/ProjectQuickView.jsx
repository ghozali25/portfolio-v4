import React, { useEffect } from "react";
import {
  X, ExternalLink, ArrowRight, Github, Star, Target, Lightbulb, TrendingUp,
} from "lucide-react";
import LivePreview from "./LivePreview";

// Case-study quick view: klik kartu proyek membuka modal ringkasan
// (banner, Problem/Solution/Result, metrics, tech) tanpa pindah
// halaman — posisi scroll daftar proyek tidak hilang.
const ProjectQuickView = ({ project, onClose }) => {
  useEffect(() => {
    if (!project) return undefined;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [project, onClose]);

  if (!project) return null;

  const github = (project.Category === "GitHub" || /^https?:\/\/github\.com\/ghozali25(\/|$)/i.test(project.Github || ""))
    ? project.Github : "";
  const caseBlocks = [
    ["The Problem", project.Problem, Target],
    ["The Solution", project.Solution, Lightbulb],
    ["The Result", project.Result, TrendingUp],
  ].filter(([, text]) => text);
  const meta = [
    ["Role", project.Role],
    ["Year", project.Year],
    ["Client / Industry", project.Client],
    ["Category", project.Category],
  ].filter(([, v]) => v);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-6"
      role="dialog" aria-modal="true" aria-label={`Quick view: ${project.Title}`}
    >
      <button
        type="button" aria-label="Close quick view" onClick={onClose}
        className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm cursor-default"
      />
      <div className="quick-view relative w-full max-w-3xl max-h-[94dvh] sm:max-h-[88vh] overflow-y-auto overscroll-contain rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 shadow-2xl">
        <button
          type="button" onClick={onClose} aria-label="Close"
          className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/60 text-white backdrop-blur transition hover:bg-slate-950/80 active:scale-90"
        >
          <X className="h-5 w-5" />
        </button>

        {project.Img && (
          <div className="relative aspect-video w-full overflow-hidden bg-slate-200 dark:bg-slate-800">
            <img src={project.Img} alt={project.Title} className="absolute inset-0 h-full w-full object-cover" />
          </div>
        )}

        <div className="p-5 sm:p-7">
          <div className="flex flex-wrap items-center gap-1.5">
            {project.Featured && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-amber-400/15 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-300">
                <Star className="h-3 w-3 fill-current" /> Featured
              </span>
            )}
            {project.Category && (
              <span className="rounded-full border border-blue-400/40 bg-blue-500/10 px-2 py-0.5 text-[11px] font-medium text-blue-600 dark:text-blue-300">
                {project.Category}
              </span>
            )}
            {(project.Metrics || []).map((m, i) => (
              <span key={i} className="rounded-full border border-teal-400/40 bg-teal-500/10 px-2 py-0.5 text-[11px] font-medium text-teal-700 dark:text-teal-300">
                {m}
              </span>
            ))}
          </div>

          <h3 className="mt-3 text-2xl font-bold text-slate-900 dark:text-white">{project.Title}</h3>
          {project.Description && (
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              {project.Description}
            </p>
          )}

          <LivePreview embed={project.Embed} title={project.Title} />

          {meta.length > 0 && (
            <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {meta.map(([label, value]) => (
                <div key={label} className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 px-3 py-2">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt>
                  <dd className="mt-0.5 text-sm font-semibold text-slate-800 dark:text-slate-100">{value}</dd>
                </div>
              ))}
            </dl>
          )}

          {caseBlocks.length > 0 && (
            <div className="mt-5 space-y-3">
              {caseBlocks.map(([label, text, Icon]) => (
                <div key={label} className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-4">
                  <h4 className="flex items-center gap-2 text-sm font-semibold text-teal-700 dark:text-teal-300">
                    <Icon className="h-4 w-4" /> {label}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{text}</p>
                </div>
              ))}
            </div>
          )}


          {(project.TechStack || []).length > 0 && (
            <div className="mt-5 flex flex-wrap gap-1.5">
              {project.TechStack.map((tech, i) => (
                <span key={i} className="rounded-full border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                  {tech}
                </span>
              ))}
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            {project.id && (
              <a
                href={`#project/${project.id}`} onClick={onClose}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#2563eb] to-[#0d9488] px-4 py-2.5 text-sm font-medium !text-white transition hover:gap-3 active:scale-95"
              >
                Full Details <ArrowRight className="h-4 w-4" />
              </a>
            )}
            {project.Link && (
              <a
                href={project.Link} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-white/15 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-100 transition hover:border-teal-400/50 active:scale-95"
              >
                Live Demo <ExternalLink className="h-4 w-4" />
              </a>
            )}
            {github && (
              <a
                href={github} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-white/15 px-4 py-2.5 text-sm font-medium text-slate-700 dark:text-slate-100 transition hover:border-teal-400/50 active:scale-95"
              >
                GitHub <Github className="h-4 w-4" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectQuickView;
