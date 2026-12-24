"use client"

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react"
import Image from "next/image"
import Link from "next/link"
import {
  EddieVoThreeScene,
  type HeroFocusSide,
} from "@/components/eddie-vo-three-scene"

const PRINCIPLES = [
  {
    id: "ethos-discipline",
    numeral: "I",
    title: "Discipline",
    subtitle: "Structure over impulse",
    detail:
      "Execution compounded quietly over years. Systems, standards, and the restraint to say no to almost everything so the essential work can breathe.",
  },
  {
    id: "ethos-craft",
    numeral: "II",
    title: "Craft",
    subtitle: "Precision in the unseen",
    detail:
      "Every detail carries weight — especially the ones nobody was meant to notice. Quality is a private pact long before it becomes a public reputation.",
  },
  {
    id: "ethos-permanence",
    numeral: "III",
    title: "Quiet Ambition",
    subtitle: "Signal after the noise fades",
    detail:
      "Urgency without theatrics. Building ventures and relationships designed to endure well past the cycle that birthed them.",
  },
] as const

export function EddieVoHero() {
  const [focusSide, setFocusSide] = useState<HeroFocusSide>("none")
  const [activePrinciple, setActivePrinciple] = useState<number>(0)
  const [copiedEmail, setCopiedEmail] = useState(false)
  const [localClock, setLocalClock] = useState<string>("")
  const [reducedMotion, setReducedMotion] = useState(false)
  const [videoEnded, setVideoEnded] = useState(false)
  const [videoUnmounted, setVideoUnmounted] = useState(false)

  // Portrait/video cursor spotlight + gentle parallax refs (zero React re-renders per frame)
  const heroStageRef = useRef<HTMLElement>(null)
  const portraitWrapRef = useRef<HTMLDivElement>(null)
  const portraitLightRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    const syncPlayback = () => {
      const reduced = motionQuery.matches
      setReducedMotion(reduced)
      const video = videoRef.current
      if (!video) return

      // Safari/iOS requires muted + playsinline set imperatively before play()
      video.defaultMuted = true
      video.muted = true
      video.playsInline = true
      video.setAttribute("muted", "")
      video.setAttribute("playsinline", "")
      video.setAttribute("webkit-playsinline", "")

      if (reduced) {
        video.pause()
        setVideoEnded(true)
      } else {
        video.play().catch(() => {
          // Autoplay blocked (e.g. iOS Low Power Mode) — seamlessly reveal static portrait
          setVideoEnded(true)
        })
      }
    }

    syncPlayback()
    motionQuery.addEventListener("change", syncPlayback)
    return () => motionQuery.removeEventListener("change", syncPlayback)
  }, [])

  // Unmount video element after its 1.2s cross-fade completes to free hardware decoder
  useEffect(() => {
    if (!videoEnded) return
    const timer = window.setTimeout(() => setVideoUnmounted(true), 1300)
    return () => window.clearTimeout(timer)
  }, [videoEnded])

  useEffect(() => {
    const updateClock = () => {
      try {
        const formatted = new Intl.DateTimeFormat("en-US", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        }).format(new Date())
        setLocalClock(formatted)
      } catch {
        // Ignore Intl formatting errors
      }
    }
    updateClock()
    const timer = window.setInterval(updateClock, 1000)
    return () => window.clearInterval(timer)
  }, [])

  // Scroll-reveal observer for below-the-fold sections
  useEffect(() => {
    const nodes = document.querySelectorAll<HTMLElement>("[data-reveal]")
    if (!nodes.length) return

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute("data-revealed", "true")
            observer.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" },
    )

    nodes.forEach((n) => observer.observe(n))
    return () => observer.disconnect()
  }, [])

  const handleHeroPointerMove = useCallback(
    (e: ReactMouseEvent<HTMLElement>) => {
      const stage = heroStageRef.current
      if (!stage) return
      const rect = stage.getBoundingClientRect()
      const px = (e.clientX - rect.left) / Math.max(rect.width, 1)
      const py = (e.clientY - rect.top) / Math.max(rect.height, 1)

      if (portraitLightRef.current) {
        portraitLightRef.current.style.background = `radial-gradient(520px circle at ${(
          px * 100
        ).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(244, 224, 190, 0.18), transparent 65%)`
      }
      if (portraitWrapRef.current) {
        const dx = (px - 0.5) * -14
        const dy = (py - 0.5) * -10
        portraitWrapRef.current.style.transform = `translate3d(${dx.toFixed(
          1,
        )}px, ${dy.toFixed(1)}px, 0) scale(1.02)`
      }
    },
    [],
  )

  const handleHeroPointerLeave = useCallback(() => {
    if (portraitWrapRef.current) {
      portraitWrapRef.current.style.transform = "translate3d(0px, 0px, 0) scale(1)"
    }
  }, [])

  const handleCopyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText("hello@eddievo.com")
      setCopiedEmail(true)
      window.setTimeout(() => setCopiedEmail(false), 2400)
    } catch {
      window.location.href = "mailto:hello@eddievo.com"
    }
  }, [])

  return (
    <div className="relative min-h-svh w-full overflow-x-hidden bg-background text-foreground">
      {/* Custom Three.js volumetric noir light, click shockwave, orbital rings & 3D embers */}
      <EddieVoThreeScene focusSide={focusSide} />

      {/* Precision magnetic reticle cursor on desktop pointers */}
      <MagneticReticle />

      {/* Top Sticky Editorial Header */}
      <header className="fixed inset-x-0 top-0 z-40 border-b border-white/[0.04] bg-background/40 backdrop-blur-md transition-colors duration-500">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 md:h-20 md:px-12">
          <span className="hidden text-[0.65rem] uppercase tracking-[0.42em] text-muted-foreground/80 sm:inline-block">
            Est. MCMLXXXVIII
          </span>

          <Link
            id="nav-signature-home"
            href="/"
            data-magnetic
            className="relative h-8 w-40 transition-opacity duration-500 hover:opacity-85 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-champagne sm:mx-auto md:h-10 md:w-48"
          >
            <Image
              src="/eddie-vo-signature.png"
              alt="Eddie Vo"
              fill
              priority
              sizes="192px"
              className="object-contain drop-shadow-[0_2px_20px_rgba(0,0,0,0.65)]"
            />
          </Link>

          <nav
            aria-label="Section navigation"
            className="flex items-center gap-6 text-[0.65rem] uppercase tracking-[0.34em] text-muted-foreground"
          >
            <a
              id="nav-link-worlds"
              href="#worlds"
              data-magnetic
              className="transition-colors duration-300 hover:text-foreground"
            >
              Worlds
            </a>
            <a
              id="nav-link-ethos"
              href="#ethos"
              data-magnetic
              className="hidden transition-colors duration-300 hover:text-foreground sm:inline-block"
            >
              Ethos
            </a>
            <Link
              id="nav-link-about"
              href="/about"
              data-magnetic
              className="transition-colors duration-300 hover:text-foreground"
            >
              About
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10">
        {/* =========================================================
            HERO STAGE — Full-Viewport Chiaroscuro Split-Portal
           ========================================================= */}
        <section
          ref={heroStageRef}
          onMouseMove={handleHeroPointerMove}
          onMouseLeave={handleHeroPointerLeave}
          aria-labelledby="hero-heading"
          className="relative flex min-h-svh w-full flex-col justify-between overflow-hidden pt-20 md:pt-24"
        >
          <h1 id="hero-heading" className="sr-only">
            Eddie Vo — Operator, Builder, and Founder
          </h1>

          {/* One-Shot Hero Video Cross-Fading Seamlessly Into Pixel-Matched Portrait */}
          <div
            ref={portraitWrapRef}
            className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden transition-transform duration-500 ease-out will-change-transform"
          >
            {/* Always-mounted static portrait sized to match 16:9 object-cover video center 1:1 */}
            <div
              className="relative aspect-square h-full min-h-[56.25vw] shrink-0"
              style={{
                maskImage:
                  "linear-gradient(to right, transparent 0%, black 22%, black 78%, transparent 100%)",
                WebkitMaskImage:
                  "linear-gradient(to right, transparent 0%, black 22%, black 78%, transparent 100%)",
              }}
            >
              <Image
                src="/eddie-vo.jpg"
                alt="Portrait of Eddie Vo in a dark tailored suit"
                fill
                priority
                sizes="(min-width: 768px) 100vh, 100vw"
                className="object-cover object-center opacity-95"
              />
            </div>

            {/* One-shot 16:9 hero video: plays once, then dissolves smoothly into portrait */}
            {!reducedMotion && !videoUnmounted && (
              <video
                ref={videoRef}
                poster="/eddie-vo.jpg"
                autoPlay
                muted
                playsInline
                preload="auto"
                aria-hidden="true"
                onTimeUpdate={(e) => {
                  const v = e.currentTarget
                  if (v.duration > 0 && v.duration - v.currentTime <= 0.75) {
                    setVideoEnded(true)
                  }
                }}
                onEnded={() => setVideoEnded(true)}
                className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-[1200ms] ease-in-out ${
                  videoEnded ? "opacity-0" : "opacity-95"
                }`}
              >
                <source src="/eddie-vo-hero.mp4" type="video/mp4" />
              </video>
            )}
          </div>

          {/* Cursor-tracked soft studio key-light over portrait */}
          <div
            ref={portraitLightRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[2] mix-blend-soft-light transition-opacity duration-500"
          />

          {/* Cinematic Chiaroscuro Vignettes */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[3] bg-gradient-to-b from-background/80 via-transparent to-background"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[3] [background:radial-gradient(110%_85%_at_50%_46%,transparent_30%,rgba(7,7,8,0.78)_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-44 bg-gradient-to-t from-background via-background/80 to-transparent"
          />

          {/* Top subtle editorial coordinates */}
          <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 pt-3 text-[0.62rem] uppercase tracking-[0.42em] text-muted-foreground/65 md:px-12">
            <span>Operator · Builder</span>
            <span className="tabular-nums">
              {localClock ? `${localClock} Local` : "MMXXVI"}
            </span>
          </div>

          {/* Center Left / Right Magnetic Split-Portals */}
          <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-end pb-12 px-6 sm:items-center sm:pb-0 md:px-12">
            <div className="flex w-full flex-col items-stretch justify-between gap-6 sm:flex-row sm:items-center sm:gap-8">
              {/* Portal 01: Company */}
              <MagneticWrapper
                className={`transition-opacity duration-500 ${
                  focusSide === "person" ? "sm:opacity-40" : "opacity-100"
                }`}
              >
                <a
                  id="hero-portal-company"
                  href="https://eddievo.co"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic
                  onMouseEnter={() => setFocusSide("company")}
                  onMouseLeave={() => setFocusSide("none")}
                  onFocus={() => setFocusSide("company")}
                  onBlur={() => setFocusSide("none")}
                  className="group relative flex flex-col items-start rounded-sm border border-white/[0.08] bg-black/35 px-5 py-4 backdrop-blur-md transition-all duration-500 hover:border-white/30 hover:bg-black/55 focus-visible:border-white/40 focus-visible:outline-none sm:border-transparent sm:bg-transparent sm:px-3 sm:py-3 sm:backdrop-blur-none sm:hover:border-transparent sm:hover:bg-transparent"
                >
                  {/* Floating EV Monogram Reveal */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none mb-2 hidden h-9 w-9 origin-bottom-left scale-75 opacity-0 transition-all duration-500 ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 sm:block"
                  >
                    <Image
                      src="/ev-logo-white.png"
                      alt=""
                      width={36}
                      height={36}
                      className="object-contain drop-shadow-[0_0_16px_rgba(255,255,255,0.3)]"
                    />
                  </span>

                  <span className="mb-1.5 text-[0.6rem] uppercase tracking-[0.45em] text-muted-foreground/75 transition-colors duration-500 group-hover:text-foreground/80">
                    01 / Venture
                  </span>

                  <span className="inline-flex items-center gap-3 border-b border-foreground/25 pb-2 text-xs uppercase tracking-[0.35em] text-foreground/90 transition-colors duration-500 group-hover:border-foreground group-hover:text-foreground">
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-500 group-hover:-translate-x-1.5 group-focus-visible:-translate-x-1.5"
                    >
                      {"\u2190"}
                    </span>
                    <span>Eddie Vo, Company</span>
                  </span>

                  <span className="mt-2 max-w-[15rem] font-serif text-sm font-light italic tracking-wide text-muted-foreground/75 transition-all duration-500 sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100">
                    Holdings, systems &amp; execution
                  </span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </MagneticWrapper>

              {/* Portal 02: Person */}
              <MagneticWrapper
                className={`transition-opacity duration-500 sm:text-right ${
                  focusSide === "company" ? "sm:opacity-40" : "opacity-100"
                }`}
              >
                <Link
                  id="hero-portal-person"
                  href="/about"
                  data-magnetic
                  onMouseEnter={() => setFocusSide("person")}
                  onMouseLeave={() => setFocusSide("none")}
                  onFocus={() => setFocusSide("person")}
                  onBlur={() => setFocusSide("none")}
                  className="group relative flex flex-col items-start rounded-sm border border-white/[0.08] bg-black/35 px-5 py-4 backdrop-blur-md transition-all duration-500 hover:border-champagne/40 hover:bg-black/55 focus-visible:border-champagne/50 focus-visible:outline-none sm:items-end sm:border-transparent sm:bg-transparent sm:px-3 sm:py-3 sm:backdrop-blur-none sm:hover:border-transparent sm:hover:bg-transparent"
                >
                  <span
                    aria-hidden="true"
                    className="mb-2 hidden h-9 w-9 sm:block"
                  />

                  <span className="mb-1.5 text-[0.6rem] uppercase tracking-[0.45em] text-muted-foreground/75 transition-colors duration-500 group-hover:text-champagne">
                    02 / Biography
                  </span>

                  <span className="inline-flex items-center gap-3 border-b border-foreground/25 pb-2 text-xs uppercase tracking-[0.35em] text-foreground/90 transition-colors duration-500 group-hover:border-champagne group-hover:text-foreground">
                    <span>Eddie Vo, Person</span>
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-500 group-hover:translate-x-1.5 group-focus-visible:translate-x-1.5"
                    >
                      {"\u2192"}
                    </span>
                  </span>

                  <span className="mt-2 max-w-[15rem] font-serif text-sm font-light italic tracking-wide text-muted-foreground/75 transition-all duration-500 sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100">
                    Philosophy, craft &amp; quiet ambition
                  </span>
                </Link>
              </MagneticWrapper>
            </div>
          </div>

          {/* Bottom Animated Scroll Cue */}
          <div className="relative z-10 flex flex-col items-center pb-6">
            <a
              id="hero-scroll-cue"
              href="#worlds"
              data-magnetic
              aria-label="Scroll to Dualities section"
              className="group flex flex-col items-center gap-3 text-[0.6rem] uppercase tracking-[0.45em] text-muted-foreground/70 transition-colors duration-500 hover:text-foreground"
            >
              <span>Explore</span>
              <span className="relative h-9 w-px overflow-hidden bg-white/10">
                <span className="animate-scroll-line absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent via-champagne to-transparent" />
              </span>
            </a>
          </div>
        </section>

        {/* =========================================================
            SECTION 01 — DUALITIES (3D Tilt & Cursor-Spotlight Panels)
           ========================================================= */}
        <section
          id="worlds"
          aria-labelledby="worlds-heading"
          className="relative mx-auto max-w-6xl px-6 py-24 md:px-12 md:py-36"
        >
          <div
            data-reveal
            className="mb-16 flex flex-col justify-between gap-6 border-b border-white/10 pb-10 opacity-0 translate-y-6 transition-all duration-1000 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 md:flex-row md:items-end"
          >
            <div>
              <p className="mb-4 text-[0.65rem] uppercase tracking-[0.48em] text-champagne/85">
                01 — Dualities
              </p>
              <h2
                id="worlds-heading"
                className="font-serif text-3xl font-light tracking-wide text-foreground md:text-5xl"
              >
                The person behind the company.
                <span className="block text-foreground/60">
                  The company behind the person.
                </span>
              </h2>
            </div>
            <p className="max-w-xs text-xs leading-relaxed tracking-wider text-muted-foreground">
              Two expressions of a single standard — engineered for longevity,
              clarity, and decisive execution.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
            {/* 3D Spotlight Tilt Card: Company */}
            <SpotlightTiltCard
              id="card-company"
              onHoverChange={(h) => setFocusSide(h ? "company" : "none")}
            >
              <a
                id="card-company-link"
                href="https://eddievo.co"
                target="_blank"
                rel="noopener noreferrer"
                data-magnetic
                className="group flex h-full flex-col justify-between p-8 md:p-12 focus-visible:outline-none"
              >
                <div>
                  <div className="mb-10 flex items-center justify-between">
                    <span className="text-[0.65rem] uppercase tracking-[0.45em] text-muted-foreground">
                      I · Enterprise
                    </span>
                    <div className="relative h-8 w-8 opacity-75 transition-all duration-500 group-hover:scale-110 group-hover:opacity-100">
                      <Image
                        src="/ev-logo-white.png"
                        alt="Eddie Vo Company emblem"
                        fill
                        sizes="32px"
                        className="object-contain"
                      />
                    </div>
                  </div>

                  <h3 className="mb-4 font-serif text-3xl font-light tracking-wide text-foreground md:text-4xl">
                    Eddie Vo, Company
                  </h3>
                  <p className="font-serif text-lg font-light leading-relaxed text-foreground/75">
                    Operating Ventures, capital deployment, and foundational
                    systems built with long-horizon discipline.
                  </p>
                </div>

                <div className="mt-14 flex items-center justify-between border-t border-white/10 pt-6">
                  <span className="text-xs uppercase tracking-[0.35em] text-foreground/85 transition-colors duration-300 group-hover:text-foreground">
                    Enter eddievo.co
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-block text-sm text-foreground/75 transition-transform duration-500 group-hover:translate-x-1 group-hover:-translate-y-1 group-hover:text-foreground"
                  >
                    {"\u2197"}
                  </span>
                </div>
              </a>
            </SpotlightTiltCard>

            {/* 3D Spotlight Tilt Card: Person */}
            <SpotlightTiltCard
              id="card-person"
              warm
              onHoverChange={(h) => setFocusSide(h ? "person" : "none")}
            >
              <Link
                id="card-person-link"
                href="/about"
                data-magnetic
                className="group flex h-full flex-col justify-between p-8 md:p-12 focus-visible:outline-none"
              >
                <div>
                  <div className="mb-10 flex items-center justify-between">
                    <span className="text-[0.65rem] uppercase tracking-[0.45em] text-champagne/85">
                      II · Individual
                    </span>
                    <span className="font-serif text-sm italic tracking-widest text-muted-foreground">
                      MCMLXXXVIII
                    </span>
                  </div>

                  <h3 className="mb-4 font-serif text-3xl font-light tracking-wide text-foreground md:text-4xl">
                    Eddie Vo, Person
                  </h3>
                  <p className="font-serif text-lg font-light leading-relaxed text-foreground/75">
                    Notes on philosophy, personal craft, and the convictions
                    that remain when external noise falls away.
                  </p>
                </div>

                <div className="mt-14 flex items-center justify-between border-t border-white/10 pt-6">
                  <span className="text-xs uppercase tracking-[0.35em] text-foreground/85 transition-colors duration-300 group-hover:text-champagne">
                    Read Biography
                  </span>
                  <span
                    aria-hidden="true"
                    className="inline-block text-sm text-foreground/75 transition-transform duration-500 group-hover:translate-x-1.5 group-hover:text-champagne"
                  >
                    {"\u2192"}
                  </span>
                </div>
              </Link>
            </SpotlightTiltCard>
          </div>
        </section>

        {/* =========================================================
            SECTION 02 — ETHOS (Editorial Statement & Interactive Rows)
           ========================================================= */}
        <section
          id="ethos"
          aria-labelledby="ethos-heading"
          className="relative mx-auto max-w-6xl px-6 py-24 md:px-12 md:py-36"
        >
          <div
            data-reveal
            className="mb-20 max-w-4xl opacity-0 translate-y-6 transition-all duration-1000 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100"
          >
            <p
              id="ethos-heading"
              className="mb-6 text-[0.65rem] uppercase tracking-[0.48em] text-champagne/85"
            >
              02 — Ethos
            </p>
            <blockquote className="font-serif text-3xl font-light leading-[1.35] tracking-wide text-foreground/95 sm:text-4xl md:text-5xl">
              &ldquo;Built between discipline and desire — a life measured in
              craft, quiet ambition, and the work that remains when the noise
              falls away.&rdquo;
            </blockquote>
          </div>

          <div
            data-reveal
            className="divide-y divide-white/10 border-y border-white/10 opacity-0 translate-y-6 transition-all duration-1000 delay-150 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100"
          >
            {PRINCIPLES.map((item, idx) => {
              const isOpen = activePrinciple === idx
              return (
                <div key={item.id} className="group relative">
                  {/* Sliding champagne hairline indicator */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-0 top-0 h-px origin-left bg-gradient-to-r from-champagne/80 via-champagne/30 to-transparent transition-transform duration-700 ${
                      isOpen ? "scale-x-100" : "scale-x-0 group-hover:scale-x-50"
                    }`}
                  />

                  <button
                    id={item.id}
                    type="button"
                    data-magnetic
                    aria-expanded={isOpen}
                    onClick={() => setActivePrinciple(idx)}
                    onMouseEnter={() => setActivePrinciple(idx)}
                    className="flex w-full cursor-pointer flex-col gap-4 py-8 text-left transition-colors duration-300 focus-visible:outline-none md:flex-row md:items-baseline md:justify-between md:py-10"
                  >
                    <div className="flex items-baseline gap-6 md:w-5/12">
                      <span className="w-8 font-serif text-sm italic tracking-widest text-champagne/85">
                        {item.numeral}
                      </span>
                      <span className="font-serif text-2xl font-light tracking-wide text-foreground transition-transform duration-500 group-hover:translate-x-1 md:text-3xl">
                        {item.title}
                      </span>
                    </div>

                    <div className="pl-14 md:w-7/12 md:pl-0">
                      <p className="text-xs uppercase tracking-[0.35em] text-muted-foreground">
                        {item.subtitle}
                      </p>
                      <div
                        className={`grid transition-all duration-500 ease-out ${
                          isOpen
                            ? "mt-4 grid-rows-[1fr] opacity-100"
                            : "mt-0 grid-rows-[0fr] opacity-0"
                        }`}
                      >
                        <p className="overflow-hidden font-serif text-lg font-light leading-relaxed text-foreground/75">
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  </button>
                </div>
              )
            })}
          </div>
        </section>
      </main>

      {/* =========================================================
          FOOTER — Minimalist Monument & One-Click Correspondence
         ========================================================= */}
      <footer className="relative z-10 border-t border-white/10 bg-black/40 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-12 px-6 py-16 md:flex-row md:items-end md:px-12 md:py-20">
          <div className="space-y-6">
            <div className="relative h-8 w-40 opacity-90">
              <Image
                src="/eddie-vo-signature.png"
                alt="Eddie Vo signature"
                fill
                sizes="160px"
                className="object-contain object-left"
              />
            </div>
            <p className="max-w-sm font-serif text-base font-light tracking-wide text-muted-foreground">
              Direct inquiries &amp; private correspondence.
            </p>
            <button
              id="copy-email-btn"
              type="button"
              data-magnetic
              onClick={handleCopyEmail}
              className="group inline-flex min-h-11 cursor-pointer items-center gap-3 border-b border-white/25 pb-1.5 text-xs uppercase tracking-[0.34em] text-foreground/90 transition-colors duration-300 hover:border-champagne hover:text-champagne focus-visible:border-champagne focus-visible:outline-none"
            >
              <span>
                {copiedEmail ? "Copied to clipboard" : "hello@eddievo.com"}
              </span>
              <span
                aria-hidden="true"
                className="text-champagne transition-transform duration-300 group-hover:translate-x-1"
              >
                {copiedEmail ? "\u2713" : "\u2197"}
              </span>
            </button>
          </div>

          <div className="flex flex-col gap-6 md:items-end">
            <nav
              aria-label="Footer navigation"
              className="flex flex-wrap items-center gap-8 text-xs uppercase tracking-[0.32em] text-muted-foreground"
            >
              <a
                id="footer-link-company"
                href="https://eddievo.co"
                target="_blank"
                rel="noopener noreferrer"
                data-magnetic
                className="transition-colors duration-300 hover:text-foreground"
              >
                Company {"\u2197"}
              </a>
              <Link
                id="footer-link-about"
                href="/about"
                data-magnetic
                className="transition-colors duration-300 hover:text-foreground"
              >
                Biography {"\u2192"}
              </Link>
            </nav>

            <p className="text-[0.65rem] uppercase tracking-[0.4em] text-muted-foreground/65">
              &copy; {new Date().getFullYear()} Eddie Vo &middot; Est. MCMLXXXVIII
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}

