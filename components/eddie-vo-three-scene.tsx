"use client"

import { useEffect, useRef, useState } from "react"
import * as THREE from "three"

export type HeroFocusSide = "none" | "company" | "person"

type EddieVoThreeSceneProps = {
  focusSide: HeroFocusSide
  /** The hero stage hides this canvas until the page scrolls, so drawing can pause */
  heroCovers?: boolean
}

const STAGE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const STAGE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  uniform float uTime;
  uniform vec2 uPointer;     // [0, 1] smooth cursor UV
  uniform vec2 uResolution;
  uniform float uSideBias;   // -1 = company (platinum), 0 = neutral, +1 = person (champagne)
  uniform float uClickTime;
  uniform vec2 uClickPos;
  uniform float uScroll;     // [0, 1] normalized page scroll

  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = rot * p * 2.02 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (vUv - 0.5) * vec2(aspect, 1.0);
    vec2 ptr = (uPointer - 0.5) * vec2(aspect, 1.0);

    // Click shockwave distortion
    float elapsed = uTime - uClickTime;
    float waveGlow = 0.0;
    vec2 waveWarp = vec2(0.0);
    if (elapsed > 0.0 && elapsed < 2.2) {
      vec2 clk = (uClickPos - 0.5) * vec2(aspect, 1.0);
      vec2 d = p - clk;
      float dist = length(d);
      float radius = elapsed * 0.85;
      float ring = exp(-pow((dist - radius) * 11.0, 2.0));
      float decay = exp(-elapsed * 1.9);
      vec2 dir = dist > 0.001 ? d / dist : vec2(0.0);
      waveWarp = dir * ring * decay * 0.06;
      waveGlow = ring * decay;
    }

    // Domain-warped volumetric noir silk / atmospheric smoke
    float t = uTime * 0.09;
    vec2 q = vec2(
      fbm(p * 1.7 + waveWarp + vec2(0.0, t)),
      fbm(p * 1.7 + waveWarp + vec2(5.2, -t * 0.8))
    );
    vec2 r = vec2(
      fbm(p * 2.2 + 2.4 * q + vec2(1.7 - ptr.x * 0.35, 9.2 - ptr.y * 0.35 + t * 0.7)),
      fbm(p * 2.2 + 2.4 * q + vec2(8.3 + ptr.x * 0.25, 2.8 - t * 0.5))
    );
    float silk = fbm(p * 1.8 + 2.2 * r);

    // Overhead volumetric studio beam bending subtly toward cursor
    vec2 beamOrigin = vec2(ptr.x * 0.22 + uSideBias * 0.16, 0.72);
    vec2 toPix = p - beamOrigin;
    float angle = atan(toPix.x, -toPix.y);
    float beamCone = exp(-pow(angle * 2.1, 2.0)) * smoothstep(1.55, 0.05, length(toPix));

    // Cursor radial aura light
    float cursorDist = length(p - ptr);
    float cursorSpot = exp(-cursorDist * cursorDist * 3.4);

    // Curated monochrome + champagne / platinum palette (zero purple/neon)
    vec3 neutralLight = vec3(0.86, 0.83, 0.77);
    vec3 platinumLight = vec3(0.76, 0.84, 0.94);
    vec3 champagneLight = vec3(0.94, 0.77, 0.54);

    vec3 activeTint = uSideBias > 0.0
      ? mix(neutralLight, champagneLight, uSideBias)
      : mix(neutralLight, platinumLight, -uSideBias);

    float density = smoothstep(0.26, 0.88, silk);
    vec3 col = vec3(0.014, 0.014, 0.016);
    col += activeTint * density * (0.032 + 0.14 * beamCone + 0.14 * cursorSpot);
    col += activeTint * cursorSpot * 0.048;
    col += activeTint * waveGlow * (0.14 + 0.12 * density);

    // Subtle film grain to prevent banding on dark OLED displays
    float grain = (hash(vUv * uResolution + fract(uTime * 13.7)) - 0.5) * 0.016;
    col += grain;

    // Gentle dimming as user scrolls into editorial reading sections
    col *= mix(1.0, 0.72, clamp(uScroll, 0.0, 1.0));

    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`

const PARTICLE_VERTEX_SHADER = /* glsl */ `
  attribute float aSize;
  attribute float aKind;
  attribute float aPhase;

  uniform float uTime;
  uniform float uPixelRatio;

  varying float vKind;
  varying float vAlpha;

  void main() {
    vKind = aKind;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depthScale = clamp(3.8 / max(-mvPosition.z, 0.8), 0.4, 3.4);
    float twinkle = 0.58 + 0.42 * sin(uTime * (aKind > 0.5 ? 2.0 : 1.05) + aPhase * 6.2831);
    vAlpha = twinkle * (aKind > 0.5 ? 0.76 : 0.34);

    gl_PointSize = aSize * depthScale * uPixelRatio;
  }
