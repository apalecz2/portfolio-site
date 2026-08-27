import React, { useEffect } from "react";
import type { ProjectProps } from "./ProjectCard";
import Tag from "./Tag";

interface ProjectModalProps {
    project: ProjectProps;
    isOpen: boolean;
    onClose: () => void;
}

const ProjectModal: React.FC<ProjectModalProps> = ({ project, isOpen, onClose }) => {
    // Prevent background scrolling when modal is open
    useEffect(() => {
        if (isOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "unset";
        }
        return () => { document.body.style.overflow = "unset"; };
    }, [isOpen]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
            {/* Blur the backdrop */}
            <div
                className="absolute inset-0 bg-black/10 backdrop-blur-xs transition-opacity"
                onClick={onClose}
            />

            {/* Modal Container */}
            <div className={`
                relative w-full bg-[var(--color-bg-card)]
                border-t md:border border-[var(--color-border)]
                rounded-t-[20px] md:rounded-xl
                h-[92vh] md:h-auto md:max-h-[85vh] md:max-w-2xl
                transition-transform duration-300 ease-out transform
                flex flex-col overflow-hidden
            `}>

                {/* Modal Header */}
                <div className="flex items-center justify-between p-6 md:p-8 md:pb-4 shrink-0">
                    <div className="hidden md:flex items-center gap-3">
                        {project.link ? (
                            <a
                                href={project.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex h-10 items-center justify-center gap-2 rounded-lg px-6
                                         bg-[var(--color-accent)] text-[var(--color-bg)]
                                         text-sm font-bold hover:opacity-90 transition"
                            >
                                {project.linkLabel ?? "Visit Live Site"}
                                <svg xmlns="http://www.w3.org/2000/svg" height="16px" viewBox="0 -960 960 960" width="16px" fill="currentColor"><path d="M189.06-113.3q-31 0-53.38-22.38-22.38-22.38-22.38-53.38v-581.88q0-31.06 22.38-53.49 22.38-22.43 53.38-22.43h239.06q16 0 26.94 11.07Q466-824.72 466-808.69q0 16.04-10.94 26.89-10.94 10.86-26.94 10.86H189.06v581.88h581.88v-239.06q0-16 10.97-26.94Q792.89-466 808.92-466q16.04 0 26.99 10.94t10.95 26.94v239.06q0 31-22.43 53.38Q802-113.3 770.94-113.3H189.06Zm581.88-604.17L416.58-362.95q-11.15 11.02-26.42 10.57-15.28-.45-26.3-11.48-11.03-11.02-11.03-26.4 0-15.38 11.03-26.4l354.28-354.28h-147.6q-16 0-26.94-10.97-10.93-10.98-10.93-27.01 0-16.04 10.93-26.99 10.94-10.95 26.94-10.95h238.28q15.98 0 27.01 11.03 11.03 11.03 11.03 27.01v238.28q0 16-11.07 26.94-11.07 10.93-27.1 10.93-16.04 0-26.89-10.93-10.86-10.94-10.86-26.94v-146.93Z"/></svg>
                            </a>
                        ) : (
                            <span className="flex h-10 items-center justify-center rounded-lg px-6
                                         border border-[var(--color-border)] text-[var(--color-text-muted)]
                                         text-sm font-bold">
                                Coming Soon
                            </span>
                        )}
                        {project.repo && (
                            <a
                                href={project.repo}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex h-10 items-center justify-center gap-2 rounded-lg px-5
                                         border border-[var(--color-border)] text-[var(--color-text)]
                                         text-sm font-bold hover:border-[var(--color-accent)] transition"
                            >
                                Code
                                <svg xmlns="http://www.w3.org/2000/svg" height="16px" width="16px" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.73.5.5 5.73.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.53-1.34-1.29-1.7-1.29-1.7-1.05-.72.08-.71.08-.71 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.71 1.26 3.37.96.1-.75.4-1.26.73-1.55-2.56-.29-5.26-1.28-5.26-5.69 0-1.26.45-2.29 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.03 11.03 0 0 1 5.8 0C17.55 4.7 18.52 5 18.52 5c.63 1.59.23 2.76.11 3.05.74.8 1.19 1.83 1.19 3.09 0 4.42-2.7 5.39-5.28 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.73 18.27.5 12 .5Z"/></svg>
                            </a>
                        )}
                    </div>
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="p-2 h-10 w-10 rounded-md bg-[var(--color-bg-hover)] hover:bg-[var(--color-border-muted)] flex items-center justify-center text-[var(--color-text-muted)] transition-colors ml-auto"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                    </button>
                </div>

                {/* Scrollable */}
                <div className="overflow-y-auto px-6 md:px-8 pb-6 md:pb-8">
                    {/* Header */}
                    <div className="flex flex-col gap-6">
                        {project.image ? (
                            <div
                                className="w-full aspect-video rounded-xl bg-center bg-cover bg-[var(--color-bg)]"
                                style={{ backgroundImage: `url(${project.image})` }}
                            />
                        ) : (
                            <div className="w-full aspect-video rounded-xl flex items-center justify-center bg-gradient-to-br from-[var(--color-bg-card)] to-[var(--color-bg)]">
                                <span className="text-[var(--color-text-muted)] text-5xl font-black opacity-60">
                                    {project.title.charAt(0)}
                                </span>
                            </div>
                        )}

                        <div>
                            <div className="flex items-center gap-3 flex-wrap mb-3">
                                <h2 className="text-2xl md:text-3xl font-bold text-[var(--color-text)]">
                                    {project.title}
                                </h2>
                                {project.year && (
                                    <span className="text-[var(--color-text-muted)] text-sm font-medium">{project.year}</span>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2 mb-6">
                                {project.tags.map(tag => (
                                    <Tag key={tag} label={tag} dark />
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Description */}
                    <div className="space-y-4">
                        <h4 className="text-[var(--color-text)] font-semibold uppercase tracking-wider text-xs">Project Overview</h4>
                        <p className="text-[var(--color-text-muted)] leading-relaxed text-base">
                            {project.description}
                        </p>
                    </div>

                    {project.highlights && project.highlights.length > 0 ? (
                        <div className="space-y-3 mt-6">
                            <h4 className="text-[var(--color-text)] font-semibold uppercase tracking-wider text-xs">Highlights</h4>
                            <ul className="flex flex-col gap-3">
                                {project.highlights.map((h, i) => (
                                    <li key={i} className="flex gap-2.5 text-[var(--color-text-muted)] text-sm leading-relaxed">
                                        <span className="text-[var(--color-accent)] mt-1.5 text-[8px] shrink-0">●</span>
                                        <span>{h}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ) : (
                        <p className="text-[var(--color-accent)] leading-relaxed text-base mt-4">
                            More details on this project coming soon!
                        </p>
                    )}

                    {/* Mobile action buttons */}
                    <div className="flex md:hidden items-center gap-3 mt-8">
                        {project.link && (
                            <a
                                href={project.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg px-5
                                         bg-[var(--color-accent)] text-[var(--color-bg)] text-sm font-bold"
                            >
                                {project.linkLabel ?? "Visit Live Site"}
                            </a>
                        )}
                        {project.repo && (
                            <a
                                href={project.repo}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex h-10 items-center justify-center gap-2 rounded-lg px-5
                                         border border-[var(--color-border)] text-[var(--color-text)] text-sm font-bold"
                            >
                                Code
                            </a>
                        )}
                    </div>

                </div>
            </div>
        </div>
    );
};

export default ProjectModal;