"use client"

import { useEffect, useRef } from "react"
import * as THREE from "three"
import type { HeroFocusSide } from "@/components/eddie-vo-three-scene"
import { loadSplats, type SplatCloud } from "@/lib/hero-splats"

/**
 * The 3D hero: a Gaussian-splat portrait in the dark, with smoke drifting behind it.
 * How the portrait is built: scripts/hero/README.md
 */

const PORTRAIT_URL = "/hero/portrait-v2.evs"

/** Must match D in scripts/hero/pack.py */
const CAMERA_DISTANCE = 5.2

/** Smoke is soft, so it is drawn at a fraction of the screen's resolution */
const SMOKE_SCALE = 0.36

/** How far the splat holds up before the missing sides show */
const MAX_YAW = THREE.MathUtils.degToRad(19)
const MAX_PITCH = THREE.MathUtils.degToRad(6)
const HOVER_YAW = THREE.MathUtils.degToRad(9)

/** The head turns about the neck, and follows the viewer almost completely */
const NECK = [0.002, 0.26, -0.1]
const HEAD_FOLLOW = 0.94

const FORM_SECONDS = 3.1

const SCREEN_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const SMOKE_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform vec2 uShift;        // parallax against the portrait
  uniform vec2 uPointer;      // screen space, x scaled by aspect
  uniform float uStir;        // how fast the pointer is moving, 0 to 1
  uniform float uTime, uAspect, uLevel, uPulse, uPulseAge;
  uniform vec2 uSide;         // extra light on the left and right
  varying vec2 vUv;

  float hash(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * 0.1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
               mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) {
      v += a * noise(p);
      p = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + 17.7;
      a *= 0.5;
    }
    return v;
  }

  // Rising, folding smoke: noise bent twice by slower noise
  float smoke(vec2 p, float t) {
    p.y -= t * 0.9;
    vec2 q = vec2(fbm(p + vec2(0.0, -t * 0.5)), fbm(p + vec2(5.2, 1.3 + t * 0.4)));
    vec2 k = vec2(fbm(p + 2.6 * q + vec2(1.7, 9.2 - t * 0.6)), fbm(p + 2.6 * q + vec2(8.3 + t * 0.5, 2.8)));
    float d = fbm(p + 2.4 * k);
    float body = smoothstep(0.34, 0.82, d);
    float wisp = smoothstep(0.50, 0.78, k.x) * smoothstep(0.30, 0.62, d);
    return body * 0.75 + wisp * 0.55;
  }

  void main() {
    vec2 h = (vUv * 2.0 - 1.0) * vec2(uAspect, 1.0);

    // The pointer stirs the smoke around it
    vec2 toPointer = h - uPointer;
    float near = exp(-dot(toPointer, toPointer) * 3.5) * uStir;
    vec2 p = h + vec2(-toPointer.y, toPointer.x) * near * 0.55;

    float far = smoke((p - uShift) * vec2(0.75, 0.62), uTime * 0.045);
    float close = smoke((p - uShift * 0.45) * vec2(1.15, 0.85) + 31.0, uTime * 0.075);

    // Thickest low and around the shoulders, thinning into black above and at the edges
    float height = smoothstep(1.15, -0.55, h.y);
    float behind = exp(-dot(h * vec2(0.62, 0.55), h * vec2(0.62, 0.55)));
    float light = (far * 0.62 + close * 0.5) * (0.22 + 0.78 * height) * (0.30 + 0.95 * behind);

    light *= 1.0 + 0.8 * uSide.x * smoothstep(0.1, -1.1, vUv.x * 2.0 - 1.0)
                 + 0.8 * uSide.y * smoothstep(-0.1, 1.1, vUv.x * 2.0 - 1.0);
    float front = length(h) - uPulseAge * 1.5;
    light *= 1.0 + 1.6 * uPulse * exp(-front * front * 14.0);

    // Stored brighter than shown, to keep dark gradients smooth in 8 bits
    gl_FragColor = vec4(vec3(clamp(light * uLevel, 0.0, 1.0)), 1.0);
  }
