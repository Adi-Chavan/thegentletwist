import { CRAFT_SEQUENCE, CRAFT_STEPS } from "@/lib/data"
import { Reveal } from "@/components/Reveal"
import { buttonVariants } from "@/components/ui/button"
import { Link } from "@/lib/router"
import { Eyebrow } from "@/components/SectionHeading"
import { ProductImage } from "@/components/shop/ProductImage"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"

/**
 * The Craft / Made by Hand — the editorial craft story. Left: the studio's
 * voice. Right: the four hand-movements. Below: the Our Craft sequence,
 * photographing the transformation from plain chenille stems to finished
 * floral art. One section, reused wherever the craft is told.
 */
export function CraftStory() {
  return (
    <section className="relative isolate border-y border-border/70 bg-oat/40">
      <BotanicalSectionDecoration scene="craft-strip" />
      <div className="container-lux py-10 sm:py-12">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.2fr]">
          <Reveal>
            <Eyebrow>The craft</Eyebrow>
            <h2 className="mt-3 font-display text-display-lg font-semibold">
              Made by hand,
              <br />
              stem by stem.
            </h2>
            <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
              Every piece begins as an ordinary bundle of chenille stems — and becomes a flower only through
              patience. Each petal is bent, wrapped and coaxed into shape by hand; each bloom takes its own hour.
              No moulds, no machines, no two pieces alike — that is not a limitation of the craft, it is the craft.
            </p>
            <Link to="/craft" className={`mt-8 ${buttonVariants({ size: "lg", variant: "secondary" })}`}>
              Read the craft
            </Link>
          </Reveal>
          <div className="grid gap-8 sm:grid-cols-2">
            {CRAFT_STEPS.map((step, i) => (
              <Reveal key={step.number} delay={i * 90}>
                <p className="font-display text-[1.8rem] font-semibold text-clay">{step.number}</p>
                <h3 className="mt-3 font-display text-[1.3rem] font-semibold">{step.title}</h3>
                <p className="mt-2 text-[0.875rem] leading-relaxed text-muted-foreground">{step.text}</p>
              </Reveal>
            ))}
          </div>
        </div>

        {/* Our Craft — the transformation sequence */}
        <Reveal className="mt-16">
          <Eyebrow>Our craft</Eyebrow>
          <p className="accent-lux mt-3 text-[1.25rem] text-muted-foreground">
            From a bundle of stems to a bloom that stays — in five frames.
          </p>
        </Reveal>
        <div className="mt-8 grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">
          {CRAFT_SEQUENCE.map((frame, i) => (
            <Reveal key={frame.id} delay={i * 60}>
              <figure>
                <div className="overflow-hidden border border-border/70">
                  <ProductImage image={frame.image} alt={frame.caption} className="aspect-[4/5]" />
                </div>
                <figcaption className="mt-2.5">
                  <p className="accent-lux text-[0.9375rem] leading-snug text-foreground">{frame.caption}</p>
                  <p className="mt-0.5 text-[0.75rem] leading-snug text-muted-foreground">{frame.note}</p>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}
