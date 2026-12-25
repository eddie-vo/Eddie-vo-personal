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
import { type JournalPost, formatJournalDate } from "@/lib/journal"

const PRINCIPLES = [
  {
    id: "ethos-clarity",
    numeral: "I",
    title: "Clarity",
    subtitle: "Say what you do, plainly",
    detail:
      "Clever copy confuses; clear copy converts. Whether it is a product interface, a client pitch, or an essay, strip away everything that does not earn its place.",
  },
  {
    id: "ethos-craft",
    numeral: "II",
    title: "Craft",
    subtitle: "Finish the parts nobody inspects",
    detail:
      "Clean structure, fast load times, thoughtful mobile ergonomics, zero loose ends. The unseen seams are what separate durable software from disposable templates.",
  },
  {
    id: "ethos-ownership",
    numeral: "III",
    title: "Ownership",
    subtitle: "Build things you control",
    detail:
      "Own your code, your audience, and your tools. Rely less on hype and rented algorithms, and more on systems that compound quietly every week.",
  },
] as const

const YOUTUBE_EPISODES = [
  {
    id: "yt-ep-01",
    episode: "EP. 01",
    category: "Breakdown",
    title: "How I Design & Ship a Client Website from Scratch",
    duration: "14:20",
    featured: true,
    summary:
      "Walking through the full stack — positioning, layout, performance, and deployment — without agency bloat.",
  },
  {
    id: "yt-ep-02",
    episode: "EP. 02",
    category: "Studio",
    title: "Inside Eddie Vo, Company: How We Run Projects",
    duration: "11:05",
    summary:
      "Scoping, design reviews, and the systems that keep a small team shipping faster than traditional agencies.",
  },
  {
    id: "yt-ep-03",
    episode: "EP. 03",
    category: "Automation",
    title: "Running Local AI Workflows on My Own Hardware",
    duration: "09:42",
    summary:
      "Why I built private research, writing, and publishing pipelines on a local GPU instead of renting ten SaaS tools.",
  },
  {
    id: "yt-ep-04",
    episode: "EP. 04",
    category: "Craft",
    title: "What Separates a Good Site from One That Converts",
    duration: "12:18",
    summary:
      "Real teardowns of typography, speed, mobile layout, and clear messaging that actually moves revenue.",
  },
] as const

