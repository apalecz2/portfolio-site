import { rv } from "./motion"

interface SectionProps {
    id: string
    title: string
    /** "split": heading in a 220px left column beside the content. "stack": heading above the content. */
    layout?: "split" | "stack"
    className?: string
    children: React.ReactNode
}

/** A ruled page section. Anchored sections clear the sticky header via --header-h (set by Header). */
const Section: React.FC<SectionProps> = ({ id, title, layout = "split", className = "", children }) => (
    <section
        id={id}
        className={`scroll-mt-[var(--header-h,0px)] border-t border-rule pt-[72px] ${layout === "split"
            ? "flex flex-wrap gap-x-[72px] gap-y-6 pb-24"
            : "flex flex-col"
            } ${className}`}
    >
        <h2 {...rv(0)} className={`m-0 font-display text-[44px] font-medium leading-none ${layout === "split" ? "flex-[0_0_220px]" : ""}`}>
            {title}
        </h2>
        {children}
    </section>
)

export default Section
