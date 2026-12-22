import { useSyncExternalStore } from 'react'
import type { PlayerStateName, Vec3 } from '../player/state'

export type LevelId = 'gym' | 'level-01'

export type GameState = {
  levelId: LevelId
  bells: number
  orbs: number
  bellsTotal: number
  orbsTotal: number
  playerState: PlayerStateName
  fps: number
  finished: boolean
  spawn: Vec3
  checkpoint: Vec3
  carryingId: string | null
  switches: Record<string, boolean>
  collected: Record<string, boolean>
}

export const runtime = {
  playerPos: { x: 0, y: 1.2, z: 0 } as Vec3,
  playerVelY: 0,
  facing: 0,
  cameraForward: { x: 0, y: 0, z: -1 } as Vec3,
  cameraRight: { x: 1, y: 0, z: 0 } as Vec3,
  killY: -12,
}

const listeners = new Set<() => void>()

let state: GameState = {
  levelId: 'gym',
  bells: 0,
  orbs: 0,
  bellsTotal: 0,
  orbsTotal: 0,
  playerState: 'Idle',
  fps: 60,
  finished: false,
  spawn: { x: 0, y: 1.2, z: 0 },
  checkpoint: { x: 0, y: 1.2, z: 0 },
  carryingId: null,
  switches: {},
  collected: {},
}

function emit(): void {
  for (const listener of listeners) listener()
}

export function getGameState(): GameState {
  return state
}

export function setGameState(patch: Partial<GameState>): void {
  state = { ...state, ...patch }
  emit()
}

export function setPlayerStateIfChanged(next: PlayerStateName): void {
  if (state.playerState === next) return
  setGameState({ playerState: next })
}

export function resetLevelProgress(spawn: Vec3, bellsTotal: number, orbsTotal: number, killY: number): void {
  runtime.playerPos = { ...spawn }
  runtime.playerVelY = 0
  runtime.facing = 0
  runtime.killY = killY
  state = {
    ...state,
    bells: 0,
    orbs: 0,
    bellsTotal,
    orbsTotal,
    finished: false,
    spawn: { ...spawn },
    checkpoint: { ...spawn },
    carryingId: null,
    switches: {},
    collected: {},
    playerState: 'Idle',
  }
  emit()
}

export function subscribeGame(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useGameState(): GameState {
  return useSyncExternalStore(subscribeGame, getGameState, getGameState)
}
