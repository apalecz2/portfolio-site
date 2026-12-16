import { useLayoutEffect, useRef, useState } from "react";

const sections = [
    { id: "about", label: "About" },
    { id: "experience", label: "Experience" },
    { id: "skills", label: "Skills" },
    { id: "projects", label: "Projects" },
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

const Header: React.FC = () => {
    const [isDark, setIsDark] = useState(
        document.documentElement.classList.contains("new-dark")
    );
    const ref = useRef<HTMLElement | null>(null);
    const grainRef = useRef<HTMLDivElement | null>(null);

    // The paper grain scrolls with the page, but the header is sticky: offset its copy of the
    // grain by its distance from the page root so the two line up seamlessly.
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
        };
        align();
        window.addEventListener("scroll", align, { passive: true });
        window.addEventListener("resize", align);
        return () => {
            window.removeEventListener("scroll", align);
            window.removeEventListener("resize", align);
        };
    }, []);

    // Publish the header height so anchored sections scroll to just below it.
    useLayoutEffect(() => {
        const el = ref.current;
        if (!el) return;
        const publish = () =>
            document.documentElement.style.setProperty("--header-h", `${el.offsetHeight}px`);
        publish();
        const ro = new ResizeObserver(publish);
        ro.observe(el);
        return () => ro.disconnect();
    }, []);

    const toggleDark = () => {
        const nowDark = !isDark;
        setIsDark(nowDark);
        document.documentElement.classList.toggle("new-dark", nowDark);
        localStorage.theme = nowDark ? "new-dark" : "light";
    };

    return (
        <header ref={ref} className="sticky top-0 z-30 bg-paper">
            <div ref={grainRef} aria-hidden="true" className="paper absolute inset-0" />
            <div className="relative mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] pt-4 sm:pt-7">
                <div className="flex flex-wrap items-center gap-x-8 gap-y-1 border-b border-rule pb-2 sm:pb-[18px]">
                    <a
                        href="#top"
                        className="mr-auto font-display text-2xl font-semibold text-ink no-underline hover:opacity-70"
                    >
                        Aiden Paleczny
                    </a>

                    {/* One scrollable row under the name on small screens, inline beside it from md up */}
                    <nav
                        aria-label="Sections"
                        className="order-3 -mx-1 flex w-full gap-x-[26px] overflow-x-auto px-1 font-mono text-[15px] whitespace-nowrap [scrollbar-width:none] md:order-none md:mx-0 md:w-auto md:flex-wrap md:px-0"
                    >
                        {sections.map((s) => (
                            <a
                                key={s.id}
                                href={`#${s.id}`}
                                className="flex min-h-11 items-center text-ink no-underline underline-offset-4 decoration-1 hover:underline"
                            >
                                {s.label}
                            </a>
                        ))}
                    </nav>

                    <button
                        type="button"
                        onClick={toggleDark}
                        aria-pressed={isDark}
                        aria-label={isDark ? "Switch to paper (light) theme" : "Switch to darkroom (dark) theme"}
                        title={isDark ? "Paper" : "Darkroom"}
                        className="btn flex size-11 cursor-pointer items-center justify-center border border-rule bg-transparent text-ink"
                    >
                        {isDark ? <SunIcon /> : <MoonIcon />}
                    </button>
                </div>
            </div>
        </header>
    );
};

export default Header;
