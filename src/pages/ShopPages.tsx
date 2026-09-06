import * as React from "react"
import { CATEGORIES, COLLECTIONS, FREE_SHIPPING_THRESHOLD } from "@/lib/types"
import { formatINR } from "@/lib/format"
import { Link } from "@/lib/router"
import { useStore } from "@/lib/store"
import { ProductArt } from "@/components/art/ProductArt"
import { Reveal } from "@/components/Reveal"
import { buttonVariants } from "@/components/ui/button"
import { Eyebrow, ProductCard } from "@/pages/HomePage"
import { TESTIMONIALS } from "@/lib/data"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

/* ------------------------------------------------------------------ */
/* Shop page — category filter, sort, quiet grid                       */
/* ------------------------------------------------------------------ */

type SortKey = "featured" | "price-asc" | "price-desc" | "rating"

export function ShopPage() {
  const { products } = useStore()
  const [category, setCategory] = React.useState<string>("all")
  const [sort, setSort] = React.useState<SortKey>("featured")

  const visible = React.useMemo(() => {
    const list = products.filter((p) => p.active && (category === "all" || p.category === category))
    switch (sort) {
      case "price-asc":
        return [...list].sort((a, b) => a.price - b.price)
      case "price-desc":
        return [...list].sort((a, b) => b.price - a.price)
      case "rating":
        return [...list].sort((a, b) => b.rating - a.rating)
      default:
        return [...list].sort((a, b) => Number(b.featured ?? false) - Number(a.featured ?? false))
    }
  }, [products, category, sort])

  return (
    <div className="relative isolate container-lux py-14">
      <BotanicalSectionDecoration scene="shop" clip={false} />
      <Reveal>
        <Eyebrow>The pieces</Eyebrow>
        <h1 className="mt-3 font-display text-[2.2rem] font-semibold sm:text-[2.6rem]">Shop all pieces</h1>
        <p className="mt-4 max-w-[34rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
          Every piece is made to order — one artisan per piece, dyed in small batches. Filter by category, sort as you
          like; the queue moves slowly and the crochet stays true.
        </p>
      </Reveal>

      <div className="mt-10 flex flex-col gap-4 border-y border-border/70 py-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <FilterChip active={category === "all"} onClick={() => setCategory("all")}>
            All
          </FilterChip>
          {CATEGORIES.map((c) => (
            <FilterChip key={c.id} active={category === c.id} onClick={() => setCategory(c.id)}>
              {c.name}
            </FilterChip>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-[0.8125rem] text-muted-foreground">
          Sort
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
            className="border border-border bg-card px-3 py-1.5 text-[0.8125rem] text-foreground"
          >
            <option value="featured">Featured</option>
            <option value="price-asc">Price · low to high</option>
            <option value="price-desc">Price · high to low</option>
            <option value="rating">Most noted</option>
          </select>
        </label>
      </div>

      <p className="mt-6 text-[0.8125rem] text-muted-foreground">
        {visible.length} {visible.length === 1 ? "piece" : "pieces"}
      </p>

      <div className="mt-8 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((product) => (
          <ProductCard key={product.id} product={product} art={product.art} />
        ))}
      </div>
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3.5 py-1.5 text-[0.8125rem] transition-colors ${
        active
          ? "border-clay bg-clay text-clay-foreground"
          : "border-border bg-card text-muted-foreground hover:text-foreground"
      }`}
    >
      {children}
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Collections page — the four edits                                   */
/* ------------------------------------------------------------------ */

export function CollectionsPage() {
  const { products } = useStore()

  return (
    <div className="relative isolate container-lux py-14">
      <BotanicalSectionDecoration scene="collections" clip={false} />
      <Reveal>
        <Eyebrow>The edits</Eyebrow>
        <h1 className="mt-3 font-display text-[2.2rem] font-semibold sm:text-[2.6rem]">Collections</h1>
        <p className="mt-4 max-w-[34rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
          Four edits a year — small, quiet palettes worked across a handful of pieces. Each collection is dyed in one
          batch, so tones match across the edit.
        </p>
      </Reveal>

      <div className="mt-14 space-y-16">
        {COLLECTIONS.map((collection) => {
          const pieces = products.filter((p) => p.active && p.collection === collection.id)
          return (
            <Reveal key={collection.id}>
              <section className="grid items-center gap-10 border-t border-border/70 pt-14 first:border-0 first:pt-0 lg:grid-cols-[1fr_1.5fr]">
                <div>
                  <p className="eyebrow text-muted-foreground">{collection.eyebrow}</p>
                  <h2 className="mt-3 font-display text-[1.9rem] font-semibold">{collection.name}</h2>
                  <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">{collection.blurb}</p>
                  <Link
                    to={`/shop?collection=${collection.id}`}
                    className="link-lux mt-6 text-muted-foreground hover:text-foreground"
                  >
                    Shop the edit
                  </Link>
                </div>
                <div className="grid gap-6 sm:grid-cols-[1.1fr_1fr]">
                  <div className="overflow-hidden border border-border/70 bg-card">
                    <ProductArt art={collection.art} className="h-auto w-full" />
                  </div>
                  <ul className="space-y-3">
                    {pieces.slice(0, 5).map((piece) => (
                      <li key={piece.id}>
                        <a
                          href={`/piece/${piece.slug}`}
                          className="flex items-baseline justify-between gap-3 border-b border-border/70 pb-2.5 text-[0.875rem]"
                        >
                          <span className="font-medium">{piece.name}</span>
                          <span className="shrink-0 text-muted-foreground">{formatINR(piece.price)}</span>
                        </a>
                      </li>
                    ))}
                    {pieces.length === 0 && (
                      <li className="text-[0.8125rem] text-muted-foreground">Pieces join the edit soon.</li>
                    )}
                  </ul>
                </div>
              </section>
            </Reveal>
          )
        })}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* About page — the studio story                                       */
/* ------------------------------------------------------------------ */

export function AboutPage() {
  const { products } = useStore()
  const hero = products.find((p) => p.active && p.featured) ?? products[0]

  return (
    <div className="relative isolate container-lux py-14">
      <BotanicalSectionDecoration scene="about" clip={false} />
      <Reveal className="mx-auto max-w-[42rem] text-center">
        <Eyebrow>About the studio</Eyebrow>
        <h1 className="mt-3 font-display text-[2.2rem] font-semibold leading-[1.12] sm:text-[2.6rem]">
          One artisan. One piece.
          <br />
          No machines.
        </h1>
        <p className="mx-auto mt-6 max-w-[36rem] text-[1rem] leading-relaxed text-muted-foreground">
          The Gentle Twist is a small hand-crochet studio in Erode, Tamil Nadu. Cottons are chosen by hand and
          pre-washed twice, every piece is crocheted by a single artisan from first knot to final tail, and finished
          work is pinned, misted and rested under weights so the stitches settle into lines that stay true for decades.
        </p>
        <p className="mx-auto mt-4 max-w-[36rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
          Pieces are made to order rather than stocked — the queue moves slowly, dye lots are small, and nothing is
          worked by machine. Free standard shipping above {formatINR(FREE_SHIPPING_THRESHOLD)}; express dispatch in
          2–3 days when the queue allows.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link to="/shop" className={buttonVariants({ size: "lg" })}>
            Browse the pieces
          </Link>
          <Link to="/craft" className={buttonVariants({ size: "lg", variant: "outline" })}>
            The craft
          </Link>
        </div>
      </Reveal>

      {hero && (
        <Reveal className="mx-auto mt-14 max-w-[36rem]" delay={100}>
          <div className="overflow-hidden border border-border/70 bg-card">
            <ProductArt art={hero.art} className="h-auto w-full" />
          </div>
          <p className="mt-3 text-center text-[0.8125rem] text-muted-foreground">
            {hero.name} — {hero.tagline}
          </p>
        </Reveal>
      )}

      <section className="mx-auto mt-20 max-w-[46rem]">
        <Reveal>
          <Eyebrow>Notes</Eyebrow>
          <h2 className="mt-3 text-center font-display text-[1.9rem] font-semibold">Two years on, still argued over</h2>
        </Reveal>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {TESTIMONIALS.slice(0, 4).map((t, i) => (
            <Reveal key={t.name} delay={i * 80}>
              <figure className="card-lux flex h-full flex-col p-6">
                <blockquote className="flex-1 text-[0.9375rem] leading-relaxed">"{t.quote}"</blockquote>
                <figcaption className="mt-5 text-[0.8125rem]">
                  <span className="font-medium">{t.name}</span>
                  <span className="text-muted-foreground"> · {t.city}</span>
                  <span className="mt-0.5 block text-[0.75rem] text-muted-foreground">{t.piece}</span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>
    </div>
  )
}

