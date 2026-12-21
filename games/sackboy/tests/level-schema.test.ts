import { describe, expect, it } from 'vitest'
import gym from '../levels/gym.json'
import level01 from '../levels/level-01.json'
import { LevelSchemaError, validateLevel } from '../src/level/schema'

describe('level schema', () => {
  it('accepts the starter gym and mini-stage', () => {
    const gymLevel = validateLevel(gym)
    const stage = validateLevel(level01)
    expect(gymLevel.objects.some((object) => object.type === 'movingPlatform')).toBe(true)
    expect(gymLevel.objects.some((object) => object.type === 'bouncePad')).toBe(true)
    expect(gymLevel.objects.some((object) => object.type === 'crumble')).toBe(true)
    expect(gymLevel.objects.some((object) => object.type === 'switch')).toBe(true)
    expect(gymLevel.objects.some((object) => object.type === 'checkpoint')).toBe(true)
    expect(stage.objects.some((object) => object.type === 'crate')).toBe(true)
    expect(stage.objects.some((object) => object.type === 'finish')).toBe(true)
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
})
