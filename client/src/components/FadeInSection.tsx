import { useRef, useState, useEffect } from "react";

interface FadeInSectionProps {
    children: React.ReactNode;
}

const FadeInSection: React.FC<FadeInSectionProps> = ({ children }) => {
    const ref = useRef<HTMLDivElement | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        setIsVisible(true);
                        observer.unobserve(entry.target); // fade in only once
                    }
                });
            },
            // Trigger once the section's top has scrolled a quarter of the way up the screen, rather than
            // the moment it peeks in. A pixel margin, not a ratio, so tall sections on phones still reveal.
            { threshold: 0, rootMargin: "0px 0px -25% 0px" }
        );

        if (ref.current) {
            observer.observe(ref.current);
        }

        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={ref}
            // .reveal/.is-in drive the staggered reveals inside (data-rv, .rv-line, ... in index.css).
            className={`reveal transition-opacity duration-700 ease-out ${isVisible ? "is-in opacity-100" : "opacity-0"}`}
        >
            {children}
        </div>
    );
};

export default FadeInSection;