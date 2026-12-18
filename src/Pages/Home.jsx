import React, { useState, useEffect, useCallback, memo } from "react"
import { Github, Linkedin, Mail, ExternalLink, FileText, Briefcase } from "lucide-react"
import { supabase } from "../lib/supabaseClient"
const DotLottieReact = React.lazy(() => import('@lottiefiles/dotlottie-react').then(m => ({ default: m.DotLottieReact })))
import AOS from 'aos'
import { DEFAULT_HERO_ANIMATION, fetchHeroAnimation, HERO_MEDIA_BOX_CLASS, HERO_MEDIA_CLASS } from "../lib/heroAnimation"
import HeroMediaImage from "../components/HeroMediaImage"
import 'aos/dist/aos.css'

// Memoized Components

const MainTitle = memo(() => (
  <div className="space-y-2" data-aos="fade-up" data-aos-delay="600">
    <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-6xl xl:text-7xl font-bold tracking-tight">
      <span className="relative inline-block">
        <span className="absolute -inset-2 bg-gradient-to-r from-[#2563eb] to-[#14b8a6] blur-2xl opacity-20"></span>
        <span className="relative bg-gradient-to-r from-white via-blue-100 to-teal-200 bg-clip-text text-transparent">
          Hello,
        </span>
      </span>
      <br />
      <span className="relative inline-block mt-2">
        <span className="absolute -inset-2 bg-gradient-to-r from-[#2563eb] to-[#14b8a6] blur-2xl opacity-20"></span>
        <span className="relative bg-gradient-to-r from-[#2563eb] to-[#14b8a6] bg-clip-text text-transparent">
        I'm Passionate
        </span>
      </span>
    </h1>
  </div>
));

const TechStack = memo(({ tech }) => (
  <div className="px-4 py-2 hidden sm:block rounded-full bg-white/5 backdrop-blur-sm border border-white/10 text-sm text-gray-300 hover:bg-white/10 hover:-translate-y-0.5 transition-all duration-300">
    {tech}
  </div>
));

const CTAButton = memo(({ href, text, icon: Icon, external }) => (
  <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
    <button className="group relative w-[160px] active:scale-95 transition-transform duration-150">
      <div className="absolute -inset-0.5 bg-gradient-to-r from-[#2563eb] to-[#0d9488] rounded-xl opacity-50 blur-md group-hover:opacity-90 transition-all duration-700"></div>
      <div className="relative h-11 bg-[#020617] backdrop-blur-xl rounded-lg border border-white/10 leading-none overflow-hidden">
        <div className="absolute inset-0 scale-x-0 group-hover:scale-x-100 origin-left transition-transform duration-500 bg-gradient-to-r from-[#2563eb]/20 to-[#0d9488]/20"></div>
        <span className="absolute inset-0 flex items-center justify-center gap-2 text-sm group-hover:gap-3 transition-all duration-300">
          <span className="bg-gradient-to-r from-gray-200 to-white bg-clip-text text-transparent font-medium z-10">
            {text}
          </span>
          <Icon className={`w-4 h-4 sm:w-5 sm:h-5 md:w-5 md:h-5 text-gray-200 ${text === 'Contact' ? 'group-hover:translate-x-1' : 'group-hover:rotate-45'} transform transition-all duration-300 z-10`} />
        </span>
      </div>
    </button>
  </a>
));

// Odoo logo (Simple Icons, CC0) — lucide has no Odoo icon
const OdooIcon = memo(({ className }) => (
  <svg role="img" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="currentColor" className={className} aria-hidden="true">
    <path d="M21.1002 15.7957c-1.6015 0-2.8997-1.2983-2.8997-2.8998s1.2983-2.8997 2.8997-2.8997c1.6015 0 2.8998 1.2982 2.8998 2.8997 0 1.5999-1.2979 2.8998-2.8998 2.8998zm0-1.2c.9388.0006 1.7003-.7601 1.7008-1.6989.0004-.9388-.7602-1.7003-1.699-1.7007h-.0018c-.9388.0004-1.6994.7619-1.699 1.7007.0005.9381.761 1.6985 1.699 1.699zm-6.0655 1.2c-1.6014 0-2.8997-1.2983-2.8997-2.8998s1.2983-2.8997 2.8997-2.8997c1.6015 0 2.8998 1.2982 2.8998 2.8997 0 1.5999-1.2999 2.8998-2.8998 2.8998zm0-1.2c.9389.0006 1.7003-.7601 1.7008-1.6989.0005-.9388-.7602-1.7003-1.699-1.7007h-.0018c-.9388.0004-1.6994.7619-1.699 1.7007.0005.9381.761 1.6985 1.699 1.699zM11.865 12.858c0 1.6199-1.2979 2.9378-2.8977 2.9378s-2.8998-1.314-2.8998-2.9358 1.1799-2.8597 2.8998-2.8597c.6359 0 1.2239.134 1.6998.484v-1.68a.6.6 0 0 1 1.2 0v4.0537h-.002zm-2.8977 1.7399c.9388.0005 1.7002-.7602 1.7007-1.699.0005-.9388-.7602-1.7003-1.699-1.7007h-.0017c-.9389.0004-1.6995.7619-1.699 1.7007.0004.9381.7608 1.6985 1.699 1.699zm-6.0675 1.1979C1.2983 15.7957 0 14.4974 0 12.8959s1.2983-2.8997 2.8998-2.8997 2.8997 1.2982 2.8997 2.8997c0 1.5999-1.2999 2.8998-2.8998 2.8998zm0-1.2c.9388.0006 1.7002-.7601 1.7007-1.699.0005-.9387-.7602-1.7002-1.699-1.7006h-.0017c-.9388.0004-1.6995.7619-1.699 1.7007.0004.9381.7608 1.6985 1.699 1.699z" />
  </svg>
));

