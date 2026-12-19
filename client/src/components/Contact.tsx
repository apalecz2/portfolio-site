import { useEffect, useRef, useState } from "react"
import Section from "./Section"
import { rv } from "./motion"

const email = "aiden.paleczny@gmail.com"

const contactLinks = [
    { name: "LinkedIn", href: "https://www.linkedin.com/in/aiden-paleczny" },
    { name: "GitHub", href: "https://github.com/apalecz2" },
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
        // `!` so this outranks the split layout's default pb-24.
        <Section id="contact" title="Contact" className="pb-[clamp(160px,18vw,240px)]!">
            <div className="flex max-w-[760px] min-w-0 flex-[999_1_480px] flex-col gap-9">
                <p {...rv(1)} className="m-0 text-[clamp(19px,1.6vw,22px)] leading-[1.6]">
                    If you have any questions or want to connect, please feel free to reach out.
                </p>
                <p {...rv(2)} className="m-0 self-start font-display text-[clamp(32px,4.4vw,60px)] leading-[1.15] font-medium wrap-anywhere">
                    <a href={`mailto:${email}`} className="email-link text-accent no-underline">
                        {email}
                    </a>
                </p>
                <div {...rv(3)} className="flex flex-wrap items-center gap-x-[18px] gap-y-3.5">
                    <button
                        type="button"
                        onClick={handleCopyEmail}
                        className="btn btn-primary inline-flex min-h-12 min-w-[9.5rem] cursor-pointer items-center justify-center border-0 bg-accent px-6 font-mono text-[15px] text-on-accent"
                    >
                        <span aria-live="polite">{copied ? <span key="copied" className="pop">Copied ✓</span> : "Copy email"}</span>
                    </button>
                    {contactLinks.map((link) => (
                        <a
                            key={link.name}
                            href={link.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn btn-ghost inline-flex min-h-12 items-center gap-2 border border-ink px-6 font-mono text-[15px] text-ink no-underline"
                        >
                            {link.name} <span aria-hidden="true" className="nudge nudge-up">↗</span>
                        </a>
                    ))}
                </div>
            </div>
        </Section>
    )
}

export default Contact
