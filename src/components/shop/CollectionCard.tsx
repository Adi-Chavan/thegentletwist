import type { Collection } from "@/lib/types"
import { Reveal } from "@/components/Reveal"
import { ArrowRight } from "lucide-react"
import { Link } from "@/lib/router"
import { ProductImage } from "@/components/shop/ProductImage"

/**
 * Collection card — the compact visual for the home page's curated
 * collections grid. Image above, editorial caption below; the whole card
 * links into the filtered shop.
 */
export function CollectionCard({
  collection,
  pieces,
  index = 0,
}: {
  collection: Collection
  pieces: number
  index?: number
}) {
  return (
    <Reveal delay={index * 70} className="group">
      <Link to={`/shop?collection=${collection.id}`} className="block">
        <div className="relative overflow-hidden border border-border/70">
          <ProductImage
            image={collection.image}
            alt={collection.name}
            className="aspect-[4/3]"
            imgClassName="group-hover:scale-[1.05]"
          />
          <span className="eyebrow absolute left-4 top-4 z-10 border border-border/70 bg-background/85 px-2.5 py-1 text-foreground/80 backdrop-blur-sm">
            {collection.eyebrow}
          </span>
        </div>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-[1.35rem] font-semibold leading-tight">{collection.name}</h3>
            <p className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-muted-foreground">
              {collection.blurb}
            </p>
            <p className="mt-2 text-[0.75rem] text-muted-foreground">
              {pieces} {pieces === 1 ? "piece" : "pieces"}
            </p>
          </div>
          <ArrowRight
            className="mt-1.5 size-4 shrink-0 text-clay opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:opacity-100"
            aria-hidden="true"
          />
        </div>
      </Link>
    </Reveal>
  )
}
