import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Navbar from "./components/Navbar";
import { AnimatePresence } from 'framer-motion';
import { trackPageView } from "./lib/analytics";
import { DEFAULT_SITE_SETTINGS, fetchSiteSettings, applyFavicon } from "./lib/siteSettings";
import { fetchSiteContent } from "./lib/siteContent";
import { ArrowUp } from "lucide-react";
import CommandPalette from "./components/CommandPalette";
import Dock from "./components/Dock";

const Footer = () => (
  <footer>
    <hr className="my-3 border-gray-400 opacity-15 sm:mx-auto lg:my-6 text-center" />
    <span className="block text-sm pb-28 text-gray-500 text-center dark:text-gray-400">
      © {new Date().getFullYear()}{" "}
      <a href="https://hiddenlab.me/" className="hover:underline">Ahmad Ghozali</a>
      {" "}· Data Analyst &amp; Odoo Developer
    </span>
  </footer>
);

const Skeleton = ({ label = "Loading..." }) => (
  <div className="w-full max-w-6xl mx-auto px-[5%] py-16" role="status" aria-label={label}>
    <div className="animate-pulse space-y-4">
      <div className="h-8 w-1/3 mx-auto rounded bg-slate-400/20" />
      <div className="h-4 w-1/2 mx-auto rounded bg-slate-400/20" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 pt-6">
        {[0,1,2].map((i) => <div key={i} className="h-56 rounded-2xl bg-slate-400/20" />)}
      </div>
    </div>
    <span className="sr-only">{label}</span>
  </div>
);

const BackToTop = () => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);
  if (!visible) return null;
  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      title="Back to top"
      className="fixed bottom-24 left-4 z-50 p-3 rounded-full bg-gradient-to-r from-[#2563eb] to-[#14b8a6] text-white shadow-lg hover:-translate-y-0.5 transition-transform"
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
};

const NotFound = () => (
  <div className="public-site min-h-screen flex flex-col items-center justify-center px-6 text-center">
    <p className="text-6xl font-bold bg-gradient-to-r from-[#2563eb] to-[#14b8a6] bg-clip-text text-transparent">404</p>
    <h1 className="mt-4 text-2xl font-semibold">Page Not Found</h1>
    <p className="mt-2 text-gray-400">The page you are looking for does not exist.</p>
    <a href="#Home" className="mt-6 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#2563eb] to-[#0d9488] text-white text-sm font-medium">
      Back to Home
    </a>
  </div>
);

const Home = React.lazy(() => import("./Pages/Home"));
const About = React.lazy(() => import("./Pages/About"));
const AnimatedBackground = React.lazy(() => import("./components/Background"));
const Portofolio = React.lazy(() => import("./Pages/Portofolio"));
const ResumeTimeline = React.lazy(() => import("./components/ResumeTimeline"));
const ContactPage = React.lazy(() => import("./Pages/Contact"));
const Admin = React.lazy(() => import("./Pages/Admin"));
const ProjectDetails = React.lazy(() => import("./components/ProjectDetail"));
const WelcomeScreen = React.lazy(() => import("./Pages/WelcomeScreen"));
const TechMarquee = React.lazy(() => import("./components/Sections").then(m => ({ default: m.TechMarquee })));
const Testimonials = React.lazy(() => import("./components/Sections").then(m => ({ default: m.Testimonials })));
const Faq = React.lazy(() => import("./components/Sections").then(m => ({ default: m.Faq })));
const WhatsAppButton = React.lazy(() => import("./components/Sections").then(m => ({ default: m.WhatsAppButton })));

const LandingPage = ({ showWelcome, setShowWelcome, theme, onToggleTheme, settings, content }) => {
  return (
    <div className="public-site">
      <AnimatePresence mode="wait">
        {showWelcome && (
          <Suspense fallback={null}>
            <WelcomeScreen onLoadingComplete={() => setShowWelcome(false)} />
          </Suspense>
        )}
      </AnimatePresence>

      {true && (
        <>
          <Navbar theme={theme} onToggleTheme={onToggleTheme} settings={settings} />
          <Suspense
            fallback={<Skeleton label="Loading experience..." />}
          >
            <AnimatedBackground />
            {/* Layar pertama mobile: Home + marquee saja (100dvh),
                About mulai di bawah fold. Desktop tidak berubah. */}
            <div className="max-sm:flex max-sm:flex-col max-sm:min-h-[100dvh]">
              {settings.hero && <Home />}
              {settings.tech_marquee && (
                <Suspense fallback={null}><TechMarquee /></Suspense>
              )}
            </div>
            {settings.about && <About />}
            {settings.portfolio && (
              <Portofolio showCertificatesTab={settings.certificates_tab} showGithubTab={settings.github_tab} />
            )}
            {/* Experience & Education sesudah Portfolio, sebelum Contact */}
            {(settings.experience || settings.education) && (
              <ResumeTimeline showExperience={settings.experience} showEducation={settings.education} />
            )}
            {settings.testimonials && <Testimonials items={content.testimonials} />}
            {settings.faq && <Faq items={content.faq} />}
            {(settings.contact || settings.clients) && (
              <ContactPage showContact={settings.contact} showClients={settings.clients} />
            )}
          </Suspense>
          <Footer />
          <Suspense fallback={null}><WhatsAppButton number={content.extras?.whatsapp} /></Suspense>
        </>
      )}
    </div>
  );
};

