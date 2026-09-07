import * as React from "react"
import { ArrowUp, Check, Loader2, Mail, MapPin, Send } from "lucide-react"
import { Link } from "@/lib/router"
import { Reveal } from "@/components/Reveal"
import { BotanicalSectionDecoration } from "@/components/botanical/Botanical"
import { usePrefersReducedMotion } from "@/components/botanical/viewport"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { isValidEmail, subscribeNewsletter } from "@/lib/newsletter"

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

interface FooterLink {
  to: string
  label: string
}

const FOOTER_NAV: Array<{ title: string; links: FooterLink[] }> = [
  {
    title: "Shop",
    links: [
      { to: "/shop", label: "All pieces" },
      { to: "/collections", label: "Collections" },
      { to: "/cart", label: "Cart" },
    ],
  },
  {
    title: "Studio",
    links: [
      { to: "/craft", label: "The craft" },
      { to: "/about", label: "About us" },
      { to: "/shop?category=custom", label: "Custom creations" },
    ],
  },
  {
    title: "Notes",
    links: [
      { to: "/about", label: "Our promise" },
      { to: "/craft", label: "Caring for your pieces" },
      { to: "/shop", label: "Made to order" },
    ],
  },
]

const STUDIO_EMAIL = "studio@thegentletwist.in"
const INSTAGRAM_URL = "https://www.instagram.com/thegentletwist"

/* ------------------------------------------------------------------ */
/* Footer                                                              */
/* ------------------------------------------------------------------ */

export function Footer() {
  return (
    <footer aria-labelledby="site-footer-heading" className="relative isolate mt-2 border-t border-border/70">
      <BotanicalSectionDecoration scene="footer" />
      <h2 id="site-footer-heading" className="sr-only">
        Studio footer
      </h2>

      <NewsletterBand />

      <div className="container-lux grid grid-cols-2 gap-x-8 gap-y-10 py-10 sm:py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:gap-12">
        <FooterBrand />
        {FOOTER_NAV.map((column) => (
          <FooterNav key={column.title} title={column.title} links={column.links} />
        ))}
      </div>

      <LegalBar />
    </footer>
  )
}

/* ------------------------------------------------------------------ */
/* Brand column — identity, address, contact, socials                  */
/* ------------------------------------------------------------------ */

function FooterBrand() {
  return (
    <div className="col-span-2 md:col-span-1">
      <p className="font-display text-[1.5rem] font-semibold">The Gentle Twist</p>
      <p className="accent-lux mt-3 max-w-[26rem] text-[1.0625rem] leading-relaxed text-muted-foreground">
        Handmade floral art from a small studio in Mumbai — bouquets, potted blooms and wearable pieces,
        each one shaped from chenille stems entirely by hand.
      </p>

      <address className="mt-6 space-y-2 text-[0.8125rem] not-italic text-muted-foreground">
        <p className="flex items-start gap-2">
          <MapPin className="mt-0.5 size-3.5 shrink-0 text-clay" aria-hidden="true" />
          <span>
            Studio No. 4, Gandhi Road
            <br />
            Erode, Mumbai 638001 · India
          </span>
        </p>
        <p>
          <a
            href={`mailto:${STUDIO_EMAIL}`}
            className="inline-flex items-center gap-2 transition-colors hover:text-foreground"
          >
            <Mail className="size-3.5 shrink-0 text-clay" aria-hidden="true" />
            {STUDIO_EMAIL}
          </a>
        </p>
      </address>

      <div className="mt-6 flex items-center gap-2">
        <SocialLink href={INSTAGRAM_URL} label="The Gentle Twist on Instagram">
          <InstagramIcon />
        </SocialLink>
        <SocialLink href={`mailto:${STUDIO_EMAIL}`} label="Email the studio">
          <Mail className="size-4" aria-hidden="true" />
        </SocialLink>
      </div>
    </div>
  )
}

function SocialLink({ href, label, children }: { href: string; label: string; children: React.ReactNode }) {
  const external = href.startsWith("http")
  return (
    <a
      href={href}
      aria-label={label}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="inline-flex size-9 items-center justify-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:border-clay hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      {children}
    </a>
  )
}

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
      aria-hidden="true"
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Navigation columns                                                  */
/* ------------------------------------------------------------------ */

