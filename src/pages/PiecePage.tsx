import * as React from "react"
import { useRoute, navigate, Link } from "@/lib/router"
import { useStore } from "@/lib/store"
import { formatINR } from "@/lib/format"
import { CATEGORY_LABELS, EXPRESS_SHIPPING, FREE_SHIPPING_THRESHOLD } from "@/lib/types"
import type { Product } from "@/lib/types"
import { ProductArt } from "@/components/art/ProductArt"
import { Rating } from "@/components/Rating"
import { Reveal } from "@/components/Reveal"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import { PieceBadge, ProductCard, Eyebrow } from "@/pages/HomePage"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

export function PiecePage() {
  const { path } = useRoute()
  const { products, addToCart, toggleWishlist, wishlist } = useStore()
  const slug = path.replace(/^\/piece\//, "").replace(/\/+$/, "")
  const product = products.find((p) => p.slug === slug && p.active)

  const [color, setColor] = React.useState(product?.colors[0]?.name ?? "")
  const [size, setSize] = React.useState<string | undefined>(product?.sizes?.[1] ?? product?.sizes?.[0])
  const [qty, setQty] = React.useState(1)

  React.useEffect(() => {
    setColor(product?.colors[0]?.name ?? "")
    setSize(product?.sizes?.[1] ?? product?.sizes?.[0])
    setQty(1)
  }, [product])

  if (!product) {
    return (
      <div className="container-lux flex min-h-[60svh] flex-col items-center justify-center py-24 text-center">
        <Reveal>
          <Eyebrow>The piece</Eyebrow>
          <h1 className="mt-3 font-display text-[2.2rem] font-semibold">Not found, or retired.</h1>
          <p className="mx-auto mt-4 max-w-[26rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
            The piece may have left the edit, or the link may have wandered. The studio queue is small — pieces retire
            quietly rather than linger.
          </p>
          <Button className="mt-8" onClick={() => navigate("/shop")}>
            Browse the pieces
          </Button>
        </Reveal>
      </div>
    )
  }

  const wished = wishlist.includes(product.id)
  const outOfStock = product.stock <= 0
  const lowStock = product.stock > 0 && product.stock <= 3
  const related = products
    .filter((p) => p.active && p.id !== product.id)
    .sort(
      (a, b) =>
        Number(b.collection === product.collection) - Number(a.collection === product.collection)
    )
    .slice(0, 4)

  return (
    <div className="relative isolate container-lux py-14">
      <BotanicalSectionDecoration scene="piece" clip={false} />
      <nav className="flex items-center gap-2 text-[0.8125rem] text-muted-foreground" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-foreground">
          Home
        </Link>
        <span aria-hidden="true">/</span>
        <Link to="/shop" className="hover:text-foreground">
          Shop
        </Link>
        <span aria-hidden="true">/</span>
        <span className="text-foreground">{product.name}</span>
      </nav>

      <div className="mt-8 grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-16">
        {/* Gallery */}
        <Reveal>
          <div className="grid gap-5">
            <div className="relative overflow-hidden border border-border/70 bg-card">
              <PieceBadge product={product} />
              <ProductArt art={product.art} className="h-auto w-full" />
            </div>
            <div className="grid grid-cols-3 gap-5">
              <div className="overflow-hidden border border-border/70 bg-card">
                <ProductArt art={product.art} variant="detail" className="h-auto w-full" />
              </div>
              <div className="overflow-hidden border border-border/70 bg-card">
                <ProductArt art={product.art} variant="scene" className="h-auto w-full" />
              </div>
              <div className="overflow-hidden border border-border/70 bg-card">
                <ProductArt art={product.art} variant="styled" className="h-auto w-full" />
              </div>
            </div>
          </div>
        </Reveal>

        {/* Details */}
        <Reveal delay={120} className="lg:sticky lg:top-24 lg:self-start">
          <div>
            {product.badge && (
              <Badge variant="secondary" className="mb-4">
                {product.badge === "bestseller" ? "Bestseller" : product.badge === "new" ? "New In" : "Limited"}
              </Badge>
            )}
            <h1 className="font-display text-[2rem] font-semibold leading-[1.14]">{product.name}</h1>
            <p className="mt-2 text-[1rem] text-muted-foreground">{product.tagline}</p>

            <div className="mt-4 flex items-center gap-2.5 text-[0.8125rem] text-muted-foreground">
              <Rating value={product.rating} />
              <span className="font-medium text-foreground">{product.rating.toFixed(1)}</span>
              <span aria-hidden="true">·</span>
              <span>{product.reviews} notes</span>
              {product.madeToOrder && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Made to order</span>
                </>
              )}
            </div>

            <div className="mt-6 flex items-baseline gap-3">
              <p className="font-display text-[1.6rem] font-semibold">{formatINR(product.price)}</p>
              {product.compareAt && (
                <p className="text-[1rem] text-muted-foreground line-through">{formatINR(product.compareAt)}</p>
              )}
              <span className="text-[0.8125rem] text-muted-foreground">incl. all taxes</span>
            </div>

            <Separator className="my-6" />

            <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">{product.description}</p>

            {/* Colours */}
            <div className="mt-8">
              <Eyebrow>Colour · {color}</Eyebrow>
              <div className="mt-3 flex flex-wrap gap-2.5">
                {product.colors.map((c) => (
                  <button
                    key={c.name}
                    onClick={() => setColor(c.name)}
                    aria-label={c.name}
                    aria-pressed={color === c.name}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[0.8125rem] transition-colors ${
                      color === c.name
                        ? "border-clay bg-clay text-clay-foreground"
                        : "border-border bg-card text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span className="size-3.5 rounded-full border border-border/60" style={{ background: c.hex }} aria-hidden="true" />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Sizes */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="mt-6">
                <Eyebrow>Size</Eyebrow>
                <div className="mt-3 flex flex-wrap gap-2">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSize(s)}
                      aria-pressed={size === s}
                      className={`min-w-11 rounded-full border px-3 py-1.5 text-[0.8125rem] transition-colors ${
                        size === s
                          ? "border-clay bg-clay text-clay-foreground"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Qty + CTA */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center border border-border">
                <button
                  className="px-3.5 py-2.5 text-[0.9375rem] text-muted-foreground transition-colors hover:text-foreground"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  −
                </button>
                <span className="min-w-9 text-center text-[0.9375rem]">{qty}</span>
                <button
                  className="px-3.5 py-2.5 text-[0.9375rem] text-muted-foreground transition-colors hover:text-foreground"
                  onClick={() => setQty((q) => Math.min(9, q + 1))}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
              <Button
                size="lg"
                disabled={outOfStock}
                onClick={() => addToCart(product, color, size, qty)}
              >
                {outOfStock ? "Restocking" : "Add to cart"}
                {!outOfStock && <span aria-hidden="true"> · {formatINR(product.price * qty)}</span>}
              </Button>
              <Button size="lg" variant="outline" aria-pressed={wished} onClick={() => toggleWishlist(product.id)}>
                {wished ? "Noted" : "Note"}
              </Button>
            </div>

            <p className="mt-4 text-[0.8125rem] text-muted-foreground">
              {outOfStock
                ? "The queue is full — restocking soon."
                : lowStock
                  ? `Only ${product.stock} in the queue — pieces are worked in small numbers.`
                  : "In the queue — one artisan begins within two working days."}
            </p>

            <ul className="mt-6 space-y-1.5 text-[0.8125rem] text-muted-foreground">
              <li>· Dispatch 5–7 days · Express available at {formatINR(EXPRESS_SHIPPING)}</li>
              <li>· Free standard shipping above {formatINR(FREE_SHIPPING_THRESHOLD)}</li>
              <li>· Wrapped in cloth with a hand-written note</li>
            </ul>

            <Separator className="my-6" />

            <Accordion className="w-full">
              <AccordionItem value="details">
                <AccordionTrigger className="text-[0.9375rem] font-medium">The piece</AccordionTrigger>
                <AccordionContent className="text-[0.875rem] leading-relaxed text-muted-foreground">
                  <ul className="space-y-2">
                    {product.details.map((d) => (
                      <li key={d}>· {d}</li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="materials">
                <AccordionTrigger className="text-[0.9375rem] font-medium">Materials</AccordionTrigger>
                <AccordionContent className="text-[0.875rem] leading-relaxed text-muted-foreground">
                  {product.materials}
                </AccordionContent>
              </AccordionItem>
              <AccordionItem value="care">
                <AccordionTrigger className="text-[0.9375rem] font-medium">Caring for crochet</AccordionTrigger>
                <AccordionContent className="text-[0.875rem] leading-relaxed text-muted-foreground">
                  <ul className="space-y-2">
                    {product.care.map((c) => (
                      <li key={c}>· {c}</li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </div>
        </Reveal>
      </div>

      {/* Quiet pairs */}
      <section className="mt-24 border-t border-border/70 pt-20">
        <Reveal>
          <Eyebrow>Quiet pairs</Eyebrow>
          <h2 className="mt-3 font-display text-[1.9rem] font-semibold">Pieces that sit well together</h2>
        </Reveal>
        <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} art={p.art} />
          ))}
        </div>
      </section>
    </div>
  )
}

/* helper: category label for the piece card */
export function pieceCategoryLabel(product: Product): string {
  return CATEGORY_LABELS[product.category]
}