const SocialLink = memo(({ icon: Icon, link, label, wide }) => (
  <a href={link} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
    <button className="group relative p-3 active:scale-90 transition-transform duration-150">
      <div className="absolute inset-0 bg-gradient-to-r from-[#2563eb] to-[#14b8a6] rounded-xl blur opacity-20 group-hover:opacity-40 transition duration-300"></div>
      <div className="relative rounded-xl bg-black/50 backdrop-blur-xl p-2 flex items-center justify-center border border-white/10 group-hover:border-white/20 transition-all duration-300">
        <Icon className={`${wide ? "w-7 sm:w-8 md:w-9" : "w-4 sm:w-5 md:w-6"} h-4 sm:h-5 md:h-6 text-gray-400 group-hover:text-white transition-colors`} />
      </div>
    </button>
  </a>
));


// Constants
const TYPING_SPEED = 100;
const ERASING_SPEED = 50;
const PAUSE_DURATION = 2000;
const WORDS = ["Data Analyst", "Data Science", "Accounting"];
const TECH_STACK = ["Excel", "PowerBI", "Looker", "Tableau", "SQL"];
const SOCIAL_LINKS = [
  { icon: Github, link: "https://github.com/ghozali25", label: "GitHub" },
  { icon: Linkedin, link: "https://www.linkedin.com/in/ahmadghozali25/", label: "LinkedIn" },
  { icon: OdooIcon, link: "https://apps.odoo.com/apps/modules/browse?author=Ahmad%20Ghozali", label: "Odoo Apps Store", wide: true }
];

