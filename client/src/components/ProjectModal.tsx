import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { rv } from "./motion";
import type { ProjectProps } from "./ProjectCard";

interface ProjectModalProps {
    project: ProjectProps;
    onClose: () => void;
}

/** Matches the closing transition in index.css (.modal.is-closing). */
const EXIT_MS = 200;

const ProjectModal: React.FC<ProjectModalProps> = ({ project, onClose }) => {
    const closeRef = useRef<HTMLButtonElement | null>(null);
    // "enter" renders the hidden state for one frame so the opening transition has a start point.
    const [phase, setPhase] = useState<"enter" | "open" | "closing">("enter");

    useEffect(() => {
        let id = requestAnimationFrame(() => (id = requestAnimationFrame(() => setPhase("open"))));
        return () => cancelAnimationFrame(id);
    }, []);

    // Play the exit before unmounting (skipped when the user prefers reduced motion).
    const exitTimer = useRef<number | undefined>(undefined);
    const requestClose = useCallback(() => {
        if (exitTimer.current !== undefined) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return onClose();
        setPhase("closing");
        exitTimer.current = window.setTimeout(onClose, EXIT_MS);
    }, [onClose]);
    useEffect(() => () => window.clearTimeout(exitTimer.current), []);
    const titleId = `project-modal-${project.title.toLowerCase().replace(/\W+/g, "-")}`;
    const linkLabel = project.linkLabel ?? "Live demo";

    // Lock background scroll, close on Escape, and return focus to the trigger on close.
    useEffect(() => {
        const previouslyFocused = document.activeElement as HTMLElement | null;
        document.body.style.overflow = "hidden";
        closeRef.current?.focus();
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape") requestClose();
        };
        window.addEventListener("keydown", onKey);
        return () => {
            document.body.style.overflow = "";
            window.removeEventListener("keydown", onKey);
            previouslyFocused?.focus();
        };
    }, [requestClose]);

    // Portal to <body> so the dialog sits above the sticky header, outside main's stacking context.
    return createPortal(
        <div
            className={`modal reveal fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6 ${phase === "open" ? "is-in" : ""} ${phase === "closing" ? "is-closing" : ""}`}
            data-modal=""
        >
            <div aria-hidden="true" className="modal-backdrop absolute inset-0 bg-[rgba(20,14,8,.45)] backdrop-blur-[2px]" onClick={requestClose} />

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                className="modal-panel relative flex max-h-[92vh] w-full flex-col overflow-hidden border border-rule bg-paper text-ink shadow-[0_30px_60px_-32px_rgba(20,14,8,.6)] md:max-h-[88vh] md:max-w-[760px]"
            >
                <div aria-hidden="true" className="paper absolute inset-0" />

                <div className="thin-scroll relative flex flex-col gap-6 overflow-y-auto px-6 pt-6 pb-10 md:px-10 md:pt-10">
                    <img {...rv(0)} src={project.image} alt="" className="block aspect-[3/2] w-full object-cover" />

                    <div {...rv(1)} className="flex items-baseline justify-between gap-4">
                        <h2 id={titleId} className="m-0 font-display text-[44px] leading-none font-semibold">
                            {project.title}
                        </h2>
                        {project.year && <span className="font-mono text-[15px] text-sub">{project.year}</span>}
                    </div>

                    <p {...rv(2)} className="m-0 text-[19px] leading-[1.6]">{project.description}</p>
                    <p {...rv(2.5)} className="m-0 font-mono text-sm leading-[1.7] text-accent-3">{project.tags.join(" · ")}</p>

                    {project.highlights && project.highlights.length > 0 && (
                        <div {...rv(3)} className="mt-2 flex flex-col">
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
                </div>

                {/* Actions stay pinned below the scrolling details: the way out to the project on the
                    left, and the way out of the dialog on the right. */}
                <div className="relative flex shrink-0 flex-wrap items-center gap-3 border-t border-rule px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] md:px-10">
                    {project.link ? (
                        <a
                            href={project.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-primary inline-flex min-h-11 items-center gap-2 bg-accent px-6 font-mono text-[15px] text-on-accent no-underline"
                        >
                            {linkLabel} <span aria-hidden="true" className="nudge nudge-up">↗</span>
                        </a>
                    ) : (
                        <span className="inline-flex min-h-11 items-center border border-rule px-6 font-mono text-[15px] text-sub">
                            Coming soon
                        </span>
                    )}
                    {project.repo && (
                        <a
                            href={project.repo}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost inline-flex min-h-11 items-center gap-2 border border-ink px-6 font-mono text-[15px] text-ink no-underline"
                        >
                            Code <span aria-hidden="true" className="nudge nudge-up">↗</span>
                        </a>
                    )}
                    <button
                        ref={closeRef}
                        type="button"
                        onClick={requestClose}
                        className="modal-close ml-auto inline-flex min-h-11 cursor-pointer items-center gap-2.5 border border-solid border-rule bg-transparent px-4 font-mono text-[15px] text-ink"
                    >
                        Close
                        <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5">
                            <path d="M3 3l10 10M13 3L3 13" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>,
        document.body
    );
};

export default ProjectModal;
