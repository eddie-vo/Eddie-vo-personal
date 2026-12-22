import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "Not Found",
  description: "The requested page could not be found.",
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className="relative min-h-svh w-full overflow-hidden bg-background text-foreground">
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

        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="mb-4 text-xs uppercase tracking-[0.5em] text-muted-foreground">
            404
          </p>
          <h1 className="font-serif text-3xl font-light tracking-wide text-foreground/90 md:text-4xl">
            Page not found
          </h1>
          <nav aria-label="Return navigation" className="mt-10">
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
              <span>Return Home</span>
            </Link>
          </nav>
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
