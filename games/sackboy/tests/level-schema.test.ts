import { describe, expect, it } from 'vitest'
import gym from '../levels/gym.json'
import level01 from '../levels/level-01.json'
import { MATERIAL_KEYS } from '../src/art/materials'
import { prepareLevel } from '../src/level/loader'
import { LevelSchemaError, validateLevel } from '../src/level/schema'

describe('level schema', () => {
  it('accepts the starter gym and full 5-beat level-01 stage', () => {
    const gymLevel = validateLevel(gym)
    const stage = validateLevel(level01)
    expect(gymLevel.objects.some((object) => object.type === 'movingPlatform')).toBe(true)
    expect(gymLevel.objects.some((object) => object.type === 'bouncePad')).toBe(true)
    expect(gymLevel.objects.some((object) => object.type === 'crumble')).toBe(true)
    expect(gymLevel.objects.some((object) => object.type === 'switch')).toBe(true)
    expect(gymLevel.objects.some((object) => object.type === 'checkpoint')).toBe(true)

    expect(stage.objects.some((object) => object.type === 'crate')).toBe(true)
    expect(stage.objects.some((object) => object.type === 'door')).toBe(true)
    expect(stage.objects.some((object) => object.type === 'bridge')).toBe(true)
    expect(stage.objects.some((object) => object.type === 'patrolEnemy')).toBe(true)
    expect(stage.objects.some((object) => object.type === 'spikeHazard')).toBe(true)
    expect(stage.objects.some((object) => object.type === 'finish')).toBe(true)

    const usedMaterials = new Set(
      stage.objects.flatMap((object) => ('material' in object && object.material ? [object.material] : [])),
    )
    for (const key of MATERIAL_KEYS) {
      expect(usedMaterials.has(key)).toBe(true)
    }

    const spawned = prepareLevel(stage)
    expect(spawned.enemiesTotal).toBeGreaterThanOrEqual(2)
    expect(spawned.hazardsTotal).toBeGreaterThanOrEqual(2)
    expect(spawned.orbsTotal).toBeGreaterThanOrEqual(3)
    expect(spawned.bellsTotal).toBeGreaterThanOrEqual(10)
    expect(spawned.spawns.some((entry) => entry.object.type === 'patrolEnemy')).toBe(true)
    expect(spawned.spawns.some((entry) => entry.object.type === 'spikeHazard')).toBe(true)
  })

  it('rejects a level missing spawn', () => {
    expect(() => validateLevel({ ...gym, spawn: undefined })).toThrow(LevelSchemaError)
  })

  it('rejects an unknown prefab type', () => {
    expect(() =>
      validateLevel({
        ...gym,
        objects: [{ type: 'lava', position: [0, 0, 0] }],
      }),
    ).toThrow(/supported prefab type/)
  })

  it('validates patrolEnemy waypoints and positive speed', () => {
    expect(() =>
      validateLevel({
        ...gym,
        objects: [{ type: 'patrolEnemy', position: [0, 1, 0], waypoints: [[0, 1, 0]] }],
      }),
    ).toThrow(/at least 2 points/)

    expect(() =>
      validateLevel({
        ...gym,
        objects: [{ type: 'patrolEnemy', position: [0, 1, 0], waypoints: [[0, 1, 0], [4, 1, 0]], speed: -1 }],
      }),
    ).toThrow(/positive number/)
  })

  it('validates spikeHazard dimensions and activeMs < periodMs', () => {
    expect(() =>
      validateLevel({
        ...gym,
        objects: [{ type: 'spikeHazard', position: [0, 0.5, 0], size: [1, 0.6, 1], periodMs: 1200, activeMs: 1500 }],
      }),
    ).toThrow(/smaller than periodMs/)

    expect(() =>
      validateLevel({
        ...gym,
        objects: [{ type: 'spikeHazard', position: [0, 0.5, 0], size: [0, 0.6, 1], periodMs: 1800, activeMs: 600 }],
      }),
    ).toThrow(/positive/)
  })
})
