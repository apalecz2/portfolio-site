import { useCallback, useState } from "react"
import Section from "./Section"
import ProjectCard from "./ProjectCard"
import type { ProjectProps } from "./ProjectCard"
import ProjectModal from "./ProjectModal"

const allProjects: ProjectProps[] = [
    {
        title: "Anchor",
        description: "A cross-platform desktop app that extracts structured tables from scanned PDFs and photos fully on-device, pairing Tesseract OCR with a locally run vision LLM for private, zero-cost processing.",
        image: "/projects/anchor.jpg",
        tags: ["Rust", "Tauri", "React", "TypeScript", "llama.cpp"],
        link: "https://anchor.aidenpaleczny.com/",
        linkLabel: "Learn more",
        year: "2026",
        // repo: "https://github.com/apalecz2/<repo>",
        highlights: [
            "Runs entirely on-device, pairing Tesseract OCR with a locally run Qwen vision model through llama.cpp, so sensitive document data never leaves the machine and there are no per-page API costs.",
            "Two-stage pipeline separates generation from verification: the vision model emits structured output with token-level log-probabilities, then a deterministic Needleman-Wunsch matcher links every cell back to its source text, tolerating wrapped cells and rows the OCR dropped.",
            "Split-screen review UI with a per-cell confidence heatmap blending LLM log-probabilities, OCR word confidence, and source agreement, so users audit only flagged cells instead of proofreading whole documents, and each cell links back to its cropped region in the original scan.",
            "First-run delivery of ~3.5 GB of binaries and model weights: GPU probing to select CUDA/Metal/CPU builds, streaming checksum verification, atomic promotion so a corrupt download can never land, and resumable transfers.",
        ],
    },
    {
        title: "RouteRadar",
        description: "A real-time public transit tracker for London, ON covering 40+ routes, streaming live vehicle positions and stop-level arrival predictions to a React + Google Maps client over GraphQL subscriptions.",
        image: "/projects/routeradar.jpg",
        tags: ["React", "Node.js", "GraphQL", "WebSockets", "Google Maps API"],
        link: "https://transit.aidenpaleczny.com",
        year: "2025",
        // repo: "https://github.com/apalecz2/<repo>",
        highlights: [
            "Adaptive polling scheduler times each fetch against the upstream feed's own update cadence rather than a fixed interval, with retry/backoff and a watchdog that auto-recovers a stalled loop, so a feed outage leaves stale timestamps instead of a frozen map.",
            "GraphQL subscriptions implemented as hand-written async generators over an EventEmitter pub/sub layer, replaying cached state so clients joining mid-stream render immediately.",
            "Diagnosed and fixed a subscription memory leak and reconnection races in production.",
            "Weekly ETL pipeline with a custom CSV parser on scheduled GitHub Actions that commits only when the source data changes.",
        ],
    },
    {
        title: "TradeWise",
        description: "A web app that turns company financial data into comparable performance metrics and visualizations to help users make informed trading decisions.",
        image: "/projects/tradewise.jpg",
        tags: ["Python", "PostgreSQL", "React", "TailwindCSS"],
        link: "https://trade.aidenpaleczny.com",
        year: "2024",
        // repo: "https://github.com/apalecz2/<repo>",
        highlights: [
            "Aggregates company fundamentals into comparable performance metrics and charts.",
            "React front end backed by a Python service with a PostgreSQL data store.",
        ],
    },
]

const Projects: React.FC = () => {
    const [selectedProject, setSelectedProject] = useState<ProjectProps | null>(null)
    const closeModal = useCallback(() => setSelectedProject(null), [])

    return (
        <Section id="projects" title="Projects" layout="stack" className="gap-12 pb-24">
            <div className="grid grid-cols-[repeat(auto-fit,minmax(300px,1fr))] gap-x-8 gap-y-14">
                {allProjects.map((p, i) => (
                    <ProjectCard key={p.title} index={i} project={p} onOpenDetails={() => setSelectedProject(p)} />
                ))}
            </div>

            {selectedProject && <ProjectModal project={selectedProject} onClose={closeModal} />}
        </Section>
    )
}

export default Projects
