import { describe, expect, it } from 'vitest'
import { getHeroKnitMaterial, getSackHeadGeometry } from '../src/art/heroKnit'
import { bindSlapAudioUnlock, playGrabSound, playSlapSound, playThrowSound } from '../src/art/slapSound'
import { computeSlapArc } from '../src/player/plushAnim'

describe('hero knit mesh, slap arc & foley audio', () => {
  it('caches dark V-knit PBR material and custom pillow-sack head geometry', () => {
    const matA = getHeroKnitMaterial()
    const matB = getHeroKnitMaterial()
    expect(matA).toBe(matB)
    expect(matA.map).toBeTruthy()
    expect(matA.normalMap).toBeTruthy()
    expect(matA.roughnessMap).toBeTruthy()

    const geoA = getSackHeadGeometry()
    const geoB = getSackHeadGeometry()
    expect(geoA).toBe(geoB)
    expect(geoA.getAttribute('position').count).toBeGreaterThan(1000)
    expect(geoA.getAttribute('normal').count).toBeGreaterThan(1000)
  })

  it('extends open hand to full reach mid-swing and sweeps horizontally across torso', () => {
    const windup = computeSlapArc(0.24, 1)
    const mid = computeSlapArc(0.13, 1)
    const follow = computeSlapArc(0.08, 1)

    expect(mid.ext).toBeGreaterThan(0.95)
    expect(mid.swooshAlpha).toBeGreaterThan(0.35)
    expect(windup.sweep).toBeGreaterThan(0.5)
    expect(follow.sweep).toBeLessThan(-0.5)
  })

  it('safely guards Web Audio slap, grab, and throw synthesizers in headless environments', () => {
    const unbind = bindSlapAudioUnlock()
    expect(() => playSlapSound()).not.toThrow()
    expect(() => playGrabSound(true)).not.toThrow()
    expect(() => playGrabSound(false)).not.toThrow()
    expect(() => playThrowSound()).not.toThrow()
    expect(() => unbind()).not.toThrow()
  })
})
