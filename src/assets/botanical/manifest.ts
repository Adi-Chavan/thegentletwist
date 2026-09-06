/**
 * Manifest of the botanical artwork derivatives produced by
 * scripts/optimize-botanical.mjs (AVIF + WebP + palette PNG at 480/800/1200w).
 *
 * Resolved through import.meta.glob so the module stays valid while the
 * pipeline regenerates files; the freshest PNG acts as the universal
 * fallback for browsers without AVIF/WebP support.
 */

export type BotanicalAssetId = "floral" | "floral2"

export interface BotanicalSource {
  type: string
  srcSet: string
}

export interface BotanicalAsset {
  id: BotanicalAssetId
  /** Best-to-worst <source> list for <picture>. */
  sources: BotanicalSource[]
  /** Largest PNG — universal <img> fallback. */
  fallback: string
  /** Mid-size PNG for browsers without srcset support. */
  src: string
  intrinsic: { width: number; height: number }
  /** Every width available per format, ascending. */
  widths: number[]
}

const FORMAT_TYPES: Record<string, string> = {
  avif: "image/avif",
  webp: "image/webp",
  png: "image/png",
}

const FORMAT_ORDER = ["avif", "webp", "png"]

const modules = import.meta.glob<string>(
  "./gen/*-{480,800,1200}.{avif,webp,png}",
  { eager: true, query: "?url", import: "default" }
)

interface Derivative {
  id: BotanicalAssetId
  width: number
  ext: string
  url: string
}

const derivatives = Object.entries(modules)
  .map(([file, url]) => {
    const match = /\/(floral2?)-(\d+)\.(avif|webp|png)$/.exec(file)
    if (!match) return null
    return {
      id: match[1] as BotanicalAssetId,
      width: Number(match[2]),
      ext: match[3],
      url,
    } satisfies Derivative
  })
  .filter((d): d is Derivative => d !== null)

function buildAsset(id: BotanicalAssetId): BotanicalAsset {
  const own = derivatives.filter((d) => d.id === id)
  const widths = [...new Set(own.map((d) => d.width))].sort((a, b) => a - b)

  const sources = FORMAT_ORDER.flatMap((ext) => {
    const set = own
      .filter((d) => d.ext === ext)
      .sort((a, b) => a.width - b.width)
      .map((d) => `${d.url} ${d.width}w`)
    return set.length > 0 ? [{ type: FORMAT_TYPES[ext], srcSet: set.join(", ") }] : []
  })

  const pngs = own.filter((d) => d.ext === "png").sort((a, b) => a.width - b.width)
  const largest = pngs[pngs.length - 1]
  const mid = pngs.find((d) => d.width === 800) ?? largest

  const topWidth = largest?.width ?? widths[widths.length - 1] ?? 1200

  return {
    id,
    sources,
    fallback: largest?.url ?? "",
    src: mid?.url ?? largest?.url ?? "",
    intrinsic: { width: topWidth, height: Math.round((topWidth * 2) / 3) },
    widths,
  }
}

export const BOTANICAL_ASSETS: Record<BotanicalAssetId, BotanicalAsset> = {
  floral: buildAsset("floral"),
  floral2: buildAsset("floral2"),
}
