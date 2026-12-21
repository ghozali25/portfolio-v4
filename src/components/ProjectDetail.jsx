import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ExternalLink, Github, Code2, Star, X,
  ChevronRight, ChevronLeft, Layers, Layout, Globe, Package, Cpu, Code,
  Share2, Link2, Check, Target, Lightbulb, TrendingUp,
} from "lucide-react";
import Swal from 'sweetalert2';
import { supabase } from "../lib/supabaseClient";
import LivePreview from "./LivePreview";
import { githubButtonUrl } from "../lib/githubProject";

const TECH_ICONS = {
  React: Globe,
  Tailwind: Layout,
  Express: Cpu,
  Python: Code,
  Javascript: Code,
  HTML: Code,
  CSS: Code,
  default: Package,
};

const TechBadge = ({ tech }) => {
  const Icon = TECH_ICONS[tech] || TECH_ICONS["default"];
  
  return (
    <div className="group relative overflow-hidden px-3 py-2 md:px-4 md:py-2.5 bg-gradient-to-r from-blue-600/10 to-teal-600/10 rounded-xl border border-blue-500/10 hover:border-blue-500/30 transition-all duration-300 cursor-default">
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/0 to-teal-500/0 group-hover:from-blue-500/10 group-hover:to-teal-500/10 transition-all duration-500" />
      <div className="relative flex items-center gap-1.5 md:gap-2">
        <Icon className="w-3.5 h-3.5 md:w-4 md:h-4 text-blue-400 group-hover:text-blue-300 transition-colors" />
        <span className="text-xs md:text-sm font-medium text-blue-300/90 group-hover:text-blue-200 transition-colors">
          {tech}
        </span>
      </div>
    </div>
  );
};

const FeatureItem = ({ feature }) => {
  return (
    <li className="group flex items-start space-x-3 p-2.5 md:p-3.5 rounded-xl hover:bg-white/5 transition-all duration-300 border border-transparent hover:border-white/10">
      <div className="relative mt-2">
        <div className="absolute -inset-1 bg-gradient-to-r from-blue-600/20 to-teal-600/20 rounded-full blur group-hover:opacity-100 opacity-0 transition-opacity duration-300" />
        <div className="relative w-1.5 h-1.5 md:w-2 md:h-2 rounded-full bg-gradient-to-r from-blue-400 to-teal-400 group-hover:scale-125 transition-transform duration-300" />
      </div>
      <span className="text-sm md:text-base text-gray-300 group-hover:text-white transition-colors">
        {feature}
      </span>
    </li>
  );
};

const ProjectStats = ({ project }) => {
  const techStackCount = project?.TechStack?.length || 0;
  const featuresCount = project?.Features?.length || 0;

  return (
    <div className="grid grid-cols-2 gap-3 md:gap-4 p-3 md:p-4 bg-[#0f172a] rounded-xl overflow-hidden relative">
      <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 to-teal-900/20 opacity-50 blur-2xl z-0" />

      <div className="relative z-10 flex items-center space-x-2 md:space-x-3 bg-white/5 p-2 md:p-3 rounded-lg border border-blue-500/20 transition-all duration-300 hover:scale-105 hover:border-blue-500/50 hover:shadow-lg">
        <div className="bg-blue-500/20 p-1.5 md:p-2 rounded-full">
          <Code2 className="text-blue-300 w-4 h-4 md:w-6 md:h-6" strokeWidth={1.5} />
        </div>
        <div className="flex-grow">
          <div className="text-lg md:text-xl font-semibold text-blue-200">{techStackCount}</div>
          <div className="text-[10px] md:text-xs text-gray-400">Total Technologies</div>
        </div>
      </div>

      <div className="relative z-10 flex items-center space-x-2 md:space-x-3 bg-white/5 p-2 md:p-3 rounded-lg border border-teal-500/20 transition-all duration-300 hover:scale-105 hover:border-teal-500/50 hover:shadow-lg">
        <div className="bg-teal-500/20 p-1.5 md:p-2 rounded-full">
          <Layers className="text-teal-300 w-4 h-4 md:w-6 md:h-6" strokeWidth={1.5} />
        </div>
        <div className="flex-grow">
          <div className="text-lg md:text-xl font-semibold text-teal-200">{featuresCount}</div>
          <div className="text-[10px] md:text-xs text-gray-400">Key Features</div>
        </div>
      </div>
    </div>
  );
};

