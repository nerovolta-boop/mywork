import { CanvasTexture, DataTexture, NoColorSpace, RGBAFormat, RepeatWrapping, SRGBColorSpace, Vector2, type Texture } from 'three'
import type { MaterialKey } from './materials'

export type CraftTextureSet = { map: Texture; normalMap: Texture; roughnessMap: Texture; normalScale: Vector2 }
type Sample = { r: number; g: number; b: number; height: number; roughness: number }

const SIZE = 256
const TAU = Math.PI * 2
const textureCache = new Map<MaterialKey, CraftTextureSet>()
const clampByte = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v))
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

function hash2(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period
  const y = ((iy % period) + period) % period
  let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1274126177, 2246822519) ^ Math.imul(seed, 3266489917)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  h = Math.imul(h ^ (h >>> 13), 3266489917)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

function periodicNoise(u: number, v: number, freq: number, seed: number): number {
  const x = u * freq
  const y = v * freq
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const sx = fx * fx * (3 - 2 * fx)
  const sy = fy * fy * (3 - 2 * fy)
  const n00 = hash2(ix, iy, freq, seed)
  const n10 = hash2(ix + 1, iy, freq, seed)
  const n01 = hash2(ix, iy + 1, freq, seed)
  const n11 = hash2(ix + 1, iy + 1, freq, seed)
  return n00 + (n10 - n00) * sx + (n01 - n00 + (n00 - n10 - n01 + n11) * sx) * sy
}

function fbm(u: number, v: number, baseFreq: number, octaves: number, seed: number): number {
  let sum = 0
  let amp = 0.5
  let norm = 0
  for (let i = 0, freq = baseFreq; i < octaves; i += 1, freq *= 2, amp *= 0.5) {
    sum += periodicNoise(u, v, freq, seed + i * 17) * amp
    norm += amp
  }
  return sum / norm
}

function sampleCardboard(u: number, v: number, px: number, py: number): Sample {
  const warp = (fbm(u, v, 6, 2, 11) - 0.5) * 0.014
  const flute = 0.5 + 0.5 * Math.sin(TAU * ((u + warp) * 14))
  const fiberX = fbm(u, (v * 3) % 1, 24, 3, 19)
  const fiberY = fbm((u * 2) % 1, v, 16, 2, 23)
  const speck = hash2(px, py, SIZE, 29)
  const fleck = speck > 0.968 ? -22 : speck < 0.025 ? 14 : 0
  const shade = 0.91 + 0.13 * flute + 0.09 * (fiberX - 0.5) + 0.05 * (fiberY - 0.5)
  return {
    r: 201 * shade + fleck,
    g: 161 * shade + fleck * 0.85,
    b: 105 * shade + fleck * 0.65,
    height: clamp01(0.54 * flute + 0.3 * fiberX + 0.16 * fiberY),
    roughness: clamp01(0.84 + 0.1 * (1 - flute) + 0.06 * fiberX),
  }
}

function sampleFeltGreen(u: number, v: number, px: number, py: number): Sample {
  const woolA = fbm((u + 0.035 * Math.sin(TAU * v * 4) + 1) % 1, (v + 0.035 * Math.cos(TAU * u * 4) + 1) % 1, 16, 3, 37)
  const woolB = fbm(u, v, 32, 2, 43)
  const fuzz = hash2(px, py, SIZE, 47)
  const edge = Math.min(u, 1 - u, v, 1 - v)
  const along = Math.min(u, 1 - u) < Math.min(v, 1 - v) ? v : u
  const onStitch = Math.abs(edge - 0.055) < 0.009 && (along * 16) % 1 < 0.52
  const mix = 0.84 + 0.24 * woolA + 0.1 * (woolB - 0.5) + 0.06 * (fuzz - 0.5)
  return {
    r: onStitch ? 174 : 96 * mix,
    g: onStitch ? 204 : 146 * mix,
    b: onStitch ? 142 : 78 * mix,
    height: clamp01(onStitch ? 0.82 : 0.44 * woolA + 0.34 * woolB + 0.22 * fuzz),
    roughness: onStitch ? 0.78 : clamp01(0.91 + 0.08 * fuzz),
  }
}