const Home = ({ extras = {} }) => {
  const [text, setText] = useState("")
  const [isTyping, setIsTyping] = useState(true)
  const [wordIndex, setWordIndex] = useState(0)
  const [charIndex, setCharIndex] = useState(0)
  const [isLoaded, setIsLoaded] = useState(false)
  const [isHovering, setIsHovering] = useState(false)
  const [heroAnim, setHeroAnim] = useState(DEFAULT_HERO_ANIMATION)
  const [cvLink, setCvLink] = useState("");
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = supabase.storage.from('profile-images').getPublicUrl('about/cv_link.txt');
        if (!data?.publicUrl) return;
        const res = await fetch(`${data.publicUrl}?v=${Date.now()}`, { cache: 'no-store' });
        if (res.ok && alive) setCvLink((await res.text())?.trim() || "");
      } catch (_) { /* fallback link below */ }
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let alive = true;
    fetchHeroAnimation().then((v) => { if (alive) setHeroAnim(v); });
    return () => { alive = false; };
  }, []);

  // Optimize AOS initialization
  useEffect(() => {
    const initAOS = () => {
      AOS.init({
        once: true,
        offset: 40,
        duration: 750,
        easing: "ease-out-cubic",
        disable: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
    };

    initAOS();
    window.addEventListener('resize', initAOS);
    return () => window.removeEventListener('resize', initAOS);
  }, []);

  useEffect(() => {
    setIsLoaded(true);
    return () => setIsLoaded(false);
  }, []);

  // Optimize typing effect
  const handleTyping = useCallback(() => {
    if (isTyping) {
      if (charIndex < WORDS[wordIndex].length) {
        setText(prev => prev + WORDS[wordIndex][charIndex]);
        setCharIndex(prev => prev + 1);
      } else {
        setTimeout(() => setIsTyping(false), PAUSE_DURATION);
      }
    } else {
      if (charIndex > 0) {
        setText(prev => prev.slice(0, -1));
        setCharIndex(prev => prev - 1);
      } else {
        setWordIndex(prev => (prev + 1) % WORDS.length);
        setIsTyping(true);
      }
    }
  }, [charIndex, isTyping, wordIndex]);

  useEffect(() => {
    const timeout = setTimeout(
      handleTyping,
      isTyping ? TYPING_SPEED : ERASING_SPEED
    );
    return () => clearTimeout(timeout);
  }, [handleTyping]);

  // Lottie configuration
  
  const isDefaultAnim = heroAnim.preset === "current";
  const lottieOptions = {
    src: heroAnim.url,
    loop: true,
    autoplay: true,
    style: { width: "100%", height: "100%" },
    className: `${HERO_MEDIA_CLASS} transition-all duration-500 ${
      isDefaultAnim
        ? (isHovering
          ? "scale-[180%] sm:scale-[160%] md:scale-[150%] lg:scale-[145%] rotate-2"
          : "scale-[175%] sm:scale-[155%] md:scale-[145%] lg:scale-[140%]")
        : "scale-100"
    }`
  };

  return (
    <div className="relative min-h-screen overflow-hidden" id="Home">
      <div className={`relative z-10 transition-all duration-1000 ${isLoaded ? "opacity-100" : "opacity-0"}`}>
        <div className="container mx-auto px-[5%] sm:px-6 lg:px-[10%] min-h-screen">
          <div className="flex flex-col lg:flex-row items-center justify-center h-screen md:justify-between gap-0 sm:gap-12 lg:gap-20">
            {/* Left Column */}
            <div className="w-full lg:w-1/2 space-y-6 sm:space-y-8 text-left lg:text-left order-1 lg:order-1 lg:mt-0"
              data-aos="fade-right"
              data-aos-delay="200">
              <div className="space-y-4 sm:space-y-6">
                {extras.availability && (
                  <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-teal-500/10 border border-teal-400/30 text-teal-300 text-xs font-medium" data-aos="fade-up" data-aos-delay="400">
                    <span className="relative flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-400"></span>
                    </span>
                    {extras.availabilityText || "Available for work"}
                  </span>
                )}
                <MainTitle />

                {/* Typing Effect */}
                <div className="h-8 flex items-center" data-aos="fade-up" data-aos-delay="800">
                  <span className="text-xl md:text-2xl bg-gradient-to-r from-gray-100 to-gray-300 bg-clip-text text-transparent font-light">
                    {text}
                  </span>
                  <span className="w-[3px] h-6 bg-gradient-to-t from-[#2563eb] to-[#14b8a6] ml-1 animate-blink"></span>
                </div>

                {/* Description */}
                <p className="text-base md:text-lg text-gray-400 max-w-xl leading-relaxed font-light"
                  data-aos="fade-up"
                  data-aos-delay="1000">
                  I build Odoo modules, dashboards, and data solutions that help businesses work faster and decide with confidence.
                </p>

                {/* Tech Stack */}
                <div className="flex flex-wrap gap-3 justify-start" data-aos="fade-up" data-aos-delay="1200">
                  {TECH_STACK.map((tech, index) => (
                    <TechStack key={index} tech={tech} />
                  ))}
                </div>

                {/* CTA Buttons */}
                <div className="flex flex-row flex-wrap gap-3 w-full justify-start" data-aos="fade-up" data-aos-delay="1400">
                  <CTAButton href="#Contact" text="Hire Me" icon={Briefcase} />
                  <CTAButton href={cvLink || "https://drive.google.com/drive/folders/1BOm51Grsabb3zj6Xk27K-iRwI1zITcpo"} text="Download CV" icon={FileText} external />
                  <CTAButton href="#Portofolio" text="Projects" icon={ExternalLink} />
                </div>

                {/* Social Links */}
                <div className="flex gap-4 justify-start" data-aos="fade-up" data-aos-delay="1600">
                  {SOCIAL_LINKS.map((social, index) => (
                    <SocialLink key={index} {...social} />
                  ))}
                </div>
              </div>
            </div>

            {/* Right Column - Optimized Lottie Animation */}
            <div className="w-full lg:w-1/2 relative flex items-center justify-center order-2 lg:order-2 mt-8 lg:mt-0 overflow-hidden"
              onMouseEnter={() => setIsHovering(true)}
              onMouseLeave={() => setIsHovering(false)}
              data-aos="fade-left"
              data-aos-delay="600">
              <div className={`${HERO_MEDIA_BOX_CLASS} opacity-90`}>
                <div className={`absolute inset-0 bg-gradient-to-r from-[#2563eb]/10 to-[#14b8a6]/10 rounded-3xl blur-3xl transition-all duration-700 ease-in-out ${
                  isHovering ? "opacity-50 scale-105" : "opacity-20 scale-100"
                }`}>
                </div>

                <div className={`hero-media relative z-10 w-full h-full opacity-90 transform transition-transform duration-500 ${
                  isHovering ? "scale-105" : "scale-100"
                }`}>
                  {heroAnim.type === "lottie"
                    ? <React.Suspense fallback={<div className="w-full h-full" aria-hidden="true" />}><DotLottieReact key={heroAnim.url} {...lottieOptions} /></React.Suspense>
                    : <HeroMediaImage key={heroAnim.url} src={heroAnim.url} alt={heroAnim.name || "Hero illustration"} className={HERO_MEDIA_CLASS} />}
                </div>

                <div className={`absolute inset-0 pointer-events-none transition-all duration-700 ${
                  isHovering ? "opacity-50" : "opacity-20"
                }`}>
                  <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-gradient-to-br from-blue-500/10 to-teal-500/10 blur-3xl animate-[pulse_6s_cubic-bezier(0.4,0,0.6,1)_infinite] transition-all duration-700 ${
                    isHovering ? "scale-110" : "scale-100"
                  }`}>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default memo(Home);