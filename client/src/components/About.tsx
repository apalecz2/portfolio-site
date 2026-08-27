import SectionHeading from "./SectionHeading"

const About: React.FC = () => (
    <section id="about" className="px-4 sm:px-6 md:px-8 lg:px-10 xl:px-16 flex justify-center">
        <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
            <SectionHeading>About Me</SectionHeading>
            <p className="text-[var(--color-text)] text-base font-normal leading-normal py-3 px-4">
                Hi, I’m Aiden! I’m a Software Engineer and 2026 Software Engineering graduate from Western University (B.E.Sc., GPA 3.9/4.0), with 8 months of co-op experience building data-import automation and fault-detection tooling for commercial smart-building systems. Most of my work is full-stack, and I’m comfortable going lower-level when a problem calls for it: algorithmic optimization, desktop apps in Rust, and local ML inference.
                <br /><br />
                Right now I’m building Anchor, a cross-platform desktop app that extracts structured tables from scanned PDFs and photos using on-device AI, and I’m deep into cloud infrastructure and self-hosting. I run a Linux home server that deploys my projects with Docker behind secure networking tunnels. I’m always interested in new projects, collaborations, or just chatting about tech, so feel free to
                {" "}
                <a
                    href="#contact"
                    onClick={e => {
                        e.preventDefault();
                        const el = document.getElementById('contact');
                        if (el) {
                            const y = el.getBoundingClientRect().top + window.scrollY - 64;
                            window.scrollTo({ top: y, behavior: 'smooth' });
                        }
                    }}
                    className="underline hover:opacity-80"
                >
                    reach out
                </a>
                {" "}
                if you’d like to connect!
            </p>
        </div>
    </section>
)

export default About