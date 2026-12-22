import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "About",
  description:
    "Operator. Builder. Built between discipline and desire — the person behind the company, and the company behind the person.",
  alternates: {
    canonical: "/about/",
  },
}

export default function AboutPage() {
  return (
    <main className="relative min-h-svh w-full overflow-hidden bg-background text-foreground">
      {/* Atmospheric portrait */}
      <Image
        src="/eddie-vo.jpg"
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-[center_20%] opacity-35 md:object-contain md:object-right md:opacity-40"
      />

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/40 md:to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-background/80 via-transparent to-background"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 [background:radial-gradient(90%_70%_at_30%_45%,transparent_20%,rgba(0,0,0,0.75)_100%)]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black via-black/60 to-transparent"
      />

      <div className="relative z-10 flex min-h-svh flex-col">
        <header className="flex items-center justify-center pt-3 md:pt-4">
          <Link
            href="/"
            className="relative h-9 w-44 rounded-sm transition-opacity duration-500 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/60 focus-visible:ring-offset-4 focus-visible:ring-offset-background md:h-12 md:w-56"
          >
            <Image
              src="/eddie-vo-signature.png"
              alt="Eddie Vo — Home"
              fill
              priority
              sizes="224px"
              className="object-contain drop-shadow-[0_2px_24px_rgba(0,0,0,0.45)]"
            />
          </Link>
        </header>

        <div className="flex flex-1 flex-col justify-center px-8 py-16 md:px-16 lg:px-24">
          <div className="max-w-xl animate-in fade-in slide-in-from-bottom-4 duration-1000">
            <h1 className="mb-8 text-xs uppercase tracking-[0.5em] text-muted-foreground">
              About
            </h1>

            <div className="space-y-6 font-serif text-xl font-light leading-relaxed tracking-wide text-foreground/90 md:text-2xl md:leading-relaxed">
              <p>
                Built between discipline and desire — a life measured in
                craft, quiet ambition, and the work that remains when the
                noise falls away.
              </p>
              <p className="text-foreground/75">
                Operator. Builder. The person behind the company — and the
                company behind the person.
              </p>
            </div>

            <nav
              aria-label="About navigation"
              className="mt-14 flex flex-wrap items-center gap-x-10 gap-y-4"
            >
              <a
                href="https://eddievo.co"
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 items-center gap-2 border-b border-foreground/25 py-2 text-xs uppercase tracking-[0.35em] text-foreground/85 transition-colors duration-500 hover:border-foreground hover:text-foreground focus-visible:border-foreground focus-visible:text-foreground focus-visible:outline-none"
              >
                <span>Eddie Vo, Company</span>
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-500 group-hover:translate-x-1 group-focus-visible:translate-x-1"
                >
                  {"\u2192"}
                </span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
              <Link
                href="/"
                className="group inline-flex min-h-11 items-center gap-2 border-b border-foreground/25 py-2 text-xs uppercase tracking-[0.35em] text-foreground/85 transition-colors duration-500 hover:border-foreground hover:text-foreground focus-visible:border-foreground focus-visible:text-foreground focus-visible:outline-none"
              >
                <span
                  aria-hidden="true"
                  className="inline-block transition-transform duration-500 group-hover:-translate-x-1 group-focus-visible:-translate-x-1"
                >
                  {"\u2190"}
                </span>
                <span>Return</span>
              </Link>
            </nav>
          </div>
        </div>

        <footer className="flex items-center justify-center pb-8 md:pb-10">
          <span className="text-[0.6875rem] uppercase tracking-[0.4em] text-muted-foreground/85">
            Est. MCMLXXXVIII
          </span>
        </footer>
      </div>
    </main>
  )
}
