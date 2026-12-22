import {
  BufferGeometry,
  CanvasTexture,
  Color,
  DataTexture,
  Float32BufferAttribute,
  MeshStandardMaterial,
  NoColorSpace,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  Vector2,
  type Texture,
} from 'three'

const SIZE = 256
const TAU = Math.PI * 2
const clampByte = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : Math.round(v))
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0))
  return t * t * (3 - 2 * t)
}

let cachedKnitMat: MeshStandardMaterial | null = null
let cachedHeadGeo: BufferGeometry | null = null

function hash2(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period
  const y = ((iy % period) + period) % period
  let h = Math.imul(x + 374761393, 668265263) ^ Math.imul(y + 1274126177, 2246822519) ^ Math.imul(seed, 3266489917)
  h = Math.imul(h ^ (h >>> 15), 2246822519)
  h = Math.imul(h ^ (h >>> 13), 3266489917)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}

function makeTex(rgba: Uint8ClampedArray, srgb: boolean, rx: number, ry: number): Texture {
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
  tex.repeat.set(rx, ry)
  tex.anisotropy = 8
  tex.colorSpace = srgb ? SRGBColorSpace : NoColorSpace
  tex.needsUpdate = true
  return tex
}

/**
 * Chunky dark-chocolate stockinette V-stitch sweater knit PBR material
 * matching Sackboy's dark brown vertical V-loop yarn weave.
 */
export function getHeroKnitMaterial(): MeshStandardMaterial {
  if (cachedKnitMat) return cachedKnitMat

  const cols = 12
  const rows = 16
  const albedo = new Uint8ClampedArray(SIZE * SIZE * 4)
  const rough = new Uint8ClampedArray(SIZE * SIZE * 4)
  const normal = new Uint8ClampedArray(SIZE * SIZE * 4)
  const heights = new Float32Array(SIZE * SIZE)

  for (let y = 0; y < SIZE; y += 1) {
    const v = y / SIZE
    for (let x = 0; x < SIZE; x += 1) {
      const u = x / SIZE
      const colF = u * cols
      const colIdx = Math.floor(colF)
      const cu = colF - colIdx
      const isLeft = cu < 0.5
      const localX = isLeft ? (0.5 - cu) * 2 : (cu - 0.5) * 2
      const slant = v * rows + localX * 0.72
      const rowIdx = Math.floor(slant)
      const legCross = slant - rowIdx

      const tubeAcross = Math.sin(Math.PI * clamp01((localX - 0.05) / 0.88))
      const tubeAlong = Math.sin(Math.PI * clamp01((legCross - 0.06) / 0.88))
      const plyTwist = 0.5 + 0.5 * Math.sin(TAU * (localX * 2.2 + (isLeft ? 1 : -1) * slant * 1.4))
      const fuzz = hash2(x, y, SIZE, 131)
      const colTone = hash2(colIdx, rowIdx, cols * rows, 149)

      const loopH = Math.pow(Math.max(0, tubeAcross * tubeAlong), 0.62)
      const h = clamp01(0.08 + 0.78 * loopH + 0.09 * loopH * plyTwist + (fuzz - 0.5) * 0.07)
      heights[y * SIZE + x] = h

      const shade = (0.34 + 0.84 * h) * (0.91 + 0.18 * colTone) + (fuzz - 0.5) * 0.06
      const p = (y * SIZE + x) * 4
      albedo[p] = clampByte(96 * shade)
      albedo[p + 1] = clampByte(63 * shade)
      albedo[p + 2] = clampByte(41 * shade)
      albedo[p + 3] = 255

      const rv = clampByte(clamp01(0.96 - 0.11 * loopH + 0.04 * fuzz) * 255)
      rough[p] = rv
      rough[p + 1] = rv
      rough[p + 2] = rv
      rough[p + 3] = 255
    }
  }

  const mask = SIZE - 1
  const hAt = (x: number, y: number) => heights[((y & mask) * SIZE) + (x & mask)]
  const bump = 3.8
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      const dx = hAt(x + 1, y - 1) + 2 * hAt(x + 1, y) + hAt(x + 1, y + 1) - (hAt(x - 1, y - 1) + 2 * hAt(x - 1, y) + hAt(x - 1, y + 1))
      const dy = hAt(x - 1, y + 1) + 2 * hAt(x, y + 1) + hAt(x + 1, y + 1) - (hAt(x - 1, y - 1) + 2 * hAt(x, y - 1) + hAt(x + 1, y - 1))
      const nx = -dx * bump
      const ny = dy * bump
      const inv = 127.5 / Math.hypot(nx, ny, 1)
      const p = (y * SIZE + x) * 4
      normal[p] = clampByte(nx * inv + 127.5)
      normal[p + 1] = clampByte(ny * inv + 127.5)
      normal[p + 2] = clampByte(inv + 127.5)
      normal[p + 3] = 255
    }
  }

  cachedKnitMat = new MeshStandardMaterial({
    color: new Color('#ffffff'),
    map: makeTex(albedo, true, 2, 2),
    normalMap: makeTex(normal, false, 2, 2),
    normalScale: new Vector2(1.1, 1.1),
    roughnessMap: makeTex(rough, false, 2, 2),
    roughness: 1,
    metalness: 0,
  })
  return cachedKnitMat
}

