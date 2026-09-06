import * as React from "react"
import { observeReveal } from "@/components/botanical/engine"

/**
 * Scroll reveal — adds .is-visible when the element enters the viewport.
 *
 * Uses the shared IntersectionObserver registry from the botanical motion
 * engine, so the whole page costs a single observer per option-set and
 * prefers-reduced-motion reveals everything instantly. Reveals are applied
 * via class mutation — no per-instance re-render.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode
  delay?: number
  className?: string
  as?: React.ElementType
}) {
  const ref = React.useRef<HTMLElement | null>(null)

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    return observeReveal(
      el,
      () => el.classList.add("is-visible"),
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    )
  }, [])

  return (
    <Tag
      ref={ref}
      className={`reveal ${className ?? ""}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </Tag>
  )
}