function sampleBurlap(u: number, v: number, px: number, py: number): Sample {
  const threads = 10
  const wu = u * threads
  const wv = v * threads
  const ix = Math.floor(wu)
  const iy = Math.floor(wv)
  const fu = wu - ix
  const fv = wv - iy
  const du = Math.abs(fu - 0.5) * 2
  const dv = Math.abs(fv - 0.5) * 2
  const profU = du < 0.84 ? Math.sqrt(1 - (du / 0.84) ** 2) : 0
  const profV = dv < 0.84 ? Math.sqrt(1 - (dv / 0.84) ** 2) : 0
  const sign = ((ix + iy) & 1) === 0 ? 0.16 : -0.16
  const twistU = 0.5 + 0.5 * Math.sin(TAU * (fu * 2 + wv * 1.5))
  const twistV = 0.5 + 0.5 * Math.sin(TAU * (fv * 2 - wu * 1.5))
  const hU = profU > 0 ? 0.48 + 0.34 * profU + sign * Math.cos(Math.PI * (fv - 0.5)) + 0.08 * twistU : 0
  const hV = profV > 0 ? 0.48 + 0.34 * profV - sign * Math.cos(Math.PI * (fu - 0.5)) + 0.08 * twistV : 0
  if (hU === 0 && hV === 0) return { r: 86, g: 62, b: 36, height: 0.06, roughness: 0.99 }
  const fuzz = hash2(px, py, SIZE, 61)
  const h = Math.max(hU, hV)
  const yarnTone = hU >= hV ? hash2(ix, 0, threads, 67) : hash2(0, iy, threads, 71)
  const shade = (0.76 + 0.32 * h) * (0.93 + 0.14 * yarnTone) + (fuzz - 0.5) * 0.05
  return {
    r: 186 * shade,
    g: 145 * shade,
    b: 92 * shade,
    height: clamp01(h + (fuzz - 0.5) * 0.06),
    roughness: clamp01(0.86 + 0.11 * (1 - h) + 0.04 * fuzz),
  }
}

function sampleWood(u: number, v: number, px: number, py: number): Sample {
  const warp = fbm(u, v, 4, 3, 79) * 0.34
  const grain = Math.pow(0.5 + 0.5 * Math.sin(TAU * (u * 5 + warp * 3.1)), 1.45)
  const streaks = fbm((u * 4) % 1, v, 24, 2, 83)
  const pore = hash2(px, py, SIZE, 89) > 0.95 ? -0.07 : 0
  const mix = 1 - 0.28 * grain + 0.1 * (streaks - 0.5) + pore
  return {
    r: 168 * mix,
    g: 112 * mix,
    b: 66 * mix,
    height: clamp01(0.56 - 0.24 * grain + 0.28 * streaks + pore),
    roughness: clamp01(0.64 + 0.18 * grain + 0.06 * (1 - streaks)),
  }
}

function sampleButtonRed(u: number, v: number): Sample {
  const sheen = fbm(u, v, 4, 2, 97)
  const polish = 0.5 + 0.5 * Math.sin(TAU * (u * 3 + v * 3 + sheen * 0.2))
  const shade = 0.96 + 0.07 * sheen + 0.03 * polish
  return {
    r: 206 * shade,
    g: 62 * shade,
    b: 48 * shade,
    height: clamp01(0.5 + 0.14 * polish + 0.1 * sheen),
    roughness: clamp01(0.16 + 0.07 * (1 - polish)),
  }
}

function sampleGreybox(u: number, v: number, px: number, py: number): Sample {
  const stipple = fbm(u, v, 32, 2, 103)
  const micro = hash2(px, py, SIZE, 107)
  const isMajor = Math.min(u, 1 - u, v, 1 - v) < 0.0085
  const subDist = Math.min(Math.min((u * 4) % 1, 1 - ((u * 4) % 1)), Math.min((v * 4) % 1, 1 - ((v * 4) % 1))) / 4
  const base = 0.96 + 0.06 * (stipple - 0.5) + 0.03 * (micro - 0.5)
  if (isMajor) return { r: 222, g: 216, b: 202, height: 0.66, roughness: 0.58 }
  if (subDist < 0.0045) return { r: 196 * base, g: 190 * base, b: 178 * base, height: 0.58, roughness: 0.66 }
  return {
    r: 176 * base,
    g: 170 * base,
    b: 158 * base,
    height: clamp01(0.45 + 0.2 * stipple + 0.08 * micro),
    roughness: clamp01(0.8 + 0.07 * stipple),
  }
}

