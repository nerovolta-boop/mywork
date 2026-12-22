import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  CanvasTexture,
  DataTexture,
  RGBAFormat,
  SRGBColorSpace,
  type DirectionalLight,
  type Object3D,
  type Texture,
} from 'three'
import { runtime } from '../engine/store'

let backdropCache: Texture | null = null

function getStudioBackdropTexture(): Texture {
  if (backdropCache) return backdropCache
  const w = 256
  const h = 256
  const data = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y += 1) {
    const ny = y / (h - 1)
    for (let x = 0; x < w; x += 1) {
      const nx = x / (w - 1) - 0.5
      const radial = Math.hypot(nx * 1.15, (ny - 0.46) * 1.05)
      const glow = Math.max(0, 1 - radial * 1.18)
      const horizon = Math.exp(-((ny - 0.52) ** 2) * 7)
      const r = 216 + 34 * glow + 8 * horizon
      const g = 186 + 44 * glow + 10 * horizon
      const b = 146 + 52 * glow + 12 * horizon
      const p = (y * w + x) * 4
      data[p] = Math.min(255, Math.round(r))
      data[p + 1] = Math.min(255, Math.round(g))
      data[p + 2] = Math.min(255, Math.round(b))
      data[p + 3] = 255
    }
  }
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')
    if (ctx) {
      const img = ctx.createImageData(w, h)
      img.data.set(data)
      ctx.putImageData(img, 0, 0)
    }
    backdropCache = new CanvasTexture(canvas)
  } else {
    backdropCache = new DataTexture(new Uint8Array(data.buffer), w, h, RGBAFormat)
  }
  backdropCache.colorSpace = SRGBColorSpace
  backdropCache.needsUpdate = true
  return backdropCache
}

const BACKDROP_HILLS: ReadonlyArray<{ x: number; y: number; z: number; rx: number; ry: number; color: string }> = [
  { x: -4, y: -3.2, z: -15.5, rx: 9.5, ry: 5.2, color: '#cfb38c' },
  { x: 11, y: -2.6, z: -17.5, rx: 12.5, ry: 6.4, color: '#c6a882' },
  { x: 25, y: -3.0, z: -15.0, rx: 10.0, ry: 5.5, color: '#d3b892' },
  { x: 39, y: -2.4, z: -17.2, rx: 13.0, ry: 6.8, color: '#c5a780' },
  { x: 54, y: -3.1, z: -15.4, rx: 10.5, ry: 5.6, color: '#cfb38c' },
]

export function StudioLighting() {
  const keyLight = useRef<DirectionalLight>(null)
  const keyTarget = useRef<Object3D>(null)
  const backdropMap = useMemo(() => getStudioBackdropTexture(), [])

  useEffect(() => {
    if (keyLight.current && keyTarget.current) {
      keyLight.current.target = keyTarget.current
    }
  }, [])

  useFrame(() => {
    const light = keyLight.current
    const target = keyTarget.current
    if (!light || !target) return
    const focusX = Math.round(runtime.playerPos.x * 2) / 2
    target.position.set(focusX, 0.5, 0)
    target.updateMatrixWorld()
    light.position.set(focusX + 10, 19, 13)
  })

  return (
    <>
      <color attach="background" args={['#e8d5b8']} />
      <fog attach="fog" args={['#e8d5b8', 24, 66]} />

      {/* Cool soft-blue skylight fill + warm wooden tabletop bounce */}
      <hemisphereLight args={['#cce2ff', '#9c7248', 0.82]} />

      {/* Warm golden-white studio key lamp with soft high-res tabletop shadows */}
      <object3D ref={keyTarget} position={[0, 0.5, 0]} />
      <directionalLight
        ref={keyLight}
        castShadow
        color="#fff2d9"
        position={[10, 19, 13]}
        intensity={2.05}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={54}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={15}
        shadow-camera-bottom={-13}
        shadow-bias={-0.00035}
        shadow-normalBias={0.02}
        shadow-radius={3}
      />

      {/* Subtle warm back-left rim light for plush burlap & felt edge sheen */}
      <directionalLight color="#ffc98a" position={[-14, 11, -15]} intensity={0.85} />

      {/* Gentle front-left studio softbox catchlight */}
      <directionalLight color="#eef5ff" position={[-9, 7, 15]} intensity={0.26} />

      {/* Warm seamless studio backdrop cyclorama & tabletop craft cutouts (no colliders) */}
      <group>
        <mesh position={[24, 7, -23]}>
          <planeGeometry args={[170, 62]} />
          <meshBasicMaterial map={backdropMap} fog={false} depthWrite={false} />
        </mesh>
        <mesh position={[24, -10.5, -4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[170, 64]} />
          <meshStandardMaterial color="#d5b891" roughness={0.94} metalness={0} />
        </mesh>
        {BACKDROP_HILLS.map((hill, idx) => (
          <mesh key={idx} position={[hill.x, hill.y, hill.z]} scale={[hill.rx, hill.ry, 1]}>
            <circleGeometry args={[1, 32]} />
            <meshStandardMaterial color={hill.color} roughness={0.96} metalness={0} />
          </mesh>
        ))}
      </group>
    </>
  )
}
