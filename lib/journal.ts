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

export const JOURNAL_POSTS: JournalPost[] = [
  {
    slug: "quiet-compounding-in-a-noisy-decade",
    numeral: "01",
    category: "Operating",
    title: "Quiet Compounding in a Noisy Decade",
    excerpt:
      "Why the most durable companies and careers are built far from the spectacle — through repeatable systems, deliberate restraint, and years of unglamorous execution.",
    publishedAt: "2026-12-18",
    readingTime: "4 min read",
    featured: true,
    coverImage: {
      src: "/blog/quiet-compounding-in-a-noisy-decade.webp",
      alt: "Monumental concrete and travertine colonnade illuminated by a single shaft of warm light",
    },
    body: [
      "Most modern ambition is performed rather than practiced. Announcements arrive before products, opinions travel faster than results, and urgency is routinely mistaken for momentum.",
      "Yet nearly every enduring enterprise shares a quieter signature: a small group of operators solving concrete problems with uncommon consistency over a long enough horizon that luck becomes irrelevant.",
      "Compounding is unforgiving of distraction. Every unnecessary initiative taxes attention, fragments standards, and pulls energy away from the two or three levers that actually move the business.",
      "Restraint is not a lack of ambition — it is ambition with edges. Say no to almost everything so the work that remains carries unmistakable weight.",
    ],
  },
  {
    slug: "the-standard-nobody-sees",
    numeral: "02",
    category: "Craft",
    title: "The Standard Nobody Sees",
    excerpt:
      "True quality is decided in the unseen layers — the structure beneath the surface, the discipline of finishing, and the private pact you keep with your own work.",
    publishedAt: "2026-12-04",
    readingTime: "3 min read",
    coverImage: {
      src: "/blog/the-standard-nobody-sees.webp",
      alt: "Precision mechanical watch movement in brushed titanium and brass resting on dark slate",
    },
    body: [
      "Anyone can polish what sits in the spotlight. The real test of an operator or builder is how they treat the seams nobody is likely to inspect.",
      "When you cut corners in private, the compromise rarely stays isolated. It quietly lowers the ceiling of what you consider acceptable next week, and the week after that.",
      "Holding an uncompromising internal bar costs more effort upfront, but it removes an entire category of friction later: you never have to sell what already speaks for itself.",
    ],
  },
  {
    slug: "between-discipline-and-desire",
    numeral: "03",
    category: "Notes",
    title: "Between Discipline and Desire",
    excerpt:
      "Desire sets the direction; discipline builds the vessel capable of surviving the distance. Without both, ambition either stalls or burns out.",
    publishedAt: "2026-11-19",
    readingTime: "3 min read",
    coverImage: {
      src: "/blog/between-discipline-and-desire.webp",
      alt: "Black leather notebook and brushed brass pen on a dark marble desk under warm tungsten light",
    },
    body: [
      "Discipline alone can build an efficient cage. Desire alone produces heat without form. The craft of a deliberate life lives in the tension between the two.",
      "Structure exists to protect what matters most — your energy, your focus, your conviction — so that when the right opportunity appears, you have the clarity and stamina to act decisively.",
      "Build systems strict enough to carry you on ordinary days, and stay alive enough to recognize the rare ones.",
    ],
  },
]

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
