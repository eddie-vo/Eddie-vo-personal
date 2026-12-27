import type { Metadata } from "next"
import { getAllPosts } from "@/lib/posts"
import { SiteFooter, SiteHeader } from "@/components/site-chrome"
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
      <SiteHeader current="/blog" />

      <main>
        {/* Obsidian Masthead */}
        <section className="relative bg-[#080809] text-foreground">
          <div className="mx-auto max-w-5xl px-6 py-20 md:px-12 md:py-28">
            <p className="mb-6 flex items-center gap-4 text-xs uppercase tracking-[0.16em] text-champagne/90">
              <span>Journal</span>
              <span aria-hidden="true" className="h-px w-8 bg-champagne/40" />
              <span>All Posts</span>
            </p>
            <h1 className="max-w-3xl font-serif text-4xl font-light leading-[1.15] tracking-wide text-foreground sm:text-5xl md:text-6xl">
              Field notes on software,
              <span className="mt-1 block text-foreground/65">
                design, and running a studio.
              </span>
            </h1>
          </div>
        </section>

        {/* Warm Editorial White Archive with Topic Filter */}
        <JournalArchive posts={getAllPosts().map(({ markdown: _markdown, ...post }) => post)} />
      </main>

      <SiteFooter />
    </div>
  )
}
