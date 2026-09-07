import { cn } from "@/lib/utils"

/**
 * Product photography — fills its box edge-to-edge with a slow, restrained
 * hover zoom (apply `group` on an ancestor). Decorative overlays stay the
 * parent's responsibility so this remains usable everywhere.
 */
export function ProductImage({
  image,
  alt,
  className,
  imgClassName,
  eager = false,
}: {
  image: string
  alt: string
  className?: string
  imgClassName?: string
  eager?: boolean
}) {
  return (
    <div className={cn("relative overflow-hidden bg-card", className)}>
      <img
        src={image}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        className={cn(
          "h-full w-full object-cover transition-transform duration-700 ease-out",
          imgClassName
        )}
      />
    </div>
  )
}
