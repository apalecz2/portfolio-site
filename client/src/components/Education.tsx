import Section from "./Section"
import { rv } from "./motion"

const Education: React.FC = () => (
    <Section id="education" title="Education">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-3">
            <div {...rv(1)} className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
                <h3 className="m-0 font-display text-[clamp(30px,3vw,38px)] leading-[1.1] font-medium">
                    B.E.Sc. Software Engineering
                </h3>
                <span className="font-mono text-[15px] text-sub">2022 – 2026</span>
            </div>
            <p {...rv(2)} className="m-0 text-xl font-semibold text-accent-2">University of Western Ontario</p>
            <p {...rv(3)} className="m-0 mt-1 text-[19px] leading-[1.6]">
                <span className="font-semibold text-accent">GPA 3.9/4.0</span> · With Distinction · Dean’s Honor List
                (2022, 2023, 2024, 2025)
            </p>
        </div>
    </Section>
)

export default Education
