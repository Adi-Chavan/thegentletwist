
import * as React from "react"

/**
 * Quiet star rating — filled stars with a soft outline for the remainder.
 * Gradient ids are derived from useId so they stay unique per instance,
 * however many ratings share the page.
 */

export function Rating({
  value,
  size = 12,
  className,
}: {
  value: number
  size?: number
  className?: string
}) {
  const uid = React.useId()
  const stars = [1, 2, 3, 4, 5]
  return (
    <span className={`inline-flex items-center gap-[3px] ${className ?? ""}`} aria-label={`Rated ${value} of 5`}>
      {stars.map((star) => {
        const fill = Math.min(Math.max(value - star + 1, 0), 1)
        const pct = Math.round(fill * 100)
        const id = `${uid}-star-${star}`
        return (
          <svg key={star} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true">
            <defs>
              <linearGradient id={id}>
                <stop offset={`${pct}%`} stopColor="currentColor" />
                <stop offset={`${pct}%`} stopColor="currentColor" stopOpacity={0.22} />
              </linearGradient>
            </defs>
            <path
              d="M10 1.6 L12.5 6.9 L18.2 7.6 L13.9 11.6 L15 17.3 L10 14.4 L5 17.3 L6.1 11.6 L1.8 7.6 L7.5 6.9 Z"
              fill={`url(#${id})`}
            />
          </svg>
        )
      })}
    </span>
  )
}