export function EddieVoHero({ posts }: { posts: JournalPost[] }) {
  const [focusSide, setFocusSide] = useState<HeroFocusSide>("none")
  const [activePrinciple, setActivePrinciple] = useState<number>(0)
  const [activeEpisodeId, setActiveEpisodeId] = useState<string>(
    YOUTUBE_EPISODES[0].id,
  )
  const [copiedEmail, setCopiedEmail] = useState(false)
  const [localClock, setLocalClock] = useState<string>("")
  const [reducedMotion, setReducedMotion] = useState(false)
  const [videoEnded, setVideoEnded] = useState(false)
  const [videoUnmounted, setVideoUnmounted] = useState(false)
  const [isScrolled, setIsScrolled] = useState(false)

  // Direct DOM refs for 60fps scroll & pointer effects without React re-renders
  const heroStageRef = useRef<HTMLElement>(null)
  const heroMediaRef = useRef<HTMLDivElement>(null)
  const portraitWrapRef = useRef<HTMLDivElement>(null)
  const portraitLightRef = useRef<HTMLDivElement>(null)
  const progressBarRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const hasStartedVideoRef = useRef(false)

  const featuredPost = posts[0]
  const secondaryPosts = posts.slice(1, 4)

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    const syncPlayback = () => {
      const reduced = motionQuery.matches
      setReducedMotion(reduced)
      const video = videoRef.current
      if (!video) return

      if (reduced) {
        video.pause()
        setVideoEnded(true)
        return
      }

      if (hasStartedVideoRef.current || video.ended) return
      hasStartedVideoRef.current = true

      // Safari/iOS requires muted + playsinline before play()
      video.defaultMuted = true
      video.muted = true
      video.playsInline = true
      if (video.paused) {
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

  // Unmount video element after its 900ms cross-fade completes to free hardware decoder
  useEffect(() => {
    if (!videoEnded) return
    const timer = window.setTimeout(() => setVideoUnmounted(true), 1000)
    return () => window.clearTimeout(timer)
  }, [videoEnded])

  // Live editorial local time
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

  // Header scroll state, champagne progress hairline, and gentle hero scroll depth
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0

    const syncScroll = () => {
      raf = 0
      const y = window.scrollY
      setIsScrolled(y > 48)

      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1,
      )
      const progress = Math.min(1, Math.max(0, y / maxScroll))
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`
      }

      if (!reduced && heroMediaRef.current) {
        const vh = window.innerHeight || 800
        const ratio = Math.min(1, y / vh)
        heroMediaRef.current.style.transform = `translate3d(0, ${(ratio * 56).toFixed(1)}px, 0) scale(${(1 + ratio * 0.045).toFixed(4)})`
        heroMediaRef.current.style.opacity = (1 - ratio * 0.55).toFixed(3)
      }
    }

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(syncScroll)
    }

    syncScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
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
      { threshold: 0.12, rootMargin: "0px 0px -48px 0px" },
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
        portraitLightRef.current.style.background = `radial-gradient(540px circle at ${(
          px * 100
        ).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(244, 224, 190, 0.17), transparent 65%)`
      }
      if (portraitWrapRef.current) {
        const dx = (px - 0.5) * -12
        const dy = (py - 0.5) * -8
        portraitWrapRef.current.style.transform = `translate3d(${dx.toFixed(
          1,
        )}px, ${dy.toFixed(1)}px, 0) scale(1.015)`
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
      window.setTimeout(() => setCopiedEmail(false), 2600)
    } catch {
      window.location.href = "mailto:hello@eddievo.com"
    }
  }, [])

  return (
    <div className="relative min-h-svh w-full overflow-x-hidden bg-background text-foreground">
      {/* Custom Three.js volumetric noir light, click shockwave, orbital rings & champagne embers */}
      <EddieVoThreeScene focusSide={focusSide} />

      {/* Precision magnetic reticle cursor on desktop pointers */}
      <MagneticReticle />

      {/* Top Editorial Header — borderless over dark hero, frosted obsidian over white/black sections */}
      <header
        className={`fixed inset-x-0 top-0 z-40 transition-all duration-700 ${
          isScrolled
            ? "border-b border-white/[0.08] bg-[#080809]/88 backdrop-blur-xl"
            : "border-b border-transparent bg-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 md:h-20 md:px-12">
          <span className="hidden text-[0.65rem] uppercase tracking-[0.42em] text-muted-foreground/75 sm:inline-block">
            Est. MCMLXXXVIII
          </span>

          <Link
            id="nav-signature-home"
            href="/"
            data-magnetic
            className="relative h-8 w-40 transition-opacity duration-500 hover:opacity-80 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-champagne sm:mx-auto md:h-10 md:w-48"
          >
            <Image
              src="/eddie-vo-signature.png"
              alt="Eddie Vo"
              fill
              priority
              sizes="192px"
              className="object-contain drop-shadow-[0_2px_20px_rgba(0,0,0,0.7)]"
            />
          </Link>

          <nav
            aria-label="Section navigation"
            className="flex items-center gap-6 text-[0.65rem] uppercase tracking-[0.34em] text-muted-foreground md:gap-7"
          >
            <a
              id="nav-link-worlds"
              href="#worlds"
              data-magnetic
              className="hidden transition-colors duration-300 hover:text-foreground sm:inline-block"
            >
              Worlds
            </a>
            <Link
              id="nav-link-journal"
              href="/blog"
              data-magnetic
              className="transition-colors duration-300 hover:text-foreground"
            >
              Journal
            </Link>
            <a
              id="nav-link-watch"
              href="#watch"
              data-magnetic
              className="transition-colors duration-300 hover:text-foreground"
            >
              Watch
            </a>
            <a
              id="nav-link-ethos"
              href="#ethos"
              data-magnetic
              className="hidden transition-colors duration-300 hover:text-foreground md:inline-block"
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

        {/* Hairline champagne scroll progress bar */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-transparent"
        >
          <div
            ref={progressBarRef}
            className="h-full w-full origin-left bg-gradient-to-r from-champagne/40 via-champagne to-champagne/60 transition-transform duration-75"
            style={{ transform: "scaleX(0)" }}
          />
        </div>
      </header>

      <main className="relative z-10">
        {/* =========================================================
            HERO STAGE — [BLACK] Full-Viewport Chiaroscuro Split-Portal
           ========================================================= */}
        <section
          ref={heroStageRef}
          onMouseMove={handleHeroPointerMove}
          onMouseLeave={handleHeroPointerLeave}
          aria-labelledby="hero-heading"
          className="relative flex min-h-svh w-full flex-col justify-between overflow-hidden pt-20 md:pt-24"
        >
          <h1 id="hero-heading" className="sr-only">
            Eddie Vo — Founder of Eddie Vo, Company and Builder
          </h1>

          {/* Scroll-linked depth wrapper around single-gust video → pixel-matched feathered portrait */}
          <div
            ref={heroMediaRef}
            className="pointer-events-none absolute inset-0 z-[1] will-change-transform"
          >
            <div
              ref={portraitWrapRef}
              className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden transition-transform duration-500 ease-out will-change-transform"
            >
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
                    if (v.currentTime >= 1.85) {
                      setVideoEnded(true)
                    }
                  }}
                  onEnded={() => setVideoEnded(true)}
                  className={`absolute inset-0 h-full w-full object-cover object-center transition-opacity duration-[900ms] ease-in-out ${
                    videoEnded ? "opacity-0" : "opacity-95"
                  }`}
                >
                  <source src="/eddie-vo-hero.mp4" type="video/mp4" />
                </video>
              )}
            </div>
          </div>

          <div
            ref={portraitLightRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[2] mix-blend-soft-light transition-opacity duration-500"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[3] bg-gradient-to-b from-background/80 via-transparent to-background"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-[3] [background:radial-gradient(110%_85%_at_50%_46%,transparent_30%,rgba(7,7,8,0.8)_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-48 bg-gradient-to-t from-background via-background/85 to-transparent"
          />

          <div
            className="editorial-enter relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 pt-3 text-[0.62rem] uppercase tracking-[0.44em] text-muted-foreground/65 md:px-12"
            style={{ animationDelay: "120ms" }}
          >
            <span>Founder &middot; Builder</span>
            <span className="tabular-nums">
              {localClock ? `${localClock} Local` : "MMXXVI"}
            </span>
          </div>

          <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 items-end px-6 pb-12 sm:items-center sm:pb-0 md:px-12">
            <div className="flex w-full flex-col items-stretch justify-between gap-5 sm:flex-row sm:items-center sm:gap-8">
              <MagneticWrapper
                className={`editorial-enter transition-opacity duration-500 ${
                  focusSide === "person" ? "sm:opacity-35" : "opacity-100"
                }`}
                style={{ animationDelay: "280ms" }}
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
                  className="group relative flex flex-col items-start rounded-sm border border-white/[0.08] bg-black/40 px-5 py-4 backdrop-blur-md transition-all duration-500 hover:border-white/25 hover:bg-black/60 focus-visible:border-white/40 focus-visible:outline-none sm:border-transparent sm:bg-transparent sm:px-3 sm:py-3 sm:backdrop-blur-none sm:hover:border-transparent sm:hover:bg-transparent"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none mb-2.5 hidden h-9 w-9 origin-bottom-left scale-75 opacity-0 transition-all duration-500 ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100 sm:block"
                  >
                    <Image
                      src="/ev-logo-white.png"
                      alt=""
                      width={36}
                      height={36}
                      className="object-contain drop-shadow-[0_0_16px_rgba(255,255,255,0.28)]"
                    />
                  </span>

                  <span className="mb-1.5 text-[0.6rem] uppercase tracking-[0.46em] text-muted-foreground/75 transition-colors duration-500 group-hover:text-foreground/85">
                    01 / Agency
                  </span>

                  <span className="relative inline-flex items-center gap-3 pb-2.5 text-xs uppercase tracking-[0.36em] text-foreground/90 transition-colors duration-500 group-hover:text-foreground">
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-500 group-hover:-translate-x-1.5 group-focus-visible:-translate-x-1.5"
                    >
                      {"\u2190"}
                    </span>
                    <span>Eddie Vo, Company</span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-px bg-foreground/20"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-px origin-right scale-x-0 bg-foreground transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
                    />
                  </span>

                  <span className="mt-2.5 max-w-[15rem] font-serif text-sm font-light italic tracking-wide text-muted-foreground/75 transition-all duration-500 sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100">
                    Software, web &amp; mobile products
                  </span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </MagneticWrapper>

              <MagneticWrapper
                className={`editorial-enter transition-opacity duration-500 sm:text-right ${
                  focusSide === "company" ? "sm:opacity-35" : "opacity-100"
                }`}
                style={{ animationDelay: "380ms" }}
              >
                <Link
                  id="hero-portal-person"
                  href="/about"
                  data-magnetic
                  onMouseEnter={() => setFocusSide("person")}
                  onMouseLeave={() => setFocusSide("none")}
                  onFocus={() => setFocusSide("person")}
                  onBlur={() => setFocusSide("none")}
                  className="group relative flex flex-col items-start rounded-sm border border-white/[0.08] bg-black/40 px-5 py-4 backdrop-blur-md transition-all duration-500 hover:border-champagne/40 hover:bg-black/60 focus-visible:border-champagne/50 focus-visible:outline-none sm:items-end sm:border-transparent sm:bg-transparent sm:px-3 sm:py-3 sm:backdrop-blur-none sm:hover:border-transparent sm:hover:bg-transparent"
                >
                  <span
                    aria-hidden="true"
                    className="mb-2.5 hidden h-9 w-9 sm:block"
                  />

                  <span className="mb-1.5 text-[0.6rem] uppercase tracking-[0.46em] text-muted-foreground/75 transition-colors duration-500 group-hover:text-champagne">
                    02 / Founder
                  </span>

                  <span className="relative inline-flex items-center gap-3 pb-2.5 text-xs uppercase tracking-[0.36em] text-foreground/90 transition-colors duration-500 group-hover:text-foreground">
                    <span>About Eddie</span>
                    <span
                      aria-hidden="true"
                      className="inline-block transition-transform duration-500 group-hover:translate-x-1.5 group-focus-visible:translate-x-1.5"
                    >
                      {"\u2192"}
                    </span>
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-px bg-foreground/20"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-champagne transition-transform duration-500 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
                    />
                  </span>

                  <span className="mt-2.5 max-w-[15rem] font-serif text-sm font-light italic tracking-wide text-muted-foreground/75 transition-all duration-500 sm:translate-y-1 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-visible:translate-y-0 sm:group-focus-visible:opacity-100">
                    Background, notes &amp; convictions
                  </span>
                </Link>
              </MagneticWrapper>
            </div>
          </div>

          <div
            className="editorial-enter relative z-10 flex flex-col items-center pb-7"
            style={{ animationDelay: "520ms" }}
          >
            <a
              id="hero-scroll-cue"
              href="#worlds"
              data-magnetic
              aria-label="Scroll to Dualities section"
              className="group flex flex-col items-center gap-3 text-[0.6rem] uppercase tracking-[0.46em] text-muted-foreground/65 transition-colors duration-500 hover:text-foreground"
            >
              <span>Explore</span>
              <span className="relative h-10 w-px overflow-hidden bg-white/10">
                <span className="animate-scroll-line absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent via-champagne to-transparent" />
              </span>
            </a>
          </div>
        </section>

        {/* =========================================================
            SECTION 01 — DUALITIES [WARM EDITORIAL WHITE]
           ========================================================= */}
        <section
          id="worlds"
          aria-labelledby="worlds-heading"
          className="relative bg-[#f6f4ef] text-[#0d0d0f]"
        >
          <div className="mx-auto max-w-6xl px-6 py-28 md:px-12 md:py-40">
            <div
              data-reveal
              className="mb-16 flex flex-col justify-between gap-8 border-b border-black/10 pb-12 opacity-0 translate-y-6 transition-all duration-1000 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 md:flex-row md:items-end"
            >
              <div>
                <p className="mb-5 flex items-center gap-4 text-[0.65rem] uppercase tracking-[0.48em] text-[#8b693c]">
                  <span>01</span>
                  <span aria-hidden="true" className="h-px w-8 bg-[#8b693c]/45" />
                  <span>Dualities</span>
                </p>
                <h2
                  id="worlds-heading"
                  className="font-serif text-3xl font-light leading-[1.2] tracking-wide text-[#0d0d0f] md:text-5xl"
                >
                  The founder behind the agency.
                  <span className="mt-1 block text-[#0d0d0f]/50">
                    The work behind the name.
                  </span>
                </h2>
              </div>
              <p className="max-w-xs text-xs leading-relaxed tracking-[0.08em] text-[#0d0d0f]/60">
                One studio for client software and web products. One space for
                the writing, videos, and lessons collected along the way.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
              {/* Monolith I: Company */}
              <SpotlightTiltCard
                id="card-company"
                watermark="I"
                theme="light"
                onHoverChange={(h) => setFocusSide(h ? "company" : "none")}
              >
                <a
                  id="card-company-link"
                  href="https://eddievo.co"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic
                  className="group flex h-full flex-col justify-between p-9 md:p-12 focus-visible:outline-none"
                >
                  <div>
                    <div className="mb-12 flex min-h-8 items-center justify-between">
                      <span className="text-[0.62rem] uppercase tracking-[0.45em] text-[#0d0d0f]/55">
                        I &middot; Agency
                      </span>
                      <div className="relative h-8 w-8 opacity-85 transition-all duration-500 group-hover:scale-110 group-hover:opacity-100">
                        <Image
                          src="/ev-logo-white.png"
                          alt="Eddie Vo Company emblem"
                          fill
                          sizes="32px"
                          className="object-contain invert"
                        />
                      </div>
                    </div>

                    <h3 className="mb-4 font-serif text-3xl font-light tracking-wide text-[#0d0d0f] md:text-4xl">
                      Eddie Vo, Company
                    </h3>
                    <p className="max-w-md font-serif text-lg font-light leading-relaxed text-[#0d0d0f]/70">
                      A digital agency designing and building websites, custom
                      software, and mobile apps for teams that care how their
                      product performs.
                    </p>
                  </div>

                  <div className="mt-16 flex items-center justify-between border-t border-black/10 pt-6">
                    <div>
                      <span className="block text-xs uppercase tracking-[0.35em] text-[#0d0d0f] transition-colors duration-300">
                        Visit eddievo.co
                      </span>
                      <span className="mt-1 block text-[0.62rem] uppercase tracking-[0.32em] text-[#0d0d0f]/50">
                        Web, Software &amp; Mobile
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/15 text-sm text-[#0d0d0f]/75 transition-all duration-500 group-hover:border-[#0d0d0f] group-hover:bg-[#0d0d0f] group-hover:text-[#f6f4ef] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    >
                      {"\u2197"}
                    </span>
                  </div>
                </a>
              </SpotlightTiltCard>

              {/* Monolith II: Person */}
              <SpotlightTiltCard
                id="card-person"
                watermark="II"
                theme="light"
                warm
                onHoverChange={(h) => setFocusSide(h ? "person" : "none")}
              >
                <Link
                  id="card-person-link"
                  href="/about"
                  data-magnetic
                  className="group flex h-full flex-col justify-between p-9 md:p-12 focus-visible:outline-none"
                >
                  <div>
                    <div className="mb-12 flex min-h-8 items-center justify-between">
                      <span className="text-[0.62rem] uppercase tracking-[0.45em] text-[#8b693c]">
                        II &middot; Founder
                      </span>
                      <span className="font-serif text-sm italic tracking-[0.25em] text-[#0d0d0f]/55">
                        MCMLXXXVIII
                      </span>
                    </div>

                    <h3 className="mb-4 font-serif text-3xl font-light tracking-wide text-[#0d0d0f] md:text-4xl">
                      Eddie Vo
                    </h3>
                    <p className="max-w-md font-serif text-lg font-light leading-relaxed text-[#0d0d0f]/70">
                      Where I write openly about shipping real work, building
                      local AI tools, running an agency, and the standards I
                      hold myself to.
                    </p>
                  </div>

                  <div className="mt-16 flex items-center justify-between border-t border-black/10 pt-6">
                    <div>
                      <span className="block text-xs uppercase tracking-[0.35em] text-[#0d0d0f] transition-colors duration-300 group-hover:text-[#8b693c]">
                        Read My Story
                      </span>
                      <span className="mt-1 block text-[0.62rem] uppercase tracking-[0.32em] text-[#0d0d0f]/50">
                        Bio &amp; Background
                      </span>
                    </div>
                    <span
                      aria-hidden="true"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-black/15 text-sm text-[#0d0d0f]/75 transition-all duration-500 group-hover:border-[#8b693c] group-hover:bg-[#8b693c] group-hover:text-[#f6f4ef] group-hover:translate-x-1"
                    >
                      {"\u2192"}
                    </span>
                  </div>
                </Link>
              </SpotlightTiltCard>
            </div>
          </div>
        </section>

        {/* =========================================================
            SECTION 02 — JOURNAL / BLOG [OBSIDIAN BLACK]
           ========================================================= */}
        <section
          id="blog"
          aria-labelledby="blog-heading"
          className="relative bg-[#080809]/92 text-foreground"
        >
          <div className="mx-auto max-w-6xl px-6 py-28 md:px-12 md:py-40">
            <div
              data-reveal
              className="mb-16 flex flex-col justify-between gap-8 border-b border-white/[0.08] pb-12 opacity-0 translate-y-6 transition-all duration-1000 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 md:flex-row md:items-end"
            >
              <div>
                <p className="mb-5 flex items-center gap-4 text-[0.65rem] uppercase tracking-[0.48em] text-champagne/90">
                  <span>02</span>
                  <span aria-hidden="true" className="h-px w-8 bg-champagne/40" />
                  <span>Journal</span>
                </p>
                <h2
                  id="blog-heading"
                  className="font-serif text-3xl font-light leading-[1.2] tracking-wide text-foreground md:text-5xl"
                >
                  Field notes on software,
                  <span className="mt-1 block text-foreground/55">
                    design, and running a studio.
                  </span>
                </h2>
              </div>

              <Link
                id="blog-view-all"
                href="/blog"
                data-magnetic
                className="group inline-flex items-center gap-3 self-start border-b border-white/25 pb-2 text-xs uppercase tracking-[0.34em] text-foreground/85 transition-colors duration-300 hover:border-champagne hover:text-champagne md:self-end"
              >
                <span>All Journal Entries</span>
                <span
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:translate-x-1"
                >
                  {"\u2192"}
                </span>
              </Link>
            </div>

            {!featuredPost ? (
              <p className="font-serif text-lg font-light text-foreground/60">
                New entries coming soon.
              </p>
            ) : secondaryPosts.length === 0 ? (
              /* Single-post full-width editorial showcase */
              <SpotlightTiltCard
                id="blog-featured-card"
                watermark={featuredPost.numeral}
                theme="dark"
                warm
              >
                <Link
                  href={`/blog/${featuredPost.slug}`}
                  data-magnetic
                  className="group grid grid-cols-1 focus-visible:outline-none lg:grid-cols-12"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.08] bg-black lg:col-span-7 lg:aspect-auto lg:min-h-[420px] lg:border-b-0 lg:border-r">
                    <Image
                      src={featuredPost.coverImage.src}
                      alt={featuredPost.coverImage.alt}
                      fill
                      sizes="(min-width: 1024px) 620px, 100vw"
                      className="object-cover object-center opacity-90 transition-transform duration-700 ease-out group-hover:scale-[1.04] group-hover:opacity-100"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-t from-[#0b0b0d]/85 via-transparent to-black/30 lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-[#0b0b0d]/45"
                    />
                    <span className="absolute left-6 top-5 bg-[#080809]/75 px-3 py-1.5 text-[0.6rem] uppercase tracking-[0.44em] text-champagne backdrop-blur-sm md:left-8 md:top-6">
                      Latest &middot; {featuredPost.category}
                    </span>
                  </div>

                  <div className="flex flex-col justify-between p-8 md:p-10 lg:col-span-5">
                    <div>
                      <p className="mb-4 text-[0.62rem] uppercase tracking-[0.42em] text-muted-foreground/75">
                        {formatJournalDate(featuredPost.publishedAt)} &middot;{" "}
                        {featuredPost.readingTime}
                      </p>
                      <h3 className="mb-4 font-serif text-3xl font-light leading-[1.2] tracking-wide text-foreground transition-colors duration-300 group-hover:text-champagne sm:text-4xl">
                        {featuredPost.title}
                      </h3>
                      <p className="font-serif text-lg font-light leading-relaxed text-foreground/75">
                        {featuredPost.excerpt}
                      </p>
                    </div>

                    <div className="mt-10 flex items-center justify-between border-t border-white/[0.08] pt-6">
                      <span className="text-xs uppercase tracking-[0.35em] text-foreground/90 transition-colors duration-300 group-hover:text-champagne">
                        Read Essay
                      </span>
                      <span
                        aria-hidden="true"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 text-sm text-foreground/80 transition-all duration-500 group-hover:border-champagne/60 group-hover:text-champagne group-hover:translate-x-1"
                      >
                        {"\u2192"}
                      </span>
                    </div>
                  </div>
                </Link>
              </SpotlightTiltCard>
            ) : (
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
                {/* Lead Featured Essay with Editorial Cover Image */}
                <div className="lg:col-span-7">
                  <SpotlightTiltCard
                    id="blog-featured-card"
                    watermark={featuredPost.numeral}
                    theme="dark"
                    warm
                  >
                    <Link
                      href={`/blog/${featuredPost.slug}`}
                      data-magnetic
                      className="group flex h-full flex-col justify-between focus-visible:outline-none"
                    >
                      <div>
                        <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-white/[0.08] bg-black">
                          <Image
                            src={featuredPost.coverImage.src}
                            alt={featuredPost.coverImage.alt}
                            fill
                            sizes="(min-width: 1024px) 620px, 100vw"
                            className="object-cover object-center opacity-90 transition-transform duration-700 ease-out group-hover:scale-[1.04] group-hover:opacity-100"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-[#0b0b0d] via-transparent to-black/30"
                          />
                          <span className="absolute left-6 top-5 text-[0.6rem] uppercase tracking-[0.44em] text-champagne md:left-8 md:top-6">
                            Featured &middot; {featuredPost.category}
                          </span>
                        </div>

                        <div className="p-8 pb-6 md:p-10 md:pb-8">
                          <p className="mb-4 text-[0.62rem] uppercase tracking-[0.42em] text-muted-foreground/75">
                            {formatJournalDate(featuredPost.publishedAt)}{" "}
                            &middot; {featuredPost.readingTime}
                          </p>
                          <h3 className="mb-4 font-serif text-3xl font-light leading-[1.2] tracking-wide text-foreground transition-colors duration-300 group-hover:text-champagne sm:text-4xl">
                            {featuredPost.title}
                          </h3>
                          <p className="max-w-xl font-serif text-lg font-light leading-relaxed text-foreground/75">
                            {featuredPost.excerpt}
                          </p>
                        </div>
                      </div>

                      <div className="mx-8 mb-8 mt-6 flex items-center justify-between border-t border-white/[0.08] pt-6 md:mx-10 md:mb-10">
                        <span className="text-xs uppercase tracking-[0.35em] text-foreground/90 transition-colors duration-300 group-hover:text-champagne">
                          Read Essay
                        </span>
                        <span
                          aria-hidden="true"
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/12 text-sm text-foreground/80 transition-all duration-500 group-hover:border-champagne/60 group-hover:text-champagne group-hover:translate-x-1"
                        >
                          {"\u2192"}
                        </span>
                      </div>
                    </Link>
                  </SpotlightTiltCard>
                </div>

                {/* Secondary Stacked Entries with Editorial Thumbnails */}
                <div
                  data-reveal
                  className="flex flex-col divide-y divide-white/[0.08] border-y border-white/[0.08] opacity-0 translate-y-6 transition-all duration-1000 delay-150 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 lg:col-span-5"
                >
                  {secondaryPosts.map((post) => (
                    <Link
                      key={post.slug}
                      href={`/blog/${post.slug}`}
                      data-magnetic
                      className="group flex flex-1 flex-col justify-between gap-6 py-8 transition-colors duration-300 focus-visible:outline-none"
                    >
                      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[2px] border border-white/10 bg-black sm:aspect-[4/3] sm:w-36">
                          <Image
                            src={post.coverImage.src}
                            alt={post.coverImage.alt}
                            fill
                            sizes="(min-width: 640px) 144px, 100vw"
                            className="object-cover object-center opacity-85 transition-transform duration-700 ease-out group-hover:scale-105 group-hover:opacity-100"
                          />
                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-black/35 to-transparent"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="mb-3 flex items-center justify-between gap-2 text-[0.6rem] uppercase tracking-[0.4em]">
                            <span className="text-champagne/85">
                              {post.numeral} &middot; {post.category}
                            </span>
                            <span className="text-muted-foreground/70">
                              {post.readingTime}
                            </span>
                          </div>

                          <h3 className="mb-2.5 font-serif text-2xl font-light leading-snug tracking-wide text-foreground transition-colors duration-300 group-hover:text-champagne">
                            {post.title}
                          </h3>
                          <p className="font-serif text-base font-light leading-relaxed text-foreground/65">
                            {post.excerpt}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[0.65rem] uppercase tracking-[0.36em] text-muted-foreground">
                        <span>{formatJournalDate(post.publishedAt)}</span>
                        <span className="text-foreground/80 transition-all duration-300 group-hover:translate-x-1 group-hover:text-champagne">
                          Read {"\u2192"}
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* =========================================================
            SECTION 03 — WATCH / YOUTUBE [WARM EDITORIAL WHITE]
           ========================================================= */}
        <section
          id="watch"
          aria-labelledby="watch-heading"
          className="relative bg-[#f6f4ef] text-[#0d0d0f]"
        >
          {(() => {
            const activeEpisode =
              YOUTUBE_EPISODES.find((ep) => ep.id === activeEpisodeId) ??
              YOUTUBE_EPISODES[0]
            return (
              <div className="mx-auto max-w-6xl px-6 py-28 md:px-12 md:py-40">
                <div
                  data-reveal
                  className="mb-16 flex flex-col justify-between gap-8 border-b border-black/10 pb-12 opacity-0 translate-y-6 transition-all duration-1000 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 md:flex-row md:items-end"
                >
                  <div>
                    <p className="mb-5 flex items-center gap-4 text-[0.65rem] uppercase tracking-[0.48em] text-[#8b693c]">
                      <span>03</span>
                      <span
                        aria-hidden="true"
                        className="h-px w-8 bg-[#8b693c]/45"
                      />
                      <span>YouTube</span>
                    </p>
                    <h2
                      id="watch-heading"
                      className="font-serif text-3xl font-light leading-[1.2] tracking-wide text-[#0d0d0f] md:text-5xl"
                    >
                      Behind the builds,
                      <span className="mt-1 block text-[#0d0d0f]/50">
                        recorded unscripted.
                      </span>
                    </h2>
                  </div>

                  <span className="inline-flex items-center gap-3 self-start border-b border-black/20 pb-2 text-xs uppercase tracking-[0.34em] text-[#0d0d0f]/75 md:self-end">
                    <span>YouTube Channel &middot; Launching Soon</span>
                    <span aria-hidden="true" className="text-[#8b693c]">
                      {"\u2197"}
                    </span>
                  </span>
                </div>

                {/* Featured 16:9 Cinema Frame */}
                <div
                  data-reveal
                  className="mb-10 opacity-0 translate-y-6 transition-all duration-1000 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100"
                >
                  <div className="group relative overflow-hidden rounded-[2px] border border-black/15 bg-[#0b0b0d] text-[#f5f3ef] shadow-[0_24px_60px_rgba(0,0,0,0.14)]">
                    {/* Watchmaker corner ticks */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3 top-3 z-20 h-3 w-3 border-l border-t border-champagne/60"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute right-3 top-3 z-20 h-3 w-3 border-r border-t border-champagne/60"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3 left-3 z-20 h-3 w-3 border-b border-l border-champagne/60"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3 right-3 z-20 h-3 w-3 border-b border-r border-champagne/60"
                    />

                    <div className="relative aspect-[16/9] w-full overflow-hidden">
                      {/* Atmospheric monochrome still backdrop */}
                      <Image
                        src="/eddie-vo.jpg"
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 1056px, 100vw"
                        className="object-cover object-[center_22%] opacity-30 transition-transform duration-1000 ease-out group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-[#080809] via-[#080809]/45 to-[#080809]/70"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 [background:radial-gradient(65%_65%_at_50%_45%,transparent_10%,rgba(8,8,9,0.75)_100%)]"
                      />

                      {/* Top bar inside cinema stage */}
                      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between px-6 py-5 text-[0.62rem] uppercase tracking-[0.42em] md:px-10 md:py-7">
                        <span className="text-champagne">
                          {activeEpisode.episode} &middot;{" "}
                          {activeEpisode.category}
                        </span>
                        <span className="tabular-nums text-white/65">
                          {activeEpisode.duration}
                        </span>
                      </div>

                      {/* Centered Play Emblem */}
                      <div className="absolute inset-0 z-10 flex items-center justify-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/30 bg-black/50 backdrop-blur-md transition-all duration-500 group-hover:scale-110 group-hover:border-champagne group-hover:bg-champagne/15 md:h-20 md:w-20">
                          <span
                            aria-hidden="true"
                            className="ml-1 inline-block h-0 w-0 border-y-[7px] border-l-[12px] border-y-transparent border-l-white transition-colors duration-300 group-hover:border-l-champagne md:border-y-[8px] md:border-l-[14px]"
                          />
                        </div>
                      </div>

                      {/* Bottom editorial caption */}
                      <div className="absolute inset-x-0 bottom-0 z-10 flex flex-col justify-between gap-4 px-6 pb-6 md:flex-row md:items-end md:px-10 md:pb-9">
                        <div className="max-w-2xl">
                          <h3 className="font-serif text-2xl font-light leading-snug tracking-wide text-white sm:text-3xl md:text-4xl">
                            {activeEpisode.title}
                          </h3>
                          <p className="mt-2.5 hidden max-w-xl font-serif text-base font-light leading-relaxed text-white/70 sm:block">
                            {activeEpisode.summary}
                          </p>
                        </div>
                        <span className="shrink-0 text-[0.62rem] uppercase tracking-[0.38em] text-champagne/90">
                          Preview Placeholder
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Episode Selector Strip */}
                <div
                  data-reveal
                  className="grid grid-cols-1 gap-6 opacity-0 translate-y-6 transition-all duration-1000 delay-150 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 sm:grid-cols-2 lg:grid-cols-4"
                >
                  {YOUTUBE_EPISODES.map((ep) => {
                    const isSelected = ep.id === activeEpisode.id
                    return (
                      <button
                        key={ep.id}
                        id={ep.id}
                        type="button"
                        data-magnetic
                        onClick={() => setActiveEpisodeId(ep.id)}
                        className={`group flex cursor-pointer flex-col border p-5 text-left transition-all duration-500 focus-visible:outline-none ${
                          isSelected
                            ? "border-[#8b693c] bg-white shadow-[0_6px_24px_rgba(0,0,0,0.06)]"
                            : "border-black/10 bg-white/55 hover:border-black/30 hover:bg-white/90"
                        }`}
                      >
                        <div className="mb-4 flex items-center justify-between text-[0.6rem] uppercase tracking-[0.4em]">
                          <span
                            className={
                              isSelected
                                ? "text-[#8b693c]"
                                : "text-[#0d0d0f]/55"
                            }
                          >
                            {ep.episode} &middot; {ep.category}
                          </span>
                          <span className="tabular-nums text-[#0d0d0f]/45">
                            {ep.duration}
                          </span>
                        </div>

                        <p className="font-serif text-lg font-light leading-snug tracking-wide text-[#0d0d0f] transition-colors duration-300 group-hover:text-[#8b693c]">
                          {ep.title}
                        </p>

                        <span
                          aria-hidden="true"
                          className={`mt-5 block h-px origin-left transition-transform duration-500 ${
                            isSelected
                              ? "scale-x-100 bg-[#8b693c]"
                              : "scale-x-0 bg-black/30 group-hover:scale-x-50"
                          }`}
                        />
                      </button>
                    )
                  })}
                </div>
              </div>
            )
          })()}
        </section>

        {/* =========================================================
            SECTION 04 — ETHOS [OBSIDIAN BLACK]
           ========================================================= */}
        <section
          id="ethos"
          aria-labelledby="ethos-heading"
          className="relative bg-[#080809]/92 text-foreground"
        >
          <div className="mx-auto max-w-6xl px-6 py-28 md:px-12 md:py-40">
            <div
              data-reveal
              className="mb-24 max-w-4xl opacity-0 translate-y-6 transition-all duration-1000 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100"
            >
              <p
                id="ethos-heading"
                className="mb-8 flex items-center gap-4 text-[0.65rem] uppercase tracking-[0.48em] text-champagne/90"
              >
                <span>04</span>
                <span aria-hidden="true" className="h-px w-8 bg-champagne/40" />
                <span>Standards</span>
              </p>
              <figure className="border-l border-champagne/35 pl-7 md:pl-12">
                <blockquote className="font-serif text-3xl font-light leading-[1.35] tracking-wide text-foreground/95 sm:text-4xl md:text-[2.75rem]">
                  &ldquo;Good work doesn&apos;t need to shout. Build things that
                  load fast, hold up under pressure, and still look sharp five
                  years from now.&rdquo;
                </blockquote>
                <figcaption className="mt-6 text-[0.65rem] uppercase tracking-[0.42em] text-muted-foreground/70">
                  &mdash; Eddie Vo &middot; Operating Standards
                </figcaption>
              </figure>
            </div>

            <div
              data-reveal
              className="divide-y divide-white/[0.08] border-y border-white/[0.08] opacity-0 translate-y-6 transition-all duration-1000 delay-150 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100"
            >
              {PRINCIPLES.map((item, idx) => {
                const isOpen = activePrinciple === idx
                return (
                  <div key={item.id} className="group relative">
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-x-0 top-0 h-px origin-left bg-gradient-to-r from-champagne/85 via-champagne/30 to-transparent transition-transform duration-700 ${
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
                      className="flex w-full cursor-pointer flex-col gap-4 py-9 text-left transition-colors duration-300 focus-visible:outline-none md:flex-row md:items-baseline md:justify-between md:py-11"
                    >
                      <div className="flex items-baseline gap-6 md:w-5/12">
                        <span
                          className={`w-8 font-serif text-sm italic tracking-widest transition-colors duration-500 ${
                            isOpen ? "text-champagne" : "text-champagne/55"
                          }`}
                        >
                          {item.numeral}
                        </span>
                        <span
                          className={`font-serif text-2xl font-light tracking-wide transition-all duration-500 md:text-3xl ${
                            isOpen
                              ? "translate-x-1 text-foreground"
                              : "text-foreground/75 group-hover:translate-x-1 group-hover:text-foreground"
                          }`}
                        >
                          {item.title}
                        </span>
                      </div>

                      <div className="flex items-start justify-between gap-6 pl-14 md:w-7/12 md:pl-0">
                        <div className="flex-1">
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

                        <span
                          aria-hidden="true"
                          className="relative mt-1.5 hidden h-3 w-3 shrink-0 sm:block"
                        >
                          <span
                            className={`absolute inset-x-0 top-1/2 h-px -translate-y-1/2 transition-colors duration-500 ${
                              isOpen ? "bg-champagne" : "bg-white/30"
                            }`}
                          />
                          <span
                            className={`absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-white/30 transition-transform duration-500 ${
                              isOpen ? "scale-y-0" : "scale-y-100"
                            }`}
                          />
                        </span>
                      </div>
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* =========================================================
            SECTION 05 — CORRESPONDENCE [WARM EDITORIAL WHITE]
           ========================================================= */}
        <section
          id="correspondence"
          aria-labelledby="correspondence-heading"
          className="relative bg-[#f6f4ef] text-[#0d0d0f]"
        >
          <div className="mx-auto max-w-4xl px-6 py-28 text-center md:px-12 md:py-40">
            <div
              data-reveal
              className="flex flex-col items-center opacity-0 translate-y-6 transition-all duration-1000 data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100"
            >
              <span
                aria-hidden="true"
                className="mb-10 h-12 w-px bg-gradient-to-b from-transparent via-[#8b693c]/55 to-transparent"
              />
              <p className="mb-5 text-[0.65rem] uppercase tracking-[0.48em] text-[#8b693c]">
                05 &mdash; Contact
              </p>
              <h2
                id="correspondence-heading"
                className="font-serif text-3xl font-light tracking-wide text-[#0d0d0f] sm:text-4xl md:text-5xl"
              >
                Have something worth building?
              </h2>
              <p className="mt-5 max-w-md font-serif text-lg font-light leading-relaxed text-[#0d0d0f]/65">
                For agency work, software &amp; web projects, or a direct note
                &mdash; reach out anytime.
              </p>

              <div className="mt-12">
                <MagneticWrapper>
                  <button
                    id="copy-email-btn"
                    type="button"
                    data-magnetic
                    onClick={handleCopyEmail}
                    className="group relative inline-flex min-h-12 cursor-pointer items-center gap-4 border border-black/20 bg-white/80 px-8 py-3.5 text-xs uppercase tracking-[0.36em] text-[#0d0d0f] transition-all duration-500 hover:border-[#0d0d0f] hover:bg-[#0d0d0f] hover:text-[#f6f4ef] focus-visible:border-[#8b693c] focus-visible:outline-none"
                  >
                    <span>
                      {copiedEmail ? "Copied to clipboard" : "hello@eddievo.com"}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-[#8b693c] transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-champagne"
                    >
                      {copiedEmail ? "\u2713" : "\u2197"}
                    </span>
                  </button>
                </MagneticWrapper>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* =========================================================
          FOOTER — Whisper-Quiet Editorial Colophon [OBSIDIAN BLACK]
         ========================================================= */}
      <footer className="relative z-10 border-t border-white/[0.08] bg-[#060607]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-8 px-6 py-12 md:flex-row md:px-12">
          <div className="relative h-7 w-36 opacity-85">
            <Image
              src="/eddie-vo-signature.png"
              alt="Eddie Vo signature"
              fill
              sizes="144px"
              className="object-contain md:object-left"
            />
          </div>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap items-center justify-center gap-8 text-[0.65rem] uppercase tracking-[0.34em] text-muted-foreground"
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
              id="footer-link-journal"
              href="/blog"
              data-magnetic
              className="transition-colors duration-300 hover:text-foreground"
            >
              Journal {"\u2192"}
            </Link>
            <Link
              id="footer-link-about"
              href="/about"
              data-magnetic
              className="transition-colors duration-300 hover:text-foreground"
            >
              Biography {"\u2192"}
            </Link>
          </nav>

          <p className="flex items-center gap-3 text-[0.62rem] uppercase tracking-[0.4em] text-muted-foreground/65">
            <span>&copy; {new Date().getFullYear()}</span>
            <span>Eddie Vo &middot; Est. MCMLXXXVIII</span>
          </p>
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
  style,
}: {
  children: ReactNode
  className?: string
  style?: React.CSSProperties
}) {
  const ref = useRef<HTMLDivElement>(null)

  const onMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    const dx = (e.clientX - cx) * 0.14
    const dy = (e.clientY - cy) * 0.16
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
      style={style}
      className={`transition-transform duration-300 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  )
}

/**
 * 3D Perspective Tilt + Radial Cursor-Spotlight Monolith Card supporting dark & light editorial surfaces.
 */
function SpotlightTiltCard({
  id,
  children,
  watermark,
  theme = "dark",
  warm = false,
  onHoverChange,
}: {
  id: string
  children: ReactNode
  watermark: string
  theme?: "dark" | "light"
  warm?: boolean
  onHoverChange?: (hovered: boolean) => void
}) {
  const cardRef = useRef<HTMLDivElement>(null)
  const glowRef = useRef<HTMLDivElement>(null)

  const isLight = theme === "light"

  const handleMove = (e: ReactMouseEvent<HTMLDivElement>) => {
    const card = cardRef.current
    if (!card) return
    const rect = card.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const px = x / Math.max(rect.width, 1)
    const py = y / Math.max(rect.height, 1)

    const rotX = (0.5 - py) * 5.5
    const rotY = (px - 0.5) * 7.0
    card.style.transform = `perspective(1200px) rotateX(${rotX.toFixed(
      2,
    )}deg) rotateY(${rotY.toFixed(2)}deg) translateY(-3px)`

    if (glowRef.current) {
      if (isLight) {
        const rgb = warm ? "139, 105, 60" : "13, 13, 15"
        glowRef.current.style.background = `radial-gradient(480px circle at ${x.toFixed(
          0,
        )}px ${y.toFixed(0)}px, rgba(${rgb}, 0.075), transparent 65%)`
      } else {
        const rgb = warm ? "214, 178, 124" : "220, 230, 245"
        glowRef.current.style.background = `radial-gradient(480px circle at ${x.toFixed(
          0,
        )}px ${y.toFixed(0)}px, rgba(${rgb}, 0.13), transparent 65%)`
      }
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
        "perspective(1200px) rotateX(0deg) rotateY(0deg) translateY(0px)"
    }
    if (glowRef.current) glowRef.current.style.opacity = "0"
  }

  const surfaceClasses = isLight
    ? "border-black/10 bg-white/80 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:border-black/25"
    : "border-white/[0.09] bg-gradient-to-b from-white/[0.035] to-black/70 backdrop-blur-md hover:border-white/20"

  const tickColor = isLight
    ? warm
      ? "border-[#8b693c]/45 group-hover/card:border-[#8b693c]"
      : "border-black/25 group-hover/card:border-black/70"
    : warm
      ? "border-champagne/40 group-hover/card:border-champagne/80"
      : "border-white/25 group-hover/card:border-white/60"

  const watermarkColor = isLight ? "text-black/[0.035]" : "text-white/[0.028]"

  return (
    <div
      id={id}
      ref={cardRef}
      data-reveal
      onMouseMove={handleMove}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      className={`group/card relative overflow-hidden rounded-[2px] border opacity-0 translate-y-6 transition-[transform,border-color,opacity] duration-500 ease-out data-[revealed=true]:translate-y-0 data-[revealed=true]:opacity-100 will-change-transform ${surfaceClasses}`}
    >
      {/* Watchmaker architectural corner ticks */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute left-0 top-0 h-2.5 w-2.5 border-l border-t transition-colors duration-500 ${tickColor}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute right-0 top-0 h-2.5 w-2.5 border-r border-t transition-colors duration-500 ${tickColor}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 left-0 h-2.5 w-2.5 border-b border-l transition-colors duration-500 ${tickColor}`}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute bottom-0 right-0 h-2.5 w-2.5 border-b border-r transition-colors duration-500 ${tickColor}`}
      />

      {/* Oversized faint serif watermark numeral */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-10 right-6 select-none font-serif text-[10rem] font-light leading-none transition-transform duration-700 group-hover/card:-translate-y-2 ${watermarkColor}`}
      >
        {watermark}
      </span>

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
        ringRef.current.style.opacity = visible ? (hovered ? "0.85" : "0.38") : "0"
        ringRef.current.style.transform = `translate3d(${rx.toFixed(
          1,
        )}px, ${ry.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale})`
      }
      if (dotRef.current) {
        dotRef.current.style.opacity = visible ? (hovered ? "0" : "0.8") : "0"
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
