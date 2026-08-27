import { useState } from "react"
import SectionHeading from "./SectionHeading"
import ProjectCard from "./ProjectCard"
import type { ProjectProps } from "./ProjectCard"
import ProjectModal from "./ProjectModal"

const Projects: React.FC = () => {
    const allProjects: ProjectProps[] = [
        {
            title: "Anchor",
            description: "A cross-platform desktop app that extracts structured tables from scanned PDFs and photos fully on-device, pairing Tesseract OCR with a locally run vision LLM for private, zero-cost processing.",
            image: "/Anchor.svg",
            tags: ["Rust", "Tauri", "React", "TypeScript", "llama.cpp"],
            link: "https://anchor.aidenpaleczny.com/",
            linkLabel: "Learn More",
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
            image: "/RouteRadar.svg",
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
            image: "/TradeWise.svg",
            tags: ["Python", "PostgreSQL", "React", "TailwindCSS"],
            link: "https://trade.aidenpaleczny.com",
            // repo: "https://github.com/apalecz2/<repo>",
            highlights: [
                "Aggregates company fundamentals into comparable performance metrics and charts.",
                "React front end backed by a Python service with a PostgreSQL data store.",
            ],
        },
        /* Placeholder items
        {
            title: "TaskMaster",
            description: "A real-time task management app with drag-and-drop interface.",
            image: "/TaskMaster.png",
            tags: ["Vue.js", "Firebase", "TypeScript", "CSS"],
            link: "#",
        },
        {
            title: "CodeShare",
            description: "A real-time collaborative code editor for remote teams.",
            image: "/CodeShare.png",
            tags: ["Socket.io", "Express", "MongoDB", "Redux"],
            link: "#",
        },
        {
            title: "DataViz",
            description: "An analytics dashboard for visualizing complex datasets using D3.js.",
            image: "/DataViz.png",
            tags: ["D3.js", "React", "SASS"],
            link: "#",
        },
        */
    ]

    const [showAll, setShowAll] = useState(false)
    const visibleProjects = showAll ? allProjects : allProjects.slice(0, 4)

    const [selectedProject, setSelectedProject] = useState<ProjectProps | null>(null);

    return (
        <section id="projects" className="px-4 sm:px-6 md:px-8 lg:px-10 xl:px-16 flex justify-center">
            <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
                <SectionHeading>Projects</SectionHeading>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 px-4 py-3">
                    {visibleProjects.map((p) => (
                        <div key={p.title} onClick={() => setSelectedProject(p)}>
                            <ProjectCard key={p.title} {...p} />
                        </div>
                    ))}
                </div>
                {allProjects.length > 4 && (
                    <div className="flex justify-center mt-4 mb-6">
                        <button
                            onClick={() => setShowAll(!showAll)}
                            className="px-6 py-2 rounded-lg border border-[var(--color-border)] 
                                     bg-[var(--color-bg-card)] text-[var(--color-text)] 
                                     hover:border-[var(--color-accent)] transition-colors font-medium text-sm"
                        >
                            {showAll ? "Show Less" : `View All Projects (${allProjects.length})`}
                        </button>
                    </div>
                )}
            </div>

            {/* Render the modal if a project is selected */}
            {selectedProject && (
                <ProjectModal
                    project={selectedProject}
                    isOpen={!!selectedProject}
                    onClose={() => setSelectedProject(null)}
                />
            )}
        </section>
    )
}

export default Projects