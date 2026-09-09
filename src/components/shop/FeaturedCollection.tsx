import type { Collection, Product } from "@/lib/types"
import { formatINR } from "@/lib/format"
import { Link } from "@/lib/router"
import { Reveal } from "@/components/Reveal"
import { ProductImage } from "@/components/shop/ProductImage"

/**
 * Curated collection — a wide editorial block pairing the collection's
 * photography with its pieces, for the Collections page and the home
 * page's curated-collections stage.
 */
export function FeaturedCollection({
  collection,
  pieces,
  index = 0,
}: {
  collection: Collection
  pieces: Product[]
  index?: number
}) {
  return (
    <Reveal>
      <section className="grid items-center gap-10 border-t border-border/70 pt-14 first:border-0 first:pt-0 lg:grid-cols-[1fr_1.5fr]">
        <div>
          <p className="eyebrow text-muted-foreground">{collection.eyebrow}</p>
          <h2 className="mt-3 font-display text-display-md font-semibold">{collection.name}</h2>
          <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">{collection.blurb}</p>
          <Link
            to={`/shop?collection=${collection.id}`}
            className="link-lux mt-6 text-muted-foreground hover:text-foreground"
          >
            Shop the collection
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-[1.1fr_1fr]">
          <Link to={`/shop?collection=${collection.id}`} className="group block overflow-hidden border border-border/70">
            <ProductImage
              image={collection.image}
              alt={collection.name}
              className="aspect-[4/5]"
              imgClassName="group-hover:scale-[1.05]"
              eager={index === 0}
            />
          </Link>
          <ul className="space-y-3">
            {pieces.slice(0, 5).map((piece) => (
              <li key={piece.id}>
                <Link
                  to={`/piece/${piece.slug}`}
                  className="flex items-baseline justify-between gap-3 border-b border-border/70 pb-2.5 text-[0.875rem]"
                >
                  <span className="font-medium">{piece.name}</span>
                  <span className="shrink-0 text-muted-foreground">
                    {formatINR(piece.price)}
                    {piece.compareAt && (
                      <span className="ml-1.5 text-[0.75rem] line-through">{formatINR(piece.compareAt)}</span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
            {pieces.length === 0 && (
              <li className="text-[0.8125rem] text-muted-foreground">Pieces join the collection soon.</li>
            )}
          </ul>
        </div>
      </section>
    </Reveal>
  )
}
