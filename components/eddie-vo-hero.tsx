import Image from "next/image"
import Link from "next/link"

export function EddieVoHero() {
  return (
    <main className="relative min-h-svh w-full overflow-hidden bg-background text-foreground">
      {/* Portrait background */}
      <Image
        src="/eddie-vo.png"
        alt="Portrait of Eddie Vo in a dark tailored suit"
        fill
        priority
        sizes="100vw"
        className="object-cover object-top opacity-90"
      />

      {/* Cinematic vignette / gradient overlays for legibility */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/10 to-background/90"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 [background:radial-gradient(120%_90%_at_50%_40%,transparent_35%,rgba(0,0,0,0.75)_100%)]"
      />

      {/* Content */}
      <div className="relative z-10 flex min-h-svh flex-col">
        {/* Top label */}
        <header className="flex items-center justify-center pt-8 md:pt-10">
          <span className="text-[0.65rem] uppercase tracking-[0.5em] text-muted-foreground/80">
            Eddie&nbsp;Vo
          </span>
        </header>

        {/* Center row: left button — signature — right button */}
        <div className="flex flex-1 items-center justify-center px-6">
          <div className="flex w-full max-w-4xl items-center justify-between gap-6">
            <NavButton href="/work" label="Work" align="left" />

            <div className="flex flex-col items-center gap-3">
              <div className="relative h-24 w-56 md:h-32 md:w-72">
                <Image
                  src="/eddie-vo-signature.png"
                  alt="Eddie Vo signature"
                  fill
                  priority
                  sizes="288px"
                  className="object-contain"
                />
              </div>
            </div>

            <NavButton href="/contact" label="Contact" align="right" />
          </div>
        </div>

        {/* Bottom caption */}
        <footer className="flex items-center justify-center pb-8 md:pb-10">
          <span className="text-[0.6rem] uppercase tracking-[0.4em] text-muted-foreground/60">
            Est. MMXXV
          </span>
        </footer>
      </div>
    </main>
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
      className="group inline-flex items-center gap-2 border-b border-foreground/20 pb-1 text-xs uppercase tracking-[0.35em] text-foreground/80 transition-colors duration-500 hover:border-foreground hover:text-foreground"
    >
      {align === "right" && <span>{label}</span>}
      <span
        aria-hidden="true"
        className={`inline-block transition-transform duration-500 ${
          align === "left"
            ? "group-hover:-translate-x-1"
            : "group-hover:translate-x-1"
        }`}
      >
        {align === "left" ? "\u2190" : "\u2192"}
      </span>
      {align === "left" && <span>{label}</span>}
    </Link>
  )
}
