import Section from "./Section"
import ExperienceItem, { Em } from "./ExperienceItem"

const Experience: React.FC = () => (
    <Section id="experience" title="Experience">
        <div className="flex min-w-0 flex-[999_1_480px] flex-col gap-16">
            <ExperienceItem
                role="Software Developer Trainee"
                organization="Jarvis Consulting Group"
                location="Toronto, ON (Hybrid)"
                period="Nov 2026 – Present"
                bullets={[
                    <>Built a <Em>Bash and PostgreSQL monitoring agent</Em> that logs host hardware specs and per-minute CPU, memory, and disk usage to a Dockerized Postgres via cron, for capacity planning on a <Em>10-node Rocky Linux cluster</Em>.</>,
                    <>Worked through Scrum-style tickets with daily standups, GitFlow branching, and trainer PR review; set up and firewalled a Rocky Linux VM on Google Cloud.</>,
                ]}
            />

            <ExperienceItem
                role="Software Developer Co-op"
                organization="Building Controls & Solutions"
                location="Toronto, ON (Remote)"
                period="May–Aug 2025 · May–Aug 2024"
                bullets={[
                    <>Consolidated <Em>six legacy Python import scripts into one parameterized onboarding pipeline</Em> reusable across buildings, with validation surfacing unmapped points, orphaned equipment, and silent import failures; cut a full site import from <Em>30 min to 2 min</Em> by replacing linear scans with hash-map and binary-search lookups.</>,
                    <>Authored <Em>23 fault-detection rules</Em> across a 15-site commercial portfolio covering chillers, air handlers, VAVs, and ventilation, adapting each rule to the sensor availability at each site and validating output against live data; Project Haystack tags let one rule set apply across sites with different point naming.</>,
                    <>Migrated <Em>35 production rules</Em> from a function-based to a component-based architecture with verified output parity, after scoping an automated converter and judging that manual conversion would ship faster.</>,
                    <>Built Python static-analysis tooling that parses rule source code to verify each rule’s data dependencies exist and infer every piece of equipment it applies to, turning a 2-day portfolio-wide audit into <Em>a single automated pass</Em>; extended it to auto-generate documentation for a 200-rule library.</>,
                    <>Resolved <Em>17 client-reported issues</Em> across three review rounds for a municipal client, running requirements-clarification sessions directly with them and writing documentation that let them apply fixes independently.</>,
                ]}
            />

            <ExperienceItem
                role="Day Camp Counsellor"
                organization="City of London"
                location="London, ON"
                period="2018 – 2023"
                summary={<>Promoted three times from entry-level to <Em>Senior Leader</Em> while supervising 60+ participants and mentoring staff.</>}
            />
        </div>
    </Section>
)

export default Experience
