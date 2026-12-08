export interface ProjectProps {
    title: string
    description: string
    image: string
    tags: string[]
    link?: string
    linkLabel?: string
    /** Public source repo. Leave undefined to hide the "Code" link. */
    repo?: string
    /** Year (or year range) the project was built. */
    year?: string
    /** Bullet points shown in the project modal. */
    highlights?: string[]
}

interface ProjectCardProps {
    project: ProjectProps
    onOpenDetails: () => void
}

const ProjectCard: React.FC<ProjectCardProps> = ({ project, onOpenDetails }) => {
    const { title, description, image, tags, link, linkLabel = "Live demo", year } = project

    return (
        <article className="flex flex-col gap-4">
            <button
                type="button"
                onClick={onOpenDetails}
                aria-label={`${title}, view details`}
                className="shot block w-full cursor-pointer border-0 bg-transparent p-0"
            >
                <img src={image} alt="" className="block aspect-[3/2] w-full object-cover" />
            </button>
            <div className="mt-1.5 flex items-baseline justify-between gap-4">
                <h3 className="m-0 font-display text-4xl leading-none font-semibold">
                    <button
                        type="button"
                        onClick={onOpenDetails}
                        className="cursor-pointer border-0 bg-transparent p-0 text-left text-inherit [font:inherit] hover:opacity-70"
                    >
                        {title}
                    </button>
                </h3>
                {year && <span className="font-mono text-[15px] text-sub">{year}</span>}
            </div>
            <p className="m-0 text-lg leading-[1.55]">{description}</p>
            <p className="m-0 font-mono text-sm leading-[1.7] text-accent-3">{tags.join(" · ")}</p>
            <div className="flex flex-wrap items-center gap-x-6">
                {link ? (
                    <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="prose-link inline-flex min-h-11 items-center font-mono text-[15px] text-accent"
                    >
                        {linkLabel} →
                    </a>
                ) : (
                    <span className="inline-flex min-h-11 items-center font-mono text-[15px] text-sub">Coming soon</span>
                )}
                <button
                    type="button"
                    onClick={onOpenDetails}
                    className="inline-flex min-h-11 cursor-pointer items-center border-0 bg-transparent p-0 font-mono text-[15px] text-sub hover:text-ink"
                >
                    Details
                </button>
            </div>
        </article>
    )
}

export default ProjectCard
