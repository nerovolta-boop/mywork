import { describe, expect, it } from 'vitest'
import { RepeatWrapping, SRGBColorSpace } from 'three'
import { MATERIAL_KEYS, craftColor, getMaterial, isMaterialKey, type MaterialKey } from '../src/art/materials'
import { getProceduralTextures } from '../src/art/proceduralTextures'

describe('craft PBR materials', () => {
  const expectedKeys: MaterialKey[] = ['cardboard', 'feltGreen', 'burlap', 'wood', 'buttonRed', 'greybox']

  it('preserves all 6 craft material keys', () => {
    expect(MATERIAL_KEYS).toEqual(expectedKeys)
    for (const key of expectedKeys) {
      expect(isMaterialKey(key)).toBe(true)
      expect(craftColor(key)).toMatch(/^#[0-9a-f]{6}$/i)
    }
    expect(isMaterialKey('neonPlastic')).toBe(false)
  })

  it('generates and caches tileable albedo, normal, and roughness maps per material key', () => {
    for (const key of expectedKeys) {
      const matA = getMaterial(key)
      const matB = getMaterial(key)
      expect(matA).toBe(matB)
      expect(matA.map).toBeTruthy()
      expect(matA.normalMap).toBeTruthy()
      expect(matA.roughnessMap).toBeTruthy()
      expect(matA.map?.colorSpace).toBe(SRGBColorSpace)
      expect(matA.map?.wrapS).toBe(RepeatWrapping)
      expect(matA.map?.wrapT).toBe(RepeatWrapping)
      expect(matA.normalMap?.wrapS).toBe(RepeatWrapping)
      expect(matA.roughnessMap?.wrapT).toBe(RepeatWrapping)

      const texSet = getProceduralTextures(key)
      expect(matA.map).toBe(texSet.map)
      expect(matA.normalMap).toBe(texSet.normalMap)
      expect(matA.roughnessMap).toBe(texSet.roughnessMap)
    }
  })
})
