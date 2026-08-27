import SectionHeading from "./SectionHeading"
import ExperienceItem from "./ExperienceItem"

const Experience: React.FC = () => {
    return (
        <section id="experience" className="px-4 sm:px-6 md:px-8 lg:px-10 xl:px-16 flex justify-center">
            <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
                <SectionHeading>Experience</SectionHeading>

                <div className="grid grid-cols-[40px_1fr] px-4">
                    {/* BC&S */}
                    <ExperienceItem
                        role={
                            <>
                                <b>Software Developer Co-op</b> at Building Controls & Solutions{" "}
                                <span className="font-normal text-[var(--color-text-muted)]">· Toronto, ON (Remote)</span>
                            </>
                        }
                        period="May – Aug 2025 · May – Aug 2024"
                        showConnector={true}
                        bullets={[
                            "Consolidated six legacy import scripts into one parameterized onboarding pipeline reusable across buildings, with validation surfacing unmapped points, orphaned equipment, and silent import failures; replaced linear scans with hash-map and binary-search lookups to remove the dominant runtime cost.",
                            "Authored 23 fault-detection rules across a commercial building portfolio covering chillers, air handlers, VAVs, and ventilation, adapting each rule to the sensor availability at each site and validating output against live data; Project Haystack tags let one rule set apply across sites with different point naming.",
                            "Migrated 35 production rules from a function-based to a component-based architecture with verified output parity, after testing an automated converter and judging that manual conversion would ship faster.",
                            "Built Python analysis tooling that parses rule source code to verify each rule's data dependencies exist and infer every piece of equipment it applies to, turning a portfolio-wide audit into a single automated pass; extended it to auto-generate documentation for a 200-rule library.",
                            "Resolved 17 client-reported issues across three review rounds, joining requirement-clarification sessions with the client and writing documentation that let them apply fixes independently."
                        ]}
                    />

                    {/* Camp */}
                    <ExperienceItem
                        role={<div> <b>Day Camp Counsellor</b> with the City of London, Ontario </div>}
                        period="2018 – 2023"
                        showConnector={false}
                        bullets={[
                            "Promoted three times from entry-level to Senior Leader while supervising 60+ participants and mentoring staff."
                        ]}
                    />
                </div>
            </div>
        </section>
    );
};

export default Experience;