`

const PARTICLE_FRAGMENT_SHADER = /* glsl */ `
  varying float vKind;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;

    float core = smoothstep(0.5, 0.0, dist);
    float glow = pow(core, vKind > 0.5 ? 1.75 : 2.35);

    vec3 dustColor = vec3(0.90, 0.90, 0.92);
    vec3 champagneEmber = mix(vec3(0.78, 0.46, 0.20), vec3(0.98, 0.84, 0.62), core);
    vec3 color = vKind > 0.5 ? champagneEmber : dustColor;

    gl_FragColor = vec4(color, glow * vAlpha);
  }
`

export function EddieVoThreeScene({ focusSide, heroCovers = false }: EddieVoThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const focusSideRef = useRef<HeroFocusSide>(focusSide)
  const heroCoversRef = useRef(heroCovers)
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    focusSideRef.current = focusSide
  }, [focusSide])

  useEffect(() => {
    heroCoversRef.current = heroCovers
  }, [heroCovers])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
    if (motionQuery.matches) return

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      })
    } catch {
      return
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.autoClear = false
    renderer.domElement.className = "block h-full w-full"
    container.appendChild(renderer.domElement)

    // Background fullscreen shader pass
    const bgScene = new THREE.Scene()
    const bgCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    const stageUniforms = {
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.58) },
      uResolution: { value: new THREE.Vector2(1024, 768) },
      uSideBias: { value: 0 },
      uClickTime: { value: -10 },
      uClickPos: { value: new THREE.Vector2(0.5, 0.5) },
      uScroll: { value: 0 },
    }
    const bgGeo = new THREE.PlaneGeometry(2, 2)
    const bgMat = new THREE.ShaderMaterial({
      vertexShader: STAGE_VERTEX_SHADER,
      fragmentShader: STAGE_FRAGMENT_SHADER,
      uniforms: stageUniforms,
      depthTest: false,
      depthWrite: false,
    })
    bgScene.add(new THREE.Mesh(bgGeo, bgMat))

    // Foreground 3D architectural rings & depth-of-field particles
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 30)
    camera.position.set(0, 0, 5.2)

    const ringsGroup = new THREE.Group()
    ringsGroup.position.set(0, 0.1, -1.2)
    scene.add(ringsGroup)

    const createRing = (radius: number, opacity: number, color: number) => {
      const segments = 160
      const pts: THREE.Vector3[] = []
      for (let i = 0; i < segments; i++) {
        const theta = (i / segments) * Math.PI * 2
        pts.push(new THREE.Vector3(Math.cos(theta) * radius, Math.sin(theta) * radius, 0))
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts)
      const mat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity,
      })
      return { line: new THREE.LineLoop(geo, mat), geo, mat }
    }

    const outerRing = createRing(2.45, 0.065, 0xe6dcc8)
    outerRing.line.rotation.set(0.42, -0.24, 0)
    ringsGroup.add(outerRing.line)

    const innerRing = createRing(1.82, 0.04, 0xffffff)
    innerRing.line.rotation.set(-0.28, 0.38, 0.4)
    ringsGroup.add(innerRing.line)

    const particleCount = 140
    const positions = new Float32Array(particleCount * 3)
    const velocities = new Float32Array(particleCount * 3)
    const sizes = new Float32Array(particleCount)
    const kinds = new Float32Array(particleCount)
    const phases = new Float32Array(particleCount)

    const resetParticle = (i: number, randomY: boolean) => {
      const isEmber = Math.random() < 0.2
      const i3 = i * 3
      positions[i3] = (Math.random() - 0.5) * 10.0
      positions[i3 + 1] = randomY ? (Math.random() - 0.5) * 7.0 : -3.6 - Math.random() * 0.6
      positions[i3 + 2] = -2.6 + Math.random() * 4.5

      velocities[i3] = (Math.random() - 0.5) * (isEmber ? 0.0028 : 0.0018)
      velocities[i3 + 1] = 0.0018 + Math.random() * (isEmber ? 0.0044 : 0.0026)
      velocities[i3 + 2] = (Math.random() - 0.5) * 0.0012

      sizes[i] = isEmber ? 5.2 + Math.random() * 7.0 : 2.2 + Math.random() * 4.0
      kinds[i] = isEmber ? 1 : 0
      phases[i] = Math.random()
    }

    for (let i = 0; i < particleCount; i++) {
      resetParticle(i, true)
    }

    const particleGeo = new THREE.BufferGeometry()
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3))
    particleGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1))
    particleGeo.setAttribute("aKind", new THREE.BufferAttribute(kinds, 1))
    particleGeo.setAttribute("aPhase", new THREE.BufferAttribute(phases, 1))

    const particleUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: dpr },
    }

    const particleMat = new THREE.ShaderMaterial({
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      uniforms: particleUniforms,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const particlesPoints = new THREE.Points(particleGeo, particleMat)
    scene.add(particlesPoints)

    const updateSize = () => {
      const width = container.clientWidth || window.innerWidth
      const height = container.clientHeight || window.innerHeight
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2)

      renderer.setPixelRatio(nextDpr)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()

      stageUniforms.uResolution.value.set(width * nextDpr, height * nextDpr)
      particleUniforms.uPixelRatio.value = nextDpr
    }

    updateSize()
    setIsReady(true)

    const targetPointer = new THREE.Vector2(0, 0.15)
    const smoothPointer = new THREE.Vector2(0, 0.15)
    const pointerWorld = new THREE.Vector3(0, 0, 0)
    const pulseOrigin = new THREE.Vector3(0, 0, 0)
    let pointerActive = false
    let pulseStrength = 0
    let smoothSideBias = 0
    let targetScroll = 0
    let smoothScroll = 0

    const updatePointer = (clientX: number, clientY: number) => {
      const w = window.innerWidth || 1
      const h = window.innerHeight || 1
      pointerActive = true
      const nx = (clientX / w) * 2 - 1
      const ny = -((clientY / h) * 2 - 1)
      targetPointer.set(
        THREE.MathUtils.clamp(nx, -1, 1),
        THREE.MathUtils.clamp(ny, -1, 1),
      )
    }

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY)
    }

    const onPointerDown = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY)
      stageUniforms.uClickPos.value.set(
        targetPointer.x * 0.5 + 0.5,
        targetPointer.y * 0.5 + 0.5,
      )
      stageUniforms.uClickTime.value = stageUniforms.uTime.value
      pulseOrigin.set(targetPointer.x * 3.4, targetPointer.y * 2.1, 0)
      pulseStrength = 1.0
    }

    const onPointerLeave = () => {
      pointerActive = false
    }

    const onScroll = () => {
      const vh = window.innerHeight || 1
      targetScroll = Math.min(1.5, window.scrollY / (vh * 1.1))
    }

    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerdown", onPointerDown, { passive: true })
    document.addEventListener("mouseleave", onPointerLeave)
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", updateSize)
    onScroll()

    let raf = 0
    let disposed = false
    const clock = new THREE.Clock()
    const goalPointer = new THREE.Vector2(0, 0)

    const animate = () => {
      if (disposed) return
      raf = requestAnimationFrame(animate)
      if (heroCoversRef.current && window.scrollY < 4) return
      const dt = Math.min(clock.getDelta(), 0.05)
      const elapsed = clock.elapsedTime

      if (pointerActive) {
        goalPointer.copy(targetPointer)
      } else {
        goalPointer.set(
          Math.sin(elapsed * 0.55) * 0.35,
          0.12 + Math.cos(elapsed * 0.4) * 0.18,
        )
      }

      smoothPointer.lerp(goalPointer, 1 - Math.exp(-dt * 5.5))
      smoothScroll = THREE.MathUtils.lerp(smoothScroll, targetScroll, 1 - Math.exp(-dt * 6.0))

      const desiredBias =
        focusSideRef.current === "company"
          ? -1
          : focusSideRef.current === "person"
            ? 1
            : 0
      smoothSideBias = THREE.MathUtils.lerp(
        smoothSideBias,
        desiredBias,
        1 - Math.exp(-dt * 4.2),
      )

      stageUniforms.uTime.value = elapsed
      stageUniforms.uPointer.value.set(
        smoothPointer.x * 0.5 + 0.5,
        smoothPointer.y * 0.5 + 0.5,
      )
      stageUniforms.uSideBias.value = smoothSideBias
      stageUniforms.uScroll.value = Math.min(1, smoothScroll)

      camera.position.x = THREE.MathUtils.lerp(
        camera.position.x,
        smoothPointer.x * 0.25 + smoothSideBias * 0.18,
        0.08,
      )
      camera.position.y = THREE.MathUtils.lerp(
        camera.position.y,
        smoothPointer.y * 0.16 - smoothScroll * 0.55,
        0.08,
      )
      camera.lookAt(0, -smoothScroll * 0.35, 0)

      outerRing.line.rotation.z = elapsed * 0.032
      outerRing.line.rotation.x = 0.42 + smoothPointer.y * 0.14 + smoothScroll * 0.25
      outerRing.line.rotation.y = -0.24 + smoothPointer.x * 0.16 + smoothSideBias * 0.2

      innerRing.line.rotation.z = -elapsed * 0.048
      innerRing.line.rotation.x = -0.28 - smoothPointer.y * 0.12 - smoothScroll * 0.2
      innerRing.line.rotation.y = 0.38 + smoothPointer.x * 0.14 - smoothSideBias * 0.16

      pointerWorld.set(smoothPointer.x * 3.4, smoothPointer.y * 2.1 - smoothScroll * 0.4, 0.4)
      pulseStrength = Math.max(0, pulseStrength - dt * 1.35)

      const posAttr = particleGeo.getAttribute("position") as THREE.BufferAttribute
      const arr = posAttr.array as Float32Array
      for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3
        let px = arr[i3] + velocities[i3] + Math.sin(elapsed * 0.65 + phases[i] * 12.0) * 0.0012
        let py = arr[i3 + 1] + velocities[i3 + 1]
        let pz = arr[i3 + 2] + velocities[i3 + 2]

        const dx = px - pointerWorld.x
        const dy = py - pointerWorld.y
        const distSq = dx * dx + dy * dy
        if (distSq < 3.0 && distSq > 0.0004) {
          const dist = Math.sqrt(distSq)
          const force = (1.0 - dist / 1.73) * 0.01
          px += (dx / dist) * force * 0.6 - (dy / dist) * force * 0.58
          py += (dy / dist) * force * 0.6 + (dx / dist) * force * 0.58
        }

        if (pulseStrength > 0.01) {
          const cdx = px - pulseOrigin.x
          const cdy = py - pulseOrigin.y
          const cDist = Math.sqrt(cdx * cdx + cdy * cdy) + 0.001
          if (cDist < 3.8) {
            const wave = (1.0 - cDist / 3.8) * pulseStrength * 0.05
            px += (cdx / cDist) * wave
            py += (cdy / cDist) * wave
          }
        }

        if (py > 3.8 || px < -5.4 || px > 5.4) {
          resetParticle(i, false)
        } else {
          arr[i3] = px
          arr[i3 + 1] = py
          arr[i3 + 2] = pz
        }
      }
      posAttr.needsUpdate = true
      particleUniforms.uTime.value = elapsed

      renderer.clear()
      renderer.render(bgScene, bgCamera)
      renderer.clearDepth()
      renderer.render(scene, camera)
    }

    const startLoop = () => {
      if (!raf && !document.hidden && !motionQuery.matches) {
        clock.start()
        raf = requestAnimationFrame(animate)
      }
    }

    const stopLoop = () => {
      if (raf) {
        cancelAnimationFrame(raf)
        raf = 0
      }
    }

    const onVisibilityChange = () => {
      if (document.hidden) stopLoop()
      else startLoop()
    }

    const onMotionChange = () => {
      if (motionQuery.matches) {
        stopLoop()
        setIsReady(false)
      } else {
        setIsReady(true)
        startLoop()
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange)
    motionQuery.addEventListener("change", onMotionChange)
    startLoop()

    return () => {
      disposed = true
      stopLoop()
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerdown", onPointerDown)
      document.removeEventListener("mouseleave", onPointerLeave)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", updateSize)
      document.removeEventListener("visibilitychange", onVisibilityChange)
      motionQuery.removeEventListener("change", onMotionChange)

      bgGeo.dispose()
      bgMat.dispose()
      outerRing.geo.dispose()
      outerRing.mat.dispose()
      innerRing.geo.dispose()
      innerRing.mat.dispose()
      particleGeo.dispose()
      particleMat.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 transition-opacity duration-1000 ${
        isReady ? "opacity-100" : "opacity-0"
      }`}
    />
  )
}
