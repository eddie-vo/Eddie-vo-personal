import * as THREE from "three"

/** GPU-ready Gaussian splats, one texel per splat in 512-wide textures. */
export type SplatCloud = {
  count: number
  /** Positions kept on the CPU for depth sorting */
  xyz: Float32Array
  position: THREE.DataTexture
  covA: THREE.DataTexture
  covB: THREE.DataTexture
  color: THREE.DataTexture
  dispose: () => void
}

const WIDTH = 512
const HEADER_BYTES = 40
const BYTES_PER_SPLAT = 16

/**
 * Load a .evs file: gzipped planar splats written by scripts/hero/pack.py.
 * Header: "EVS1", u32 count, f32 min[3], f32 max[3], f32 log-scale min and max.
 */
export async function loadSplats(url: string, signal: AbortSignal): Promise<SplatCloud> {
  const response = await fetch(url, { signal })
  if (!response.ok || !response.body) throw new Error(`Could not load ${url}`)
  const buffer = await new Response(
    response.body.pipeThrough(new DecompressionStream("gzip")),
  ).arrayBuffer()

  const view = new DataView(buffer)
  const count = view.getUint32(4, true)
  if (
    view.getUint32(0, false) !== 0x45565331 ||
    buffer.byteLength !== HEADER_BYTES + count * BYTES_PER_SPLAT
  ) {
    throw new Error(`${url} is not a valid splat file`)
  }
  const f32 = (i: number) => view.getFloat32(8 + i * 4, true)
  const min = [f32(0), f32(1), f32(2)]
  const size = [f32(3) - min[0], f32(4) - min[1], f32(5) - min[2]]
  const logMin = f32(6)
  const logRange = f32(7) - logMin

  const positions = new Uint16Array(buffer, HEADER_BYTES, count * 3)
  const bytes = new Uint8Array(buffer, HEADER_BYTES + count * 6)

  const height = Math.ceil(count / WIDTH)
  const texels = WIDTH * height * 4
  const xyz = new Float32Array(count * 3)
  const pos = new Float32Array(texels)
  const covA = new Float32Array(texels)
  const covB = new Float32Array(texels)
  const rgba = new Uint8Array(texels)

  for (let i = 0; i < count; i++) {
    const o = i * 4
    for (let k = 0; k < 3; k++) {
      const p = min[k] + (positions[i + k * count] / 65535) * size[k]
      xyz[i * 3 + k] = p
      pos[o + k] = p
    }
    pos[o + 3] = (Math.imul(i, 2654435761) >>> 0) / 4294967296

    const variance = (k: number) =>
      Math.exp(2 * (logMin + (bytes[i + k * count] / 255) * logRange))
    const a = variance(0)
    const b = variance(1)
    const c = variance(2)

    const x = (bytes[i + 3 * count] / 255) * 2 - 1
    const y = (bytes[i + 4 * count] / 255) * 2 - 1
    const z = (bytes[i + 5 * count] / 255) * 2 - 1
    const w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))

    // Rotation matrix columns are the splat's axes
    const m00 = 1 - 2 * (y * y + z * z)
    const m10 = 2 * (x * y + z * w)
    const m20 = 2 * (x * z - y * w)
    const m01 = 2 * (x * y - z * w)
    const m11 = 1 - 2 * (x * x + z * z)
    const m21 = 2 * (y * z + x * w)
    const m02 = 2 * (x * z + y * w)
    const m12 = 2 * (y * z - x * w)
    const m22 = 1 - 2 * (x * x + y * y)

    covA[o] = a * m00 * m00 + b * m01 * m01 + c * m02 * m02
    covA[o + 1] = a * m00 * m10 + b * m01 * m11 + c * m02 * m12
    covA[o + 2] = a * m00 * m20 + b * m01 * m21 + c * m02 * m22
    covA[o + 3] = a * m10 * m10 + b * m11 * m11 + c * m12 * m12
    covB[o] = a * m10 * m20 + b * m11 * m21 + c * m12 * m22
    covB[o + 1] = a * m20 * m20 + b * m21 * m21 + c * m22 * m22

    // The thinnest axis is the surface normal; keep it facing the viewer
    const thin = c <= a && c <= b ? 2 : b <= a ? 1 : 0
    const n = thin === 2 ? [m02, m12, m22] : thin === 1 ? [m01, m11, m21] : [m00, m10, m20]
    const sign = n[2] < 0 ? -1 : 1
    covB[o + 2] = n[0] * sign
    covB[o + 3] = n[1] * sign

    for (let k = 0; k < 4; k++) rgba[o + k] = bytes[i + (6 + k) * count]
  }

  const floatTexture = (data: Float32Array) => {
    const texture = new THREE.DataTexture(data, WIDTH, height, THREE.RGBAFormat, THREE.FloatType)
    texture.needsUpdate = true
    return texture
  }
  const color = new THREE.DataTexture(rgba, WIDTH, height, THREE.RGBAFormat, THREE.UnsignedByteType)
  color.needsUpdate = true
  const textures = [floatTexture(pos), floatTexture(covA), floatTexture(covB), color]

  return {
    count,
    xyz,
    position: textures[0],
    covA: textures[1],
    covB: textures[2],
    color,
    dispose: () => textures.forEach((texture) => texture.dispose()),
  }
}