/**
 * Magnetic spring wrapper that gently pulls interactive elements toward the cursor.
 */
function MagneticWrapper({
  children,
  className = "",
}: {
  children: ReactNode
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)

  const onMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const dx = (e.clientX - cx) * 0.16
    const dy = (e.clientY - cy) * 0.18
    el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`
  }

  const onLeave = () => {
    if (ref.current) {
      ref.current.style.transform = "translate3d(0px, 0px, 0)"
    }
  }

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className={`transition-transform duration-300 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  )
}

/**
 * 3D Perspective Tilt + Radial Cursor-Spotlight Monolith Card.
 */
function SpotlightTiltCard({
  id,
  children,
  warm = false,
  onHoverChange,
}: {
  id: string
  children: ReactNode
  warm?: boolean
  onHoverChange?: (hovered: boolean) => void
}) {
  const cardRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const card = cardRef.current
    if (!card) return
    const rect = card.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const px = x / Math.max(rect.width, 1)
    const py = y / Math.max(rect.height, 1)

    const rotX = (0.5 - py) * 7.5
    const rotY = (px - 0.5) * 9.0
    card.style.transform = `perspective(1100px) rotateX(${rotX.toFixed(
      2,
    )}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-3px)`

    if (glowRef.current) {
      const rgb = warm ? "214, 178, 124" : "220, 230, 245"
      glowRef.current.style.background = `radial-gradient(460px circle at ${x.toFixed(
        0,
      )}px ${y.toFixed(0)}px, rgba(${rgb}, 0.14), transparent 65%)`
    }
  }

  const handleEnter = () => {
    onHoverChange?.(true)
    if (glowRef.current) glowRef.current.style.opacity = "1"
  }

  const handleLeave = () => {
    onHoverChange?.(false)
    if (cardRef.current) {
      cardRef.current.style.transform =
        "perspective(1100px) rotateX(0deg) rotateY(0deg) translateY(0px)"
    }
    if (glowRef.current) glowRef.current.style.opacity = "0"
  }

  return (
    <div
      id={id}
      ref={cardRef}
      data-reveal
      onMouseMove={handleMove}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      className="relative overflow-hidden rounded-sm border border-white/[0.11] bg-gradient-to-b from-white/[0.04] to-black/60 backdrop-blur-md opacity-0 translate-y-6 transition-[transform,border-color,opacity] duration-500 ease-out hover:border-white/25 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 will-change-transform"
    >
      {/* Cursor-tracked specular surface glow */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500"
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  )
}

