import { existsSync, readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { parseBlogPost } from "./blog-post.mjs"
import { splitSources } from "./article"
import { JOURNAL_POSTS, type JournalPost } from "./journal"

// Articles published by VoSuite live in content/blog. Handwritten entries stay in lib/journal.ts.
export type ArticlePost = JournalPost & { markdown?: string }

const easternDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
})

/** "ai" and "AI" are one topic, shown with a capital first letter. */
function topicLabel(tag: string): string {
  const topic = tag.trim().replace(/\bai\b/gi, "AI")
  return topic.charAt(0).toUpperCase() + topic.slice(1)
}

function importedPosts(): (ArticlePost & { order: string })[] {
  const root = process.cwd()
  const directory = join(root, "content", "blog")
  if (!existsSync(directory)) return []
  return readdirSync(directory)
    .filter((name) => name.endsWith(".json"))
    .map((name) => {
      const post = parseBlogPost(JSON.parse(readFileSync(join(directory, name), "utf8")))
      if (name !== `${post.slug}.json`) throw new Error(`Invalid blog filename: ${name}`)
      if (!post.coverImage || !existsSync(join(root, "public", post.coverImage.src))) {
        throw new Error(`Missing blog cover for ${post.slug}`)
      }
      const words = splitSources(post.body).text.split(/\s+/).length
      return {
        slug: post.slug,
        numeral: "",
        category: topicLabel(post.tags[0] ?? "Notes"),
        title: post.title,
        excerpt: post.excerpt,
        publishedAt: easternDate.format(new Date(post.publishedAt)),
        readingTime: `${Math.max(1, Math.round(words / 220))} min read`,
        coverImage: post.coverImage,
        body: [],
        markdown: post.body,
        order: post.publishedAt,
      }
    })
}

export function getAllPosts(): ArticlePost[] {
  const handwritten = JOURNAL_POSTS.map((post) => ({ ...post, order: post.publishedAt }))
  const all = [...handwritten, ...importedPosts()]
  if (new Set(all.map((post) => post.slug)).size !== all.length) throw new Error("Two articles share a slug")
  return all
    .sort((first, second) => second.order.localeCompare(first.order))
    .map(({ order: _order, ...post }, index) => ({
      ...post,
      // Counted from the oldest, so an article keeps its number when a new one is published
      numeral: String(all.length - index).padStart(2, "0"),
    }))
}

export function getPost(slug: string): ArticlePost | undefined {
  return getAllPosts().find((post) => post.slug === slug)
}

/** Two more articles to read: the same topic first, then the newest. */
export function getRelatedPosts(slug: string, count = 2): ArticlePost[] {
  const category = getPost(slug)?.category
  const others = getAllPosts().filter((post) => post.slug !== slug)
  return [
    ...others.filter((post) => post.category === category),
    ...others.filter((post) => post.category !== category),
  ].slice(0, count)
}
