import type { Product } from "@/lib/types"
import { formatINR } from "@/lib/format"
import { Link } from "@/lib/router"
import { Rating } from "@/components/Rating"
import { Reveal } from "@/components/Reveal"
import { Badge } from "@/components/ui/badge"
import { BADGE_LABELS } from "@/lib/types"
import { ProductImage } from "@/components/shop/ProductImage"

export function PieceBadge({ product }: { product: Product }) {
  if (!product.badge) return null
  return (
    <Badge variant="secondary" className="absolute left-3 top-3 z-10 font-medium">
      {BADGE_LABELS[product.badge]}
    </Badge>
  )
}

export function ProductCard({ product, eager = false }: { product: Product; eager?: boolean }) {
  return (
    <Reveal className="group">
      <Link to={`/piece/${product.slug}`} className="block">
        <div className="relative border border-border/70">
          <PieceBadge product={product} />
          <ProductImage
            image={product.images[0]}
            alt={product.name}
            eager={eager}
            className="aspect-[4/5]"
            imgClassName="group-hover:scale-[1.045]"
          />
        </div>
        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-[0.9375rem] font-semibold leading-snug">{product.name}</h3>
            {product.tagline && (
              <p className="mt-1 line-clamp-1 text-[0.8125rem] text-muted-foreground">{product.tagline}</p>
            )}
            <div className="mt-2 flex flex-nowrap items-center gap-2 whitespace-nowrap text-[0.75rem] text-muted-foreground">
              <Rating value={product.rating} size={11} />
              <span>{product.rating.toFixed(1)}</span>
              <span aria-hidden="true">·</span>
              <span>{product.reviews} reviews</span>
            </div>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-[0.9375rem] font-medium">{formatINR(product.price)}</p>
            {product.compareAt && (
              <p className="text-[0.8125rem] text-muted-foreground">
                <span className="line-through">{formatINR(product.compareAt)}</span>
                <span className="ml-1.5 font-medium text-clay">40% OFF</span>
              </p>
            )}
          </div>
        </div>
      </Link>
    </Reveal>
  )
}
