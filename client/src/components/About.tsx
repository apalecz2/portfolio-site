import Section from "./Section"
import { rv } from "./motion"

const external = { target: "_blank", rel: "noopener noreferrer" } as const

const About: React.FC = () => (
    <Section id="about" title="About">
        <div className="flex max-w-[760px] min-w-0 flex-[999_1_480px] flex-col gap-6 text-[clamp(19px,1.6vw,22px)] leading-[1.6]">
            <p {...rv(1)} className="m-0">
                Hi, I’m Aiden! I graduated from Western University in 2026 with a degree in Software Engineering
                (B.E.Sc., 3.9 GPA). Right now I’m a{" "}
                <span className="text-accent">developer trainee at Jarvis Consulting Group</span>, where I’m learning
                IBM mainframe development, including assembler.
            </p>
            <p {...rv(2)} className="m-0">
                Before that, I did two co-op terms at Building Controls &amp; Solutions, writing Python tools for
                commercial smart-building systems. I rebuilt how new buildings get imported, which took a full site
                import from <span className="text-accent">30 minutes down to 2</span>. I also wrote fault-detection
                scripts that catch problems in equipment like chillers and air handlers.
            </p>
            <p {...rv(3)} className="m-0">
                Outside of work, I mostly build full-stack apps in Python and TypeScript. My latest project, which I’m
                calling{" "}
                <span className="font-bold text-accent-2">
                    <a href="https://github.com/apalecz2/reader" {...external} className="prose-link">
                        Reader
                    </a>
                </span>{" "}
                for now, is a web app for reading faster without losing comprehension. It can show a book one word at a
                time, read it aloud with a natural voice model that runs right in the browser, and use AI to strip out
                clutter like page numbers and footnote markers. I’m also still working on{" "}
                <span className="font-bold text-accent-2">
                    <a href="https://anchor.aidenpaleczny.com" {...external} className="prose-link">
                        Anchor
                    </a>
                </span>
                , a desktop app that pulls tables out of scanned PDFs and photos using OCR and a vision model running
                entirely on your own machine. My projects are hosted on a small Linux server at home with Docker. I get
                into it privately through Tailscale, and anything meant to be public goes out using a Cloudflare Tunnel.
            </p>
            <p {...rv(4)} className="m-0">
                If you want to talk about a project, a role, or anything tech, feel free to{" "}
                <span className="text-accent">
                    <a href="#contact" className="prose-link">reach out</a>
                </span>
                .
            </p>
        </div>
    </Section>
)

export default About
