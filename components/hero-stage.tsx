"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import type { HeroFocusSide } from "@/components/eddie-vo-three-scene"
import { loadSplats, type SplatCloud } from "@/lib/hero-splats"

/**
 * The 3D hero: a Gaussian-splat portrait standing in a stage lit and rendered in Blender.
 *
 * The stage was rendered once per light rig (core, cool, warm). The rigs are summed in the
 * shader, so moving light between the two portals is real light transport, not a tint.
 * Sources and rebuild steps: scripts/hero/README.md
 */

const PORTRAIT_URL = "/hero/portrait-v1.evs"
const PLATE_URLS = {
  uCore: "/hero/stage-core-v1.webp",
  uCool: "/hero/stage-cool-v1.webp",
  uWarm: "/hero/stage-warm-v1.webp",
  uDepth: "/hero/stage-depth-v1.webp",
}

/** Must match scripts/hero/stage.py */
const CAMERA_DISTANCE = 5.2
const PLATE_ASPECT = 2.3
const PLATE_OVERSCAN = 1.12

/** How far the splat holds up before the missing sides show */
const MAX_YAW = THREE.MathUtils.degToRad(19)
const MAX_PITCH = THREE.MathUtils.degToRad(6)
const HOVER_YAW = THREE.MathUtils.degToRad(9)

const FORM_SECONDS = 3.1

const BACKDROP_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const BACKDROP_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uCore, uCool, uWarm, uDepth;
  uniform vec2 uPlateScale;   // screen NDC to plate NDC
  uniform vec2 uPlateShift;
  uniform vec2 uParallax;
  uniform vec3 uLevels;       // core, cool, warm
  uniform float uTime, uPulse, uPulseAge, uAspect;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  vec3 decode(sampler2D t, vec2 uv) { return pow(texture2D(t, uv).rgb, vec3(2.4)) * 3.0; }

  void main() {
    vec2 ndc = vUv * 2.0 - 1.0;
    vec2 base = (ndc * uPlateScale + uPlateShift) * 0.5 + 0.5;

    // Depth parallax about the portrait: the far wall shifts most, the ring least
    vec2 uv = base;
    float near = 0.0;
    for (int i = 0; i < 5; i++) {
      near = texture2D(uDepth, uv).r;
      uv = base - uParallax * (1.0 - near);
    }
    uv = clamp(uv, 0.002, 0.998);

    vec3 core = decode(uCore, uv);
    vec3 cool = decode(uCool, uv);
    vec3 warm = decode(uWarm, uv);

    // A slow glint travels round the brass
    vec2 ring = (uv - 0.5) * vec2(${PLATE_ASPECT.toFixed(2)}, 1.0) * ${PLATE_OVERSCAN.toFixed(2)};
    ring.y -= 0.045;
    float angle = atan(ring.y, ring.x);
    float glint = pow(0.5 + 0.5 * cos(angle - uTime * 0.42), 14.0)
                + 0.6 * pow(0.5 + 0.5 * cos(angle + uTime * 0.27 + 2.0), 22.0);
    float metal = smoothstep(0.12, 0.7, core.r);
    core *= 1.0 + metal * glint * 1.9;

    vec3 light = core * uLevels.x + cool * uLevels.y + warm * uLevels.z;

    // Haze drifting through the beams
    vec2 h = vec2(ndc.x * uAspect, ndc.y);
    float haze = noise(h * 1.6 + vec2(uTime * 0.05, -uTime * 0.03))
               * noise(h * 3.1 - vec2(uTime * 0.04, uTime * 0.02));
    float beam = exp(-2.2 * dot(h * vec2(0.8, 0.6), h * vec2(0.8, 0.6)));
    light += vec3(1.0, 0.86, 0.68) * haze * beam * 0.035 * uLevels.x;
    light += vec3(0.62, 0.78, 1.0) * haze * smoothstep(0.2, -1.0, ndc.x) * 0.05 * uLevels.y;
    light += vec3(1.0, 0.66, 0.36) * haze * smoothstep(-0.2, 1.0, ndc.x) * 0.05 * uLevels.z;

    // Click: a ring of light runs outward along the architecture
    float front = length(h) - uPulseAge * 1.7;
    light *= 1.0 + 2.4 * uPulse * exp(-front * front * 26.0);

    vec3 col = pow(1.0 - exp(-light * 1.25), vec3(1.0 / 1.95));
    col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.014;
    gl_FragColor = vec4(max(col, 0.0), 1.0);
  }
