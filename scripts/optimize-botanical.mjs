/**
 * Build-time derivative pipeline for the botanical decoration artwork.
 *
 * Reads the studio masters in src/assets/botanical/*.png and emits
 * AVIF + WebP + palette-compressed PNG fallbacks at every responsive
 * width into src/assets/botanical/gen/. Derived output is deterministic
 * and skipped when it is already newer than the sources.
 *
 * Run automatically via the `predev` / `prebuild` npm lifecycle hooks.
 */
import { createHash } from "node:crypto"
import { mkdir, readdir, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"

const root = path.dirname(fileURLToPath(import.meta.url))
const assetDir = path.resolve(root, "../src/assets/botanical")
const outDir = path.join(assetDir, "gen")

const SOURCES = [
  { id: "floral", file: "floral.png" },
  { id: "floral2", file: "floral2.png" },
]

const WIDTHS = [480, 800, 1200]

const FORMATS = [
  { ext: "avif", opts: { quality: 48, effort: 4 } },
  { ext: "webp", opts: { quality: 78, effort: 4 } },
  { ext: "png", opts: { palette: true, quality: 92, compressionLevel: 9 } },
]

async function newerThan(a, b) {
  const [aStat, bStat] = await Promise.all([stat(a), stat(b)])
  return aStat.mtimeMs > bStat.mtimeMs
}

async function outputIsFresh() {
  const sources = SOURCES.map((s) => path.join(assetDir, s.file))
  let outputs
  try {
    outputs = await readdir(outDir)
  } catch {
    return false
  }
  const expected = SOURCES.length * WIDTHS.length * FORMATS.length
  if (outputs.length < expected) return false
  for (const src of sources) {
    for (const out of outputs) {
      const outPath = path.join(outDir, out)
      if (await newerThan(src, outPath).catch(() => true)) return false
    }
  }
  return true
}

async function main() {
  if (await outputIsFresh()) {
    console.log("[botanical] derivatives are current — skipping")
    return
  }
  await mkdir(outDir, { recursive: true })
  const manifest = {}

  for (const { id, file } of SOURCES) {
    const srcPath = path.join(assetDir, file)
    const master = sharp(srcPath)
    const meta = await master.metadata()
    const entries = []

    for (const width of WIDTHS) {
      for (const { ext, opts } of FORMATS) {
        const name = `${id}-${width}.${ext}`
        const outPath = path.join(outDir, name)
        const pipeline = sharp(srcPath).resize({
          width: Math.min(width, meta.width ?? width),
          withoutEnlargement: true,
          kernel: "lanczos3",
        })
        if (ext === "png") {
          await pipeline.png(opts).toFile(outPath)
        } else {
          await pipeline[ext](opts).toFile(outPath)
        }
        const info = await stat(outPath)
        entries.push({ name, width, ext, bytes: info.size })
      }
    }

    manifest[id] = {
      source: { width: meta.width, height: meta.height },
      sha256: createHash("sha256").update(await sharp(srcPath).toBuffer()).digest("hex").slice(0, 12),
      entries,
    }

    const totalKb = Math.round(entries.reduce((sum, e) => sum + e.bytes, 0) / 1024)
    console.log(`[botanical] ${id}: ${entries.length} derivatives, ${totalKb} KB total`)
  }

  await writeFile(path.join(outDir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n")
}

main().catch((error) => {
  console.error("[botanical] derivative generation failed:", error)
  process.exit(1)
})
