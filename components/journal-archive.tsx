"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { type JournalPost, formatJournalDate } from "@/lib/journal"

export function JournalArchive({ posts }: { posts: JournalPost[] }) {
  const categories = useMemo(() => {
    const unique = Array.from(new Set(posts.map((p) => p.category)))
    return ["All", ...unique]
  }, [posts])

  const [activeCategory, setActiveCategory] = useState<string>("All")

  const filteredPosts = useMemo(() => {
    if (activeCategory === "All") return posts
    return posts.filter((post) => post.category === activeCategory)
  }, [posts, activeCategory])

  const featuredPost =
    activeCategory === "All"
      ? filteredPosts.find((p) => p.featured) ?? filteredPosts[0]
      : undefined

  const listPosts = featuredPost
    ? filteredPosts.filter((p) => p.slug !== featuredPost.slug)
    : filteredPosts

  return (
    <section className="bg-[#f6f4ef] text-[#0d0d0f]">
      <div className="mx-auto max-w-5xl px-6 py-16 md:px-12 md:py-24">
        {/* Filter bar + entry count */}
        <div className="mb-14 flex flex-col justify-between gap-6 border-b border-black/10 pb-8 sm:flex-row sm:items-center">
          <div
            role="tablist"
            aria-label="Filter journal entries by topic"
            className="flex flex-wrap items-center gap-2 sm:gap-3"
          >
            {categories.map((category) => {
              const isActive = category === activeCategory
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`cursor-pointer border px-4 py-2 text-[0.65rem] uppercase tracking-[0.34em] transition-all duration-300 focus-visible:outline-none ${
                    isActive
                      ? "border-[#0d0d0f] bg-[#0d0d0f] text-[#f6f4ef]"
                      : "border-black/15 bg-white/60 text-[#0d0d0f]/70 hover:border-black/40 hover:text-[#0d0d0f]"
                  }`}
                >
                  {category}
                </button>
              )
            })}
          </div>

          <p className="text-[0.65rem] uppercase tracking-[0.36em] text-[#0d0d0f]/55 tabular-nums">
            {filteredPosts.length}{" "}
            {filteredPosts.length === 1 ? "Entry" : "Entries"}
          </p>
        </div>

        {/* Featured Lead Entry (shown on "All" view) */}
        {featuredPost && (
          <article className="group mb-16 overflow-hidden rounded-[2px] border border-black/12 bg-white shadow-[0_12px_40px_rgba(0,0,0,0.05)] transition-colors duration-500 hover:border-[#8b693c]/60">
            <Link
              href={`/blog/${featuredPost.slug}`}
              className="grid grid-cols-1 md:grid-cols-12"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0b0b0d] md:col-span-6 md:aspect-auto md:min-h-[340px]">
                <Image
                  src={featuredPost.coverImage.src}
                  alt={featuredPost.coverImage.alt}
                  fill
                  priority
                  sizes="(min-width: 768px) 50vw, 100vw"
                  className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                />
                <span className="absolute left-5 top-5 bg-[#080809]/80 px-3 py-1.5 text-[0.6rem] uppercase tracking-[0.4em] text-champagne backdrop-blur-sm">
                  Featured &middot; {featuredPost.category}
                </span>
              </div>

              <div className="flex flex-col justify-between p-8 md:col-span-6 md:p-10">
                <div>
                  <p className="mb-4 text-[0.62rem] uppercase tracking-[0.4em] text-[#0d0d0f]/55">
                    <span className="font-serif italic text-[#8b693c]">
                      {featuredPost.numeral}
                    </span>{" "}
                    &middot; {formatJournalDate(featuredPost.publishedAt)}{" "}
                    &middot; {featuredPost.readingTime}
                  </p>
                  <h2 className="mb-4 font-serif text-3xl font-light leading-[1.2] tracking-wide text-[#0d0d0f] transition-colors duration-300 group-hover:text-[#8b693c] md:text-4xl">
                    {featuredPost.title}
                  </h2>
                  <p className="font-serif text-lg font-light leading-relaxed text-[#0d0d0f]/70">
                    {featuredPost.excerpt}
                  </p>
                </div>

                <div className="mt-8 flex items-center justify-between border-t border-black/10 pt-5 text-[0.65rem] uppercase tracking-[0.36em]">
                  <span className="text-[#0d0d0f] transition-colors duration-300 group-hover:text-[#8b693c]">
                    Read Essay
                  </span>
                  <span
                    aria-hidden="true"
                    className="text-[#8b693c] transition-transform duration-300 group-hover:translate-x-1"
                  >
                    {"\u2192"}
                  </span>
                </div>
              </div>
            </Link>
          </article>
        )}

        {/* Editorial Archive List */}
        {listPosts.length > 0 && (
          <div className="divide-y divide-black/10 border-y border-black/10">
            {listPosts.map((post) => (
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
        )}
      </div>
    </section>
  )
}
