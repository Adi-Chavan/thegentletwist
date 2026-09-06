import type { ReactNode } from "react"
import { CRAFT_STEPS, GALLERY_TILES, TESTIMONIALS } from "@/lib/data"
import { FREE_SHIPPING_THRESHOLD } from "@/lib/types"
import type { Product } from "@/lib/types"
import type { ArtConfig } from "@/components/art/ProductArt"
import { formatINR } from "@/lib/format"
import { Link } from "@/lib/router"
import { useStore } from "@/lib/store"
import { ProductArt } from "@/components/art/ProductArt"
import { Rating } from "@/components/Rating"
import { Reveal } from "@/components/Reveal"
import { buttonVariants } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

/* ------------------------------------------------------------------ */
/* Shared page bits                                                    */
/* ------------------------------------------------------------------ */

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
      <h2 className="mt-3 font-display text-[1.9rem] font-semibold leading-[1.15] sm:text-[2.2rem]">{title}</h2>
      {blurb && <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">{blurb}</p>}
    </div>
  )
}

export function PieceBadge({ product }: { product: Product }) {
  if (!product.badge) return null
  const label = product.badge === "bestseller" ? "Bestseller" : product.badge === "new" ? "New In" : "Limited"
  return (
    <Badge variant="secondary" className="absolute left-3 top-3 z-10 font-medium">
      {label}
    </Badge>
  )
}

/* ------------------------------------------------------------------ */
/* Product card                                                        */
/* ------------------------------------------------------------------ */