const handleGithubClick = (githubLink) => {
  if (githubLink === 'Private') {
    Swal.fire({
      icon: 'info',
      title: 'Source Code Private',
      text: 'Sorry, the source code for this project is private.',
      confirmButtonText: 'Got it',
      confirmButtonColor: '#3085d6',
      background: '#020617',
      color: '#ffffff'
    });
    return false;
  }
  return true;
};

// Link GitHub hanya boleh punya king (ghozali25), kecuali proyek
// contributor di tab GitHub Project yang repo-nya memang milik orang
// lain. Selain itu dikosongkan supaya tombolnya tidak tampil.
const sanitizeGithub = (project) => githubButtonUrl(project || {});

const ProjectDetails = ({ id }) => {
  const [project, setProject] = useState(null);
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  // Banner (project.Img) berdiri sendiri: tidak pernah berubah karena gallery.
  // Gallery punya state aktif + lightbox sendiri.
  const [galleryPos, setGalleryPos] = useState(1); // posisi track; 0 & len+1 = clone ujung
  const [galleryNoTrans, setGalleryNoTrans] = useState(false);
  const [galleryPaused, setGalleryPaused] = useState(false);
  const thumbStripRef = useRef(null);
  const [lightbox, setLightbox] = useState(null); // { source: "banner" | "gallery", index }
  const [allProjects, setAllProjects] = useState([]);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  const galleryImages = project
    ? (Array.isArray(project.Gallery) ? project.Gallery : []).filter(Boolean).filter((u, i, a) => a.indexOf(u) === i && u !== project.Img)
    : [];
  const galleryActive = galleryImages.length
    ? ((galleryPos - 1) % galleryImages.length + galleryImages.length) % galleryImages.length
    : 0;
  const gallerySlides = galleryImages.length > 1
    ? [galleryImages[galleryImages.length - 1], ...galleryImages, galleryImages[0]]
    : galleryImages;
  const lightboxImages = lightbox?.source === "gallery" ? galleryImages : [project?.Img].filter(Boolean);
  const lightboxImage = lightbox ? lightboxImages[Math.min(lightbox.index, Math.max(lightboxImages.length - 1, 0))] : null;

  useEffect(() => { setGalleryPos(1); setLightbox(null); setGalleryPaused(false); }, [id]);

  // Sesudah transisi ke clone ujung selesai, lompat diam-diam ke slide asli
  // supaya autoloop mulus tanpa geser mundur melewati semua gambar.
  const handleGalleryTransitionEnd = () => {
    if (galleryImages.length < 2) return;
    if (galleryPos === galleryImages.length + 1) { setGalleryNoTrans(true); setGalleryPos(1); }
    if (galleryPos === 0) { setGalleryNoTrans(true); setGalleryPos(galleryImages.length); }
  };
  useEffect(() => {
    if (!galleryNoTrans) return;
    const raf = requestAnimationFrame(() => requestAnimationFrame(() => setGalleryNoTrans(false)));
    return () => cancelAnimationFrame(raf);
  }, [galleryNoTrans]);

  // Auto slide + autoloop: tiap 3,5 detik maju, sesudah terakhir balik ke
  // pertama, berputar terus. Pause hanya saat hover/touch/lightbox terbuka,
  // dan tidak jalan bila user memilih prefers-reduced-motion.
  useEffect(() => {
    if (galleryImages.length < 2 || galleryPaused || lightbox) return;
    const timer = setInterval(() => setGalleryPos((pos) => pos + 1), 3500);
    return () => clearInterval(timer);
  }, [galleryImages.length, galleryPaused, lightbox, galleryActive]);

  // Thumbnail aktif selalu terlihat di strip. Scroll HORIZONTAL strip-nya
  // saja — scrollIntoView ikut menggeser window ke gallery tiap autoplay
  // ganti slide, jadi halaman balik terus ke gallery saat user scroll ke atas.
  useEffect(() => {
    const strip = thumbStripRef.current;
    const thumb = strip?.querySelector(`[data-thumb="${galleryActive}"]`);
    if (!strip || !thumb) return;
    const stripRect = strip.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();
    strip.scrollTo({
      left: strip.scrollLeft + (thumbRect.left - stripRect.left) - (strip.clientWidth - thumbRect.width) / 2,
      behavior: "smooth",
    });
  }, [galleryActive]);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e) => {
      if (e.key === "Escape") setLightbox(null);
      if (lightboxImages.length > 1 && e.key === "ArrowRight") setLightbox((lb) => ({ ...lb, index: (lb.index + 1) % lightboxImages.length }));
      if (lightboxImages.length > 1 && e.key === "ArrowLeft") setLightbox((lb) => ({ ...lb, index: (lb.index - 1 + lightboxImages.length) % lightboxImages.length }));
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [lightbox, lightboxImages.length]);

  // Tab title follows the open project; restored when leaving the detail page.
  useEffect(() => {
    if (!project?.Title) return;
    const prevTitle = document.title;
    document.title = `${project.Title} - Ahmad Ghozali`;
    return () => { document.title = prevTitle; };
  }, [project?.Title]);

  useEffect(() => {
    window.scrollTo(0, 0);
    setNotFound(false);
    let storedProjects = [];
    try { storedProjects = JSON.parse(localStorage.getItem("projects")) || []; } catch (_) { storedProjects = []; }
    const selectedProject = storedProjects.find((p) => String(p.id) === String(id));
    if (!selectedProject) setProject(null);

    if (selectedProject) {
      const enhancedProject = {
        ...selectedProject,
        Features: selectedProject.Features || [],
        TechStack: selectedProject.TechStack || [],
        Github: sanitizeGithub(selectedProject),
      };
      setProject(enhancedProject);
    }
    (async () => {
      try {
        const { data } = await supabase.from('projects').select('id, Title, Img, Category, TechStack').order('created_at', { ascending: false }).order('id', { ascending: false });
        if (data) setAllProjects(data);
      } catch (_) { /* prev/next optional */ }
    })();
    // localStorage copy can be stale (e.g. Gallery just added in admin):
    // always refresh this project from Supabase.
    (async () => {
      try {
        const { data, error } = await supabase.from('projects').select('*').eq('id', id).maybeSingle();
        if (!error && data) {
          setProject({
            ...data,
            Features: data.Features || [],
            TechStack: data.TechStack || [],
            Github: sanitizeGithub(data),
          });
        } else if (!selectedProject) {
          // Invalid/unknown id: stop the spinner and show not-found instead
          // of loading forever.
          setNotFound(true);
        }
      } catch (_) { if (!selectedProject) setNotFound(true); }
    })();
  }, [id]);

  const idx = allProjects.findIndex((p) => String(p.id) === String(id));
  const prevProject = idx > 0 ? allProjects[idx - 1] : null;
  const nextProject = idx >= 0 && idx < allProjects.length - 1 ? allProjects[idx + 1] : null;
  const relatedProjects = project
    ? allProjects.filter((p) => String(p.id) !== String(id) && (
        (project.Category && p.Category === project.Category) ||
        (p.TechStack || []).some((t) => (project.TechStack || []).includes(t))
      )).slice(0, 3)
    : [];
  const shareUrl = typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}#project/${id}` : "";
  const shareText = project ? `${project.Title} — Ahmad Ghozali` : "";
  const hasLivePreview = /^https:\/\//i.test(project?.Embed || "");
  const hasCaseStudy = Boolean(project?.Problem || project?.Solution || project?.Result);
  const copyShare = async () => {
    try { await navigator.clipboard.writeText(shareUrl); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch (_) {}
  };

  if (!project && notFound) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center px-6">
        <div className="text-center space-y-4 animate-fadeIn">
          <p className="text-6xl font-bold bg-gradient-to-r from-blue-400 to-teal-400 bg-clip-text text-transparent">404</p>
          <h2 className="text-xl md:text-3xl font-bold text-white">Project Not Found</h2>
          <p className="text-gray-400 text-sm md:text-base">This project does not exist or may have been removed.</p>
          <a href="#Portofolio" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-teal-600 !text-white text-sm font-medium hover:opacity-90 transition">
            <ArrowLeft className="w-4 h-4" /> Back to Projects
          </a>
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <div className="text-center space-y-6 animate-fadeIn">
          <div className="w-16 h-16 md:w-24 md:h-24 mx-auto border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
          <h2 className="text-xl md:text-3xl font-bold text-white">Loading Project...</h2>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] px-[2%] sm:px-0 relative overflow-hidden">
      {/* Background animations remain unchanged */}
      <div className="fixed inset-0">
        <div className="absolute -inset-[10px] opacity-20">
          <div className="absolute top-0 -left-4 w-72 md:w-96 h-72 md:h-96 bg-teal-500 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob" />
          <div className="absolute top-0 -right-4 w-72 md:w-96 h-72 md:h-96 bg-blue-500 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-2000" />
          <div className="absolute -bottom-8 left-20 w-72 md:w-96 h-72 md:h-96 bg-teal-500 rounded-full mix-blend-multiply filter blur-3xl opacity-70 animate-blob animation-delay-4000" />
        </div>
      </div>

      <div className="relative">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-16">
          <div className="flex items-center space-x-2 md:space-x-4 mb-8 md:mb-12 animate-fadeIn">
            {/* Back eksplisit ke seksi Portfolio — history.back() diam saja
                bila detail dibuka via refresh/deep-link (tidak ada entri
                riwayat sebelumnya di situs ini). */}
            <a
              href="#Portofolio"
              className="group inline-flex items-center space-x-1.5 md:space-x-2 px-3 md:px-5 py-2 md:py-2.5 bg-white/5 backdrop-blur-xl rounded-xl text-white/90 hover:bg-white/10 transition-all duration-300 border border-white/10 hover:border-white/20 text-sm md:text-base"
            >
              <ArrowLeft className="w-4 h-4 md:w-5 md:h-5 group-hover:-translate-x-1 transition-transform" />
              <span>Back</span>
            </a>
            <div className="flex items-center space-x-1 md:space-x-2 text-sm md:text-base text-white/50">
              <a href="#Portofolio" className="hover:text-white/90 transition-colors">Projects</a>
              <ChevronRight className="w-3 h-3 md:w-4 md:h-4" />
              <span className="text-white/90 truncate">{project.Title}</span>
            </div>
          </div>

          <div className="grid lg:grid-cols-2 gap-8 md:gap-16">
            <div className="space-y-6 md:space-y-10 animate-slideInLeft">
              <div className="space-y-4 md:space-y-6">
                <h1 className="text-3xl md:text-6xl font-bold bg-gradient-to-r from-blue-200 via-teal-200 to-cyan-200 bg-clip-text text-transparent leading-tight">
                  {project.Title}
                </h1>
                <div className="relative h-1 w-16 md:w-24">
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-teal-500 rounded-full animate-pulse" />
                  <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-teal-500 rounded-full blur-sm" />
                </div>
              </div>

              <div className="prose prose-invert max-w-none">
                <p className="text-base md:text-lg text-gray-300/90 leading-relaxed">
                  {project.Description}
                </p>
              </div>

              {(project.Role || project.Year || project.Client || project.Category) && (
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
                  {[["Role", project.Role], ["Year", project.Year], ["Client / Industry", project.Client], ["Category", project.Category]]
                    .filter(([, v]) => v).map(([k, v]) => (
                    <div key={k} className="rounded-xl bg-white/5 border border-white/10 px-3 py-2.5">
                      <dt className="text-[11px] uppercase tracking-wide text-gray-400">{k}</dt>
                      <dd className="mt-0.5 font-medium text-white/90">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {Array.isArray(project.Metrics) && project.Metrics.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {project.Metrics.map((m, i) => (
                    <span key={i} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-200 text-sm font-medium">
                      <TrendingUp className="w-4 h-4" /> {m}
                    </span>
                  ))}
                </div>
              )}

              <ProjectStats project={project} />

              <div className="flex flex-wrap gap-3 md:gap-4">
                {/* Action buttons */}
                {project.Link && (
                <a
                  href={project.Link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative inline-flex items-center space-x-1.5 md:space-x-2 px-4 md:px-8 py-2.5 md:py-4 bg-gradient-to-r from-blue-600/10 to-teal-600/10 hover:from-blue-600/20 hover:to-teal-600/20 text-blue-300 rounded-xl transition-all duration-300 border border-blue-500/20 hover:border-blue-500/40 backdrop-blur-xl overflow-hidden text-sm md:text-base"
                >
                  <div className="absolute inset-0 translate-y-[100%] bg-gradient-to-r from-blue-600/10 to-teal-600/10 transition-transform duration-300 group-hover:translate-y-[0%]" />
                  <ExternalLink className="relative w-4 h-4 md:w-5 md:h-5 group-hover:rotate-12 transition-transform" />
                  <span className="relative font-medium">Live Demo</span>
                </a>
                )}

                {project.Github && (
                <a
                  href={project.Github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative inline-flex items-center space-x-1.5 md:space-x-2 px-4 md:px-8 py-2.5 md:py-4 bg-gradient-to-r from-teal-600/10 to-cyan-600/10 hover:from-teal-600/20 hover:to-teal-600/20 text-teal-300 rounded-xl transition-all duration-300 border border-teal-500/20 hover:border-teal-500/40 backdrop-blur-xl overflow-hidden text-sm md:text-base"
                  onClick={(e) => !handleGithubClick(project.Github) && e.preventDefault()}
                >
                  <div className="absolute inset-0 translate-y-[100%] bg-gradient-to-r from-teal-600/10 to-cyan-600/10 transition-transform duration-300 group-hover:translate-y-[0%]" />
                  <Github className="relative w-4 h-4 md:w-5 md:h-5 group-hover:rotate-12 transition-transform" />
                  <span className="relative font-medium">Github</span>
                </a>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm text-gray-400"><Share2 className="w-4 h-4" /> Share</span>
                <button type="button" onClick={copyShare} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white/90 hover:bg-white/10 transition">
                  {copied ? <Check className="w-4 h-4 text-teal-400" /> : <Link2 className="w-4 h-4" />} {copied ? "Copied" : "Copy Link"}
                </button>
                <a href={`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white/90 hover:bg-white/10 transition">WhatsApp</a>
                <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white/90 hover:bg-white/10 transition">LinkedIn</a>
                <a href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noopener noreferrer" className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-sm text-white/90 hover:bg-white/10 transition">X</a>
              </div>

            </div>

            <div className="space-y-6 md:space-y-10 animate-slideInRight">
              <div
                className="relative rounded-2xl overflow-hidden border border-white/10 shadow-2xl group cursor-zoom-in"
                onClick={() => setLightbox({ source: "banner", index: 0 })}
                title="Click to enlarge"
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                <img
                  src={project.Img}
                  alt={project.Title}
                  className="w-full  object-cover transform transition-transform duration-700 will-change-transform group-hover:scale-105"
                  onLoad={() => setIsImageLoaded(true)}
                />
                <div className="absolute inset-0 border-2 border-white/0 group-hover:border-white/10 transition-colors duration-300 rounded-2xl pointer-events-none" />
              </div>

              {/* Key Features */}
              <div className="bg-white/[0.02] backdrop-blur-xl rounded-2xl p-8 border border-white/10 space-y-6 hover:border-white/20 transition-colors duration-300 group">
                <h3 className="text-xl font-semibold text-white/90 flex items-center gap-3">
                  <Star className="w-5 h-5 text-yellow-400 group-hover:rotate-[20deg] transition-transform duration-300" />
                  Key Features
                </h3>
                {project.Features.length > 0 ? (
                  <ul className="list-none space-y-2">
                    {project.Features.map((feature, index) => (
                      <FeatureItem key={index} feature={feature} />
                    ))}
                  </ul>
                ) : (
                  <p className="text-gray-400 opacity-50">No features added.</p>
                )}
              </div>
            </div>
          </div>

          {/* Live Preview sejajar Technologies + Problem/Solution/Result
              yang bertumpuk vertikal di kanan; sesudahnya hanya Gallery. */}
          {(hasLivePreview || project.TechStack.length > 0 || hasCaseStudy) && (
            <div className={`mt-12 md:mt-16 grid items-start gap-8 ${hasLivePreview && (project.TechStack.length > 0 || hasCaseStudy) ? "lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]" : ""}`}>
              {hasLivePreview && (
                <div className="[&>div]:mt-0">
                  <LivePreview embed={project.Embed} title={project.Title} dark />
                </div>
              )}
              {(project.TechStack.length > 0 || hasCaseStudy) && (
                <div className="space-y-8">
              <div className="space-y-4 md:space-y-6">
                <h3 className="text-lg md:text-xl font-semibold text-white/90 flex items-center gap-2 md:gap-3">
                  <Code2 className="w-4 h-4 md:w-5 md:h-5 text-blue-400" />
                  Technologies Used
                </h3>
                {project.TechStack.length > 0 ? (
                  <div className="flex flex-wrap gap-2 md:gap-3">
                    {project.TechStack.map((tech, index) => (
                      <TechBadge key={index} tech={tech} />
                    ))}
                  </div>
                ) : (
                  <p className="text-sm md:text-base text-gray-400 opacity-50">No technologies added.</p>
                )}
              </div>
              {hasCaseStudy && (
                <div className="grid gap-5">
                {[["The Problem", project.Problem, Target], ["The Solution", project.Solution, Lightbulb], ["The Result", project.Result, TrendingUp]]
                  .filter(([, v]) => v).map(([title, text, Icon]) => (
                  <div key={title} className="rounded-2xl bg-white/[0.02] backdrop-blur-xl border border-white/10 p-6 hover:border-teal-400/40 transition-colors">
                    <h3 className="flex items-center gap-2 font-semibold text-white/90"><Icon className="w-5 h-5 text-teal-400" /> {title}</h3>
                    <p className="mt-3 text-sm md:text-base text-gray-300/90 leading-relaxed whitespace-pre-line">{text}</p>
                  </div>
                ))}
                </div>
              )}
                </div>
              )}
            </div>
          )}

          {/* Gallery full width di paling bawah */}
            {galleryImages.length > 0 && (
              <div className="space-y-3 mt-12 md:mt-16">
                <h3 className="text-lg md:text-xl font-semibold text-white/90 flex items-center gap-2 md:gap-3">
                  <Layers className="w-4 h-4 md:w-5 md:h-5 text-teal-400" />
                  Gallery
                </h3>
                {/* Carousel rapi ala lightGallery: frame aspect-video konsisten,
                    gambar memenuhi frame (object-cover posisi atas), transisi
                    geser bersih via track (clone ujung = autoloop mulus),
                    caption+counter di bawah frame, thumbnail sejajar. */}
                <div
                  className="max-w-5xl mx-auto"
                  onTouchStart={() => setGalleryPaused(true)}
                  onTouchEnd={() => setTimeout(() => setGalleryPaused(false), 3000)}
                >
                  <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-black aspect-video group shadow-2xl">
                    <div
                      className={`flex h-full ${galleryNoTrans ? "" : "transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"}`}
                      style={{ transform: `translateX(-${(galleryImages.length > 1 ? galleryPos : 0) * 100}%)` }}
                      onTransitionEnd={handleGalleryTransitionEnd}
                    >
                      {gallerySlides.map((url, idx) => (
                        <div key={url + idx} className="relative w-full h-full shrink-0">
                          <img
                            src={url}
                            alt={`${project.Title} ${((idx - 1 + galleryImages.length) % galleryImages.length) + 1}`}
                            loading={idx <= 2 ? "eager" : "lazy"}
                            decoding="async"
                            draggable={false}
                            onClick={() => setLightbox({ source: "gallery", index: galleryActive })}
                            className="w-full h-full object-cover object-top cursor-zoom-in select-none"
                            title="Click to enlarge"
                          />
                        </div>
                      ))}
                    </div>
                    {galleryImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous"
                          onClick={() => setGalleryPos((pos) => Math.max(0, pos - 1))}
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur border border-white/20 text-white flex items-center justify-center transition"
                        >
                          <ChevronLeft className="w-6 h-6" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next"
                          onClick={() => setGalleryPos((pos) => Math.min(galleryImages.length + 1, pos + 1))}
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 rounded-full bg-black/45 hover:bg-black/70 backdrop-blur border border-white/20 text-white flex items-center justify-center transition"
                        >
                          <ChevronRight className="w-6 h-6" />
                        </button>
                        {/* progress autoplay */}
                        <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/15">
                          <div
                            key={galleryActive}
                            className="h-full bg-gradient-to-r from-blue-400 to-teal-400 animate-galleryProgress"
                            style={{ animationPlayState: galleryPaused || lightbox ? "paused" : "running" }}
                          />
                        </div>
                      </>
                    )}
                  </div>
                  {/* caption + counter di bawah frame, tidak menimpa gambar */}
                  <div className="flex items-center justify-between gap-4 mt-3 px-1">
                    <p className="text-sm text-white/80 font-medium truncate">{project.Title}</p>
                    <p className="text-sm text-white/50 tabular-nums shrink-0">
                      {String(galleryActive + 1).padStart(2, "0")} / {String(galleryImages.length).padStart(2, "0")}
                    </p>
                  </div>
                  {galleryImages.length > 1 && (
                    <div ref={thumbStripRef} className="flex gap-2 mt-3 overflow-x-auto pb-1 w-fit max-w-full mx-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                      {galleryImages.map((url, idx) => (
                        <button
                          key={url + idx}
                          type="button"
                          data-thumb={idx}
                          onClick={() => setGalleryPos(idx + 1)}
                          className={`relative shrink-0 w-24 md:w-28 aspect-video rounded-lg overflow-hidden transition-all duration-300 ${idx === galleryActive ? "ring-2 ring-teal-400 ring-offset-2 ring-offset-[#020617] opacity-100" : "opacity-45 hover:opacity-90"}`}
                          title={`Image ${idx + 1}`}
                        >
                          <img src={url} alt={`${project.Title} thumbnail ${idx + 1}`} loading="lazy" decoding="async" draggable={false} className="w-full h-full object-cover object-top" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
        </div>
      </div>

      {(relatedProjects.length > 0 || prevProject || nextProject) && (
        <div className="relative max-w-7xl mx-auto px-4 md:px-6 pb-16">
          {relatedProjects.length > 0 && (
            <div className="mt-4">
              <h3 className="text-lg md:text-xl font-semibold text-white/90 mb-5">Related Projects</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {relatedProjects.map((p) => (
                  <a key={p.id} href={`#project/${p.id}`} className="group rounded-2xl overflow-hidden border border-white/10 bg-white/5 hover:border-teal-400/40 transition">
                    <img src={p.Img} alt={p.Title} loading="lazy" className="w-full aspect-video object-cover group-hover:scale-105 transition-transform duration-500" />
                    <p className="p-4 font-medium text-white/90 line-clamp-2">{p.Title}</p>
                  </a>
                ))}
              </div>
            </div>
          )}
          <div className="mt-10 flex flex-wrap justify-between gap-3">
            {prevProject ? (
              <a href={`#project/${prevProject.id}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/90 hover:bg-white/10 transition text-sm max-w-full">
                <ChevronLeft className="w-4 h-4 shrink-0" /> <span className="truncate">Previous: {prevProject.Title}</span>
              </a>
            ) : <span />}
            {nextProject && (
              <a href={`#project/${nextProject.id}`} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/90 hover:bg-white/10 transition text-sm max-w-full">
                <span className="truncate">Next: {nextProject.Title}</span> <ChevronRight className="w-4 h-4 shrink-0" />
              </a>
            )}
          </div>
        </div>
      )}

      {lightbox && lightboxImage && (
        <div
          className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            className="absolute top-4 right-4 z-10 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition"
            title="Close (Esc)"
          >
            <X className="w-6 h-6" />
          </button>
          {lightboxImages.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setLightbox((lb) => ({ ...lb, index: (lb.index - 1 + lightboxImages.length) % lightboxImages.length })); }}
                className="absolute left-3 md:left-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition"
                title="Previous"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setLightbox((lb) => ({ ...lb, index: (lb.index + 1) % lightboxImages.length })); }}
                className="absolute right-3 md:right-6 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition"
                title="Next"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 text-white/70 text-sm bg-black/50 px-3 py-1 rounded-full">
                {lightbox.index + 1} / {lightboxImages.length}
              </div>
            </>
          )}
          <img
            src={lightboxImage}
            alt={project.Title}
            className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      <style jsx>{`
        @keyframes blob {
          0% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          100% {
            transform: translate(0px, 0px) scale(1);
          }
        }
        .animate-blob {
          animation: blob 10s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
        .animate-fadeIn {
          animation: fadeIn 0.7s ease-out;
        }
        .animate-slideInLeft {
          animation: slideInLeft 0.7s ease-out;
        }
        .animate-slideInRight {
          animation: slideInRight 0.7s ease-out;
        }
        .animate-galleryProgress {
          animation: galleryProgress 3.5s linear forwards;
        }
        @keyframes galleryProgress {
          from { width: 0%; }
          to { width: 100%; }
        }
        @keyframes fadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }
        @keyframes slideInLeft {
          from {
            opacity: 0;
            transform: translateX(-30px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(30px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `}</style>
    </div>
  );
};

export default ProjectDetails;
