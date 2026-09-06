import * as React from "react"

/**
 * Shared viewport/media state — one set of matchMedia watchers for the
 * whole app, exposed through useSyncExternalStore.
 *
 * Every botanical layer and the footer read the same tier, so art
 * direction (size scaling, ink strength, parallax travel) stays coherent
 * across viewports and is defined in exactly one place.
 */

export type ViewportTier = "sm" | "md" | "lg" | "xl"

const TIER_QUERIES: Array<[ViewportTier, string]> = [
  ["sm", "(max-width: 639px)"],
  ["md", "(min-width: 640px) and (max-width: 1023px)"],
  ["lg", "(min-width: 1024px) and (max-width: 1535px)"],
  ["xl", "(min-width: 1536px)"],
]

/* Art direction per tier:
   - scale  — multiplier applied to every layer's vw share on tablet and
              up (phones use explicit shares — see SIZE_VW_SM in
              Botanical.tsx, which guarantees >50vw coverage)
   - ink    — multiplier on layer opacity
   - travel — parallax amplitude multiplier                          */
export const TIER_TUNING: Record<ViewportTier, { scale: number; ink: number; travel: number }> = {
  sm: { scale: 1, ink: 0.95, travel: 0.55 },
  md: { scale: 1.35, ink: 1, travel: 0.75 },
  lg: { scale: 1, ink: 1, travel: 1 },
  xl: { scale: 0.92, ink: 0.95, travel: 1 },
}

const TIER_ORDER: ViewportTier[] = ["sm", "md", "lg", "xl"]

export function tierRank(tier: ViewportTier): number {
  return TIER_ORDER.indexOf(tier)
}

function readTier(): ViewportTier {
  if (typeof window === "undefined") return "lg"
  for (const [tier, query] of TIER_QUERIES) {
    if (window.matchMedia(query).matches) return tier
  }
  return "lg"
}

function createMediaStore<T>(
  read: () => T,
  watch: (notify: () => void) => () => void
): { subscribe: (cb: () => void) => () => void; get: () => T } {
  const listeners = new Set<() => void>()
  const unsubscribes = new Set<() => void>()
  let current = read()
  const notify = () => {
    const next = read()
    if (next === current) return
    current = next
    for (const listener of listeners) listener()
  }
  return {
    subscribe(cb: () => void) {
      const wasEmpty = listeners.size === 0
      listeners.add(cb)
      if (wasEmpty) {
        current = read()
        unsubscribes.add(watch(notify))
      }
      return () => {
        listeners.delete(cb)
        if (listeners.size === 0) {
          for (const unsubscribe of unsubscribes) unsubscribe()
          unsubscribes.clear()
        }
      }
    },
    get: () => current,
  }
}

const tierStore = createMediaStore(readTier, (notify) => {
  const lists = TIER_QUERIES.map(([, query]) => window.matchMedia(query))
  lists.forEach((list) => list.addEventListener("change", notify))
  return () => lists.forEach((list) => list.removeEventListener("change", notify))
})

const reducedStore = createMediaStore(
  () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  (notify) => {
    const list = window.matchMedia("(prefers-reduced-motion: reduce)")
    list.addEventListener("change", notify)
    return () => list.removeEventListener("change", notify)
  }
)

export function subscribeTier(cb: () => void): () => void {
  return tierStore.subscribe(cb)
}

export function getViewportTier(): ViewportTier {
  return tierStore.get()
}

export function useViewportTier(): ViewportTier {
  return React.useSyncExternalStore(subscribeTier, getViewportTier, () => "lg" as ViewportTier)
}

export function prefersReducedMotion(): boolean {
  return reducedStore.get()
}

export function subscribeReducedMotion(cb: () => void): () => void {
  return reducedStore.subscribe(cb)
}

export function usePrefersReducedMotion(): boolean {
  return React.useSyncExternalStore(subscribeReducedMotion, prefersReducedMotion, () => false)
}
