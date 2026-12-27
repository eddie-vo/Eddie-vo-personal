import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { ArticleMarkdown } from "@/components/article-markdown"
import { SiteFooter, SiteHeader } from "@/components/site-chrome"
import { splitSources } from "@/lib/article"
import { formatJournalDate } from "@/lib/journal"
import { getAllPosts, getPost, getRelatedPosts } from "@/lib/posts"

type Props = {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) return {}

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: `/blog/${post.slug}/`,
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.publishedAt,
      authors: ["Eddie Vo"],
      images: [
        {
          url: post.coverImage.src,
          width: 1280,
          height: 720,
          alt: post.coverImage.alt,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
      images: [post.coverImage.src],
    },
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const post = getPost(slug)
  if (!post) notFound()

  const { text, sources } = splitSources(post.markdown ?? "")
  const related = getRelatedPosts(slug)

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    image: `https://eddievo.com${post.coverImage.src}`,
    datePublished: post.publishedAt,
    author: {
      "@type": "Person",
      name: "Eddie Vo",
      url: "https://eddievo.com",
    },
    mainEntityOfPage: `https://eddievo.com/blog/${post.slug}/`,
  }

  return (
    <div className="min-h-svh w-full bg-[#080809] text-foreground">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <SiteHeader current="/blog" />

      <main>
        {/* Obsidian Article Masthead + Featured Cover Image */}
        <section className="bg-[#080809] text-foreground">
          <div className="mx-auto max-w-4xl px-6 pb-16 pt-20 md:px-10 md:pb-20 md:pt-28">
            <div className="mx-auto max-w-3xl">
              <p className="mb-6 flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.16em] text-champagne/90">
                <span>{post.numeral}</span>
                <span aria-hidden="true" className="h-px w-6 bg-champagne/45" />
                <span>{post.category}</span>
                <span className="text-muted-foreground">
                  &middot; {formatJournalDate(post.publishedAt)} &middot;{" "}
                  {post.readingTime}
                </span>
              </p>
              <h1 className="font-serif text-4xl font-light leading-[1.18] tracking-wide text-foreground sm:text-5xl">
                {post.title}
              </h1>
              <p className="mt-6 font-serif text-xl font-normal leading-relaxed text-foreground/80">
                {post.excerpt}
              </p>
            </div>

            <figure className="mt-12 overflow-hidden rounded-[2px] border border-white/10 bg-black shadow-[0_24px_64px_rgba(0,0,0,0.6)]">
              <div className="relative aspect-[16/9] w-full">
                <Image
                  src={post.coverImage.src}
                  alt={post.coverImage.alt}
                  fill
                  priority
                  sizes="(min-width: 1024px) 896px, 100vw"
                  className="object-cover object-center"
                />
              </div>
            </figure>
          </div>
        </section>

        {/* Warm Editorial White Reading Surface */}
        <article className="bg-[#f6f4ef] text-[#0d0d0f]">
          <div className="mx-auto max-w-3xl px-6 py-20 md:px-10 md:py-28">
            <div className="space-y-8 font-serif text-xl font-normal leading-[1.75] tracking-[0.01em] text-[#0d0d0f]/90 md:text-[1.4rem]">
              {text ? (
                <ArticleMarkdown>{text}</ArticleMarkdown>
              ) : (
                post.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)
              )}
            </div>

            {sources.length > 0 && (
              <section aria-labelledby="sources-heading" className="mt-16 border-t border-black/15 pt-8">
                <h2 id="sources-heading" className="font-serif text-2xl">
                  Sources
                </h2>
                <ol className="mt-5 list-decimal space-y-1 pl-5 text-base text-[#0d0d0f]/80">
                  {sources.map((source) => (
                    <li key={source.href} className="py-1.5">
                      <a
                        href={source.href}
                        className="underline decoration-[#73542b]/50 underline-offset-4 hover:text-[#73542b]"
                      >
                        {source.label}
                      </a>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>

          <section aria-labelledby="related-heading" className="border-t border-black/10">
            <div className="mx-auto max-w-5xl px-6 py-16 md:px-10 md:py-20">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <h2 id="related-heading" className="font-serif text-3xl font-light">
                  Keep reading
                </h2>
                <Link
                  href="/blog"
                  className="inline-flex min-h-11 items-center text-sm underline decoration-[#73542b]/50 underline-offset-4 hover:text-[#73542b]"
                >
                  All journal entries
                </Link>
              </div>
              <div className="mt-8 grid gap-10 sm:grid-cols-2">
                {related.map((entry) => (
                  <Link key={entry.slug} href={`/blog/${entry.slug}`} className="group block">
                    <div className="relative aspect-[16/9] overflow-hidden rounded-[2px] bg-[#0b0b0d]">
                      <Image
                        src={entry.coverImage.src}
                        alt={entry.coverImage.alt}
                        fill
                        sizes="(min-width: 640px) 460px, 100vw"
                        className="object-cover"
                      />
                    </div>
                    <p className="mt-4 text-sm text-[#0d0d0f]/75">
                      {entry.category} &middot; {entry.readingTime}
                    </p>
                    <h3 className="mt-1 font-serif text-2xl leading-snug transition-colors duration-300 group-hover:text-[#73542b]">
                      {entry.title}
                    </h3>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        </article>
      </main>

      <SiteFooter />
    </div>
  )
}
