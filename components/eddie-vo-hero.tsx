import Image from "next/image"
import Link from "next/link"

export function EddieVoHero() {
  return (
    <main className="relative min-h-svh w-full overflow-hidden bg-background text-foreground">
      {/* Portrait background */}
      <Image
        src="/eddie-vo.jpg"
        alt="Portrait of Eddie Vo in a dark tailored suit"
        fill
        priority
        sizes="100vw"
        className="object-cover object-top opacity-90 md:object-contain md:object-center"
      />

      {/* Cinematic vignette / gradient overlays for legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/10 to-transparent"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 [background:radial-gradient(120%_90%_at_50%_40%,transparent_35%,rgba(0,0,0,0.55)_100%)]"
      />
      {/* Bottom fade — lighter on landscape so the torso stays visible */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black via-black/70 to-transparent md:h-1/4 md:via-black/40"
      />

      {/* Content */}
      <div className="relative z-10 flex min-h-svh flex-col">
        {/* Top signature */}
        <header className="flex items-center justify-center pt-3 md:pt-4">
          <h1 className="sr-only">Eddie Vo</h1>
          <div className="relative h-9 w-44 md:h-12 md:w-56">
            <Image
              src="/eddie-vo-signature.png"
              alt="Eddie Vo signature"
              fill
              priority
              sizes="224px"
              className="object-contain drop-shadow-[0_2px_24px_rgba(0,0,0,0.45)]"
            />
          </div>
        </header>

        {/* Center row: nav buttons */}
        <div className="flex flex-1 items-center justify-center px-6">
          <nav
            aria-label="Primary"
            className="flex w-full max-w-4xl flex-col items-center justify-between gap-10 sm:flex-row sm:gap-6"
          >
            <CompanyLink />
            <NavButton href="/about" label="Eddie Vo, Person" align="right" />
          </nav>
        </div>

        {/* Bottom caption */}
        <footer className="flex items-center justify-center pb-8 md:pb-10">
          <span className="text-[0.6875rem] uppercase tracking-[0.4em] text-muted-foreground/85">
            Est. MCMLXXXVIII
          </span>
        </footer>
      </div>
    </main>
  )
}

function CompanyLink() {
  return (
    <a
      href="https://eddievo.co"
      target="_blank"
      rel="noopener noreferrer"
      className="group relative inline-flex min-h-11 items-center gap-2 border-b border-foreground/25 py-2 text-xs uppercase tracking-[0.35em] text-foreground/85 transition-colors duration-500 hover:border-foreground hover:text-foreground focus-visible:border-foreground focus-visible:text-foreground focus-visible:outline-none"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-11 left-0 h-9 w-9 origin-bottom scale-75 opacity-0 transition-all duration-500 ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 md:-top-12 md:h-10 md:w-10"
      >
        <Image
          src="/ev-logo-white.png"
          alt=""
          fill
          sizes="40px"
          className="object-contain drop-shadow-[0_0_12px_rgba(255,255,255,0.25)]"
        />
      </span>
      <span
        aria-hidden="true"
        className="inline-block transition-transform duration-500 group-hover:-translate-x-1 group-focus-visible:-translate-x-1"
      >
        {"\u2190"}
      </span>
      <span>Eddie Vo, Company</span>
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

function NavButton({
  href,
  label,
  align,
}: {
  href: string
  label: string
  align: "left" | "right"
}) {
  return (
    <Link
      href={href}
      className="group inline-flex min-h-11 items-center gap-2 border-b border-foreground/25 py-2 text-xs uppercase tracking-[0.35em] text-foreground/85 transition-colors duration-500 hover:border-foreground hover:text-foreground focus-visible:border-foreground focus-visible:text-foreground focus-visible:outline-none"
    >
      {align === "right" && <span>{label}</span>}
      <span
        aria-hidden="true"
        className={`inline-block transition-transform duration-500 ${
          align === "left"
            ? "group-hover:-translate-x-1 group-focus-visible:-translate-x-1"
            : "group-hover:translate-x-1 group-focus-visible:translate-x-1"
        }`}
      >
        {align === "left" ? "\u2190" : "\u2192"}
      </span>
      {align === "left" && <span>{label}</span>}
    </Link>
  )
}
