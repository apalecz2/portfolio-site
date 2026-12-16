import Section from "./Section"
import { rv } from "./motion"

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
        skills: ["Docker", "Linux/Unix", "Git", "GitHub Actions", "CI/CD", "GCP", "AWS RDS", "Cloudflare R2", "Agile/Scrum", "Jira"],
    },
]

const Skills: React.FC = () => (
    <Section id="skills" title="Skills">
        <div className="grid min-w-0 flex-[999_1_480px] grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-10">
            {skillGroups.map((group, g) => (
                <div key={group.label} className="flex flex-col gap-3.5">
                    <h3 {...rv(1 + g)} className="m-0 border-b border-rule pb-2.5 font-display text-2xl font-semibold text-accent-2">
                        {group.label}
                    </h3>
                    <ul className="m-0 list-none p-0 font-mono text-base leading-[1.9]">
                        {group.skills.map((skill, j) => (
                            <li key={skill} {...rv(1.5 + g + j * 0.35)}>
                                <span className="inline-block transition-[color,transform] duration-200 hover:translate-x-1 hover:text-accent">{skill}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    </Section>
)

export default Skills
