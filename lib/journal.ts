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
    category: "Building",
    title: "Shipping Over Spectacle",
    excerpt:
      "Most agency and founder work gets drowned out by announcements, decks, and hype. What actually compounds is shipping clean software on time, month after month.",
    publishedAt: "2026-12-18",
    readingTime: "4 min read",
    featured: true,
    coverImage: {
      src: "/blog/quiet-compounding-in-a-noisy-decade.webp",
      alt: "Monumental concrete and travertine colonnade illuminated by a single shaft of warm light",
    },
    body: [
      "It has never been easier to look busy online. Launch threads arrive before the product works, rebrands happen before the first customer renews, and motion is routinely confused with progress.",
      "Running a studio teaches you the opposite lesson quickly. Clients don't come back because of a clever tagline — they come back because the site loads fast, the checkout never breaks, and the team hits every deadline without drama.",
      "Compounding in software and business is unglamorous. Every unnecessary side project splits attention, lowers the bar on the core work, and pulls energy away from the two or three things that actually move the needle.",
      "Restraint isn't playing small. It's choosing fewer commitments so the ones you take on are finished properly and still hold up years later.",
    ],
  },
  {
    slug: "the-standard-nobody-sees",
    numeral: "02",
    category: "Craft",
    title: "The Details Clients Don't Know How to Ask For",
    excerpt:
      "Nobody writes 'zero layout shift' or 'graceful mobile focus states' into a project brief — yet those invisible decisions are what separate a serious product from a template.",
    publishedAt: "2026-12-04",
    readingTime: "3 min read",
    coverImage: {
      src: "/blog/the-standard-nobody-sees.webp",
      alt: "Precision mechanical watch movement in brushed titanium and brass resting on dark slate",
    },
    body: [
      "Anyone can make a homepage look good in a static screenshot. The real difference shows up when someone opens the site on a slow connection, taps through on an older phone, or comes back six months later to update a page.",
      "When you cut corners on the parts a client won't inspect — semantic markup, image sizing, clean error handling, predictable architecture — the debt never stays hidden for long. It surfaces as sluggishness, brittle updates, and quiet distrust.",
      "Holding a high internal bar takes more discipline up front, but it eliminates an entire category of friction later. Good engineering and good design earn trust before a single sales call happens.",
    ],
  },
  {
    slug: "between-discipline-and-desire",
    numeral: "03",
    category: "Operations",
    title: "Building Tools for Your Own Business First",
    excerpt:
      "Before turning an idea into a product, build it to solve your own bottleneck — from content workflows to local AI automations that save hours every week.",
    publishedAt: "2026-11-19",
    readingTime: "3 min read",
    coverImage: {
      src: "/blog/between-discipline-and-desire.webp",
      alt: "Black leather notebook and brushed brass pen on a dark marble desk under warm tungsten light",
    },
    body: [
      "The fastest way to build useless software is to guess what a hypothetical customer might want. The fastest way to build sharp software is to automate the repetitive work sitting on your own desk.",
      "When you are the first user, feedback is immediate and honest. You notice every extra click, every fragile integration, and every feature that sounded smart on paper but gets ignored in practice.",
      "Build internal systems strict enough to carry the routine work cleanly, so your time stays focused on the creative and strategic decisions that actually require a human.",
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