/**
 * Spring-animated precision reticle cursor for fine-pointer desktop devices.
 */
function MagneticReticle() {
  const ringRef = useRef<HTMLDivElement>(null)
  const dotRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches
    if (!finePointer || reducedMotion) return

    let tx = -100
    let ty = -100
    let rx = -100
    let ry = -100
    let hovered = false
    let visible = false
    let raf = 0

    const onMove = (e: PointerEvent) => {
      tx = e.clientX
      ty = e.clientY
      if (!visible) {
        rx = tx
        ry = ty
        visible = true
      }
      const target = e.target as HTMLElement | null
      hovered = Boolean(target?.closest("[data-magnetic], a, button"))
    }

    const onLeave = () => {
      visible = false
    }

    const loop = () => {
      rx += (tx - rx) * 0.18
      ry += (ty - ry) * 0.18

      if (ringRef.current) {
        const scale = hovered ? 1.65 : 1
        ringRef.current.style.opacity = visible ? (hovered ? "0.85" : "0.4") : "0"
        ringRef.current.style.transform = `translate3d(${rx.toFixed(
          1,
        )}px, ${ry.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale})`
      }
      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? (hovered ? "0" : "0.85") : "0"
        dotRef.current.style.transform = `translate3d(${tx.toFixed(
          1,
        )}px, ${ty.toFixed(1)}px, 0) translate(-50%, -50%)`
      }
      raf = requestAnimationFrame(loop)
    }

    window.addEventListener("pointermove", onMove, { passive: true })
    document.addEventListener("mouseleave", onLeave)
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("pointermove", onMove)
      document.removeEventListener("mouseleave", onLeave)
    }
  }, [])

  return (
    <>
      <div
        ref={ringRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 hidden h-8 w-8 rounded-full border border-champagne/70 mix-blend-difference transition-[opacity] duration-200 md:block"
        style={{ opacity: 0 }}
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className="pointer-events-none fixed left-0 top-0 z-50 hidden h-1 w-1 rounded-full bg-champagne mix-blend-difference transition-[opacity] duration-150 md:block"
        style={{ opacity: 0 }}
      />
    </>
  )
}
