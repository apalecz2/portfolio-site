import Section from "./Section"
import { rv } from "./motion"

const About: React.FC = () => (
    <Section id="about" title="About">
        <div className="flex max-w-[760px] min-w-0 flex-[999_1_480px] flex-col gap-6 text-[clamp(19px,1.6vw,22px)] leading-[1.6]">
            <p {...rv(1)} className="m-0">
                Hi, I’m Aiden. I’m a Software Engineer and 2026 Software Engineering graduate from Western University
                (B.E.Sc., GPA 3.9/4.0), with{" "}
                <span className="text-accent">8 months of co-op experience</span> building
                data-import automation and fault-detection tooling for commercial smart-building systems. Most of my work
                is full-stack, and I’m comfortable going lower-level when a problem calls for it: algorithmic optimization,
                desktop apps in Rust, and local ML inference.
            </p>
            <p {...rv(2)} className="m-0">
                Right now I’m building <span className="font-semibold text-accent-2">Anchor</span>, a cross-platform
                desktop app that extracts structured tables from scanned PDFs and photos using on-device AI, and I’m deep
                into cloud infrastructure and self-hosting. I run a Linux home server that deploys my projects with Docker
                behind secure networking tunnels. I’m always interested in new projects, collaborations, or just chatting
                about tech, so feel free to{" "}
                <a href="#contact" className="prose-link text-accent">reach out</a> if you’d like to connect.
            </p>
        </div>
    </Section>
)

export default About
