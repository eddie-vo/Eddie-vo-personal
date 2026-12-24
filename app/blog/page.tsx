import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import { JOURNAL_POSTS, formatJournalDate } from "@/lib/journal"

export const metadata: Metadata = {
  title: "Journal",
  description:
    "Notes on building, operating, craft, and quiet ambition by Eddie Vo.",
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
              <span>Essays &amp; Notes</span>
            </p>
            <h1 className="max-w-3xl font-serif text-4xl font-light leading-[1.15] tracking-wide text-foreground sm:text-5xl md:text-6xl">
              Notes on building,
              <span className="mt-1 block text-foreground/55">
                operating, and craft.
              </span>
            </h1>
          </div>
        </section>

        {/* Warm Editorial White Index */}
        <section className="bg-[#f6f4ef] text-[#0d0d0f]">
          <div className="mx-auto max-w-5xl px-6 py-20 md:px-12 md:py-28">
            <div className="divide-y divide-black/10 border-y border-black/10">
              {JOURNAL_POSTS.map((post) => (
                <article key={post.slug} className="group">
                  <Link
                    href={`/blog/${post.slug}`}
                    className="flex flex-col gap-6 py-10 transition-colors duration-300 md:flex-row md:items-center md:gap-10 md:py-12"
                  >
                    <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[2px] border border-black/15 bg-[#0b0b0d] md:w-64">
                      <Image
                        src={post.coverImage.src}
                        alt={post.coverImage.alt}
                        fill
                        sizes="(min-width: 768px) 256px, 100vw"
                        className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="mb-2.5 text-[0.62rem] uppercase tracking-[0.42em] text-[#0d0d0f]/55">
                        <span className="font-serif italic text-[#8b693c]">
                          {post.numeral}
                        </span>{" "}
                        &middot; {post.category} &middot;{" "}
                        {formatJournalDate(post.publishedAt)} &middot;{" "}
                        {post.readingTime}
                      </p>
                      <h2 className="mb-3 font-serif text-2xl font-light tracking-wide text-[#0d0d0f] transition-colors duration-300 group-hover:text-[#8b693c] sm:text-3xl">
                        {post.title}
                      </h2>
                      <p className="max-w-2xl font-serif text-base font-light leading-relaxed text-[#0d0d0f]/70">
                        {post.excerpt}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-2 text-[0.65rem] uppercase tracking-[0.36em] text-[#0d0d0f]/80 transition-all duration-300 group-hover:translate-x-1 group-hover:text-[#8b693c]">
                        <span>Read Essay</span>
                        <span aria-hidden="true">{"\u2192"}</span>
                      </span>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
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
