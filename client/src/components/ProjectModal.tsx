import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import type { ProjectProps } from "./ProjectCard";

interface ProjectModalProps {
    project: ProjectProps;
    onClose: () => void;
}

const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
    const closeRef = useRef<HTMLButtonElement | null>(null);
    const titleId = `project-modal-${project.title.toLowerCase().replace(/\W+/g, "-")}`;
    const linkLabel = project.linkLabel ?? "Live demo";

    // Lock background scroll, close on Escape, and return focus to the trigger on close.
    useEffect(() => {
        const previouslyFocused = document.activeElement as HTMLElement | null;
        document.body.style.overflow = "hidden";
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") onClose();
        };
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKey);
            previouslyFocused?.focus();
        };
    }, [onClose]);

    // Portal to <body> so the dialog sits above the sticky header, outside main's stacking context.
    return createPortal(
        <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6" data-modal="">
            <div aria-hidden="true" className="absolute inset-0 bg-[rgba(20,14,8,.45)] backdrop-blur-[2px]" onClick={onClose} />

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="relative flex max-h-[92vh] w-full flex-col overflow-hidden border border-rule bg-paper text-ink shadow-[0_30px_60px_-32px_rgba(20,14,8,.6)] md:max-h-[88vh] md:max-w-[760px]"
            >
                <div aria-hidden="true" className="paper absolute inset-0" />

                <div className="relative flex shrink-0 justify-end border-b border-rule px-6 py-3 md:px-10">
                    <button
                        ref={closeRef}
                        type="button"
                        onClick={onClose}
                        className="btn min-h-11 cursor-pointer border border-rule bg-transparent px-3.5 font-mono text-sm text-ink"
                    >
                        Close ✕
                    </button>
                </div>

                <div className="relative flex flex-col gap-6 overflow-y-auto px-6 pt-6 pb-10 md:px-10">
                    <img src={project.image} alt="" className="block aspect-[3/2] w-full object-cover" />

                    <div className="flex items-baseline justify-between gap-4">
                        <h2 id={titleId} className="m-0 font-display text-[44px] leading-none font-semibold">
                            {project.title}
                        </h2>
                        {project.year && <span className="font-mono text-[15px] text-sub">{project.year}</span>}
                    </div>

                    <p className="m-0 text-[19px] leading-[1.6]">{project.description}</p>
                    <p className="m-0 font-mono text-sm leading-[1.7] text-accent-3">{project.tags.join(" · ")}</p>

                    {project.highlights && project.highlights.length > 0 && (
                        <div className="mt-2 flex flex-col">
                            <h3 className="m-0 border-b border-rule pb-2.5 font-display text-2xl font-semibold text-accent-2">
                                Highlights
                            </h3>
                            <ul className="m-0 flex list-none flex-col p-0">
                                {project.highlights.map((h, i) => (
                                    <li key={i} className="flex gap-5 border-b border-rule py-4">
                                        <span aria-hidden="true" className="mt-[14px] h-px flex-[0_0_14px] bg-accent" />
                                        <span className="min-w-0 flex-auto text-[18px] leading-[1.55]">{h}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="mt-2 flex flex-wrap items-center gap-x-[18px] gap-y-3.5">
                        {project.link ? (
                            <a
                                href={project.link}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-primary inline-flex min-h-12 items-center gap-2 bg-accent px-6 font-mono text-[15px] text-on-accent no-underline"
                            >
                                {linkLabel} <span aria-hidden="true" className="nudge nudge-up">↗</span>
                            </a>
                        ) : (
                            <span className="inline-flex min-h-12 items-center border border-rule px-6 font-mono text-[15px] text-sub">
                                Coming soon
                            </span>
                        )}
                        {project.repo && (
                            <a
                                href={project.repo}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn btn-ghost inline-flex min-h-12 items-center gap-2 border border-ink px-6 font-mono text-[15px] text-ink no-underline"
                            >
                                Code <span aria-hidden="true" className="nudge nudge-up">↗</span>
                            </a>
                        )}
                    </div>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ProjectModal;
