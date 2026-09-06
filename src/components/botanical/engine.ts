import { getViewportTier, prefersReducedMotion, subscribeReducedMotion, subscribeTier, TIER_TUNING } from "./viewport"

/**
 * Shared motion engine for every botanical layer on the page.
 *
 * - One scroll listener + one rAF loop for all layers. Each frame runs a
 *   strict read phase (all getBoundingClientRect calls) followed by a
 *   strict write phase (all transform writes), so the engine costs a
 *   single layout instead of one per layer.
 * - Off-screen layers are culled and their transforms cleared.
 * - One IntersectionObserver registry serves every reveal on the page
 *   (botanical layers and <Reveal />), keyed by observer options.
 * - prefers-reduced-motion dismantles all motion and reveals everything
 *   instantly, including flips made mid-session.
 */

const MAX_DEPTH = 0.25
const MIN_DEPTH = 0

interface ParallaxEntry {
  el: HTMLElement
  speed: number
  last: string
}

const parallaxEntries = new Set<ParallaxEntry>()
let parallaxFrame = 0
let parallaxBound = false
let unsubTier: (() => void) | null = null
let unsubReduced: (() => void) | null = null

function travelScale(): number {
  return TIER_TUNING[getViewportTier()].travel
}

function clearTransforms() {
  for (const entry of parallaxEntries) {
    const inner = entry.el.firstElementChild as HTMLElement | null
    if (inner && entry.last !== "") {
      inner.style.transform = ""
      entry.last = ""
    }
  }
}

function parallaxStep() {
  parallaxFrame = 0
  if (!parallaxBound) return

  const vh = window.innerHeight
  const travel = travelScale()

  /* Read phase — measure every layer before touching the DOM. */
  const measured: Array<{ entry: ParallaxEntry; drift: number | null }> = []
  for (const entry of parallaxEntries) {
    const rect = entry.el.getBoundingClientRect()
    const margin = rect.height + 160
    if (rect.height === 0 || rect.bottom < -margin || rect.top > vh + margin) {
      measured.push({ entry, drift: null })
      continue
    }
    const progress = Math.min(1, Math.max(0, (vh - rect.top) / (vh + rect.height)))
    const speed = Math.min(MAX_DEPTH, Math.max(MIN_DEPTH, entry.speed))
    measured.push({ entry, drift: (progress - 0.5) * speed * vh * travel })
  }

  /* Write phase — commit transforms only where the value changed. */
  for (const { entry, drift } of measured) {
    const inner = entry.el.firstElementChild as HTMLElement | null
    if (!inner) continue
    const next = drift === null ? "" : `translate3d(0, ${drift.toFixed(1)}px, 0)`
    if (next !== entry.last) {
      inner.style.transform = next
      entry.last = next
    }
  }
}

function scheduleParallax() {
  if (!parallaxFrame && parallaxBound) parallaxFrame = requestAnimationFrame(parallaxStep)
}

function onParallaxScroll() {
  scheduleParallax()
}

function onParallaxResize() {
  scheduleParallax()
}

function bindParallax() {
  if (parallaxBound) return
  window.addEventListener("scroll", onParallaxScroll, { passive: true })
  window.addEventListener("resize", onParallaxResize, { passive: true })
  unsubTier = subscribeTier(scheduleParallax)
  parallaxBound = true
  scheduleParallax()
}

function unbindParallax() {
  if (!parallaxBound) return
  window.removeEventListener("scroll", onParallaxScroll)
  window.removeEventListener("resize", onParallaxResize)
  if (parallaxFrame) {
    cancelAnimationFrame(parallaxFrame)
    parallaxFrame = 0
  }
  unsubTier?.()
  unsubTier = null
  parallaxBound = false
}

function onReducedMotionChange() {
  if (prefersReducedMotion()) {
    unbindParallax()
    clearTransforms()
    revealEverything()
  } else {
    bindParallax()
  }
}

/* ------------------------------------------------------------------ */
/* Shared reveal registry                                              */
/* ------------------------------------------------------------------ */

export interface RevealOptions {
  threshold?: number
  rootMargin?: string
}

interface RevealRegistration {
  callback: () => void
  optionsKey: string
}

const revealRegistry = new Map<Element, RevealRegistration>()
const revealObservers = new Map<string, IntersectionObserver>()

function optionsKey(options: RevealOptions): string {
  return `${options.threshold ?? 0}|${options.rootMargin ?? ""}`
}

function getRevealObserver(options: RevealOptions): IntersectionObserver {
  const key = optionsKey(options)
  let observer = revealObservers.get(key)
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          const registration = revealRegistry.get(entry.target)
          observer!.unobserve(entry.target)
          revealRegistry.delete(entry.target)
          registration?.callback()
        }
      },
      { threshold: options.threshold ?? 0, rootMargin: options.rootMargin ?? "0px" }
    )
    revealObservers.set(key, observer)
  }
  return observer
}

function revealEverything() {
  for (const [el, registration] of revealRegistry) {
    revealObservers.get(registration.optionsKey)?.unobserve(el)
    registration.callback()
  }
  revealRegistry.clear()
}

export function observeReveal(el: Element, callback: () => void, options: RevealOptions = {}): () => void {
  if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
    callback()
    return () => {}
  }
  const observer = getRevealObserver(options)
  revealRegistry.set(el, { callback, optionsKey: optionsKey(options) })
  observer.observe(el)
  return () => {
    observer.unobserve(el)
    revealRegistry.delete(el)
  }
}

/* ------------------------------------------------------------------ */
/* Layer registry                                                      */
/* ------------------------------------------------------------------ */

export function registerParallaxLayer(el: HTMLElement, speed: number): () => void {
  const entry: ParallaxEntry = { el, speed, last: "" }
  parallaxEntries.add(entry)
  if (unsubReduced === null) {
    unsubReduced = subscribeReducedMotion(onReducedMotionChange)
  }
  if (!prefersReducedMotion()) bindParallax()
  scheduleParallax()
  return () => {
    parallaxEntries.delete(entry)
    const inner = entry.el.firstElementChild as HTMLElement | null
    if (inner) inner.style.transform = ""
    if (parallaxEntries.size === 0) {
      unbindParallax()
      unsubReduced?.()
      unsubReduced = null
    }
  }
}
