import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import { getAllPosts } from "@/lib/posts"
import { JournalArchive } from "@/components/journal-archive"

export const metadata: Metadata = {
  title: "Journal",
  description:
    "Field notes on software, design, local AI tools, and running a digital agency by Eddie Vo.",
  alternates: {
    canonical: "/blog/",
  },
}

export default function BlogIndexPage() {
  return (
    <div className="min-h-svh w-full bg-[#080809] text-foreground">
      {/* Sticky Obsidian Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#080809]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 md:h-20 md:px-12">
          <Link
            href="/"
            className="text-[0.65rem] uppercase tracking-[0.36em] text-muted-foreground transition-colors duration-300 hover:text-foreground"
          >
            {"\u2190"} Home
          </Link>

          <Link
            href="/"
            className="relative h-8 w-40 transition-opacity duration-500 hover:opacity-80 md:h-9 md:w-44"
          >
            <Image
              src="/eddie-vo-signature.png"
              alt="Eddie Vo"
              fill
              priority
              sizes="176px"
              className="object-contain"
            />
          </Link>

          <Link
            href="/about"
            className="text-[0.65rem] uppercase tracking-[0.36em] text-muted-foreground transition-colors duration-300 hover:text-foreground"
          >
            About
          </Link>
        </div>
      </header>

      <main>
        {/* Obsidian Masthead */}
        <section className="relative bg-[#080809] text-foreground">
          <div className="mx-auto max-w-5xl px-6 py-20 md:px-12 md:py-28">
            <p className="mb-6 flex items-center gap-4 text-[0.65rem] uppercase tracking-[0.48em] text-champagne/90">
              <span>Journal</span>
              <span aria-hidden="true" className="h-px w-8 bg-champagne/40" />
              <span>All Posts</span>
            </p>
            <h1 className="max-w-3xl font-serif text-4xl font-light leading-[1.15] tracking-wide text-foreground sm:text-5xl md:text-6xl">
              Field notes on software,
              <span className="mt-1 block text-foreground/55">
                design, and running a studio.
              </span>
            </h1>
          </div>
        </section>

        {/* Warm Editorial White Archive with Topic Filter */}
        <JournalArchive posts={getAllPosts().map(({ markdown: _markdown, ...post }) => post)} />
      </main>

      {/* Obsidian Colophon Footer */}
      <footer className="border-t border-white/[0.08] bg-[#060607] text-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 py-10 md:flex-row md:px-12">
          <Link
            href="/"
            className="text-[0.65rem] uppercase tracking-[0.36em] text-muted-foreground transition-colors hover:text-foreground"
          >
            {"\u2190"} Return Home
          </Link>
          <p className="flex items-center gap-3 text-[0.62rem] uppercase tracking-[0.4em] text-muted-foreground/65">
            <span>&copy; {new Date().getFullYear()}</span>
            <span>Eddie Vo &middot; Est. MCMLXXXVIII</span>
          </p>
        </div>
      </footer>
    </div>
  )
}
