import React, { useState, useEffect } from "react";
import { Menu, X, Sun, Moon, Search } from "lucide-react";

const Navbar = ({ theme = 'dark', onToggleTheme, settings = {} }) => {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const [activeSection, setActiveSection] = useState("Home");
    
    // Menu mengikuti toggle Settings admin: seksi yang di-hide
    // tidak tampil di navbar. Default (settings kosong) semua tampil.
    const show = (key) => settings[key] !== false;
    const navItems = [
        { href: "#Home", label: "Home", visible: show("hero") },
        { href: "#About", label: "About", visible: show("about") },
        { href: "#Portofolio", label: "Portfolio", visible: show("portfolio") },
        { href: "#Resume", label: "Resume", visible: show("experience") || show("education") },
        { href: "#Contact", label: "Contact", visible: show("contact") || show("clients") },
    ].filter((item) => item.visible);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
            const sections = navItems.map(item => {
                const section = document.querySelector(item.href);
                if (section) {
                    return {
                        id: item.href.replace("#", ""),
                        offset: section.offsetTop - 550,
                        height: section.offsetHeight
                    };
                }
                return null;
            }).filter(Boolean);

            const currentPosition = window.scrollY;
            const active = sections.find(section => 
                currentPosition >= section.offset && 
                currentPosition < section.offset + section.height
            );

            if (active) {
                setActiveSection(active.id);
            }
        };

        window.addEventListener("scroll", handleScroll);
        handleScroll();
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
    }, [isOpen]);

    const scrollToSection = (e, href) => {
        e.preventDefault();
        const section = document.querySelector(href);
        if (section) {
            const top = section.offsetTop - 100;
            window.scrollTo({
                top: top,
                behavior: "smooth"
            });
        } else {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
        setIsOpen(false);
    };

    return (
        <nav
        className={`fixed w-full top-0 z-50 transition-all duration-500 ${
            isOpen
                ? "bg-[#020617] opacity-100"
                : scrolled
                ? "bg-[#020617]/70 backdrop-blur-xl shadow-[0_8px_30px_rgba(0,0,0,0.35)] border-b border-white/5"
                : "bg-transparent"
        }`}
    >
        <div className="mx-auto px-4 sm:px-6 lg:px-[10%]">
            <div className="flex items-center justify-between h-16">
                {/* Logo */}
                <div className="flex-shrink-0">
                    <a
                        href="#Home"
                        onClick={(e) => scrollToSection(e, "#Home")}
                        className="text-xl font-bold text-[#14b8a6]"
                    >
                        {settings.brand_favicon ? <img src={settings.brand_favicon} alt="" className="brand-favicon inline-block h-6 w-6 sm:h-7 sm:w-7 rounded-full object-cover align-[-5px] mr-2" /> : null}{settings.brand_name || "Ali"}
                    </a>
                </div>
    
                {/* Desktop Navigation */}
                <div className="hidden md:block">
                    <div className="ml-8 flex items-center space-x-4">
                        {navItems.map((item) => (
                            <a
                                key={item.label}
                                href={item.href}
                                onClick={(e) => scrollToSection(e, item.href)}
                                className="group relative px-1 py-2 text-sm font-medium"
                            >
                                <span
                                    className={`relative z-10 transition-colors duration-300 ${
                                        activeSection === item.href.substring(1)
                                            ? "text-teal-400 font-semibold"
                                            : "text-[#ccfbf1] group-hover:text-white"
                                    }`}
                                >
                                    {item.label}
                                </span>
                                <span
                                    className={`absolute bottom-0 left-0 w-full h-0.5 bg-[#14b8a6] transform origin-left transition-transform duration-300 ${
                                        activeSection === item.href.substring(1)
                                            ? "scale-x-100"
                                            : "scale-x-0 group-hover:scale-x-100"
                                    }`}
                                />
                            </a>
                        ))}
                    </div>
                </div>
    
                <button
                    type="button"
                    onClick={() => window.dispatchEvent(new Event("open-command-palette"))}
                    aria-label="Open command palette (Ctrl+K)"
                    title="Search (Ctrl+K)"
                    className="ml-2 flex items-center gap-2 p-2.5 sm:px-3 rounded-full border border-white/10 text-[#ccfbf1] hover:text-white transition active:scale-90"
                >
                    <Search className="w-5 h-5" />
                    <kbd className="hidden lg:block text-[11px] font-medium opacity-70">Ctrl K</kbd>
                </button>

                <button type="button" onClick={onToggleTheme} aria-label="Toggle light/night mode" className="ml-2 p-2.5 rounded-full border border-white/10 text-[#ccfbf1] hover:text-white transition active:scale-90">
                    {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
                </button>

                {/* Mobile Menu Button */}
                <div className="md:hidden">
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className={`relative p-2 active:scale-90 text-[#ccfbf1] hover:text-white transition-transform duration-300 ease-in-out transform ${
                            isOpen ? "rotate-90 scale-125" : "rotate-0 scale-100"
                        }`}
                    >
                        {isOpen ? (
                            <X className="w-6 h-6" />
                        ) : (
                            <Menu className="w-6 h-6" />
                        )}
                    </button>
                </div>
            </div>
        </div>
    
        {/* Mobile Menu Overlay */}
        <div
            className={`md:hidden fixed inset-0 bg-[#020617] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isOpen
                    ? "opacity-100 translate-y-0"
                    : "opacity-0 translate-y-[-100%] pointer-events-none"
            }`}
            style={{ top: "64px", height: "calc(100vh - 64px)" }}
        >
            <div className="flex flex-col h-full overflow-y-auto">
                <div className="px-4 py-4 flex items-center justify-end" />
                <div className="px-4 py-2 space-y-4 flex-1">
                    {navItems.map((item, index) => (
                        <a
                            key={item.label}
                            href={item.href}
                            onClick={(e) => scrollToSection(e, item.href)}
                            className={`block px-4 py-3 text-lg font-medium transition-all duration-300 ease ${
                                activeSection === item.href.substring(1)
                                    ? "text-teal-400 font-semibold"
                                    : "text-[#ccfbf1] hover:text-white"
                            }`}
                            style={{
                                transitionDelay: `${index * 100}ms`,
                                transform: isOpen ? "translateX(0)" : "translateX(50px)",
                                opacity: isOpen ? 1 : 0,
                            }}
                        >
                            {item.label}
                        </a>
                    ))}
                </div>
            </div>
        </div>
    </nav>
    
    );
};

export default Navbar;