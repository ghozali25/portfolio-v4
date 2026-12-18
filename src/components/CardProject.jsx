import React, { useState } from 'react';
import { ExternalLink, ArrowRight, Star, Eye } from 'lucide-react';

const CardProject = ({ Img, Title, Description, Link: ProjectLink, id, Category, Metrics = [], Featured, project, onQuickView }) => {
  const [imgLoaded, setImgLoaded] = useState(false);
  // Spotlight: soft blue-teal light follows the cursor inside the card.
  const handleSpotlight = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
    e.currentTarget.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
  };
  // Handle kasus ketika ProjectLink kosong
  const handleLiveDemo = (e) => {
    if (!ProjectLink) {
      console.log("ProjectLink kosong");
      e.preventDefault();
      alert("Live demo link is not available");
    }
  };
  
  const handleDetails = (e) => {
    if (!id) {
      console.log("ID kosong");
      e.preventDefault();
      alert("Project details are not available");
    }
  };
  

  return (
    <div className="group relative w-full h-full">
            
      <div
        onMouseMove={handleSpotlight}
        className="spotlight-card card-lift relative h-full overflow-hidden rounded-xl bg-gradient-to-br from-slate-900/90 to-slate-800/90 backdrop-blur-lg border border-white/10 shadow-2xl hover:shadow-[0_24px_50px_-12px_rgba(20,184,166,0.45)] hover:border-teal-400/40"
      >
        <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-teal-500/10 to-cyan-500/10 opacity-50 group-hover:opacity-70 transition-opacity duration-300"></div>
        <div className="spotlight-glow" aria-hidden="true"></div>
    
        <div className="relative p-5 z-10 flex h-full flex-col">
          <div
            className={`relative overflow-hidden rounded-lg aspect-video w-full shrink-0 bg-slate-700/40 ${imgLoaded ? "" : "animate-pulse"} ${onQuickView ? "cursor-pointer" : ""}`}
            onClick={onQuickView ? () => onQuickView(project) : undefined}
            role={onQuickView ? "button" : undefined}
            aria-label={onQuickView ? `Quick view ${Title}` : undefined}
          >
            <img
              src={Img}
              alt={Title}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgLoaded(true)}
              className={`absolute inset-0 h-full w-full object-cover transform transition duration-700 ease-out group-hover:scale-105 ${imgLoaded ? "opacity-100" : "opacity-0"}`} loading="lazy" decoding="async"
            />
          </div>
          
          <div className="mt-4 flex flex-1 flex-col space-y-3">
            <h3
              className={`text-xl font-semibold bg-gradient-to-r from-blue-200 via-teal-200 to-cyan-200 bg-clip-text text-transparent ${onQuickView ? "cursor-pointer" : ""}`}
              onClick={onQuickView ? () => onQuickView(project) : undefined}
            >
              {Title}
            </h3>
            
            <p className="text-gray-300/80 text-sm leading-relaxed line-clamp-2">
              {Description}
            </p>

            {(Category || Featured || Metrics.length > 0) && (
              <div className="flex flex-wrap gap-1.5">
                {Featured && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-400/30 text-amber-300 text-[11px] font-medium">
                    <Star className="w-3 h-3 fill-amber-300" /> Featured
                  </span>
                )}
                {Category && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/15 border border-blue-400/30 text-blue-300 text-[11px] font-medium">{Category}</span>
                )}
                {Metrics.slice(0, 2).map((m, i) => (
                  <span key={i} className="px-2 py-0.5 rounded-full bg-teal-500/15 border border-teal-400/30 text-teal-300 text-[11px] font-medium">{m}</span>
                ))}
              </div>
            )}
            
            <div className="mt-auto pt-4 flex items-center justify-between">
              {ProjectLink ? (
                <a
                  href={ProjectLink || "#"}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleLiveDemo}
                  className="inline-flex items-center space-x-2 text-blue-400 hover:text-blue-300 transition-all duration-200 hover:gap-3 active:scale-95"
                >
                  <span className="text-sm font-medium">Live Demo</span>
                  <ExternalLink className="w-4 h-4" />
                </a>
              ) : (
                <span className="text-gray-500 text-sm">Demo Not Available</span>
              )}
              
              <span className="flex items-center gap-2">
              {onQuickView && (
                <button
                  type="button"
                  onClick={() => onQuickView(project)}
                  aria-label={`Quick view ${Title}`}
                  title="Quick view"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-teal-400/30 text-teal-300 transition-all duration-200 hover:bg-teal-400/10 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                >
                  <Eye className="w-4 h-4" />
                  <span className="text-sm font-medium hidden sm:inline">Quick View</span>
                </button>
              )}
              {id ? (
                <a
                  href={`#project/${id}`}
                  onClick={handleDetails}
                  className="inline-flex items-center space-x-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-white/90 transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                >
                  <span className="text-sm font-medium">Details</span>
                  <ArrowRight className="w-4 h-4" />
                </a>
              ) : (
                <span className="text-gray-500 text-sm">Details Not Available</span>
              )}
              </span>
            </div>
          </div>
          
        </div>
      </div>
    </div>
  );
};

export default CardProject;