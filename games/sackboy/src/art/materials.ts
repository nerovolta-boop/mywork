import { Color, MeshStandardMaterial } from 'three'

export type MaterialKey = 'cardboard' | 'feltGreen' | 'burlap' | 'wood' | 'buttonRed' | 'greybox'

type CraftSpec = {
  color: string
  roughness: number
  metalness: number
}

const SPECS: Record<MaterialKey, CraftSpec> = {
  cardboard: { color: '#c4a06a', roughness: 0.92, metalness: 0.02 },
  feltGreen: { color: '#5f8f4e', roughness: 0.98, metalness: 0 },
  burlap: { color: '#b08958', roughness: 0.95, metalness: 0 },
  wood: { color: '#8d5a32', roughness: 0.78, metalness: 0.04 },
  buttonRed: { color: '#c44536', roughness: 0.45, metalness: 0.08 },
  greybox: { color: '#b7b1a6', roughness: 0.86, metalness: 0.02 },
}

const cache = new Map<MaterialKey, MeshStandardMaterial>()

export const MATERIAL_KEYS = Object.keys(SPECS) as MaterialKey[]

export function isMaterialKey(value: string): value is MaterialKey {
  return value in SPECS
}

export function getMaterial(key: MaterialKey = 'greybox'): MeshStandardMaterial {
  const cached = cache.get(key)
  if (cached) return cached
  const spec = SPECS[key]
  const material = new MeshStandardMaterial({
    color: new Color(spec.color),
    roughness: spec.roughness,
    metalness: spec.metalness,
  })
  cache.set(key, material)
  return material
}

export function craftColor(key: MaterialKey): string {
  return SPECS[key].color
}
