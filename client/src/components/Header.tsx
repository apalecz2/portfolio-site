import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

const sections = [
    { id: "about", label: "About" },
    { id: "experience", label: "Experience" },
    { id: "projects", label: "Projects" },
    { id: "skills", label: "Skills" },
    { id: "education", label: "Education" },
    { id: "contact", label: "Contact" },
];

// Hairline line icons, drawn to match the page's thin rules.
const iconProps = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.25,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    // Courier Prime's tall ascent puts the nav text's visual centre ~1px above its box centre;
    // lift the icon to match.
    className: "-translate-y-px",
};

const SunIcon = () => (
    <svg {...iconProps}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
    </svg>
);

const MoonIcon = () => (
    <svg {...iconProps}>
        <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" />
    </svg>
);

// Three rules that fold into a cross (see .menu-icon in index.css).
const MenuIcon = ({ open }: { open: boolean }) => (
    <svg {...iconProps} className={`${iconProps.className} menu-icon ${open ? "is-open" : ""}`}>
        <path className="mi-top" d="M4 7h16" />
        <path className="mi-mid" d="M4 12h16" />
        <path className="mi-bot" d="M4 17h16" />
    </svg>
);

const Header: React.FC = () => {
    const [isDark, setIsDark] = useState(
        document.documentElement.classList.contains("new-dark")
    );
    const [menuOpen, setMenuOpen] = useState(false);
    // True when the links don't fit on one line beside the name; they move behind the menu button.
    const [collapsed, setCollapsed] = useState(true);
    const ref = useRef<HTMLElement | null>(null);
    const grainRef = useRef<HTMLDivElement | null>(null);
    const barRef = useRef<HTMLDivElement | null>(null);
    const menuGrainRef = useRef<HTMLDivElement | null>(null);
    const nameRef = useRef<HTMLAnchorElement | null>(null);
    const navRef = useRef<HTMLElement | null>(null);
    const themeRef = useRef<HTMLButtonElement | null>(null);

    // Collapse the links whenever the one-line row (name, links, theme button) would not fit, so
    // they never wrap. The inline nav stays rendered while collapsed (hidden, out of flow) so its
    // natural width can still be measured; none of the measured widths depend on `collapsed`.
    useLayoutEffect(() => {
        const bar = barRef.current;
        const name = nameRef.current;
        const nav = navRef.current;
        const theme = themeRef.current;
        if (!bar || !name || !nav || !theme) return;
        const check = () => {
            const gap = parseFloat(getComputedStyle(bar).columnGap) || 0;
            const needed = name.offsetWidth + nav.scrollWidth + theme.offsetWidth + gap * 2;
            setCollapsed(needed > bar.clientWidth);
        };
        check();
        const ro = new ResizeObserver(check);
        ro.observe(bar);
        ro.observe(nav);
        document.fonts?.ready.then(check);
        return () => ro.disconnect();
    }, []);

    useEffect(() => {
        if (!collapsed) setMenuOpen(false);
    }, [collapsed]);

    // The paper grain scrolls with the page, but the header is sticky: offset its copy of the
    // grain by its distance from the page root so the two line up seamlessly. Same for the
    // small-screen menu, which hangs below the header.
    useLayoutEffect(() => {
        const el = ref.current;
        const grain = grainRef.current;
        const root = el?.closest("#top");
        if (!el || !grain || !root) return;
        // Scroll events already fire once per frame; aligning in the handler avoids a frame of lag.
        const align = () => {
            const a = el.getBoundingClientRect();
            const b = root.getBoundingClientRect();
            grain.style.backgroundPosition = `${b.left - a.left}px ${b.top - a.top}px`;
            const mg = menuGrainRef.current;
            if (mg) {
                const m = mg.getBoundingClientRect();
                mg.style.backgroundPosition = `${b.left - m.left}px ${b.top - m.top}px`;
            }
        };
        align();
        window.addEventListener("scroll", align, { passive: true });
        window.addEventListener("resize", align);
        return () => {
            window.removeEventListener("scroll", align);
            window.removeEventListener("resize", align);
        };
    }, []);

    // Publish the header height so anchored sections scroll to just below it. Measured to the bottom
    // of the bar, so the open small-screen menu doesn't count.
    useLayoutEffect(() => {
        const bar = barRef.current;
        if (!bar) return;
        const publish = () =>
            document.documentElement.style.setProperty("--header-h", `${bar.offsetTop + bar.offsetHeight}px`);
        publish();
        const ro = new ResizeObserver(publish);
        ro.observe(bar);
        return () => ro.disconnect();
    }, []);

    // Close the small-screen menu on Escape or a click outside the header.
    useEffect(() => {
        if (!menuOpen) return;
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
        const onDown = (e: PointerEvent) => {
            if (!ref.current?.contains(e.target as Node)) setMenuOpen(false);
        };
        document.addEventListener("keydown", onKey);
        document.addEventListener("pointerdown", onDown);
        return () => {
            document.removeEventListener("keydown", onKey);
            document.removeEventListener("pointerdown", onDown);
        };
    }, [menuOpen]);

    // Crossfade the whole page between tones where the browser supports view transitions.
    const toggleDark = () => {
        const nowDark = !isDark;
        const apply = () => {
            flushSync(() => setIsDark(nowDark));
            document.documentElement.classList.toggle("new-dark", nowDark);
        };
        localStorage.theme = nowDark ? "new-dark" : "light";
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (!document.startViewTransition || reduce) apply();
        else document.startViewTransition(apply);
    };

    return (
        <header ref={ref} className="sticky top-0 z-30 bg-paper">
            <div ref={grainRef} aria-hidden="true" className="paper absolute inset-0" />
            <div className="relative mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pt-4 sm:pt-7">
                <div ref={barRef} className="flex items-center gap-x-8 border-b border-rule pb-2 sm:pb-[18px]">
                    <a
                        ref={nameRef}
                        href="#top"
                        className="mr-auto shrink-0 whitespace-nowrap font-display text-2xl font-semibold text-ink no-underline hover:opacity-70"
                    >
                        Aiden Paleczny
                    </a>

                    {/* Inline beside the name when it all fits on one line; behind the menu button otherwise */}
                    <nav
                        ref={navRef}
                        aria-label="Sections"
                        aria-hidden={collapsed}
                        inert={collapsed}
                        className={`flex shrink-0 gap-x-[26px] font-mono text-[15px] whitespace-nowrap ${
                            collapsed ? "pointer-events-none invisible absolute" : ""
                        }`}
                    >
                        {sections.map((s) => (
                            <a key={s.id} href={`#${s.id}`} className="flex min-h-11 items-center text-ink no-underline">
                                <span className="sweep pb-0.5">{s.label}</span>
                            </a>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setMenuOpen((o) => !o)}
                            aria-expanded={menuOpen}
                            aria-controls="mobile-nav"
                            aria-label={menuOpen ? "Close menu" : "Open menu"}
                            title="Menu"
                            className={`btn flex size-11 cursor-pointer items-center justify-center border border-rule bg-transparent text-ink ${collapsed ? "" : "hidden"}`}
                        >
                            <MenuIcon open={menuOpen} />
                        </button>

                        <button
                            ref={themeRef}
                            type="button"
                            onClick={toggleDark}
                            aria-pressed={isDark}
                            aria-label={isDark ? "Switch to paper (light) theme" : "Switch to darkroom (dark) theme"}
                            title={isDark ? "Paper" : "Darkroom"}
                            className="btn flex size-11 cursor-pointer items-center justify-center border border-rule bg-transparent text-ink"
                        >
                            {/* Both icons share one cell and swap with a turn (see .theme-icon in index.css) */}
                            <span className={`theme-icon grid [view-transition-name:theme-icon] ${isDark ? "is-dark" : ""}`}>
                                <span className="ti-sun">
                                    <SunIcon />
                                </span>
                                <span className="ti-moon">
                                    <MoonIcon />
                                </span>
                            </span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Small-screen menu: drops down over the page beneath the header rule */}
            <div
                id="mobile-nav"
                inert={!menuOpen}
                className={`absolute inset-x-0 top-full grid bg-paper transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${collapsed ? "" : "hidden"} ${
                    menuOpen ? "grid-rows-[1fr] shadow-lg" : "grid-rows-[0fr]"
                }`}
            >
                <div ref={menuGrainRef} aria-hidden="true" className="paper absolute inset-0" />
                <nav aria-label="Sections" className="relative overflow-hidden">
                    <div className="mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)]">
                        <ul className="flex flex-col border-b border-rule py-2 font-mono text-[15px]">
                            {sections.map((s) => (
                                <li key={s.id}>
                                    <a
                                        href={`#${s.id}`}
                                        onClick={() => setMenuOpen(false)}
                                        className="flex min-h-11 items-center text-ink no-underline"
                                    >
                                        <span className="sweep pb-0.5">{s.label}</span>
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>
                </nav>
            </div>
        </header>
    );
};

export default Header;