`

const SPLAT_VERTEX = /* glsl */ `
  precision highp float;
  precision highp int;
  precision highp sampler2D;
  in vec3 position;
  in uint aIndex;

  uniform sampler2D uPos;     // xyz, random
  uniform sampler2D uCovA;    // xx xy xz yy
  uniform sampler2D uCovB;    // yz zz, normal.xy
  uniform sampler2D uColor;
  uniform mat4 modelViewMatrix, projectionMatrix;
  uniform vec2 uViewport;     // pixels
  uniform vec2 uFocal;        // pixels
  uniform float uForm, uScatter, uTime, uPulse, uPulseAge;
  uniform vec2 uSide;         // cool, warm

  out vec2 vP;
  out vec4 vColor;

  float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }

  void main() {
    ivec2 t = ivec2(int(aIndex) & 511, int(aIndex) >> 9);
    vec4 pr = texelFetch(uPos, t, 0);
    vec4 ca = texelFetch(uCovA, t, 0);
    vec4 cb = texelFetch(uCovB, t, 0);
    vec4 col = texelFetch(uColor, t, 0);
    vec3 p = pr.xyz;
    float rnd = pr.w, r2 = hash(rnd + 1.3), r3 = hash(rnd + 7.1);

    // Fade the cropped bottom of the photograph
    col.a *= smoothstep(-0.98, -0.72, p.y);

    // Entrance: light leaves the brass ring and settles into the portrait
    float start = 0.42 * rnd + 0.18 * (0.5 - 0.5 * p.y);
    float f = clamp((uForm - start * 0.62) / 0.55, 0.0, 1.0);
    f = 1.0 - pow(1.0 - f, 3.0);
    float away = 1.0 - f;
    float a = r2 * 6.28318 + away * 1.5;
    vec3 ring = vec3(cos(a) * 0.98, sin(a) * 0.98 + 0.12, -1.3 - r3 * 1.4);
    vec3 swirl = vec3(sin(p.y * 5.0 + rnd * 6.0), cos(p.x * 6.0 + r2 * 6.0), 1.4 * r3) * 0.35;
    p = mix(p, ring, away) + swirl * away * f * 1.6;

    // Exit: the portrait lifts away as dust while the page scrolls
    float s = smoothstep(rnd * 0.55, rnd * 0.55 + 0.45, uScatter);
    p += s * vec3((r2 - 0.5) * 1.3 + 0.25 * sin(uTime * 0.6 + rnd * 9.0), 0.25 + r3 * 1.1, (r2 * r3) * 1.6);

    // Click ripple
    float d = length(p.xy) - uPulseAge * 1.25;
    float wave = uPulse * exp(-d * d * 60.0);
    p.z += wave * 0.05;

    float loose = clamp(max(away, s), 0.0, 1.0);
    vec4 v = modelViewMatrix * vec4(p, 1.0);
    vec4 clip = projectionMatrix * v;
    if (v.z > -0.2 || col.a < 0.01) { gl_Position = vec4(0, 0, 2, 1); return; }

    mat3 cov = mat3(ca.x, ca.y, ca.z, ca.y, ca.w, cb.x, ca.z, cb.x, cb.y);
    mat3 R = mat3(modelViewMatrix);
    cov = R * cov * transpose(R);
    // Loose grains are small and round
    float g = mix(0.0016, 0.0034, r3 * r3);
    cov = cov * (1.0 - loose) * (1.0 - loose) + mat3(g * g * loose);

    float iz = -1.0 / v.z;
    mat3x2 J = mat3x2(uFocal.x * iz, 0.0, 0.0, uFocal.y * iz,
                      uFocal.x * v.x * iz * iz, uFocal.y * v.y * iz * iz);
    mat2 c2 = J * cov * transpose(J);
    float A = c2[0][0] + 0.12, B = c2[0][1], C = c2[1][1] + 0.12;
    float mid = 0.5 * (A + C), rad = length(vec2(0.5 * (A - C), B));
    float l1 = mid + rad, l2 = max(mid - rad, 0.08);
    vec2 e = abs(B) < 1e-5 ? (A >= C ? vec2(1, 0) : vec2(0, 1)) : normalize(vec2(B, l1 - A));
    vec2 off = position.x * min(sqrt(l1), 90.0) * e + position.y * min(sqrt(l2), 90.0) * vec2(e.y, -e.x);

    vP = position.xy;
    gl_Position = clip + vec4(off * 2.0 / uViewport * clip.w, 0.0, 0.0);

    // Side light from whichever portal is active, on the suit's edges only. The face stays as photographed.
    vec2 n = cb.zw;
    float rimC = pow(clamp(-n.x, 0.0, 1.0), 2.2), rimW = pow(clamp(n.x, 0.0, 1.0), 2.2);
    vec3 c = col.rgb;
    float cloth = 1.0 - smoothstep(0.12, 0.34, col.r);
    c += cloth * (c * 1.0 + 0.045) * (rimC * uSide.x * vec3(0.62, 0.80, 1.0) + rimW * uSide.y * vec3(1.0, 0.68, 0.38));
    c += (c + 0.05) * wave * vec3(1.0, 0.82, 0.58);

    vec3 ember = mix(vec3(0.80, 0.50, 0.24), vec3(1.0, 0.88, 0.68), r3) * (0.55 + 0.45 * sin(uTime * 3.0 + rnd * 40.0));
    float glow = smoothstep(0.02, 0.5, loose);
    c = mix(c, ember, glow);
    float alpha = col.a * mix(1.0, 0.5 * step(0.45, r2), glow);
    alpha *= smoothstep(0.0, 0.12, uForm) * (1.0 - smoothstep(0.55, 1.0, s));
    vColor = vec4(c, alpha);
  }
