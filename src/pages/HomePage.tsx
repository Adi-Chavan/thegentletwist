import { COLLECTIONS, FREE_SHIPPING_THRESHOLD } from "@/lib/types"
import { TESTIMONIALS } from "@/lib/data"
import { formatINR } from "@/lib/format"
import { Link } from "@/lib/router"
import { useStore } from "@/lib/store"
import { Rating } from "@/components/Rating"
import { Reveal } from "@/components/Reveal"
import { Eyebrow, SectionHeading } from "@/components/SectionHeading"
import { buttonVariants } from "@/components/ui/button"
import { ProductCard } from "@/components/shop/ProductCard"
import { ProductImage } from "@/components/shop/ProductImage"
import { CollectionCard } from "@/components/shop/CollectionCard"
import { CraftStory } from "@/components/CraftStory"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

/* ------------------------------------------------------------------ */
/* Home page                                                           */
/* ------------------------------------------------------------------ */

export function HomePage() {
  const { products } = useStore()
  const featured = products.filter((p) => p.active && p.featured).slice(0, 4)
  const hero = featured[0] ?? products[0]

  return (
    <div>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-border/70">
        <BotanicalSectionDecoration scene="hero" />
        <div className="container-lux grid items-center gap-12 py-10 sm:py-12 lg:grid-cols-[1.1fr_1fr] lg:py-12">
          <Reveal>
            <Eyebrow>Handmade floral art · Erode · Mumbai</Eyebrow>
            <h1 className="mt-5 font-display text-hero font-semibold">
              Flowers that stay,
              <br />
              shaped entirely
              <br />
              by hand.
            </h1>
            <p className="mt-6 max-w-[30rem] text-[1rem] leading-relaxed text-muted-foreground">
              The Gentle Twist is a small floral-art studio. Sunflowers, roses, tulips and lilies — every petal
              shaped from chenille stems by hand, then gathered into bouquets, potted blooms and pieces to gift,
              display, wear or commission.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/shop" className={buttonVariants({ size: "lg" })}>
                Explore the pieces
              </Link>
              <Link to="/craft" className={buttonVariants({ size: "lg", variant: "secondary" })}>
                The craft
              </Link>
            </div>
            <p className="mt-8 text-[0.8125rem] text-muted-foreground">
              Made to order · 5–7 day dispatch · Free shipping above {formatINR(FREE_SHIPPING_THRESHOLD)}
            </p>
          </Reveal>

          {hero && (
            <Reveal delay={140} className="relative">
              <Link to={`/piece/${hero.slug}`} className="group block">
                <div className="relative aspect-square border border-border/70">
                  <ProductImage
                    image={hero.images[0]}
                    alt={hero.name}
                    eager
                    className="h-full"
                    imgClassName="group-hover:scale-[1.04]"
                  />
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <p className="text-[0.9375rem] font-semibold">{hero.name}</p>
                </div>
                {hero.tagline && <p className="mt-1 text-[0.8125rem] text-muted-foreground">{hero.tagline}</p>}
              </Link>
            </Reveal>
          )}
        </div>
      </section>

      {/* Curated collections */}
      <section className="relative isolate container-lux py-12">
        <BotanicalSectionDecoration scene="grid" />
        <Reveal>
          <SectionHeading
            eyebrow="Curated collections"
            title="Gathered into collections"
            blurb="Five small edits, each built around one way of living with flowers — to give, to grow on a sill, to wear, or to make entirely yours."
          />
        </Reveal>
        <div className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {COLLECTIONS.map((collection, i) => (
            <CollectionCard
              key={collection.id}
              collection={collection}
              pieces={products.filter((p) => p.active && p.collection === collection.id).length}
              index={i}
            />
          ))}
        </div>
      </section>

      {/* Featured pieces */}
      <section className="relative isolate container-lux py-12">
        <BotanicalSectionDecoration scene="pieces" />
        <Reveal>
          <SectionHeading
            eyebrow="The pieces"
            title="Quiet blooms, made to order"
            blurb="Four pieces the studio is known for — shaped slowly, one bloom at a time, and sent gift-ready."
          />
        </Reveal>
        <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((product, i) => (
            <ProductCard key={product.id} product={product} eager={i === 0} />
          ))}
        </div>
        <Reveal className="mt-14">
          <Link to="/shop" className={buttonVariants({ size: "lg", variant: "secondary" })}>
            All pieces
          </Link>
        </Reveal>
      </section>

      {/* Craft story */}
      <CraftStory />

      {/* Commissions */}
      <section className="relative isolate border-b border-border/70 bg-oat/30">
        <BotanicalSectionDecoration scene="commissions" />
        <div className="container-lux py-12">
          <Reveal className="mx-auto max-w-[40rem] text-center">
            <Eyebrow>Custom creations</Eyebrow>
            <h2 className="mt-3 font-display text-display-lg font-semibold">
              Something made only for you
            </h2>
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
              Themed bouquets, personal palettes and one-off florals — imagined with you, then shaped stem by stem
              until it exists exactly once. Commissions open at the start of each season; the queue is deliberately
              small.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href="mailto:studio@thegentletwist.in?subject=Commission%20enquiry"
                className={buttonVariants({ size: "lg" })}
              >
                Begin a commission
              </a>
              <Link to="/shop?category=custom" className={buttonVariants({ size: "lg", variant: "outline" })}>
                See custom work
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Testimonials */}
      <section className="relative isolate bg-oat/40">
        <BotanicalSectionDecoration scene="testimonials" />
        <div className="container-lux py-12">
          <Reveal>
            <SectionHeading eyebrow="Notes" title="A year on, still argued over" align="center" />
          </Reveal>
          <div className="mx-auto mt-12 grid max-w-[64rem] gap-10 md:grid-cols-3">
            {TESTIMONIALS.slice(0, 3).map((t, i) => (
              <Reveal key={t.name} delay={i * 90}>
                <figure className="card-lux flex h-full flex-col p-6">
                  <Rating value={5} />
                  <blockquote className="accent-lux mt-4 flex-1 text-[1.3rem] leading-relaxed">"{t.quote}"</blockquote>
                  <figcaption className="mt-5 text-[0.8125rem]">
                    <span className="font-medium">{t.name}</span>
                    <span className="text-muted-foreground"> · {t.city}</span>
                    <span className="mt-0.5 block text-[0.75rem] text-muted-foreground">{t.piece}</span>
                  </figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

    </div>
  )
}
