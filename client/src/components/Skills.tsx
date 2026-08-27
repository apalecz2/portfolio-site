import Tag from "./Tag"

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

const Skills: React.FC = () => {
    return (
        <section id="skills" className="px-4 sm:px-6 md:px-8 lg:px-10 xl:px-16 flex justify-center">
            <div className="layout-content-container flex flex-col max-w-[960px] flex-1">
                <h2 className="text-[var(--color-text)] text-[22px] font-bold leading-tight tracking-[-0.015em] px-4 pb-3 pt-5">Skills</h2>
                <div className="flex flex-col gap-5 px-4 py-3">
                    {skillGroups.map((group) => (
                        <div key={group.label} className="flex flex-col gap-2">
                            <h3 className="text-[var(--color-text-muted)] text-xs font-semibold uppercase tracking-wider">
                                {group.label}
                            </h3>
                            <div className="flex gap-3 flex-wrap">
                                {group.skills.map((skill) => (
                                    <Tag key={skill} label={skill} />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    )
}

export default Skills
