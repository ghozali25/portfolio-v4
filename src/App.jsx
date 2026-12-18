import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Navbar from "./components/Navbar";
import { AnimatePresence } from 'framer-motion';
import { trackPageView } from "./lib/analytics";
import { DEFAULT_SITE_SETTINGS, fetchSiteSettings } from "./lib/siteSettings";

const Home = React.lazy(() => import("./Pages/Home"));
const About = React.lazy(() => import("./Pages/About"));
const AnimatedBackground = React.lazy(() => import("./components/Background"));
const Portofolio = React.lazy(() => import("./Pages/Portofolio"));
const ResumeTimeline = React.lazy(() => import("./components/ResumeTimeline"));
const ContactPage = React.lazy(() => import("./Pages/Contact"));
const Admin = React.lazy(() => import("./Pages/Admin"));
const ProjectDetails = React.lazy(() => import("./components/ProjectDetail"));
const WelcomeScreen = React.lazy(() => import("./Pages/WelcomeScreen"));

const LandingPage = ({ showWelcome, setShowWelcome, theme, onToggleTheme, settings }) => {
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
            fallback={
              <div className="w-full flex justify-center py-10 text-gray-400 text-sm">
                Loading experience...
              </div>
            }
          >
            <AnimatedBackground />
            {settings.hero && <Home />}
            {settings.about && <About />}
            {settings.portfolio && (
              <Portofolio showCertificatesTab={settings.certificates_tab} showTechStackTab={settings.tech_stack_tab} />
            )}
            {/* Experience & Education sesudah Portfolio, sebelum Contact */}
            {(settings.experience || settings.education) && (
              <ResumeTimeline showExperience={settings.experience} showEducation={settings.education} />
            )}
            {(settings.contact || settings.clients) && (
              <ContactPage showContact={settings.contact} showClients={settings.clients} />
            )}
          </Suspense>
          <footer>
            <center>
              <hr className="my-3 border-gray-400 opacity-15 sm:mx-auto lg:my-6 text-center" />
              <span className="block text-sm pb-4 text-gray-500 text-center dark:text-gray-400">
                2025{" "}
                <a href="https://flowbite.com/" className="hover:underline">
                  Ahmad Ghozali
                </a>
              </span>
            </center>
          </footer>
        </>
      )}
    </div>
  );
};

const ProjectPageLayout = ({ id, theme, onToggleTheme, settings }) => (
  <div className="public-site pt-16">
    <Navbar theme={theme} onToggleTheme={onToggleTheme} settings={settings} />
    <Suspense
      fallback={
        <div className="w-full flex justify-center py-10 text-gray-400 text-sm">
          Loading project details...
        </div>
      }
    >
      <ProjectDetails id={id} />
    </Suspense>
    <footer>
      <center>
        <hr className="my-3 border-gray-400 opacity-15 sm:mx-auto lg:my-6 text-center" />
        <span className="block text-sm pb-4 text-gray-500 text-center dark:text-gray-400">
          2025{" "}
          <a href="https://flowbite.com/" className="hover:underline">
            Ahmad Ghozali
          </a>
        </span>
      </center>
    </footer>
  </div>
);

function App() {
  const [showWelcome, setShowWelcome] = useState(true);
  const [theme, setTheme] = useState(() => { try { return localStorage.getItem('site_theme') === 'light' ? 'light' : 'dark'; } catch (_) { return 'dark'; } });
  const toggleTheme = () => setTheme((t) => { const next = t === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('site_theme', next); } catch (_) {} return next; });
  const [hash, setHash] = useState(typeof window !== 'undefined' ? window.location.hash : '');
  // Toggle seksi publik dari menu Settings admin; default semua tampil.
  const [settings, setSettings] = useState(DEFAULT_SITE_SETTINGS);
  useEffect(() => {
    let alive = true;
    fetchSiteSettings().then(({ settings: s }) => { if (alive) setSettings(s); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('light', theme === 'light');
  }, [theme]);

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
    return { name: 'home' };
  }, [hash]);

  // Visitor analytics: public pages only, never the admin panel.
  useEffect(() => {
    if (route.name === 'home') trackPageView('/');
    else if (route.name === 'project') trackPageView(`/project/${route.id}`);
  }, [route]);

  return (
    <>
      {route.name === 'home' && (
        <LandingPage showWelcome={showWelcome} setShowWelcome={setShowWelcome} theme={theme} onToggleTheme={toggleTheme} settings={settings} />
      )}
      {route.name === 'project' && (
        <ProjectPageLayout id={route.id} theme={theme} onToggleTheme={toggleTheme} settings={settings} />
      )}
      {route.name === 'admin' && (
        <Suspense
          fallback={
            <div className="w-full flex justify-center py-10 text-gray-400 text-sm">
              Loading admin panel...
            </div>
          }
        >
          <Admin />
        </Suspense>
      )}
    </>
  );
}

export default App;