function FooterNav({ title, links }: { title: string; links: FooterLink[] }) {
  return (
    <nav aria-label={title}>
      <h3 className="eyebrow text-muted-foreground">{title}</h3>
      <ul className="mt-3 space-y-1.5">
        {links.map((link) => (
          <li key={`${link.to}-${link.label}`}>
            <Link
              to={link.to}
              className="text-[0.875rem] text-muted-foreground transition-colors hover:text-foreground"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/* ------------------------------------------------------------------ */
/* Newsletter — full state machine: idle → submitting → success|error  */
/* ------------------------------------------------------------------ */

type NewsletterStatus = "idle" | "submitting" | "success" | "error"

function NewsletterBand() {
  const [email, setEmail] = React.useState("")
  const [trap, setTrap] = React.useState("")
  const [status, setStatus] = React.useState<NewsletterStatus>("idle")
  const [message, setMessage] = React.useState("")
  const abortRef = React.useRef<AbortController | null>(null)
  const inputRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    return () => abortRef.current?.abort()
  }, [])

  const submitting = status === "submitting"

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const address = email.trim()

    /* Honeypot: bots that fill the hidden field get a silent success so
       they learn nothing about the real pipeline. */
    if (trap !== "") {
      setStatus("success")
      setMessage("")
      return
    }

    if (!isValidEmail(address)) {
      setStatus("error")
      setMessage("That address doesn't look complete — e.g. you@example.com.")
      inputRef.current?.focus()
      return
    }

    const controller = new AbortController()
    abortRef.current = controller
    setStatus("submitting")
    setMessage("")

    const result = await subscribeNewsletter(address, { signal: controller.signal })
    if (controller.signal.aborted) return

    if (result.ok) {
      setStatus("success")
      setMessage("")
      setEmail("")
    } else {
      setStatus("error")
      setMessage(result.message)
      inputRef.current?.focus()
    }
  }

  function reset() {
    setStatus("idle")
    setMessage("")
    setEmail("")
  }

  return (
    <div className="border-b border-border/70">
      <div className="container-lux grid items-center gap-8 py-10 sm:py-12 md:grid-cols-[1.2fr_1fr] md:gap-10">
        <Reveal>
          <p className="eyebrow text-muted-foreground">Studio notes</p>
          <h2 className="mt-3 font-display text-display-md font-semibold">
            Letters from the studio
          </h2>
          <p className="accent-lux mt-3 max-w-[30rem] text-[1.0625rem] leading-relaxed text-muted-foreground">
            One quiet note a month — new collections, studio photographs and pieces fresh from the bench. No noise,
            ever.
          </p>
        </Reveal>

        <Reveal delay={100} className="md:justify-self-end md:w-full md:max-w-[24rem]">
          {status === "success" ? (
            <div
              className="flex items-start gap-3 text-[0.9375rem] leading-relaxed text-muted-foreground"
              role="status"
            >
              <span className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-clay/15 text-clay">
                <Check className="size-4" aria-hidden="true" />
              </span>
              <span>
                You are on the list — the next note goes out on the first of the month.{" "}
                <button
                  type="button"
                  onClick={reset}
                  className="font-medium text-foreground underline-offset-4 hover:underline"
                >
                  Add another email
                </button>
              </span>
            </div>
          ) : (
            <div className="relative">
              <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
                <div aria-hidden="true" className="absolute -z-10 h-0 w-0 overflow-hidden opacity-0">
                  <label>
                    Leave this field empty
                    <input
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={trap}
                      onChange={(e) => setTrap(e.target.value)}
                    />
                  </label>
                </div>
                <Input
                  ref={inputRef}
                  type="email"
                  name="email"
                  required
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (status === "error") {
                      setStatus("idle")
                      setMessage("")
                    }
                  }}
                  aria-label="Email address"
                  aria-invalid={status === "error"}
                  aria-describedby={status === "error" ? "newsletter-status" : undefined}
                  autoComplete="email"
                  enterKeyHint="send"
                  className="flex-1"
                />
                <Button type="submit" variant="outline" className="shrink-0" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="animate-spin" aria-hidden="true" />
                      Joining…
                    </>
                  ) : (
                    <>
                      <Send aria-hidden="true" />
                      Join the notes
                    </>
                  )}
                </Button>
              </form>
              <p
                id="newsletter-status"
                role="status"
                aria-live="polite"
                className={`mt-2.5 min-h-5 text-[0.8125rem] leading-snug ${
                  status === "error" ? "text-destructive" : "text-muted-foreground"
                }`}
              >
                {message}
              </p>
            </div>
          )}
        </Reveal>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Legal bar — copyright, motto, back to top, safe-area aware          */
/* ------------------------------------------------------------------ */

function LegalBar() {
  const reducedMotion = usePrefersReducedMotion()

  function backToTop() {
    window.scrollTo({ top: 0, behavior: reducedMotion ? "auto" : "smooth" })
  }

  return (
    <div className="border-t border-border/70">
      <div className="container-lux flex flex-col items-center justify-between gap-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-center text-[0.75rem] text-muted-foreground md:flex-row md:gap-4 md:text-left">
        <p>© {new Date().getFullYear()} The Gentle Twist. Handmade floral art, shaped slowly.</p>
        <div className="flex items-center gap-4">
          <p className="accent-lux text-[1rem] tracking-[0.04em]">Shaped by hand · One stem at a time</p>
          <button
            type="button"
            onClick={backToTop}
            aria-label="Back to top"
            className="inline-flex size-8 items-center justify-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:border-clay hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowUp className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  )
}