function buildTexture(rgba: Uint8ClampedArray, srgb: boolean, repeat: number): Texture {
  let tex: Texture
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = SIZE
    canvas.height = SIZE
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const img = ctx.createImageData(SIZE, SIZE)
      img.data.set(rgba)
      ctx.putImageData(img, 0, 0)
    }
    tex = new CanvasTexture(canvas)
  } else {
    tex = new DataTexture(new Uint8Array(rgba.buffer), SIZE, SIZE, RGBAFormat)
  }
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.anisotropy = 8
  tex.colorSpace = srgb ? SRGBColorSpace : NoColorSpace
  tex.needsUpdate = true
  return tex
}

const SAMPLERS: Record<MaterialKey, { fn: (u: number, v: number, x: number, y: number) => Sample; repeat: number; bump: number }> = {
  cardboard: { fn: sampleCardboard, repeat: 3, bump: 2.1 },
  feltGreen: { fn: sampleFeltGreen, repeat: 2, bump: 1.9 },
  burlap: { fn: sampleBurlap, repeat: 4, bump: 3.1 },
  wood: { fn: sampleWood, repeat: 2, bump: 1.6 },
  buttonRed: { fn: (u, v) => sampleButtonRed(u, v), repeat: 1, bump: 0.45 },
  greybox: { fn: sampleGreybox, repeat: 3, bump: 0.9 },
}

function setRgba(buf: Uint8ClampedArray, p: number, r: number, g: number, b: number): void {
  buf[p] = clampByte(r)
  buf[p + 1] = clampByte(g)
  buf[p + 2] = clampByte(b)
  buf[p + 3] = 255
}

export function getProceduralTextures(key: MaterialKey): CraftTextureSet {
  const hit = textureCache.get(key)
  if (hit) return hit

  const { fn, repeat, bump } = SAMPLERS[key]
  const albedo = new Uint8ClampedArray(SIZE * SIZE * 4)
  const rough = new Uint8ClampedArray(SIZE * SIZE * 4)
  const normal = new Uint8ClampedArray(SIZE * SIZE * 4)
  const heights = new Float32Array(SIZE * SIZE)

  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const idx = y * SIZE + x
      const s = fn(x / SIZE, y / SIZE, x, y)
      heights[idx] = s.height
      const rv = s.roughness * 255
      setRgba(albedo, idx * 4, s.r, s.g, s.b)
      setRgba(rough, idx * 4, rv, rv, rv)
    }
  }

  const mask = SIZE - 1
  const hAt = (x: number, y: number) => heights[((y & mask) * SIZE) + (x & mask)]
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const dx = hAt(x + 1, y - 1) + 2 * hAt(x + 1, y) + hAt(x + 1, y + 1) - (hAt(x - 1, y - 1) + 2 * hAt(x - 1, y) + hAt(x - 1, y + 1))
      const dy = hAt(x - 1, y + 1) + 2 * hAt(x, y + 1) + hAt(x + 1, y + 1) - (hAt(x - 1, y - 1) + 2 * hAt(x, y - 1) + hAt(x + 1, y - 1))
      const nx = -dx * bump
      const ny = dy * bump
      const inv = 127.5 / Math.hypot(nx, ny, 1)
      setRgba(normal, (y * SIZE + x) * 4, nx * inv + 127.5, ny * inv + 127.5, inv + 127.5)
    }
  }

  const nScale = key === 'buttonRed' ? 0.2 : 0.85
  const set: CraftTextureSet = {
    map: buildTexture(albedo, true, repeat),
    normalMap: buildTexture(normal, false, repeat),
    roughnessMap: buildTexture(rough, false, repeat),
    normalScale: new Vector2(nScale, nScale),
  }
  textureCache.set(key, set)
  return set
}
