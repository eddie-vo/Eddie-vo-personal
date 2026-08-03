"use client"

import { useEffect, useRef } from "react"

type Particle = {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  life: number
  maxLife: number
  kind: "dust" | "ember"
}

function createParticle(w: number, h: number, kind?: Particle["kind"]): Particle {
  const isEmber = kind === "ember" || (kind == null && Math.random() < 0.08)
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    r: isEmber ? 0.6 + Math.random() * 1.4 : 0.4 + Math.random() * 1.8,
    vx: (Math.random() - 0.5) * (isEmber ? 0.18 : 0.12),
    vy: -(0.08 + Math.random() * (isEmber ? 0.35 : 0.22)),
    life: Math.random(),
    maxLife: 0.55 + Math.random() * 0.45,
    kind: isEmber ? "ember" : "dust",
  }
}

export function AmbientParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext("2d", { alpha: true })
    if (!ctx) return

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduced) return

    let raf = 0
    let particles: Particle[] = []
    let w = 0
    let h = 0
    let dpr = 1

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = Math.floor(w * dpr)
      canvas.height = Math.floor(h * dpr)
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const count = Math.min(90, Math.floor((w * h) / 18000))
      particles = Array.from({ length: count }, () => createParticle(w, h))
    }

    const draw = () => {
      ctx.clearRect(0, 0, w, h)

      for (const p of particles) {
        p.x += p.vx + Math.sin(p.life * 6 + p.y * 0.01) * 0.05
        p.y += p.vy
        p.life += 0.0025

        if (p.y < -10 || p.x < -20 || p.x > w + 20 || p.life > p.maxLife) {
          Object.assign(p, createParticle(w, h, p.kind))
          p.y = h + 10
          p.life = 0
        }

        const fade = Math.sin((p.life / p.maxLife) * Math.PI)
        const alpha = fade * (p.kind === "ember" ? 0.55 : 0.28)

        if (p.kind === "ember") {
          const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5)
          glow.addColorStop(0, `rgba(255, 170, 90, ${alpha})`)
          glow.addColorStop(0.45, `rgba(200, 70, 40, ${alpha * 0.45})`)
          glow.addColorStop(1, "rgba(0,0,0,0)")
          ctx.fillStyle = glow
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2)
          ctx.fill()

          ctx.fillStyle = `rgba(255, 220, 180, ${alpha})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.fillStyle = `rgba(230, 230, 235, ${alpha})`
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      raf = requestAnimationFrame(draw)
    }

    resize()
    raf = requestAnimationFrame(draw)
    window.addEventListener("resize", resize)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("resize", resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[5] mix-blend-screen"
    />
  )
}
