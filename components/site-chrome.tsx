import Image from "next/image"
import Link from "next/link"

// One menu for every page. Names match the pages and sections they open.
const MENU = [
  { href: "/blog", label: "Journal" },
  { href: "/#standards", label: "Standards", wideOnly: true },
  { href: "/about", label: "About" },
  { href: "/#contact", label: "Contact" },
]

const MENU_LINK =
  "h-11 items-center transition-colors duration-300 hover:text-foreground aria-[current=page]:text-foreground"

export function SiteMenu({ current }: { current?: string }) {
  return (
    <nav
      aria-label="Main"
      className="flex items-center gap-5 text-xs uppercase tracking-[0.1em] text-foreground/75 sm:gap-8 sm:tracking-[0.16em]"
    >
      {MENU.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          data-magnetic
          aria-current={current === item.href ? "page" : undefined}
          className={`${item.wideOnly ? "hidden sm:inline-flex" : "inline-flex"} ${MENU_LINK}`}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  )
}

/** Header for every page but the homepage, whose header reacts to the hero. */
export function SiteHeader({ current }: { current?: string }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#080809]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 md:h-20 md:px-12">
        <Link
          href="/"
          className="relative h-11 w-24 shrink-0 transition-opacity duration-500 hover:opacity-80 sm:w-32"
        >
          <Image
            src="/eddie-vo-signature.png"
            alt="Eddie Vo, home"
            fill
            priority
            sizes="128px"
            className="object-contain object-left"
          />
        </Link>
        <SiteMenu current={current} />
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-[#060607] text-foreground">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-6 py-10 md:flex-row md:px-12">
        <p className="text-sm text-foreground/75">
          &copy; {new Date().getFullYear()} Eddie Vo
        </p>
        <nav
          aria-label="Footer"
          className="flex flex-wrap items-center justify-center gap-x-8 text-sm text-foreground/75"
        >
          <Link href="/blog" className={`inline-flex ${MENU_LINK}`}>
            Journal
          </Link>
          <Link href="/about" className={`inline-flex ${MENU_LINK}`}>
            About
          </Link>
          <a
            href="https://eddievo.co"
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex ${MENU_LINK}`}
          >
            Eddie Vo, Company {"\u2197"}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a href="mailto:hello@eddievo.com" className={`inline-flex ${MENU_LINK}`}>
            hello@eddievo.com
          </a>
        </nav>
      </div>
    </footer>
  )
}
