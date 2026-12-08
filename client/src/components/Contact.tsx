import { useEffect, useRef, useState } from "react"
import Section from "./Section"

const email = "aiden.paleczny@gmail.com"

const contactLinks = [
    { name: "LinkedIn", href: "https://www.linkedin.com/in/aiden-paleczny", display: "aiden-paleczny" },
    { name: "GitHub", href: "https://github.com/apalecz2", display: "github.com/apalecz2" },
]

const Contact: React.FC = () => {
    const [copied, setCopied] = useState(false)
    const timer = useRef<number | undefined>(undefined)

    useEffect(() => () => window.clearTimeout(timer.current), [])

    const handleCopyEmail = async () => {
        try {
            await navigator.clipboard.writeText(email)
            setCopied(true)
            window.clearTimeout(timer.current)
            timer.current = window.setTimeout(() => setCopied(false), 1600)
        } catch {
            // Clipboard unavailable (e.g. insecure context); the mailto link still works.
        }
    }

    return (
        <Section id="contact" title="Contact" layout="stack" className="gap-9 pb-[120px]">
            <p className="m-0 max-w-[560px] text-[21px] leading-normal">
                If you have any questions or want to connect, please feel free to reach out.
            </p>
            <div className="flex flex-wrap items-baseline gap-x-7 gap-y-4">
                <a
                    href={`mailto:${email}`}
                    className="font-display text-[clamp(34px,5.6vw,76px)] leading-[1.05] font-medium wrap-anywhere text-accent underline decoration-1 underline-offset-[10px] hover:opacity-70"
                >
                    {email}
                </a>
                <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="btn min-h-11 cursor-pointer border border-rule bg-transparent px-4 font-mono text-sm text-ink"
                >
                    <span aria-live="polite">{copied ? "Copied" : "Copy email"}</span>
                </button>
            </div>
            <div className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] border-t border-rule">
                {contactLinks.map((link) => (
                    <a
                        key={link.name}
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-baseline justify-between gap-4 border-b border-rule py-[22px] pr-6 text-ink no-underline hover:opacity-70"
                    >
                        <span className="text-xl font-semibold text-accent-2">{link.name}</span>
                        <span className="font-mono text-[15px]">{link.display} ↗</span>
                    </a>
                ))}
            </div>
        </Section>
    )
}

export default Contact