/**
 * Custom pillow-sack head geometry: blocky flat-topped sewn sack silhouette
 * with slightly flared top sack corners, recessed wide open mouth cavity,
 * raised knit lip rim, and subtle eye-socket dimples.
 */
export function getSackHeadGeometry(): BufferGeometry {
  if (cachedHeadGeo) return cachedHeadGeo

  const latSegs = 36
  const lonSegs = 48
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let i = 0; i <= latSegs; i += 1) {
    const v = i / latSegs
    const theta = v * Math.PI
    const st = Math.sin(theta)
    const ct = Math.cos(theta)

    for (let j = 0; j <= lonSegs; j += 1) {
      const u = j / lonSegs
      const phi = u * TAU
      const sx = st * Math.sin(phi)
      const sy = ct
      const sz = st * Math.cos(phi)

      // Soft squircle / rounded-cube pillow shaping
      const bx = Math.sign(sx) * Math.pow(Math.abs(sx), 0.72)
      const by = Math.sign(sy) * Math.pow(Math.abs(sy), 0.74)
      const bz = Math.sign(sz) * Math.pow(Math.abs(sz), 0.78)

      let px = bx * 0.355
      let py = by * 0.325
      let pz = bz * 0.295

      // Flat sewn sack top + subtle top-corner pillow ears + full lower cheeks
      const topFlat = smoothstep(0.42, 0.96, sy)
      py -= topFlat * 0.042 * (1 - 0.38 * sx * sx)
      px *= 1 + 0.065 * topFlat - 0.08 * smoothstep(-0.35, -0.98, sy)
      px *= 1 + 0.055 * smoothstep(0.1, -0.45, sy) * smoothstep(-0.92, -0.35, sy)

      // Wide recessed open mouth socket on front lower face
      if (sz > 0.15) {
        const mx = px / 0.235
        const my = (py + 0.068) / 0.092
        // Slightly arched D-mouth shape
        const archY = my - 0.16 * (1 - Math.min(1, mx * mx))
        const mDist = Math.hypot(mx * 0.92, archY)
        const frontMask = smoothstep(0.15, 0.55, sz)
        const cavity = (1 - smoothstep(0.68, 1.02, mDist)) * frontMask
        const lipRim = Math.exp(-((mDist - 1.03) ** 2) / 0.022) * frontMask
        pz = pz * (1 - 0.58 * cavity) - 0.065 * cavity + 0.02 * lipRim
        py -= 0.012 * cavity * Math.sign(archY)

        // Subtle recessed eye sockets
        const exL = Math.hypot((px + 0.142) / 0.062, (py - 0.095) / 0.056)
        const exR = Math.hypot((px - 0.142) / 0.062, (py - 0.095) / 0.056)
        const eyeIndent = ((1 - smoothstep(0.4, 1.15, exL)) + (1 - smoothstep(0.4, 1.15, exR))) * frontMask
        pz -= 0.022 * eyeIndent
      }

      positions.push(px, py, pz)
      uvs.push(u * 1.5, (1 - v) * 1.15)
    }
  }

  for (let i = 0; i < latSegs; i += 1) {
    for (let j = 0; j < lonSegs; j += 1) {
      const a = i * (lonSegs + 1) + j
      const b = a + lonSegs + 1
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }

  const geo = new BufferGeometry()
  geo.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  cachedHeadGeo = geo
  return geo
}
