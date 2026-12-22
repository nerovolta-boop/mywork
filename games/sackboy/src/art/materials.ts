import { Color, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import { getProceduralTextures } from './proceduralTextures'

export type MaterialKey = 'cardboard' | 'feltGreen' | 'burlap' | 'wood' | 'buttonRed' | 'greybox'

type CraftSpec = {
  color: string
  roughness: number
  metalness: number
  glossyLacquer?: boolean
}

const SPECS: Record<MaterialKey, CraftSpec> = {
  cardboard: { color: '#c8a069', roughness: 1, metalness: 0.02 },
  feltGreen: { color: '#60924e', roughness: 1, metalness: 0 },
  burlap: { color: '#ba915c', roughness: 1, metalness: 0 },
  wood: { color: '#a87042', roughness: 1, metalness: 0.03 },
  buttonRed: { color: '#ce3e30', roughness: 1, metalness: 0.06, glossyLacquer: true },
  greybox: { color: '#b0aaa0', roughness: 1, metalness: 0.02 },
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
  const maps = getProceduralTextures(key)
  const baseParams = {
    color: new Color('#ffffff'),
    map: maps.map,
    normalMap: maps.normalMap,
    normalScale: maps.normalScale,
    roughnessMap: maps.roughnessMap,
    roughness: spec.roughness,
    metalness: spec.metalness,
  }

  const material: MeshStandardMaterial = spec.glossyLacquer
    ? new MeshPhysicalMaterial({
        ...baseParams,
        clearcoat: 0.9,
        clearcoatRoughness: 0.1,
        reflectivity: 0.9,
      })
    : new MeshStandardMaterial(baseParams)

  cache.set(key, material)
  return material
}

export function craftColor(key: MaterialKey): string {
  return SPECS[key].color
}