`

const SPLAT_FRAGMENT = /* glsl */ `
  precision highp float;
  in vec2 vP;
  in vec4 vColor;
  out vec4 outColor;
  void main() {
    float d = dot(vP, vP);
    if (d > 9.0) discard;
    float a = vColor.a * exp(-0.5 * d);
    outColor = vec4(vColor.rgb * a, a);
  }
`

const EMBER_VERTEX = /* glsl */ `
  attribute vec4 aSeed;
  uniform float uTime, uDpr;
  varying float vA;
  varying float vHot;
  void main() {
    vec3 p = position;
    float life = fract(aSeed.x + uTime * (0.012 + 0.02 * aSeed.y));
    p.y += life * 3.4 - 1.7;
    p.x += sin(uTime * 0.3 + aSeed.z * 20.0) * 0.12;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    vHot = step(0.7, aSeed.w);
    vA = smoothstep(0.0, 0.2, life) * smoothstep(1.0, 0.7, life) * (0.55 + 0.45 * sin(uTime * 1.6 + aSeed.z * 40.0));
    gl_PointSize = (1.4 + 5.0 * aSeed.w * aSeed.w) * uDpr * 4.0 / -mv.z;
  }
`

const EMBER_FRAGMENT = /* glsl */ `
  varying float vA;
  varying float vHot;
  void main() {
    float c = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5));
    vec3 col = mix(vec3(0.85, 0.85, 0.88), vec3(1.0, 0.74, 0.42), vHot);
    gl_FragColor = vec4(col * c * c * vA * mix(0.22, 0.7, vHot), 1.0);
  }
