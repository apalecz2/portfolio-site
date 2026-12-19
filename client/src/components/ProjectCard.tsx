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

import { rv } from "./motion"

const ProjectCard: React.FC<ProjectCardProps & { index?: number }> = ({ project, onOpenDetails, index = 0 }) => {
    const { title, description, image, tags, link, linkLabel = "Live demo", year } = project

    // The whole card opens the details: the title button stretches an invisible layer over the card
    // (its ::after), so it stays one real, focusable button. The site link sits above that layer.
    return (
        <article {...rv(1 + index * 1.5)} className="project-card group relative flex flex-col gap-4">
            <div className="shot">
                <img src={image} alt="" className="block aspect-[3/2] w-full object-cover" />
            </div>
            <div className="mt-1.5 flex items-baseline justify-between gap-4">
                <h3 className="m-0 font-display text-4xl leading-none font-semibold">
                    <button
                        type="button"
                        onClick={onOpenDetails}
                        aria-label={`${title}, view details`}
                        className="cursor-pointer border-0 bg-transparent p-0 text-left text-inherit [font:inherit] transition-colors duration-200 group-hover:text-accent focus-visible:outline-none after:absolute after:-inset-3 after:outline-offset-0 focus-visible:after:outline-2 focus-visible:after:outline-accent"
                    >
                        {title}
                    </button>
                </h3>
                {year && <span className="font-mono text-[15px] text-sub">{year}</span>}
            </div>
            <p className="m-0 text-lg leading-[1.55]">{description}</p>
            <p className="m-0 font-mono text-sm leading-[1.7] text-accent-3">{tags.join(" · ")}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-6 gap-y-3">
                {link ? (
                    <a
                        href={link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn btn-primary z-10 inline-flex min-h-11 items-center gap-2 bg-accent px-5 font-mono text-[15px] text-on-accent no-underline"
                    >
                        {linkLabel} <span aria-hidden="true" className="nudge nudge-up">↗</span>
                    </a>
                ) : (
                    <span className="inline-flex min-h-11 items-center font-mono text-[15px] text-sub">Coming soon</span>
                )}
                <span aria-hidden="true" className="inline-flex min-h-11 items-center gap-2 font-mono text-[15px] text-sub transition-colors duration-200 group-hover:text-ink">
                    Details <span className="details-arrow">→</span>
                </span>
            </div>
        </article>
    )
}

export default ProjectCard
