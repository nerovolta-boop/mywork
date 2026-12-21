import gym from '../../levels/gym.json'
import level01 from '../../levels/level-01.json'
import type { LevelId } from '../engine/store'
import { validateLevel, type LevelDef } from './schema'

const RAW: Record<LevelId, unknown> = {
  gym,
  'level-01': level01,
}

export const LEVEL_IDS: LevelId[] = ['gym', 'level-01']

export function loadLevel(id: LevelId): LevelDef {
  return validateLevel(RAW[id])
}
