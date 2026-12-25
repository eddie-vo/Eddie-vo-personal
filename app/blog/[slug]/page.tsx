import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import { ArticleMarkdown } from "@/components/article-markdown"
import { formatJournalDate } from "@/lib/journal"
import { getAllPosts, getPost } from "@/lib/posts"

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

      {/* Sticky Obsidian Header */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#080809]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6 md:h-20 md:px-12">
          <Link
            href="/blog"
            className="text-[0.65rem] uppercase tracking-[0.36em] text-muted-foreground transition-colors duration-300 hover:text-foreground"
          >
            {"\u2190"} Journal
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
        {/* Obsidian Article Masthead + Featured Cover Image */}
        <section className="bg-[#080809] text-foreground">
          <div className="mx-auto max-w-4xl px-6 pb-16 pt-20 md:px-10 md:pb-20 md:pt-28">
            <div className="mx-auto max-w-3xl">
              <p className="mb-6 flex flex-wrap items-center gap-3 text-[0.65rem] uppercase tracking-[0.44em] text-champagne/90">
                <span>{post.numeral}</span>
                <span aria-hidden="true" className="h-px w-6 bg-champagne/45" />
                <span>{post.category}</span>
                <span className="text-muted-foreground/70">
                  &middot; {formatJournalDate(post.publishedAt)} &middot;{" "}
                  {post.readingTime}
                </span>
              </p>
              <h1 className="font-serif text-4xl font-light leading-[1.18] tracking-wide text-foreground sm:text-5xl">
                {post.title}
              </h1>
              <p className="mt-6 font-serif text-xl font-light leading-relaxed text-foreground/65">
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
            <div className="space-y-8 font-serif text-xl font-light leading-[1.8] tracking-[0.01em] text-[#0d0d0f]/85 md:text-[1.35rem]">
              {post.markdown ? (
                <ArticleMarkdown>{post.markdown}</ArticleMarkdown>
              ) : (
                post.body.map((paragraph, index) => <p key={index}>{paragraph}</p>)
              )}
            </div>

            <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border-t border-black/10 pt-8 text-xs uppercase tracking-[0.34em]">
              <Link
                href="/blog"
                className="text-[#0d0d0f]/75 transition-colors hover:text-[#8b693c]"
              >
                {"\u2190"} All Journal Entries
              </Link>
              <Link
                href="/"
                className="text-[#0d0d0f]/75 transition-colors hover:text-[#0d0d0f]"
              >
                Home {"\u2192"}
              </Link>
            </div>
          </div>
        </article>
      </main>

      <footer className="border-t border-white/[0.08] bg-[#060607] text-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-6 py-10 md:flex-row md:px-12">
          <span className="text-[0.65rem] uppercase tracking-[0.36em] text-muted-foreground">
            Eddie Vo &middot; Journal
          </span>
          <p className="flex items-center gap-3 text-[0.62rem] uppercase tracking-[0.4em] text-muted-foreground/65">
            <span>&copy; {new Date().getFullYear()}</span>
            <span>Eddie Vo &middot; Est. MCMLXXXVIII</span>
          </p>
        </div>
      </footer>
    </div>
  )
}
