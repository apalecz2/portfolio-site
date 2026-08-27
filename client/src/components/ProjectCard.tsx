import Tag from "./Tag"

export interface ProjectProps {
    title: string
    description: string
    image?: string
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

const GithubMark = () => (
    <svg xmlns="http://www.w3.org/2000/svg" height="16px" width="16px" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.26-1.28-5.26-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.03 11.03 0 0 1 5.8 0C17.55 4.7 18.52 5 18.52 5c.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.7 5.39-5.28 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z" />
    </svg>
)

const CodeLink = ({ repo }: { repo: string }) => (
    <a
        href={repo}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => e.stopPropagation()}
        aria-label="View source on GitHub"
        className="flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3
                 border border-[var(--color-border)] text-[var(--color-text-muted)]
                 text-sm font-medium leading-normal
                 hover:border-[var(--color-accent)] hover:text-[var(--color-text)] transition w-fit"
    >
        <GithubMark />
        Code
    </a>
)

// Styled fallback shown when a project has no image yet
const ImagePlaceholder: React.FC<{ title: string; className?: string }> = ({ title, className = "" }) => (
    <div
        className={`flex items-center justify-center bg-gradient-to-br from-[var(--color-bg-card)] to-[var(--color-bg)] ${className}`}
    >
        <span className="text-[var(--color-text-muted)] text-2xl font-black opacity-60">
            {title.charAt(0)}
        </span>
    </div>
)

const ProjectCard: React.FC<ProjectProps> = ({ title, description, image, tags, link, linkLabel, repo, year }) => (
    <div className="group flex flex-col h-full bg-[var(--color-bg-card)] rounded-xl border border-[var(--color-border)] 
                    hover:border-[var(--color-accent)] hover:-translate-y-1 transition-all p-5 cursor-pointer shadow-sm hover:shadow-md">

        <div className="block sm:flex sm:flex-row gap-4 h-full">

            <div className="block sm:flex sm:flex-col flex-[2] order-2 sm:order-1">

                {/* Mobile: Image floated right so text wraps around it */}
                {/* Desktop: Hidden */}
                {image ? (
                    <div
                        className="sm:hidden float-right w-1/4 max-w-[96px] aspect-square
                            bg-center bg-cover rounded-lg bg-[var(--color-bg)]
                            ml-4 mb-2"
                        style={{ backgroundImage: `url(${image})` }}
                    />
                ) : (
                    <ImagePlaceholder
                        title={title}
                        className="sm:hidden float-right w-1/4 max-w-[96px] aspect-square rounded-lg ml-4 mb-2"
                    />
                )}
                <div className="flex items-center gap-2 flex-wrap mb-2">
                    <h3 className="text-[var(--color-text)] text-lg font-bold leading-tight">
                        {title}
                    </h3>
                    {year && (
                        <span className="text-[var(--color-text-muted)] text-xs font-medium">{year}</span>
                    )}
                </div>

                <p className="text-[var(--color-text-muted)] text-sm font-normal leading-normal mb-4 flex-grow">
                    {description}
                </p>

                <div className="flex gap-2 flex-wrap mb-4">
                    {tags.map((tag) => (
                        <Tag key={tag} label={tag} dark />
                    ))}
                </div>

                {/* Mobile Footer */}
                <div className="flex items-center gap-3 sm:hidden mt-auto">
                    <VisitButton link={link} linkLabel={linkLabel} />
                    {repo && <CodeLink repo={repo} />}
                    <span className="text-[var(--color-accent)] text-xs font-semibold ml-auto">
                        Details →
                    </span>
                </div>

                <span className="hidden sm:block mt-2 text-[var(--color-accent)] text-xs font-semibold opacity-0 group-hover:opacity-100 transition-opacity">
                    Click for details →
                </span>
            </div>

            {/* Right Column: Only visible on sm and up */}
            <div className="hidden sm:flex flex-col items-center sm:items-end gap-4 flex-1 order-1 sm:order-2">
                {image ? (
                    <div
                        className="w-full sm:w-32 sm:h-32 md:w-32 md:h-32 bg-center bg-no-repeat bg-cover rounded-lg bg-[var(--color-bg)] shrink-0"
                        style={{ backgroundImage: `url(${image})` }}
                    />
                ) : (
                    <ImagePlaceholder
                        title={title}
                        className="w-full sm:w-32 sm:h-32 md:w-32 md:h-32 rounded-lg shrink-0"
                    />
                )}
                <div className="flex flex-col items-end gap-2">
                    <VisitButton link={link} linkLabel={linkLabel} />
                    {repo && <CodeLink repo={repo} />}
                </div>
            </div>
        </div>
    </div>
)

export default ProjectCard;

const VisitButton = ({ link, linkLabel = "Live Demo" }: { link?: string; linkLabel?: string }) => {
    if (!link) {
        return (
            <span
                className="flex h-8 shrink-0 items-center justify-center rounded-lg px-4
                     border border-[var(--color-border)] text-[var(--color-text-muted)]
                     text-sm font-medium leading-normal w-fit text-center"
            >
                Coming Soon
            </span>
        )
    }

    return (
        <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="flex h-8 shrink-0 items-center justify-center gap-1.5 rounded-lg px-4
                     bg-[var(--color-accent)] text-[var(--color-bg)]
                     text-sm font-medium leading-normal
                     hover:opacity-90 transition w-fit text-center"
        >
            {linkLabel}
            <svg xmlns="http://www.w3.org/2000/svg" height="14px" viewBox="0 -960 960 960" width="14px" fill="currentColor"><path d="M189.06-113.3q-31 0-53.38-22.38-22.38-22.38-22.38-53.38v-581.88q0-31.06 22.38-53.49 22.38-22.43 53.38-22.43h239.06q16 0 26.94 11.07Q466-824.72 466-808.69q0 16.04-10.94 26.89-10.94 10.86-26.94 10.86H189.06v581.88h581.88v-239.06q0-16 10.97-26.94Q792.89-466 808.92-466q16.04 0 26.99 10.94t10.95 26.94v239.06q0 31-22.43 53.38Q802-113.3 770.94-113.3H189.06Zm581.88-604.17L416.58-362.95q-11.15 11.02-26.42 10.57-15.28-.45-26.3-11.48-11.03-11.02-11.03-26.4 0-15.38 11.03-26.4l354.28-354.28h-147.6q-16 0-26.94-10.97-10.93-10.98-10.93-27.01 0-16.04 10.93-26.99 10.94-10.95 26.94-10.95h238.28q15.98 0 27.01 11.03 11.03 11.03 11.03 27.01v238.28q0 16-11.07 26.94-11.07 10.93-27.1 10.93-16.04 0-26.89-10.93-10.86-10.94-10.86-26.94v-146.93Z"/></svg>
        </a>
    )
}