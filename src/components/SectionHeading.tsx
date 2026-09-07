import type { ReactNode } from "react"

/* Small caps label used above headings across pages. */
export function Eyebrow({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={`eyebrow text-muted-foreground ${className ?? ""}`}>{children}</p>
}

export function SectionHeading({
  eyebrow,
  title,
  blurb,
  align = "left",
}: {
  eyebrow?: string
  title: string
  blurb?: string
  align?: "left" | "center"
}) {
  return (
    <div className={align === "center" ? "mx-auto max-w-[38rem] text-center" : "max-w-[38rem]"}>
      {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
      <h2 className="mt-3 font-display text-display-lg font-semibold">{title}</h2>
      {blurb && <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">{blurb}</p>}
    </div>
  )
}
