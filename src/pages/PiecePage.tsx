import * as React from "react"
import { useRoute, navigate, Link } from "@/lib/router"
import { useStore } from "@/lib/store"
import { formatINR } from "@/lib/format"
import {
  BADGE_LABELS,
  CATEGORY_LABELS,
  EXPRESS_SHIPPING,
  FREE_SHIPPING_THRESHOLD,
  productMedia,
  variantPrice,
  variantStock,
} from "@/lib/types"
import type { ProductVariant } from "@/lib/types"
import { Check } from "lucide-react"
import { Rating } from "@/components/Rating"
import { Reveal } from "@/components/Reveal"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from "@/components/ui/accordion"
import { PieceBadge, ProductCard } from "@/components/shop/ProductCard"
import { ProductImage } from "@/components/shop/ProductImage"
import { Eyebrow } from "@/components/SectionHeading"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

export function PiecePage() {
  const { path } = useRoute()
  const { products, getProduct, addToCart, toggleWishlist, wishlist, setCartOpen } = useStore()
  const slug = path.replace(/^\/piece\//, "").replace(/\/+$/, "")
  const product = getProduct(slug)

  /* Added-to-cart micro-interaction: the CTA confirms immediately ("Added
     ✓"), then the cart drawer slides in after a beat so both moments read
     distinctly. The timer is cleaned up on unmount and re-clicks. */
  const [justAdded, setJustAdded] = React.useState(false)
  const addedTimer = React.useRef<number | null>(null)
  React.useEffect(
    () => () => {
      if (addedTimer.current !== null) window.clearTimeout(addedTimer.current)
    },
    []
  )

  /* The page is keyed by slug in App, so per-piece state initialises fresh
     on every navigation — no reset effects needed.

     Gallery and variant selector are two views over one derived media map
     (productMedia): the active gallery slot drives which variant is
     selected, and selecting a variant drives the gallery — both stay in
     sync through the tagged slots, never through effects. */
  const media = React.useMemo(() => (product ? productMedia(product) : []), [product])
  const [variantId, setVariantId] = React.useState(product?.variants[0]?.id ?? "")
  const [activeIndex, setActiveIndex] = React.useState(() => {
    const first = product?.variants[0]
    if (!first) return 0
    const slot = media.findIndex((m) => m.variantId === first.id)
    return slot >= 0 ? slot : 0
  })
  const [qty, setQty] = React.useState(1)

  if (!product) {
    return (
      <div className="container-lux flex min-h-[60svh] flex-col items-center justify-center py-12 text-center">
        <Reveal>
          <Eyebrow>The piece</Eyebrow>
          <h1 className="mt-3 font-display text-display-xl font-semibold">Not found, or retired.</h1>
          <p className="mx-auto mt-4 max-w-[26rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
            The piece may have left the collection, or the link may have wandered. The studio queue is small —
            pieces retire quietly rather than linger.
          </p>
          <Button className="mt-8" onClick={() => navigate("/shop")}>
            Explore the pieces
          </Button>
        </Reveal>
      </div>
    )
  }

  const variant: ProductVariant | undefined =
    product.variants.find((v) => v.id === variantId) ?? product.variants[0]
  const active = media[activeIndex] ?? media[0]
  const activeImage = active?.src ?? product.images[0]
  const stock = variantStock(product, variant?.id ?? "")
  const price = variantPrice(product, variant?.id ?? "")
  const wished = wishlist.includes(product.id)
  const outOfStock = stock <= 0
  const lowStock = stock > 0 && stock <= 3
  const related = products
    .filter((p) => p.active && p.id !== product.id)
    .sort(
      (a, b) =>
        Number(b.collection === product.collection) - Number(a.collection === product.collection)
    )
    .slice(0, 4)

  /* Swatch → gallery: focus the variant's slot and reset the line draft. */
  const selectVariant = (next: ProductVariant) => {
    setVariantId(next.id)
    const slot = media.findIndex((m) => m.variantId === next.id)
    setActiveIndex(slot >= 0 ? slot : 0)
    setQty(1)
  }

  /* Gallery → swatch: browsing to a tagged shot selects its variant;
     untagged detail shots leave the selection untouched. */
  const selectMedia = (index: number) => {
    setActiveIndex(index)
    const tagged = media[index]?.variantId
    if (tagged && tagged !== variantId) {
      setVariantId(tagged)
      setQty(1)
    }
  }

  const handleAdd = () => {
    if (!variant || outOfStock) return
    addToCart(product, variant.id, qty)
    setJustAdded(true)
    if (addedTimer.current !== null) window.clearTimeout(addedTimer.current)
    addedTimer.current = window.setTimeout(() => {
      addedTimer.current = null
      setJustAdded(false)
      setCartOpen(true)
    }, 700)
  }

  return (
    <div className="relative isolate container-lux py-10 sm:py-12">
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
            <div className="relative aspect-[4/5] border border-border/70">
              <PieceBadge product={product} />
              <ProductImage image={activeImage} alt={variant ? `${product.name} · ${variant.name}` : product.name} eager className="h-full" />
            </div>
            {media.length > 1 && (
              <div className={`grid gap-5 ${media.length > 2 ? "grid-cols-3" : "grid-cols-2"}`}>
                {media.map((m, i) => {
                  const thumbVariant = m.variantId
                    ? product.variants.find((v) => v.id === m.variantId)
                    : undefined
                  return (
                    <button
                      key={m.src}
                      onClick={() => selectMedia(i)}
                      aria-label={
                        thumbVariant
                          ? `View ${thumbVariant.name} of ${product.name}`
                          : `View image ${i + 1} of ${product.name}`
                      }
                      aria-pressed={i === activeIndex}
                      className={`relative overflow-hidden border transition-colors ${
                        i === activeIndex ? "border-clay" : "border-border/70 hover:border-border"
                      }`}
                    >
                      <ProductImage image={m.src} alt="" className="aspect-square" />
                      {thumbVariant && (
                        <span
                          aria-hidden="true"
                          className="absolute right-2 bottom-2 size-3.5 rounded-full border border-border/60 bg-background/70"
                          style={{ background: thumbVariant.hex }}
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        </Reveal>

        {/* Details */}
        <Reveal delay={120} className="lg:sticky lg:top-24 lg:self-start">
          <div>
            {product.badge && (
              <Badge variant="secondary" className="mb-4">
                {BADGE_LABELS[product.badge]}
              </Badge>
            )}
            <p className="eyebrow text-muted-foreground">{CATEGORY_LABELS[product.category]}</p>
            <h1 className="mt-2 font-display text-display-md font-semibold">{product.name}</h1>
            {product.tagline && <p className="mt-2 text-[1rem] text-muted-foreground">{product.tagline}</p>}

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
              <p className="text-[1.35rem] font-semibold tracking-[-0.01em]">{formatINR(price)}</p>
              {product.compareAt && (
                <p className="text-[1rem] text-muted-foreground line-through">{formatINR(product.compareAt)}</p>
              )}
              <span className="text-[0.8125rem] text-muted-foreground">incl. all taxes</span>
            </div>

            <Separator className="my-6" />

            {product.description && (
              <p className="text-[0.9375rem] leading-relaxed text-muted-foreground">{product.description}</p>
            )}

            {/* Variant selector — hidden entirely when the piece has no
                variants. Selecting one leads the gallery with its own photo. */}
            {product.variants.length > 0 && variant && (
              <div className="mt-8">
                <Eyebrow>Variant · {variant.name}</Eyebrow>
                <div className="mt-3 flex flex-wrap gap-2.5">
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      onClick={() => selectVariant(v)}
                      aria-label={v.name}
                      aria-pressed={variant.id === v.id}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[0.8125rem] transition-colors ${
                        variant.id === v.id
                          ? "border-clay bg-clay text-clay-foreground"
                          : "border-border bg-card text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      <span className="size-3.5 rounded-full border border-border/60" style={{ background: v.hex }} aria-hidden="true" />
                      {v.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Qty + CTA — stock and price follow the selected variant */}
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
                  onClick={() => setQty((q) => Math.min(stock, q + 1))}
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
              <Button
                size="lg"
                aria-live="polite"
                disabled={outOfStock || !variant}
                onClick={handleAdd}
                className={
                  justAdded ? "bg-clay text-clay-foreground hover:bg-clay-deep" : undefined
                }
              >
                {justAdded ? (
                  <>
                    <Check aria-hidden="true" />
                    Added to cart
                  </>
                ) : (
                  <>
                    {outOfStock ? "Restocking" : "Add to cart"}
                    {!outOfStock && <span aria-hidden="true"> · {formatINR(price * qty)}</span>}
                  </>
                )}
              </Button>
              <Button size="lg" variant="outline" aria-pressed={wished} onClick={() => toggleWishlist(product.id)}>
                {wished ? "Noted" : "Note"}
              </Button>
            </div>

            <p className="mt-4 text-[0.8125rem] text-muted-foreground">
              {outOfStock
                ? "The queue is full — restocking soon."
                : lowStock
                  ? `Only ${stock} in the queue — pieces are shaped in small numbers.`
                  : "In the queue — shaping begins within two working days."}
            </p>

            <ul className="mt-6 space-y-1.5 text-[0.8125rem] text-muted-foreground">
              <li>· Dispatch 5–7 days · Express available at {formatINR(EXPRESS_SHIPPING)}</li>
              <li>· Free standard shipping above {formatINR(FREE_SHIPPING_THRESHOLD)}</li>
              <li>· Wrapped in tissue with a hand-written note</li>
            </ul>

            <Separator className="my-6" />

            <Accordion className="w-full">
              {product.details.length > 0 && (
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
              )}
              {product.materials && (
                <AccordionItem value="materials">
                  <AccordionTrigger className="text-[0.9375rem] font-medium">Materials & making</AccordionTrigger>
                  <AccordionContent className="text-[0.875rem] leading-relaxed text-muted-foreground">
                    {product.materials}
                  </AccordionContent>
                </AccordionItem>
              )}
              {product.care.length > 0 && (
                <AccordionItem value="care">
                  <AccordionTrigger className="text-[0.9375rem] font-medium">Caring for your piece</AccordionTrigger>
                  <AccordionContent className="text-[0.875rem] leading-relaxed text-muted-foreground">
                    <ul className="space-y-2">
                      {product.care.map((c) => (
                        <li key={c}>· {c}</li>
                      ))}
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              )}
            </Accordion>
          </div>
        </Reveal>
      </div>

      {/* Quiet pairs */}
      <section className="mt-24 border-t border-border/70 pt-20">
        <Reveal>
          <Eyebrow>Quiet pairs</Eyebrow>
          <h2 className="mt-3 font-display text-display-md font-semibold">Pieces that sit well together</h2>
        </Reveal>
        <div className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </div>
  )
}
