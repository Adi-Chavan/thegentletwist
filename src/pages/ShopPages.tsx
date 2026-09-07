import * as React from "react"
import { CATEGORIES, COLLECTIONS, FREE_SHIPPING_THRESHOLD } from "@/lib/types"
import { formatINR } from "@/lib/format"
import { Link, navigate, useRoute } from "@/lib/router"
import { useStore } from "@/lib/store"
import { Reveal } from "@/components/Reveal"
import { buttonVariants } from "@/components/ui/button"
import { Eyebrow } from "@/components/SectionHeading"
import { ProductCard } from "@/components/shop/ProductCard"
import { FeaturedCollection } from "@/components/shop/FeaturedCollection"
import { TESTIMONIALS } from "@/lib/data"
import { ProductImage } from "@/components/shop/ProductImage"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

/* ------------------------------------------------------------------ */
/* Shop page — URL-driven category/collection filters, sort, grid      */
/* ------------------------------------------------------------------ */

type SortKey = "featured" | "price-asc" | "price-desc" | "rating"

export function ShopPage() {
  const { products } = useStore()
  const { query } = useRoute()
  /* Filters are read straight from the URL — <ShopPage /> is keyed by the
     query string in App, so they are always in sync with the address bar
     and every filter state is a shareable link. */
  const category = query.get("category") ?? "all"
  const collection = query.get("collection") ?? "all"
  const [sort, setSort] = React.useState<SortKey>("featured")

  const setFilters = (nextCategory: string, nextCollection: string) => {
    const params = new URLSearchParams()
    if (nextCategory !== "all") params.set("category", nextCategory)
    if (nextCollection !== "all") params.set("collection", nextCollection)
    const qs = params.toString()
    navigate(`/shop${qs ? `?${qs}` : ""}`, { keepScroll: true })
  }

  const visible = React.useMemo(() => {
    const list = products.filter(
      (p) =>
        p.active &&
        (category === "all" || p.category === category) &&
        (collection === "all" || p.collection === collection)
    )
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
  }, [products, category, collection, sort])

  return (
    <div className="relative isolate container-lux py-10 sm:py-12">
      <BotanicalSectionDecoration scene="shop" clip={false} />
      <Reveal>
        <Eyebrow>The pieces</Eyebrow>
        <h1 className="mt-3 font-display text-display-xl font-semibold">Shop all pieces</h1>
        <p className="mt-4 max-w-[34rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
          Every piece is shaped by hand, made to order. Filter by category or collection, sort as you like — the
          queue moves slowly and every bloom is shaped for you.
        </p>
      </Reveal>

      <div className="mt-10 flex flex-col gap-4 border-y border-border/70 py-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <FilterChip
            active={category === "all" && collection === "all"}
            onClick={() => setFilters("all", "all")}
          >
            All
          </FilterChip>
          {CATEGORIES.map((c) => (
            <FilterChip
              key={c.id}
              active={category === c.id}
              onClick={() => setFilters(c.id, "all")}
            >
              {c.name}
            </FilterChip>
          ))}
          {collection !== "all" && (
            <FilterChip active onClick={() => setFilters(category, "all")}>
              {COLLECTIONS.find((c) => c.id === collection)?.name} ×
            </FilterChip>
          )}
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
          <ProductCard key={product.id} product={product} />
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
/* Collections page — the five edits                                   */
/* ------------------------------------------------------------------ */

export function CollectionsPage() {
  const { products } = useStore()

  return (
    <div className="relative isolate container-lux py-10 sm:py-12">
      <BotanicalSectionDecoration scene="collections" clip={false} />
      <Reveal>
        <Eyebrow>The edits</Eyebrow>
        <h1 className="mt-3 font-display text-display-xl font-semibold">Collections</h1>
        <p className="mt-4 max-w-[34rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
          Five curated groups, each built around one way of living with handmade flowers — gathered, potted, worn,
          or made only for you.
        </p>
      </Reveal>

      <div className="mt-14 space-y-16">
        {COLLECTIONS.map((collection, i) => (
          <FeaturedCollection
            key={collection.id}
            collection={collection}
            pieces={products.filter((p) => p.active && p.collection === collection.id)}
            index={i}
          />
        ))}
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
    <div className="relative isolate container-lux py-10 sm:py-12">
      <BotanicalSectionDecoration scene="about" clip={false} />
      <Reveal className="mx-auto max-w-[42rem] text-center">
        <Eyebrow>About the studio</Eyebrow>
        <h1 className="mt-3 font-display text-display-xl font-semibold">
          One studio. One bloom
          <br />
          at a time.
        </h1>
        <p className="mx-auto mt-6 max-w-[36rem] text-[1rem] leading-relaxed text-muted-foreground">
          The Gentle Twist is a small floral-art studio in Erode, Mumbai. Every piece begins as ordinary
          chenille stems — pipe cleaners — chosen by hand for colour and shaped, petal by petal, into flowers that
          stay. Bouquets are gathered one stem at a time, arrangements are proportioned by eye, and nothing is made
          by machine or mould.
        </p>
        <p className="mx-auto mt-4 max-w-[36rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
          Pieces are made to order rather than stocked — the queue moves slowly, palettes are mixed per order, and
          no two blooms are ever alike. Free standard shipping above {formatINR(FREE_SHIPPING_THRESHOLD)}; express
          dispatch in 2–3 days when the queue allows.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link to="/shop" className={buttonVariants({ size: "lg" })}>
            Explore the pieces
          </Link>
          <Link to="/craft" className={buttonVariants({ size: "lg", variant: "outline" })}>
            The craft
          </Link>
        </div>
      </Reveal>

      {hero && (
        <Reveal className="mx-auto mt-14 max-w-[36rem]" delay={100}>
          <div className="overflow-hidden border border-border/70">
            <ProductImage image={hero.images[0]} alt={hero.name} className="aspect-[4/3]" />
          </div>
          <p className="mt-3 text-center text-[0.8125rem] text-muted-foreground">
            {hero.name}
            {hero.tagline ? ` — ${hero.tagline}` : ""}
          </p>
        </Reveal>
      )}

      <section className="mx-auto mt-20 max-w-[46rem]">
        <Reveal>
          <Eyebrow>Notes</Eyebrow>
          <h2 className="mt-3 text-center font-display text-display-md font-semibold">A year on, still argued over</h2>
        </Reveal>
        <div className="mt-10 grid gap-8 md:grid-cols-2">
          {TESTIMONIALS.slice(0, 4).map((t, i) => (
            <Reveal key={t.name} delay={i * 80}>
              <figure className="card-lux flex h-full flex-col p-6">
                <blockquote className="accent-lux flex-1 text-[1.3rem] leading-relaxed">"{t.quote}"</blockquote>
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
