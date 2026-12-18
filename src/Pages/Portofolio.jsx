import React, { useEffect, useState, useCallback } from "react";
import { supabase } from "../lib/supabaseClient";
import PropTypes from "prop-types";
import { useTheme } from "@mui/material/styles";
import AppBar from "@mui/material/AppBar";
import Tabs from "@mui/material/Tabs";
import Tab from "@mui/material/Tab";
import Typography from "@mui/material/Typography";
import Box from "@mui/material/Box";
import CardProject from "../components/CardProject";
import TechStackIcon from "../components/TechStackIcon";
import AOS from "aos";
import "aos/dist/aos.css";
import Certificate from "../components/Certificate";
import SectionHeading from "../components/SectionHeading";
import { Code, Award, Boxes, Search, Star } from "lucide-react";
import { PROJECT_CATEGORIES } from "../lib/siteContent";
import { DEFAULT_TECH_STACKS, fetchTechStacks } from "../lib/techStack";

// Separate ShowMore/ShowLess button component
const ToggleButton = ({ onClick, isShowingMore }) => (
  <button
    onClick={onClick}
    className="
      px-3 py-1.5
      text-slate-300 
      hover:text-white 
      text-sm 
      font-medium 
      transition-all 
      duration-300 
      ease-in-out
      flex 
      items-center 
      gap-2
      bg-white/5 
      hover:bg-white/10
      rounded-md
      border 
      border-white/10
      hover:border-white/20
      backdrop-blur-sm
      group
      relative
      overflow-hidden
    "
  >
    <span className="relative z-10 flex items-center gap-2">
      {isShowingMore ? "See Less" : "See More"}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={`
          transition-transform 
          duration-300 
          ${isShowingMore ? "group-hover:-translate-y-0.5" : "group-hover:translate-y-0.5"}
        `}
      >
        <polyline points={isShowingMore ? "18 15 12 9 6 15" : "6 9 12 15 18 9"}></polyline>
      </svg>
    </span>
    <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-teal-500/50 transition-all duration-300 group-hover:w-full"></span>
  </button>
);

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`full-width-tabpanel-${index}`}
      aria-labelledby={`full-width-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: { xs: 1, sm: 3 } }}>
          <Typography component="div">{children}</Typography>
        </Box>
      )}
    </div>
  );
}

TabPanel.propTypes = {
  children: PropTypes.node,
  index: PropTypes.number.isRequired,
  value: PropTypes.number.isRequired,
};

function a11yProps(index) {
  return {
    id: `full-width-tab-${index}`,
    "aria-controls": `full-width-tabpanel-${index}`,
  };
}

// Tech Stack dinamis dari Supabase (tabel tech_stack); seed awal
// di lib/techStack.js hanya fallback sebelum tabel dibuat/terisi.

export default function FullWidthTabs({ showCertificatesTab = true, showTechStackTab = true }) {
  const theme = useTheme();
  const [value, setValue] = useState(0);
  const [projects, setProjects] = useState([]);
  const [certificates, setCertificates] = useState([]);
  const [techStacks, setTechStacks] = useState(DEFAULT_TECH_STACKS);
  const [showAllProjects, setShowAllProjects] = useState(false);
  const [showAllCertificates, setShowAllCertificates] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const initialItems = isMobile ? 4 : 6;
  const [sortAscending, setSortAscending] = useState(false); // true: oldest->newest, false: newest->oldest
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [techFilter, setTechFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  useEffect(() => {
    // Initialize AOS once
    AOS.init({
      once: true,
      offset: 60,
      duration: 700,
      easing: "ease-out-cubic",
      disable: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    });
  }, [sortAscending]);

  useEffect(() => {
    let alive = true;
    fetchTechStacks().then(({ items }) => { if (alive) setTechStacks(items); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [sortAscending]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const [{ data: proj, error: pErr }, { data: cert, error: cErr }] = await Promise.all([
        supabase.from('projects').select('*').order('created_at', { ascending: sortAscending }).order('id', { ascending: sortAscending }),
        supabase.from('certificates').select('*').order('created_at', { ascending: sortAscending }).order('id', { ascending: sortAscending }),
      ]);
      if (pErr) throw pErr;
      if (cErr) throw cErr;

      // Client-side robust sort: prefer created_at; fallback strictly to id
      const keyOf = (row) => {
        if (row.created_at) {
          const t = Date.parse(row.created_at);
          if (!Number.isNaN(t)) return t;
        }
        // fallback to id (numeric or string)
        const idVal = row.id;
        if (typeof idVal === 'number') return idVal;
        // try to coerce numeric-like strings, else keep as string
        const num = Number(idVal);
        return Number.isNaN(num) ? String(idVal || '') : num;
      };

      const cmp = (a, b) => {
        const A = keyOf(a);
        const B = keyOf(b);
        let res;
        if (typeof A === 'number' && typeof B === 'number') res = A - B;
        else res = String(A).localeCompare(String(B));
        if (res === 0) {
          // Stable secondary sort by numeric id: bulk-inserted rows share
          // created_at, and string compare would order "10" before "2".
          const ai = Number(a.id);
          const bi = Number(b.id);
          res = (!Number.isNaN(ai) && !Number.isNaN(bi))
            ? ai - bi
            : String(a.id || '').localeCompare(String(b.id || ''));
        }
        return sortAscending ? res : -res;
      };

      const projSorted = (proj || []).slice().sort(cmp);

      const projectData = projSorted.map((row) => ({
        id: row.id,
        Title: row.Title,
        Description: row.Description,
        Img: row.Img,
        Link: row.Link,
        Github: row.Github,
        Features: Array.isArray(row.Features) ? row.Features : [],
        TechStack: Array.isArray(row.TechStack) ? row.TechStack : [],
        Gallery: Array.isArray(row.Gallery) ? row.Gallery : [],
        Category: row.Category || "",
        Featured: !!row.Featured,
        Metrics: Array.isArray(row.Metrics) ? row.Metrics : [],
      }));

      const certSorted = (cert || []).slice().sort(cmp);

      const certificateData = certSorted.map((row) => ({ id: row.id, Img: row.Img, Link: row.Link }));

      setProjects(projectData);
      setCertificates(certificateData);

      localStorage.setItem("projects", JSON.stringify(projectData));
      localStorage.setItem("certificates", JSON.stringify(certificateData));
    } catch (error) {
      console.error("Error fetching data:", error);
      setLoadError("Failed to load portfolio data. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [sortAscending]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    AOS.refreshHard();
  }, [projects.length, certificates.length, value, showAllProjects]);

  // Filtering swaps the card set: without a refresh, AOS keeps new cards at
  // opacity 0 and the filter looks broken. Refresh after the DOM updates.
  useEffect(() => {
    const raf = requestAnimationFrame(() => AOS.refreshHard());
    return () => cancelAnimationFrame(raf);
  }, [search, techFilter, categoryFilter]);

  const toggleSort = () => {
    setSortAscending((prev) => !prev);
    // Instant UI feedback: reverse current lists
    setProjects((prev) => prev.slice().reverse());
    setCertificates((prev) => prev.slice().reverse());
  };

  const handleChange = (event, newValue) => {
    setValue(newValue);
  };

  const toggleShowMore = useCallback((type) => {
    if (type === 'projects') {
      setShowAllProjects(prev => !prev);
    } else {
      setShowAllCertificates(prev => !prev);
    }
  }, []);

  // Tab Certificates / Tech Stack bisa di-hide dari menu Settings admin.
  const tabDefs = [
    { id: "projects", icon: Code, label: `Projects (${projects.length})`, visible: true },
    { id: "certificates", icon: Award, label: `Certificates (${certificates.length})`, visible: showCertificatesTab },
    { id: "techstack", icon: Boxes, label: "Tech Stack", visible: showTechStackTab },
  ].filter((t) => t.visible);
  const activeTab = Math.min(value, tabDefs.length - 1);
  const tabIndex = (id) => tabDefs.findIndex((t) => t.id === id);

  // Category saved in admin wins; until king fills it, derive a sensible
  // category from title/tech so the category filter works on existing data
  // instead of showing only "All Categories".
  const effectiveCategory = (p) => {
    const saved = (p.Category || "").trim();
    if (saved) return saved;
    const hay = `${p.Title || ""} ${(p.TechStack || []).join(" ")}`.toLowerCase();
    if (/migrat|upgrade|openupgrade/.test(hay)) return "Migration";
    if (/dashboard/.test(hay)) return "Dashboards";
    if (/odoo/.test(hay)) return "Odoo Modules";
    if (/analy|power ?bi|tableau|looker|excel|sql|data/.test(hay)) return "Data Analytics";
    return "Other";
  };
  const normTech = (t) => String(t || "").trim().toLowerCase();
  const techOptions = ["All", ...Array.from(
    new Map(projects.flatMap((p) => p.TechStack || [])
      .map((t) => String(t || "").trim()).filter(Boolean)
      .map((t) => [normTech(t), t])).values()
  ).sort((a, b) => a.localeCompare(b))];
  const filteredProjects = projects.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchesSearch = !q || [p.Title, p.Description, effectiveCategory(p), ...(p.TechStack || [])]
      .filter(Boolean).join(" ").toLowerCase().includes(q);
    const matchesTech = techFilter === "All" || (p.TechStack || []).some((t) => normTech(t) === normTech(techFilter));
    const matchesCategory = categoryFilter === "All" || effectiveCategory(p) === categoryFilter;
    return matchesSearch && matchesTech && matchesCategory;
  });
  const displayedProjects = showAllProjects ? filteredProjects : filteredProjects.slice(0, initialItems);
  const featuredProjects = projects.filter((p) => p.Featured).slice(0, 6);
  // Category filter options come from the actual data (any value saved in
  // admin shows up), predefined categories first, the rest alphabetical.
  const dataCategories = Array.from(new Set(projects.map(effectiveCategory)));
  const categoryOptions = ["All",
    ...PROJECT_CATEGORIES.filter((c) => dataCategories.includes(c)),
    ...dataCategories.filter((c) => !PROJECT_CATEGORIES.includes(c)).sort(),
  ];
  const filtersActive = search.trim() !== "" || techFilter !== "All" || categoryFilter !== "All";
  const clearFilters = () => {
    setSearch("");
    setTechFilter("All");
    setCategoryFilter("All");
    setShowAllProjects(false);
  };
  const displayedCertificates = showAllCertificates ? certificates : certificates.slice(0, initialItems);

  return (
    <div className="md:px-[6%] xl:px-[10%] px-[5%] w-full sm:mt-0 mt-[3rem] overflow-hidden" id="Portofolio">
      {/* Header section - unchanged */}
      <div className="pb-6">
        <SectionHeading
          title="Portfolio Showcase"
          subtitle="Explore my journey through projects, certifications, and technical expertise."
        />
        <div className="mt-4 flex justify-center">
          <button
            onClick={toggleSort}
            className="px-3 py-1.5 text-slate-300 hover:text-white text-sm font-medium transition-all duration-300 bg-white/5 hover:bg-white/10 rounded-md border border-white/10 hover:border-white/20 backdrop-blur-sm"
            aria-label="Toggle sorting order"
            title={`Current: ${sortAscending ? 'Oldest → Newest' : 'Newest → Oldest'}`}
          >
            {sortAscending ? 'Oldest → Newest' : 'Newest → Oldest'}
          </button>
        </div>
      </div>

      {featuredProjects.length > 0 && !filtersActive && (
        <div className="mb-10">
          <h3 className="flex items-center gap-2 text-xl font-semibold text-white mb-5">
            <Star className="w-5 h-5 text-amber-400 fill-amber-400" /> Selected Work
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
            {featuredProjects.map((project) => (
              <CardProject key={`featured-${project.id}`} Img={project.Img} Title={project.Title}
                Description={project.Description} Link={project.Link} id={project.id}
                Category={project.Category} Metrics={project.Metrics} Featured />
            ))}
          </div>
        </div>
      )}

      <Box sx={{ width: "100%" }}>
        {/* AppBar and Tabs section - unchanged */}
        <AppBar
          position="static"
          elevation={0}
          sx={{
            bgcolor: "transparent",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "20px",
            position: "relative",
            overflow: "hidden",
            "&::before": {
              content: '""',
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: "linear-gradient(180deg, rgba(20, 184, 166, 0.03) 0%, rgba(59, 130, 246, 0.03) 100%)",
              backdropFilter: "blur(10px)",
              zIndex: 0,
            },
          }}
          className="md:px-4"
        >
          {/* Tabs remain unchanged */}
          <Tabs
            value={activeTab}
            onChange={handleChange}
            textColor="secondary"
            indicatorColor="secondary"
            variant="fullWidth"
            sx={{
              // Existing styles remain unchanged
              minHeight: "70px",
              "& .MuiTab-root": {
                fontSize: { xs: "0.9rem", md: "1rem" },
                fontWeight: "600",
                color: "#94a3b8",
                textTransform: "none",
                transition: "all 0.4s cubic-bezier(0.4, 0, 0.2, 1)",
                padding: "20px 0",
                zIndex: 1,
                margin: "8px",
                borderRadius: "12px",
                "&:hover": {
                  color: "#ffffff",
                  backgroundColor: "rgba(20, 184, 166, 0.1)",
                  transform: "translateY(-2px)",
                  "& .lucide": {
                    transform: "scale(1.1) rotate(5deg)",
                  },
                },
                "&.Mui-selected": {
                  color: "#fff",
                  background: "linear-gradient(135deg, rgba(20, 184, 166, 0.2), rgba(59, 130, 246, 0.2))",
                  boxShadow: "0 4px 15px -3px rgba(20, 184, 166, 0.2)",
                  "& .lucide": {
                    color: "#2dd4bf",
                  },
                },
              },
              "& .MuiTabs-indicator": {
                height: 0,
              },
              "& .MuiTabs-flexContainer": {
                gap: "8px",
              },
            }}
          >
            {tabDefs.map((t, i) => (
              <Tab
                key={t.id}
                icon={<t.icon className="mb-2 w-5 h-5 transition-all duration-300" />}
                label={t.label}
                {...a11yProps(i)}
              />
            ))}
          </Tabs>
        </AppBar>

          <TabPanel value={activeTab} index={tabIndex("projects")} dir={theme.direction}>
            <div className="flex flex-col sm:flex-row gap-3 mb-6">
              <label className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setShowAllProjects(false); }}
                  placeholder="Search projects..."
                  aria-label="Search projects"
                  className="w-full pl-9 pr-3 py-2 rounded-md bg-white/5 border border-white/10 text-sm text-slate-200 placeholder:text-slate-400 focus:outline-none focus:border-teal-400/60"
                />
              </label>
              <select
                value={techFilter}
                onChange={(e) => { setTechFilter(e.target.value); setShowAllProjects(false); }}
                aria-label="Filter by technology"
                className="px-3 py-2 rounded-md bg-white/5 border border-white/10 text-sm text-slate-200 focus:outline-none focus:border-teal-400/60 [&>option]:text-slate-900"
              >
                {techOptions.map((t) => <option key={t} value={t}>{t === "All" ? "All Technologies" : t}</option>)}
              </select>
              <select
                value={categoryFilter}
                onChange={(e) => { setCategoryFilter(e.target.value); setShowAllProjects(false); }}
                aria-label="Filter by category"
                className="px-3 py-2 rounded-md bg-white/5 border border-white/10 text-sm text-slate-200 focus:outline-none focus:border-teal-400/60 [&>option]:text-slate-900"
              >
                {categoryOptions.map((c) => <option key={c} value={c}>{c === "All" ? "All Categories" : c}</option>)}
              </select>
              {filtersActive && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-3 py-2 rounded-md bg-white border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-100 hover:border-teal-500 transition shrink-0 dark:bg-white/5 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/10 dark:hover:border-teal-400/50"
                >
                  Reset Filters
                </button>
              )}
            </div>
            {!loading && projects.length > 0 && (
              <p className="mb-4 text-sm text-slate-400" role="status">
                Showing {displayedProjects.length} of {filteredProjects.length} projects
                {filtersActive ? ` (filtered from ${projects.length})` : ""}
              </p>
            )}
            {loading && projects.length === 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6 lg:gap-8" role="status" aria-label="Loading projects">
                {[0,1,2,3,4,5].map((i) => (
                  <div key={i} className="animate-pulse rounded-2xl bg-slate-400/20 h-64" />
                ))}
              </div>
            ) : loadError && projects.length === 0 ? (
              <div className="text-center py-12" role="alert">
                <p className="text-slate-300 text-sm">{loadError}</p>
                <button onClick={fetchData} className="mt-4 px-4 py-2 rounded-md bg-gradient-to-r from-[#2563eb] to-[#0d9488] text-white text-sm font-medium">
                  Try Again
                </button>
              </div>
            ) : filteredProjects.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-slate-400 text-sm">No projects match your search.</p>
                <button onClick={clearFilters} className="mt-4 px-4 py-2 rounded-md bg-gradient-to-r from-[#2563eb] to-[#0d9488] text-white text-sm font-medium">
                  Reset Filters
                </button>
              </div>
            ) : (
            <div className="container mx-auto flex justify-center items-center overflow-hidden">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-6 lg:gap-8 w-full">
                {displayedProjects.map((project, index) => (
                  <div
                    key={project.id || index}
                    data-aos={index % 3 === 0 ? "fade-up-right" : index % 3 === 1 ? "fade-up" : "fade-up-left"}
                    data-aos-duration="700" data-aos-delay={(index % 3) * 110}
                    className="h-full"
                  >
                    <CardProject
                      Img={project.Img}
                      Title={project.Title}
                      Description={project.Description}
                      Link={project.Link}
                      id={project.id}
                      Category={project.Category}
                      Metrics={project.Metrics}
                      Featured={project.Featured}
                    />
                  </div>
                ))}
              </div>
            </div>
            )}
            {filteredProjects.length > initialItems && (
              <div className="mt-6 w-full flex justify-start">
                <ToggleButton
                  onClick={() => toggleShowMore('projects')}
                  isShowingMore={showAllProjects}
                />
              </div>
            )}
          </TabPanel>

          {showCertificatesTab && (
          <TabPanel value={activeTab} index={tabIndex("certificates")} dir={theme.direction}>
            {loading && certificates.length === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 md:gap-5 gap-4" role="status" aria-label="Loading certificates">
                {[0,1,2,3,4,5].map((i) => (
                  <div key={i} className="animate-pulse rounded-2xl bg-slate-400/20 aspect-[4/3]" />
                ))}
              </div>
            ) : (
            <div className="container mx-auto flex justify-center items-center overflow-hidden">
              <div className="grid grid-cols-1 md:grid-cols-3 md:gap-5 gap-4">
                {displayedCertificates.map((certificate, index) => (
                  <div
                    key={index}
                    data-aos={index % 3 === 0 ? "fade-up-right" : index % 3 === 1 ? "fade-up" : "fade-up-left"}
                    data-aos-duration="700" data-aos-delay={(index % 3) * 110}
                    className="h-full"
                  >
                    <Certificate ImgSertif={certificate.Img} CredentialLink={certificate.Link} />
                  </div>
                ))}
              </div>
            </div>
            )}
            {certificates.length > initialItems && (
              <div className="mt-6 w-full flex justify-start">
                <ToggleButton
                  onClick={() => toggleShowMore('certificates')}
                  isShowingMore={showAllCertificates}
                />
              </div>
            )}
          </TabPanel>
          )}

      {showTechStackTab && (
      <TabPanel value={activeTab} index={tabIndex("techstack")} dir={theme.direction}>
        <div className="container mx-auto flex justify-center items-center overflow-hidden pb-[5%]">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 lg:gap-8 gap-5">
            {techStacks.map((stack, index) => (
              <div
                key={stack.id || stack.name}
                data-aos={index % 3 === 0 ? "fade-up-right" : index % 3 === 1 ? "fade-up" : "fade-up-left"}
                data-aos-duration="700" data-aos-delay={(index % 3) * 110}
              >
                <TechStackIcon TechStackIcon={stack.icon} Language={stack.name} />
              </div>
            ))}
          </div>
        </div>
      </TabPanel>
      )}
    </Box>
  </div>
  );
}