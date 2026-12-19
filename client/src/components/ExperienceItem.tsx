import { rv, stagger } from "./motion";

interface ExperienceItemProps {
    role: string;
    organization: string;
    location?: string;
    period: string;
    /** Ruled bullet list, for roles with several achievements. */
    bullets?: React.ReactNode[];
    /** A single paragraph, for roles summarized in one line. */
    summary?: React.ReactNode;
}

/** Emphasized phrase inside an experience bullet. */
export const Em: React.FC<{ children: React.ReactNode }> = ({ children }) => (
    <span className="font-semibold text-accent">{children}</span>
);

const ExperienceItem: React.FC<ExperienceItemProps> = ({ role, organization, location, period, bullets, summary }) => (
    <article className="flex flex-col gap-4">
        <div {...rv(1)} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
            <h3 className="m-0 font-display text-[clamp(30px,3vw,38px)] leading-[1.1] font-medium">{role}</h3>
            <span className="font-mono text-[15px] text-sub">{period}</span>
        </div>
        <p {...rv(2)} className="m-0 text-xl">
            <span className="font-semibold text-accent-2">{organization}</span>
            {location && <span className="text-sub"> · {location}</span>}
        </p>

        {summary && <p {...rv(3)} className="m-0 text-[19px] leading-[1.55]">{summary}</p>}

        {bullets && bullets.length > 0 && (
            <ul className="m-0 mt-3 flex list-none flex-col border-t border-rule p-0">
                {bullets.map((bullet, index) => (
                    <li key={index} {...rv(3 + index)} className="flex gap-5 border-b border-rule py-5">
                        <span aria-hidden="true" className="dash mt-[15px] h-px flex-[0_0_14px] bg-accent" style={stagger(3 + index)} />
                        <span className="min-w-0 flex-auto text-[19px] leading-[1.55]">{bullet}</span>
                    </li>
                ))}
            </ul>
        )}
    </article>
);

export default ExperienceItem;