`

const BACKDROP_FRAGMENT = /* glsl */ `
  precision highp float;
  uniform sampler2D uSmoke;
  uniform float uTime;
  varying vec2 vUv;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    float s = texture2D(uSmoke, vUv).r;
    vec3 col = vec3(0.012, 0.012, 0.014) + vec3(0.96, 0.98, 1.0) * pow(s, 1.25) * 0.17;
    col += (hash(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) * 0.012;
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
  uniform sampler2D uCovB;    // yz zz
  uniform sampler2D uColor;
  uniform mat4 modelViewMatrix, projectionMatrix;
  uniform vec2 uViewport;     // pixels
  uniform vec2 uFocal;        // pixels
  uniform float uForm, uScatter, uTime, uPulse, uPulseAge;
  uniform vec2 uHead;         // yaw and pitch that keep the face toward the viewer

  out vec2 vP;
  out vec4 vColor;

  const vec3 NECK = vec3(${NECK.map((v) => v.toFixed(3)).join(", ")});

  float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }

  void main() {
    ivec2 t = ivec2(int(aIndex) & 511, int(aIndex) >> 9);
    vec4 pr = texelFetch(uPos, t, 0);
    vec4 ca = texelFetch(uCovA, t, 0);
    vec4 cb = texelFetch(uCovB, t, 0);
    vec4 col = texelFetch(uColor, t, 0);
    vec3 p = pr.xyz;
    float rnd = pr.w, r2 = hash(rnd + 1.3), r3 = hash(rnd + 7.1);

    // The body turns; the head stays with the viewer, easing through the neck
    vec2 h = uHead * col.g;
    float cy = cos(h.x), sy = sin(h.x), cx = cos(h.y), sx = sin(h.y);
    mat3 H = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy)
           * mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx);
    p = H * (p - NECK) + NECK;

    // Fade the cropped bottom of the photograph
    col.a *= smoothstep(-0.98, -0.72, p.y);

    // Entrance: light streams in from both sides and settles into the portrait
    float start = 0.42 * rnd + 0.18 * (0.5 - 0.5 * p.y);
    float f = clamp((uForm - start * 0.62) / 0.55, 0.0, 1.0);
    f = 1.0 - pow(1.0 - f, 3.0);
    float away = 1.0 - f;
    float side = r2 < 0.5 ? -1.0 : 1.0;
    vec3 source = vec3(side * (1.5 + 1.1 * r3), p.y * 0.55 + (fract(r2 * 7.0) - 0.5) * 1.1, -2.4 + r3 * 2.6);
    vec3 swirl = vec3(sin(p.y * 5.0 + rnd * 6.0), cos(p.x * 6.0 + r2 * 6.0), 1.4 * r3) * 0.35;
    p = mix(p, source, away) + swirl * away * f * 1.6;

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
    mat3 R = mat3(modelViewMatrix) * H;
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

    vec3 c = vec3(col.r);
    c += (c + 0.05) * wave * vec3(0.95, 0.97, 1.0);

    vec3 ember = mix(vec3(0.52, 0.55, 0.60), vec3(1.0, 0.98, 0.95), r3) * (0.55 + 0.45 * sin(uTime * 3.0 + rnd * 40.0));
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

    loadSplats(PORTRAIT_URL, abort.signal)
      .then((cloud) => {
        if (abort.signal.aborted) {
          cloud.dispose()
          return
        }
        dispose = runStage(host, renderer, cloud, focusRef, () => callbacks.current.onLost())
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
  focusRef: { current: HeroFocusSide },
  onLost: () => void,
) {
  const canvas = renderer.domElement
  canvas.className = "block h-full w-full"
  host.appendChild(canvas)
  renderer.autoClear = false

  // --- Smoke ------------------------------------------------------------
  const smokeTarget = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false })
  const smokeUniforms = {
    uShift: { value: new THREE.Vector2() },
    uPointer: { value: new THREE.Vector2() },
    uStir: { value: 0 },
    uTime: { value: 0 },
    uAspect: { value: 1 },
    uLevel: { value: 0 },
    uPulse: { value: 0 },
    uPulseAge: { value: 0 },
    uSide: { value: new THREE.Vector2() },
  }
  const screenGeometry = new THREE.PlaneGeometry(2, 2)
  const smokeMaterial = new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX,
    fragmentShader: SMOKE_FRAGMENT,
    uniforms: smokeUniforms,
    depthTest: false,
    depthWrite: false,
  })
  const smoke = new THREE.Mesh(screenGeometry, smokeMaterial)
  smoke.frustumCulled = false
  const smokeScene = new THREE.Scene()
  smokeScene.add(smoke)

  const backdropUniforms = { uSmoke: { value: smokeTarget.texture }, uTime: { value: 0 } }
  const backdropMaterial = new THREE.ShaderMaterial({
    vertexShader: SCREEN_VERTEX,
    fragmentShader: BACKDROP_FRAGMENT,
    uniforms: backdropUniforms,
    depthTest: false,
    depthWrite: false,
  })
  const backdrop = new THREE.Mesh(screenGeometry, backdropMaterial)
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
    uHead: { value: new THREE.Vector2() },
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

  const scene = new THREE.Scene()
  scene.add(backdrop, portrait)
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

    smokeTarget.setSize(Math.ceil(w * SMOKE_SCALE), Math.ceil(h * SMOKE_SCALE))
    smokeUniforms.uAspect.value = aspect
    splatUniforms.uViewport.value.set(w * dpr, h * dpr)
  }
  const resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(host)
  resize()

  // --- Back-to-front order ----------------------------------------------
  const BUCKETS = 4096
  const counts = new Uint32Array(BUCKETS + 1)
  const keys = new Uint16Array(cloud.count)
  const sortDepths = new Float32Array(cloud.count)
  const head = new THREE.Vector2()
  const sortedFrom = new THREE.Vector3()
  const viewDir = new THREE.Vector3()
  const sortSplats = () => {
    camera.getWorldDirection(viewDir)
    if (sortedFrom.dot(viewDir) > 0.99995) return
    sortedFrom.copy(viewDir)
    const { xyz, turn, count } = cloud
    // Seen from the head, the viewer sits almost straight ahead
    const hx = viewDir.x * (1 - HEAD_FOLLOW)
    const hy = viewDir.y * (1 - HEAD_FOLLOW)
    const hz = -Math.sqrt(1 - hx * hx - hy * hy)
    const headShift =
      (viewDir.x - hx) * NECK[0] + (viewDir.y - hy) * NECK[1] + (viewDir.z - hz) * NECK[2]
    let lo = Infinity
    let hi = -Infinity
    const depths = sortDepths
    for (let i = 0; i < count; i++) {
      const x = xyz[i * 3]
      const y = xyz[i * 3 + 1]
      const z = xyz[i * 3 + 2]
      const body = x * viewDir.x + y * viewDir.y + z * viewDir.z
      const w = turn[i]
      depths[i] = w > 0 ? body + (x * hx + y * hy + z * hz + headShift - body) * w : body
    }
    for (let i = 0; i < count; i++) {
      const d = depths[i]
      if (d < lo) lo = d
      if (d > hi) hi = d
    }
    const scale = (BUCKETS - 1) / Math.max(hi - lo, 1e-6)
    counts.fill(0)
    for (let i = 0; i < count; i++) {
      const key = ((hi - depths[i]) * scale) | 0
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
  let stir = 0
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
      stir = Math.min(1, stir + Math.hypot(e.movementX, e.movementY) / 500)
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
  let left = 0
  let right = 0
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
    left = ease(left, focus === "company" ? 1 : 0, 4, dt)
    right = ease(right, focus === "person" ? 1 : 0, 4, dt)
    scatter = ease(scatter, THREE.MathUtils.smoothstep(window.scrollY / window.innerHeight, 0.12, 0.85), 9, dt)

    if (!dragging) dragYaw = ease(dragYaw, 0, 1.1, dt)
    const idle = Math.sin(now * 0.45) * 0.055
    const goalYaw = (pointerActive ? pointer.x * HOVER_YAW : idle) + dragYaw + (right - left) * 0.06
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
    head.set(yaw * HEAD_FOLLOW, -pitch * HEAD_FOLLOW)
    sortSplats()

    const { x: vw, y: vh } = splatUniforms.uViewport.value
    splatUniforms.uFocal.value.set(
      camera.projectionMatrix.elements[0] * vw * 0.5,
      camera.projectionMatrix.elements[5] * vh * 0.5,
    )

    const pulseAge = now - pulseAt
    const pulse = pulseAge < 2.4 ? Math.exp(-pulseAge * 1.7) : 0
    stir = ease(stir, 0, 0.9, dt)
    const smokePointer = smokeUniforms.uPointer.value
    smokePointer.x = ease(smokePointer.x, pointer.x * camera.aspect, 2.5, dt)
    smokePointer.y = ease(smokePointer.y, pointer.y, 2.5, dt)
    smokeUniforms.uStir.value = ease(smokeUniforms.uStir.value, stir, 2.5, dt)
    smokeUniforms.uShift.value.set(yaw * 0.9, pitch * 0.9)
    smokeUniforms.uTime.value = now
    smokeUniforms.uLevel.value = THREE.MathUtils.smoothstep(form, 0, 0.6)
    smokeUniforms.uSide.value.set(left, right)
    smokeUniforms.uPulse.value = pulse
    smokeUniforms.uPulseAge.value = pulseAge
    backdropUniforms.uTime.value = now
    splatUniforms.uTime.value = now
    splatUniforms.uForm.value = form
    splatUniforms.uScatter.value = scatter
    splatUniforms.uPulse.value = pulse
    splatUniforms.uPulseAge.value = pulseAge
    splatUniforms.uHead.value.copy(head)

    renderer.setRenderTarget(smokeTarget)
    renderer.render(smokeScene, camera)
    renderer.setRenderTarget(null)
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
    smokeTarget.dispose()
    smokeMaterial.dispose()
    cloud.dispose()
    screenGeometry.dispose()
    backdropMaterial.dispose()
    splatGeometry.dispose()
    splatMaterial.dispose()
  }
}
