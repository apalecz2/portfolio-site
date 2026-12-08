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
            { threshold: 0.1 } // trigger when 10% is visible (tall sections may never reach a higher ratio on phones)
        );

        if (ref.current) {
            observer.observe(ref.current);
        }

        return () => observer.disconnect();
    }, []);

    return (
        <div
            ref={ref}
            className={`transition-opacity duration-1000 ease-out ${isVisible ? "opacity-100" : "opacity-0"
                }`}
        >
            {children}
        </div>
    );
};

export default FadeInSection;