`

type HeroStageProps = {
  focusSide: HeroFocusSide
  /** The stage is loaded and drawing. Never called when WebGL or the assets are unavailable. */
  onReady: () => void
  /** The stage stopped working after it was ready, so the still portrait should return. */
  onLost: () => void
}

export function HeroStage({ focusSide, onReady, onLost }: HeroStageProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const focusRef = useRef(focusSide)
  const callbacks = useRef({ onReady, onLost })

  useEffect(() => {
    focusRef.current = focusSide
  }, [focusSide])

  useEffect(() => {
    callbacks.current = { onReady, onLost }
  }, [onReady, onLost])

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const abort = new AbortController()
    let dispose: (() => void) | undefined

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: "high-performance",
      })
    } catch {
      return
    }

    const loader = new THREE.TextureLoader()
    Promise.all([
      loadSplats(PORTRAIT_URL, abort.signal),
      ...Object.values(PLATE_URLS).map((url) => loader.loadAsync(url)),
    ])
      .then(([cloud, ...plates]) => {
        if (abort.signal.aborted) {
          for (const plate of plates as THREE.Texture[]) plate.dispose()
          return
        }
        dispose = runStage(
          host,
          renderer,
          cloud as SplatCloud,
          plates as THREE.Texture[],
          focusRef,
          () => callbacks.current.onLost(),
        )
        callbacks.current.onReady()
      })
      .catch(() => {
        // The still portrait stays in place
        if (!abort.signal.aborted) renderer.dispose()
      })

    return () => {
      abort.abort()
      dispose?.()
      renderer.dispose()
      renderer.domElement.remove()
    }
  }, [])

  return <div ref={hostRef} aria-hidden="true" className="absolute inset-0" />
}

function runStage(
  host: HTMLDivElement,
  renderer: THREE.WebGLRenderer,
  cloud: SplatCloud,
  plates: THREE.Texture[],
  focusRef: { current: HeroFocusSide },
  onLost: () => void,
) {
  const canvas = renderer.domElement
  canvas.className = "block h-full w-full"
  host.appendChild(canvas)
  renderer.autoClear = false

  // --- Backdrop ---------------------------------------------------------
  const backdropUniforms = {
    uCore: { value: plates[0] },
    uCool: { value: plates[1] },
    uWarm: { value: plates[2] },
    uDepth: { value: plates[3] },
    uPlateScale: { value: new THREE.Vector2(1, 1) },
    uPlateShift: { value: new THREE.Vector2() },
    uParallax: { value: new THREE.Vector2() },
    uLevels: { value: new THREE.Vector3() },
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uPulseAge: { value: 0 },
    uAspect: { value: 1 },
  }
  for (const plate of plates) {
    plate.generateMipmaps = false
    plate.minFilter = THREE.LinearFilter
  }
  const backdropGeometry = new THREE.PlaneGeometry(2, 2)
  const backdropMaterial = new THREE.ShaderMaterial({
    vertexShader: BACKDROP_VERTEX,
    fragmentShader: BACKDROP_FRAGMENT,
    uniforms: backdropUniforms,
    depthTest: false,
    depthWrite: false,
  })
  const backdrop = new THREE.Mesh(backdropGeometry, backdropMaterial)
  backdrop.frustumCulled = false
  backdrop.renderOrder = 0

  // --- Portrait splats --------------------------------------------------
  const splatGeometry = new THREE.InstancedBufferGeometry()
  splatGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array([-3, -3, 0, 3, -3, 0, 3, 3, 0, -3, 3, 0]), 3),
  )
  splatGeometry.setIndex([0, 1, 2, 0, 2, 3])
  const order = new THREE.InstancedBufferAttribute(new Uint32Array(cloud.count), 1)
  order.gpuType = THREE.IntType
  order.setUsage(THREE.DynamicDrawUsage)
  splatGeometry.setAttribute("aIndex", order)
  splatGeometry.instanceCount = cloud.count

  const splatUniforms = {
    uPos: { value: cloud.position },
    uCovA: { value: cloud.covA },
    uCovB: { value: cloud.covB },
    uColor: { value: cloud.color },
    uViewport: { value: new THREE.Vector2(1, 1) },
    uFocal: { value: new THREE.Vector2(1, 1) },
    uForm: { value: 0 },
    uScatter: { value: 0 },
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uPulseAge: { value: 0 },
    uSide: { value: new THREE.Vector2() },
  }
  const splatMaterial = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3,
    vertexShader: SPLAT_VERTEX,
    fragmentShader: SPLAT_FRAGMENT,
    side: THREE.DoubleSide,
    uniforms: splatUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor,
  })
  const portrait = new THREE.Mesh(splatGeometry, splatMaterial)
  portrait.frustumCulled = false
  portrait.renderOrder = 1

  // --- Embers -----------------------------------------------------------
  const EMBERS = 110
  const emberPositions = new Float32Array(EMBERS * 3)
  const emberSeeds = new Float32Array(EMBERS * 4)
  for (let i = 0; i < EMBERS; i++) {
    emberPositions[i * 3] = (Math.random() - 0.5) * 5
    emberPositions[i * 3 + 2] = -2.2 + Math.random() * 4
    for (let k = 0; k < 4; k++) emberSeeds[i * 4 + k] = Math.random()
  }
  const emberGeometry = new THREE.BufferGeometry()
  emberGeometry.setAttribute("position", new THREE.BufferAttribute(emberPositions, 3))
  emberGeometry.setAttribute("aSeed", new THREE.BufferAttribute(emberSeeds, 4))
  const emberUniforms = { uTime: { value: 0 }, uDpr: { value: 1 } }
  const emberMaterial = new THREE.ShaderMaterial({
    vertexShader: EMBER_VERTEX,
    fragmentShader: EMBER_FRAGMENT,
    uniforms: emberUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })
  const embers = new THREE.Points(emberGeometry, emberMaterial)
  embers.frustumCulled = false
  embers.renderOrder = 2

  const scene = new THREE.Scene()
  scene.add(backdrop, portrait, embers)
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60)

  // --- Layout -----------------------------------------------------------
  let maxDpr = 1.75
  let halfHeight = 1
  let lift = 0
  const resize = () => {
    const w = Math.max(host.clientWidth, 1)
    const h = Math.max(host.clientHeight, 1)
    const aspect = w / h
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr)
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    camera.aspect = aspect

    // Tall screens step back so the shoulders fit, and lift the figure above the portal cards
    const tall = THREE.MathUtils.clamp((0.95 - aspect) / 0.45, 0, 1)
    halfHeight = THREE.MathUtils.lerp(1.08, 1.34, tall)
    lift = THREE.MathUtils.lerp(-0.06, 0.2, tall)

    const plateHalf = Math.min(1.04, (PLATE_OVERSCAN * PLATE_ASPECT * 0.93) / aspect)
    backdropUniforms.uPlateScale.value.set(
      (plateHalf * aspect) / (PLATE_OVERSCAN * PLATE_ASPECT),
      plateHalf / PLATE_OVERSCAN,
    )
    backdropUniforms.uPlateShift.value.set(0, THREE.MathUtils.lerp(0.02, -0.06, tall))
    backdropUniforms.uAspect.value = aspect
    splatUniforms.uViewport.value.set(w * dpr, h * dpr)
    emberUniforms.uDpr.value = dpr
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(host)
  resize()

  // --- Back-to-front order ----------------------------------------------
  const BUCKETS = 4096
  const counts = new Uint32Array(BUCKETS + 1)
  const keys = new Uint16Array(cloud.count)
  const sortedFrom = new THREE.Vector3()
  const viewDir = new THREE.Vector3()
  const sortSplats = () => {
    camera.getWorldDirection(viewDir)
    if (sortedFrom.dot(viewDir) > 0.99995) return
    sortedFrom.copy(viewDir)
    const { xyz, count } = cloud
    let lo = Infinity
    let hi = -Infinity
    const depth = (i: number) =>
      xyz[i * 3] * viewDir.x + xyz[i * 3 + 1] * viewDir.y + xyz[i * 3 + 2] * viewDir.z
    for (let i = 0; i < count; i++) {
      const d = depth(i)
      if (d < lo) lo = d
      if (d > hi) hi = d
    }
    const scale = (BUCKETS - 1) / Math.max(hi - lo, 1e-6)
    counts.fill(0)
    for (let i = 0; i < count; i++) {
      const key = ((hi - depth(i)) * scale) | 0
      keys[i] = key
      counts[key + 1]++
    }
    for (let b = 0; b < BUCKETS; b++) counts[b + 1] += counts[b]
    const out = order.array as Uint32Array
    for (let i = 0; i < count; i++) out[counts[keys[i]]++] = i
    order.needsUpdate = true
  }

  // --- Input ------------------------------------------------------------
  const pointer = new THREE.Vector2()
  let pointerActive = false
  let dragging = false
  let dragStartX = 0
  let dragStartYaw = 0
  let dragYaw = 0
  let pulseAt = -10
  let now = 0
  const stage = host.closest("section") ?? host

  const onPointerMove = (e: PointerEvent) => {
    const rect = stage.getBoundingClientRect()
    if (dragging) {
      dragYaw = THREE.MathUtils.clamp(
        dragStartYaw - ((e.clientX - dragStartX) / Math.max(rect.width, 360)) * 1.1,
        -MAX_YAW,
        MAX_YAW,
      )
    }
    if (e.pointerType === "mouse") {
      pointerActive = true
      pointer.set(
        ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1,
        1 - ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2,
      )
    }
  }
  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest?.("a, button")) return
    dragging = true
    dragStartX = e.clientX
    dragStartYaw = dragYaw
    pulseAt = now
  }
  const endDrag = () => {
    dragging = false
  }
  const onPointerLeave = () => {
    pointerActive = false
  }
  stage.addEventListener("pointermove", onPointerMove, { passive: true })
  stage.addEventListener("pointerdown", onPointerDown, { passive: true })
  stage.addEventListener("pointerleave", onPointerLeave)
  window.addEventListener("pointerup", endDrag)
  window.addEventListener("pointercancel", endDrag)

  // --- Frame ------------------------------------------------------------
  const ease = (current: number, goal: number, rate: number, dt: number) =>
    current + (goal - current) * (1 - Math.exp(-dt * rate))
  let yaw = 0
  let pitch = 0
  let cool = 0
  let warm = 0
  let form = 0
  let scatter = 0
  let raf = 0
  let last = 0
  let visible = true
  let slowFrames = 0
  let frames = 0

  const frame = (time: number) => {
    raf = requestAnimationFrame(frame)
    const gap = last ? (time - last) / 1000 : 1 / 60
    last = time
    const dt = Math.min(gap, 0.05)
    now += dt

    // Step the resolution down on hardware that cannot keep up
    frames++
    if (frames > 20 && gap < 0.5) {
      slowFrames = gap > 0.026 ? slowFrames + 1 : Math.max(0, slowFrames - 1)
      if (slowFrames > 40 && maxDpr > 0.8) {
        maxDpr = Math.max(0.8, Math.min(maxDpr, window.devicePixelRatio || 1) * 0.75)
        slowFrames = 0
        resize()
      }
    }

    form = Math.min(1, form + dt / FORM_SECONDS)
    const focus = focusRef.current
    cool = ease(cool, focus === "company" ? 1 : 0, 4, dt)
    warm = ease(warm, focus === "person" ? 1 : 0, 4, dt)
    scatter = ease(scatter, THREE.MathUtils.smoothstep(window.scrollY / window.innerHeight, 0.12, 0.85), 9, dt)

    if (!dragging) dragYaw = ease(dragYaw, 0, 1.1, dt)
    const idle = Math.sin(now * 0.45) * 0.055
    const goalYaw = (pointerActive ? pointer.x * HOVER_YAW : idle) + dragYaw + (warm - cool) * 0.06
    const goalPitch = pointerActive ? pointer.y * MAX_PITCH * 0.6 : Math.sin(now * 0.31) * 0.014
    yaw = ease(yaw, THREE.MathUtils.clamp(goalYaw, -MAX_YAW, MAX_YAW), dragging ? 12 : 3.2, dt)
    pitch = ease(pitch, THREE.MathUtils.clamp(goalPitch, -MAX_PITCH, MAX_PITCH), 3.2, dt)

    // Slow push-in while the portrait forms
    const settle = 1 - Math.pow(1 - form, 3)
    const half = halfHeight * (1.09 - 0.09 * settle)
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(half / CAMERA_DISTANCE))
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * CAMERA_DISTANCE,
      Math.sin(pitch) * CAMERA_DISTANCE,
      Math.cos(yaw) * Math.cos(pitch) * CAMERA_DISTANCE,
    )
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    camera.projectionMatrix.elements[9] = -lift / half
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    camera.updateMatrixWorld()
    sortSplats()

    const { x: vw, y: vh } = splatUniforms.uViewport.value
    splatUniforms.uFocal.value.set(
      camera.projectionMatrix.elements[0] * vw * 0.5,
      camera.projectionMatrix.elements[5] * vh * 0.5,
    )

    const pulseAge = now - pulseAt
    const pulse = pulseAge < 2.4 ? Math.exp(-pulseAge * 1.7) : 0
    const lightsUp = THREE.MathUtils.smoothstep(form, 0, 0.55)
    const flicker = 1 + 0.035 * Math.sin(now * 0.8)
    backdropUniforms.uLevels.value.set(
      lightsUp * flicker * (0.85 - 0.3 * Math.max(cool, warm)) * (1 - 0.6 * scatter),
      lightsUp * (0.4 + 1.5 * cool - 0.3 * warm),
      lightsUp * (0.4 + 1.5 * warm - 0.3 * cool),
    )
    backdropUniforms.uParallax.value.set(yaw * 0.16, pitch * 0.16)
    backdropUniforms.uTime.value = now
    backdropUniforms.uPulse.value = pulse
    backdropUniforms.uPulseAge.value = pulseAge
    splatUniforms.uTime.value = now
    splatUniforms.uForm.value = form
    splatUniforms.uScatter.value = scatter
    splatUniforms.uPulse.value = pulse
    splatUniforms.uPulseAge.value = pulseAge
    splatUniforms.uSide.value.set(0.12 + 0.88 * cool, 0.12 + 0.88 * warm)
    emberUniforms.uTime.value = now

    renderer.render(scene, camera)
  }

  const sync = () => {
    const run = visible && !document.hidden
    if (run && !raf) {
      last = 0
      raf = requestAnimationFrame(frame)
    } else if (!run && raf) {
      cancelAnimationFrame(raf)
      raf = 0
    }
  }
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  intersection.observe(host)
  document.addEventListener("visibilitychange", sync)

  const onContextLost = () => {
    visible = false
    sync()
    intersection.disconnect()
    onLost()
  }
  canvas.addEventListener("webglcontextlost", onContextLost)
  sync()

  return () => {
    visible = false
    sync()
    intersection.disconnect()
    resizeObserver.disconnect()
    document.removeEventListener("visibilitychange", sync)
    canvas.removeEventListener("webglcontextlost", onContextLost)
    stage.removeEventListener("pointermove", onPointerMove)
    stage.removeEventListener("pointerdown", onPointerDown)
    stage.removeEventListener("pointerleave", onPointerLeave)
    window.removeEventListener("pointerup", endDrag)
    window.removeEventListener("pointercancel", endDrag)
    for (const plate of plates) plate.dispose()
    cloud.dispose()
    backdropGeometry.dispose()
    backdropMaterial.dispose()
    splatGeometry.dispose()
    splatMaterial.dispose()
    emberGeometry.dispose()
    emberMaterial.dispose()
  }
}
