import Link from "next/link"
import type { Metadata } from "next"
import { SiteFooter, SiteHeader } from "@/components/site-chrome"

export const metadata: Metadata = {
  title: "Not Found",
  description: "The requested page could not be found.",
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className="relative min-h-svh w-full bg-background text-foreground">
      <div className="relative z-10 flex min-h-svh flex-col">
        <SiteHeader />

        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <p className="mb-4 text-xs uppercase tracking-[0.16em] text-muted-foreground">
            404
          </p>
          <h1 className="font-serif text-3xl font-light tracking-wide text-foreground/90 md:text-4xl">
            Page not found
          </h1>
          <nav aria-label="Return navigation" className="mt-10">
            <Link
              href="/"
              className="group inline-flex min-h-11 items-center gap-2 border-b border-foreground/25 py-2 text-xs uppercase tracking-[0.16em] text-foreground/85 transition-colors duration-500 hover:border-foreground hover:text-foreground focus-visible:border-foreground focus-visible:text-foreground"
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

        <SiteFooter />
      </div>
    </main>
  )
}
