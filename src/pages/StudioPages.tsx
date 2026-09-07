import { CRAFT_SEQUENCE, CRAFT_STEPS } from "@/lib/data"
import { Link } from "@/lib/router"
import { Reveal } from "@/components/Reveal"
import { buttonVariants } from "@/components/ui/button"
import { Eyebrow } from "@/components/SectionHeading"
import { ProductImage } from "@/components/shop/ProductImage"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

export function CraftPage() {
  return (
    <div className="relative isolate container-lux py-10 sm:py-12">
      <BotanicalSectionDecoration scene="craft" clip={false} />
      <Reveal className="mx-auto max-w-[42rem] text-center">
        <Eyebrow>The craft</Eyebrow>
        <h1 className="mt-3 font-display text-display-xl font-semibold">
          Shaped by hand,
          <br />
          to stay true.
        </h1>
        <p className="mx-auto mt-6 max-w-[34rem] text-[1rem] leading-relaxed text-muted-foreground">
          Every piece begins as an ordinary bundle of chenille stems — pipe cleaners — chosen by hand for colour
          and texture. From there it is only hands: each petal bent and wrapped into shape, each stem wound and
          finished, each bloom gathered with the patience the craft asks for. No moulds, no machines, no two
          pieces alike.
        </p>
        <Link to="/shop" className={`mt-8 ${buttonVariants({ size: "lg" })}`}>
          Explore the pieces
        </Link>
      </Reveal>

      <div className="mx-auto mt-16 grid max-w-[64rem] gap-8 sm:grid-cols-2">
        {CRAFT_STEPS.map((step, i) => (
          <Reveal key={step.number} delay={i * 80}>
            <div className="card-lux h-full p-6">
              <p className="font-display text-[1.8rem] font-semibold text-clay">{step.number}</p>
              <h2 className="mt-3 font-display text-[1.3rem] font-semibold">{step.title}</h2>
              <p className="mt-2 text-[0.875rem] leading-relaxed text-muted-foreground">{step.text}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <Reveal className="mx-auto mt-20 max-w-[64rem]">
        <Eyebrow>Our craft</Eyebrow>
        <p className="accent-lux mt-3 text-[1.25rem] text-muted-foreground">
          From a bundle of stems to a bloom that stays — in five frames.
        </p>
        <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {CRAFT_SEQUENCE.map((frame) => (
            <figure key={frame.id}>
              <div className="overflow-hidden border border-border/70">
                <ProductImage image={frame.image} alt={frame.caption} className="aspect-[4/5]" />
              </div>
              <figcaption className="mt-2.5">
                <p className="accent-lux text-[0.9375rem] leading-snug text-foreground">{frame.caption}</p>
                <p className="mt-0.5 text-[0.75rem] leading-snug text-muted-foreground">{frame.note}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </Reveal>
    </div>
  )
}

export function NotFoundPage() {
  return (
    <div className="relative isolate container-lux flex min-h-[60svh] flex-col items-center justify-center py-12 text-center">
      <BotanicalSectionDecoration scene="quiet" />
      <Reveal>
        <Eyebrow>Four-oh-four</Eyebrow>
        <h1 className="mt-3 font-display text-display-xl font-semibold">The link wandered.</h1>
        <p className="mx-auto mt-4 max-w-[26rem] text-[0.9375rem] leading-relaxed text-muted-foreground">
          Nothing here — the queue is small and the links move quietly. Browse the pieces instead.
        </p>
        <Link to="/shop" className={`mt-8 ${buttonVariants({ size: "lg" })}`}>
          Explore the pieces
        </Link>
      </Reveal>
    </div>
  )
}