const ProjectPageLayout = ({ id, theme, onToggleTheme, settings }) => (
  <div className="public-site pt-16">
    <Navbar theme={theme} onToggleTheme={onToggleTheme} settings={settings} />
    <Suspense
      fallback={<Skeleton label="Loading project details..." />}
    >
      <ProjectDetails id={id} />
    </Suspense>
    <Footer />
  </div>
);

function App() {
  // Welcome screen only once per browser session, not on every reload/return.
  const [showWelcome, setShowWelcome] = useState(() => {
    try { return sessionStorage.getItem('welcome_seen') !== '1'; } catch (_) { return true; }
  });
  const finishWelcome = () => {
    try { sessionStorage.setItem('welcome_seen', '1'); } catch (_) {}
    setShowWelcome(false);
  };
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('site_theme') === 'light' ? 'light' : 'dark'; } catch (_) { return 'dark'; } });
  const toggleTheme = () => setTheme((t) => { const next = t === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('site_theme', next); } catch (_) {} return next; });
  const [hash, setHash] = useState(typeof window !== 'undefined' ? window.location.hash : '');
  // Toggle seksi publik dari menu Settings admin; default semua tampil.
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  const [content, setContent] = useState({ faq: [], testimonials: [], extras: {} });
  useEffect(() => {
    let alive = true;
    fetchSiteSettings().then(({ settings: s }) => { if (alive) { setSettings(s); applyFavicon(s.brand_favicon); } });
    fetchSiteContent().then(({ content: c }) => { if (alive) setContent(c); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('light', theme === 'light');
  }, [theme]);

  // Refresh/load awal selalu mulai dari Home paling atas.
  // Hash seksi (#Portofolio dll) dari klik sebelumnya tidak boleh
  // membuat halaman refresh mendarat di seksi itu; deep-link detail
  // proyek (#project/id) dan admin tetap dihormati.
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
    const h = window.location.hash || '';
    if (h && !h.startsWith('#project/') && h !== '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      setHash('');
    }
    if (!h.startsWith('#project/')) window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Compatibility: rewrite path routes to hash routes
    if (typeof window !== 'undefined') {
      const { pathname } = window.location;
      if (pathname.startsWith('/admin')) {
        window.location.replace('/#admin');
        return;
      }
      if (pathname.startsWith('/project/')) {
        const id = pathname.split('/').pop();
        window.location.replace(`/#project/${id}`);
        return;
      }
    }
    const onHashChange = () => setHash(window.location.hash || '');
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const route = useMemo(() => {
    if (hash.startsWith('#project/')) {
      const id = hash.replace('#project/', '');
      return { name: 'project', id };
    }
    if (hash === '#admin') return { name: 'admin' };
    const sections = ['', '#', '#home', '#about', '#portofolio', '#resume', '#testimonials', '#faq', '#contact', '#clients', '#projects', '#certificates', '#techstack', '#contacts'];
    if (sections.includes(hash.toLowerCase())) return { name: 'home' };
    return { name: 'notfound' };
  }, [hash]);

  // Deep-link seksi (#Portofolio dll): sesudah halaman home ter-render,
  // scroll ke seksi tujuan — tanpa ini Back to Projects mendarat di Home.
  useEffect(() => {
    if (route.name !== 'home' || !hash || hash === '#') return;
    const targetId = hash.slice(1);
    const timers = [80, 400, 1000].map((delay) => setTimeout(() => {
      const el = document.getElementById(targetId)
        || document.querySelector(`[id="${targetId}" i]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, delay));
    return () => timers.forEach(clearTimeout);
  }, [route.name, hash]);

  // Visitor analytics: public pages only, never the admin panel.
  useEffect(() => {
    if (route.name === 'home') trackPageView('/');
    else if (route.name === 'project') trackPageView(`/project/${route.id}`);
  }, [route]);

  return (
    <>
      {route.name === 'home' && (
        <LandingPage showWelcome={showWelcome} setShowWelcome={finishWelcome} theme={theme} onToggleTheme={toggleTheme} settings={settings} content={content} />
      )}
      {route.name === 'project' && (
        <ProjectPageLayout id={route.id} theme={theme} onToggleTheme={toggleTheme} settings={settings} />
      )}
      {route.name === 'notfound' && <NotFound />}
      {route.name !== 'admin' && <BackToTop />}
      {route.name !== 'admin' && <Dock settings={settings} />}
      {route.name !== 'admin' && <CommandPalette theme={theme} onToggleTheme={toggleTheme} />}
      {route.name === 'admin' && (
        <Suspense
          fallback={<Skeleton label="Loading admin panel..." />}
        >
          <Admin />
        </Suspense>
      )}
    </>
  );
}

export default App;