import Section from "./Section"

const skillGroups: { label: string; skills: string[] }[] = [
    {
        label: "Languages",
        skills: ["Python", "TypeScript", "JavaScript", "Rust", "C#", "C++", "SQL", "Bash"],
    },
    {
        label: "Frontend",
        skills: ["React", "Tailwind CSS", "Vite", "Vitest", "Google Maps API"],
    },
    {
        label: "Backend & Data",
        skills: ["Node.js", "Express", "FastAPI", "GraphQL", "REST APIs", "WebSockets", "PostgreSQL", "Tauri"],
    },
    {
        label: "Infrastructure & Tools",
        skills: ["Docker", "Linux/Unix", "Git", "GitHub Actions", "CI/CD", "AWS RDS", "Agile/Scrum", "Jira"],
    },
]

const Skills: React.FC = () => (
    <Section id="skills" title="Skills">
        <div className="grid min-w-0 flex-[999_1_480px] grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-10">
            {skillGroups.map((group) => (
                <div key={group.label} className="flex flex-col gap-3.5">
                    <h3 className="m-0 border-b border-rule pb-2.5 font-display text-2xl font-semibold text-accent-2">
                        {group.label}
                    </h3>
                    <ul className="m-0 list-none p-0 font-mono text-base leading-[1.9]">
                        {group.skills.map((skill) => (
                            <li key={skill}>{skill}</li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    </Section>
)

export default Skills
