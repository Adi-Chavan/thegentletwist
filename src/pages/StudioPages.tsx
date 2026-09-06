import { CRAFT_STEPS, GALLERY_TILES } from "@/lib/data"
import { Link } from "@/lib/router"
import { ProductArt } from "@/components/art/ProductArt"
import { Reveal } from "@/components/Reveal"
import { buttonVariants } from "@/components/ui/button"
import { Eyebrow } from "@/pages/HomePage"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

export function CraftPage() {
  return (
    <div className="relative isolate container-lux py-14">
      <BotanicalSectionDecoration scene="craft" clip={false} />
      <Reveal className="mx-auto max-w-[42rem] text-center">
        <Eyebrow>The craft</Eyebrow>
        <h1 className="mt-3 font-display text-[2.2rem] font-semibold leading-[1.12] sm:text-[2.6rem]">
          Crochet, worked
          <br />
          to stay true.
        </h1>
        <p className="mx-auto mt-6 max-w-[34rem] text-[1rem] leading-relaxed text-muted-foreground">
          Cottons chosen by hand from Coimbatore and Erode, pre-washed twice before a single stitch. Every piece is
          crocheted by one artisan from first knot to final tail — never a production line, never a machine.
        </p>
        <Link to="/shop" className={`mt-8 ${buttonVariants({ size: "lg" })}`}>
          Browse the pieces
        </Link>
      </Reveal>

      <div className="mx-auto mt-16 grid max-w-[64rem] gap-8 sm:grid-cols-2">
        {CRAFT_STEPS.map((step, i) => (
          <Reveal key={step.number} delay={i * 80}>
            <div className="card-lux h-full p-6">
              <p className="font-display text-[1.6rem] font-semibold text-clay">{step.number}</p>
              <h2 className="mt-3 font-display text-[1.15rem] font-semibold">{step.title}</h2>
              <p className="mt-2 text-[0.875rem] leading-relaxed text-muted-foreground">{step.text}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal className="mx-auto mt-20 max-w-[64rem]">
        <Eyebrow>Studio notes</Eyebrow>
        <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-6">
          {GALLERY_TILES.map((tile) => (
            <figure key={tile.id}>
              <div className="overflow-hidden border border-border/70">
                <ProductArt art={tile.art} className="h-auto w-full" />
              </div>
              <figcaption className="mt-2.5 text-[0.75rem] leading-snug text-muted-foreground">{tile.caption}</figcaption>
            </figure>
          ))}
        </div>
      </Reveal>
    </div>
  )
}

export function NotFoundPage() {
  return (
      <div className="relative isolate container-lux flex min-h-[60svh] flex-col items-center justify-center py-24 text-center">
        <BotanicalSectionDecoration scene="quiet" />
        <Reveal>
          <Eyebrow>Four-oh-four</Eyebrow>
        <h1 className="mt-3 font-display text-[2.2rem] font-semibold">The link wandered.</h1>
        <p className="mx-auto mt-4 max-w-[26rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
          Nothing here — the queue is small and the links move quietly. Browse the pieces instead.
        </p>
        <Link to="/shop" className={`mt-8 ${buttonVariants({ size: "lg" })}`}>
          Browse the pieces
        </Link>
      </Reveal>
    </div>
  )
}



