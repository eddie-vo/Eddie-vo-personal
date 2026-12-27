import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"
import type { ReactNode } from "react"
import { SiteFooter, SiteHeader } from "@/components/site-chrome"
import { getAllPosts } from "@/lib/posts"

export const metadata: Metadata = {
  title: "About",
  description:
    "Operator. Builder. Built between discipline and desire — the person behind the company, and the company behind the person.",
  alternates: {
    canonical: "/about/",
  },
}

// Set NEXT_PUBLIC_SHOW_GAPS=1 to see where Eddie's own facts still have to go. Never set for the live site.
const SHOW_GAPS = process.env.NEXT_PUBLIC_SHOW_GAPS === "1"

function Gap({ children }: { children: ReactNode }) {
  return (
    <div className="border border-dashed border-[#73542b] bg-[#73542b]/[0.06] p-6 text-base leading-relaxed text-[#73542b]">
      <strong className="block font-semibold">Needed from Eddie</strong>
      {children}
    </div>
  )
}

const TEXT_LINK =
  "inline-flex min-h-11 items-center underline decoration-current/40 underline-offset-4 transition-colors duration-300"

export default function AboutPage() {
  const latest = getAllPosts().slice(0, 3)

  return (
    <div className="min-h-svh w-full bg-background text-foreground">
      <SiteHeader current="/about" />

      <main>
        <section className="mx-auto grid max-w-7xl items-center gap-y-10 md:grid-cols-2 md:px-12">
          <div className="relative aspect-square w-full md:order-2 md:self-end">
            <Image
              src="/eddie-vo.jpg"
              alt="Portrait of Eddie Vo in a dark tailored suit"
              fill
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent md:bg-gradient-to-r md:via-20%"
            />
          </div>

          <div className="px-6 pb-20 md:px-0 md:py-24">
            <h1 className="font-serif text-5xl font-light tracking-wide md:text-6xl">
              Eddie Vo
            </h1>
            <p className="mt-3 text-base text-champagne">
              Founder of Eddie Vo, Company
            </p>
            <div className="mt-8 max-w-xl space-y-5 font-serif text-xl leading-relaxed text-foreground/90 md:text-2xl md:leading-relaxed">
              <p>
                Built between discipline and desire — a life measured in craft,
                quiet ambition, and the work that remains when the noise falls
                away.
              </p>
              <p>
                Operator. Builder. The person behind the company — and the
                company behind the person.
              </p>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
              <a
                href="mailto:hello@eddievo.com"
                className="inline-flex min-h-12 items-center bg-foreground px-8 text-sm text-background transition-colors duration-300 hover:bg-champagne"
              >
                Email me
              </a>
              <a
                href="https://eddievo.co"
                target="_blank"
                rel="noopener noreferrer"
                className={`${TEXT_LINK} text-sm hover:text-champagne`}
              >
                Visit the agency
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            </div>
          </div>
        </section>

        <div className="bg-[#f6f4ef] text-[#0d0d0f]">
          <div className="mx-auto max-w-4xl divide-y divide-black/10 px-6 md:px-12">
            {SHOW_GAPS && (
              <section aria-labelledby="story-heading" className="py-16 md:py-20">
                <h2 id="story-heading" className="mb-6 font-serif text-3xl font-light md:text-4xl">
                  My story
                </h2>
                <Gap>
                  Where you grew up or started out, how you got into building
                  software, and when and why you started the company. Three or
                  four sentences are enough.
                </Gap>
              </section>
            )}

            <section aria-labelledby="work-heading" className="py-16 md:py-20">
              <h2 id="work-heading" className="mb-6 font-serif text-3xl font-light md:text-4xl">
                What I do
              </h2>
              <div className="max-w-2xl space-y-5 font-serif text-xl leading-relaxed">
                <p>
                  I run Eddie Vo, Company, a digital agency designing and
                  building websites, custom software, and mobile apps for teams
                  that care how their product performs.
                </p>
                <p>
                  In the Journal I write openly about shipping real work,
                  building local AI tools, running an agency, and the standards
                  I hold myself to.
                </p>
              </div>
              {SHOW_GAPS && (
                <div className="mt-8">
                  <Gap>
                    Two or three projects to show: the name, one line on what
                    you did, a link, and a picture if you have one.
                  </Gap>
                </div>
              )}
            </section>

            <section aria-labelledby="writing-heading" className="py-16 md:py-20">
              <h2 id="writing-heading" className="mb-4 font-serif text-3xl font-light md:text-4xl">
                Latest writing
              </h2>
              <ul>
                {latest.map((post) => (
                  <li key={post.slug}>
                    <Link
                      href={`/blog/${post.slug}`}
                      className={`${TEXT_LINK} py-2 font-serif text-xl hover:text-[#73542b]`}
                    >
                      {post.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
