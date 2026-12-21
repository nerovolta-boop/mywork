import type { PlayerConfig } from './config'

export type PlayerStateName =
  | 'Idle'
  | 'Run'
  | 'Jump'
  | 'FlutterHover'
  | 'Roll'
  | 'Slap'
  | 'GrabCarry'
  | 'Respawn'

export type Vec3 = { x: number; y: number; z: number }

export type PlayerInput = {
  moveX: number
  moveZ: number
  jumpPressed: boolean
  jumpHeld: boolean
  jumpReleased: boolean
  rollPressed: boolean
  slapPressed: boolean
  grabPressed: boolean
}

export type PlayerEvent = 'jump' | 'roll' | 'slap' | 'grab' | 'throw' | 'respawned'

export type PlayerSim = {
  state: PlayerStateName
  position: Vec3
  velocity: Vec3
  grounded: boolean
  facing: number
  coyoteMs: number
  jumpBufferMs: number
  flutterMs: number
  rollMs: number
  rollCooldownMs: number
  slapMs: number
  slapCooldownMs: number
  carrying: boolean
  jumpCutApplied: boolean
  respawnMs: number
  spawn: Vec3
}

export type StepResult = { sim: PlayerSim; events: PlayerEvent[] }

const EMPTY_INPUT: PlayerInput = {
  moveX: 0,
  moveZ: 0,
  jumpPressed: false,
  jumpHeld: false,
  jumpReleased: false,
  rollPressed: false,
  slapPressed: false,
  grabPressed: false,
}

export function emptyInput(): PlayerInput {
  return { ...EMPTY_INPUT }
}

export function createPlayerSim(spawn: Vec3, cfg: PlayerConfig): PlayerSim {
  return {
    state: 'Idle',
    position: { ...spawn },
    velocity: { x: 0, y: 0, z: 0 },
    grounded: false,
    facing: 0,
    coyoteMs: cfg.coyoteMs,
    jumpBufferMs: 0,
    flutterMs: cfg.flutterDurationMs,
    rollMs: 0,
    rollCooldownMs: 0,
    slapMs: 0,
    slapCooldownMs: 0,
    carrying: false,
    jumpCutApplied: false,
    respawnMs: 0,
    spawn: { ...spawn },
  }
}

export function requestRespawn(sim: PlayerSim, cfg: PlayerConfig): PlayerSim {
  return {
    ...sim,
    state: 'Respawn',
    velocity: { x: 0, y: 0, z: 0 },
    carrying: false,
    grounded: false,
    respawnMs: cfg.respawnMs,
  }
}
