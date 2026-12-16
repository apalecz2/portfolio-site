import { rv } from "./motion"

const resumeUrl = "/Aiden_Paleczny_Resume.pdf"

const Hero: React.FC = () => (
    <section className="flex flex-wrap items-end gap-x-[72px] gap-y-14 pt-[clamp(56px,9vw,120px)] pb-[clamp(64px,8vw,112px)]">
        <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-9">
            <h1 className="m-0 font-display text-[clamp(68px,10.5vw,156px)] leading-[.88] font-medium tracking-[-.02em]">
                <span className="rv-line"><span style={{ "--i": 0 } as React.CSSProperties}>Aiden</span></span>
                <span className="rv-line"><span style={{ "--i": 1 } as React.CSSProperties}>Paleczny</span></span>
            </h1>
            <p {...rv(4)} className="m-0 max-w-[34ch] font-mono text-[clamp(17px,1.5vw,19px)] leading-[1.6]">
                B.E.Sc. in Software Engineering, <span className="font-bold text-accent-2">Western University</span>, 2026.
            </p>
            <div className="flex flex-wrap items-center gap-x-[18px] gap-y-3.5">
                <a
                    {...rv(6)}
                    href="#projects"
                    className="btn btn-primary inline-flex min-h-12 items-center gap-2 bg-accent px-6 font-mono text-[15px] text-on-accent no-underline"
                >
                    View projects <span aria-hidden="true" className="nudge">→</span>
                </a>
                <a
                    {...rv(7)}
                    href={resumeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ghost inline-flex min-h-12 items-center border border-ink px-6 font-mono text-[15px] text-ink no-underline"
                >
                    View resume
                </a>
                <a {...rv(8)} href={resumeUrl} download className="prose-link text-[19px] italic">
                    Download PDF
                </a>
            </div>
        </div>
        <div className="shot rv-wipe max-w-[400px] flex-[1_1_340px] shadow-[0_30px_60px_-32px_rgba(20,14,8,.5)]">
            <img
                src="/me.webp"
                alt="Portrait of Aiden Paleczny"
                className="block aspect-[4/5] w-full object-cover"
            />
        </div>
    </section>
)

export default Hero
