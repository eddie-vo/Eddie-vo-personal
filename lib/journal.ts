export type JournalPost = {
  slug: string
  numeral: string
  category: string
  title: string
  excerpt: string
  publishedAt: string
  readingTime: string
  featured?: boolean
  coverImage: {
    src: string
    alt: string
  }
  body: string[]
}

export const JOURNAL_POSTS: JournalPost[] = []

export function formatJournalDate(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`)
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date)
}

export function getJournalPost(slug: string): JournalPost | undefined {
  return JOURNAL_POSTS.find((post) => post.slug === slug)
}