export function ProductCard({ product, art }: { product: Product; art: ArtConfig }) {
  return (
    <Reveal className="group">
      <a href={`/piece/${product.slug}`} className="block">
        <div className="relative overflow-hidden border border-border/70 bg-card">
          <PieceBadge product={product} />
          <ProductArt
            art={art}
            className="h-auto w-full transition-transform duration-700 ease-out group-hover:scale-[1.045]"
          />
        </div>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-[1.1rem] font-semibold leading-snug">{product.name}</h3>
            <p className="mt-1 line-clamp-1 text-[0.8125rem] text-muted-foreground">{product.tagline}</p>
            <div className="mt-2 flex items-center gap-2 text-[0.75rem] text-muted-foreground">
              <Rating value={product.rating} size={11} />
              <span>{product.rating.toFixed(1)}</span>
              <span aria-hidden="true">·</span>
              <span>{product.reviews} notes</span>
            </div>
          </div>
          <p className="shrink-0 text-[0.9375rem] font-medium">
            {formatINR(product.price)}
            {product.compareAt && (
              <span className="ml-2 text-[0.8125rem] text-muted-foreground line-through">
                {formatINR(product.compareAt)}
              </span>
            )}
          </p>
        </div>
      </a>
    </Reveal>
  )
}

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
        <div className="container-lux grid items-center gap-12 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <Reveal>
            <Eyebrow>Studio No. 4 · Erode · Tamil Nadu</Eyebrow>
            <h1 className="mt-5 font-display text-[2.6rem] font-semibold leading-[1.08] sm:text-[3.4rem]">
              Crochet, worked
              <br />
              one artisan
              <br />
              per piece.
            </h1>
            <p className="mt-6 max-w-[30rem] text-[1rem] leading-relaxed text-muted-foreground">
              The Gentle Twist is a small hand-crochet studio. Every cardigan, throw and quiet detail is worked by one
              artisan from first knot to final tail — dyed in small batches, blocked under weights, and finished to stay
              true for decades.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link to="/shop" className={buttonVariants({ size: "lg" })}>
                Browse the pieces
              </Link>
              <Link to="/craft" className={buttonVariants({ size: "lg", variant: "outline" })}>
                The craft
              </Link>
            </div>
            <p className="mt-8 text-[0.8125rem] text-muted-foreground">
              Made to order · 5–7 day dispatch · Free shipping above {formatINR(FREE_SHIPPING_THRESHOLD)}
            </p>
          </Reveal>

          {hero && (
            <Reveal delay={140} className="relative">
              <a href={`/piece/${hero.slug}`} className="group block">
                <div className="relative aspect-square overflow-hidden border border-border/70 bg-card">
                  <ProductArt
                    art={hero.art}
                    className="h-full w-full transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="mt-4 flex items-baseline justify-between gap-4">
                  <p className="font-display text-[1.1rem] font-semibold">{hero.name}</p>
                </div>
                <p className="mt-1 text-[0.8125rem] text-muted-foreground">{hero.tagline}</p>
              </a>
            </Reveal>
          )}
        </div>
      </section>

      {/* Featured pieces */}
      <section className="relative isolate container-lux py-20">
        <BotanicalSectionDecoration scene="grid" />
        <Reveal>
          <SectionHeading
            eyebrow="The pieces"
            title="Quiet staples, made to order"
            blurb="Four staples the studio is known for — worked slowly, one artisan per piece, dyed in small batches."
          />
        </Reveal>
        <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((product) => (
            <ProductCard key={product.id} product={product} art={product.art} />
          ))}
        </div>
        <Reveal className="mt-14">
          <Link to="/shop" className={buttonVariants({ size: "lg", variant: "outline" })}>
            All pieces
          </Link>
        </Reveal>
      </section>

      {/* Craft strip */}
      <section className="relative isolate border-y border-border/70 bg-oat/40">
        <BotanicalSectionDecoration scene="craft-strip" />
        <div className="container-lux grid gap-12 py-20 lg:grid-cols-[1fr_1.2fr]">
          <Reveal>
            <SectionHeading
              eyebrow="The craft"
              title="One artisan. One piece. No machines."
              blurb="Cottons chosen by hand, pre-washed twice, crocheted by a single artisan, then pinned, misted and rested under weights so the stitches settle into lines that stay true."
            />
            <Link to="/craft" className={`mt-8 ${buttonVariants({ size: "lg", variant: "outline" })}`}>
              Read the craft
            </Link>
          </Reveal>
          <div className="grid gap-8 sm:grid-cols-2">
            {CRAFT_STEPS.map((step, i) => (
              <Reveal key={step.number} delay={i * 90}>
                <p className="font-display text-[1.6rem] font-semibold text-clay">{step.number}</p>
                <h3 className="mt-3 font-display text-[1.15rem] font-semibold">{step.title}</h3>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-muted-foreground">{step.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery strip */}
      <section className="relative isolate container-lux py-20">
        <BotanicalSectionDecoration scene="gallery" />
        <Reveal>
          <SectionHeading eyebrow="Studio notes" title="Notes from blocking day" />
        </Reveal>
        <div className="mt-12 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          {GALLERY_TILES.map((tile, i) => (
            <Reveal key={tile.id} delay={i * 60}>
              <figure>
                <div className="overflow-hidden border border-border/70">
                  <ProductArt art={tile.art} className="h-auto w-full" />
                </div>
                <figcaption className="mt-2.5 text-[0.75rem] leading-snug text-muted-foreground">{tile.caption}</figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </section>

      {/* Commissions */}
      <section className="relative isolate border-t border-border/70 bg-oat/30">
        <BotanicalSectionDecoration scene="commissions" />
        <div className="container-lux py-20">
          <Reveal className="mx-auto max-w-[40rem] text-center">
            <Eyebrow>Commissions</Eyebrow>
            <h2 className="mt-3 font-display text-[1.9rem] font-semibold leading-[1.15] sm:text-[2.2rem]">
              Something made only for you
            </h2>
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
              Bespoke cardigans, bridal wraps and heirloom throws — worked to your measurements, palette and story by
              a single artisan. Commissions open at the start of each season; the queue is deliberately small.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href="mailto:studio@thegentletwist.in?subject=Commission%20enquiry"
                className={buttonVariants({ size: "lg" })}
              >
                Begin a commission
              </a>
              <Link to="/shop" className={buttonVariants({ size: "lg", variant: "outline" })}>
                Ready pieces
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Testimonials */}
      <section className="relative isolate border-t border-border/70 bg-oat/40">
        <BotanicalSectionDecoration scene="testimonials" />
        <div className="container-lux py-20">
          <Reveal>
            <SectionHeading eyebrow="Notes" title="Two years on, still argued over" align="center" />
          </Reveal>
          <div className="mx-auto mt-12 grid max-w-[64rem] gap-10 md:grid-cols-3">
            {TESTIMONIALS.slice(0, 3).map((t, i) => (
              <Reveal key={t.name} delay={i * 90}>
                <figure className="card-lux flex h-full flex-col p-6">
                  <Rating value={5} />
                  <blockquote className="mt-4 flex-1 text-[0.875rem] leading-relaxed">"{t.quote}"</blockquote>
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


