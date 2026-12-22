import { feetOffset, liveConfig } from '../player/config'
import type { PlayerStateName, Vec3 } from '../player/state'
import type { Vec3Tuple } from './schema'

export type PatrolState = {
  progress: number
  direction: 1 | -1
  facing: number
  position: Vec3Tuple
}

export type EnemyContactOutcome = 'stomp' | 'slap' | 'hazard' | 'none'

export type SpikeCycle = {
  phase: 'dormant' | 'telegraph' | 'active'
  extension: number
  jitter: number
}

export function createPatrolState(waypoints: Vec3Tuple[], initialPos?: Vec3Tuple): PatrolState {
  const start = initialPos ?? waypoints[0] ?? [0, 0, 0]
  const next = waypoints[1] ?? start
  const facing = Math.atan2(next[0] - start[0], next[2] - start[2])
  return { progress: 0, direction: 1, facing, position: [start[0], start[1], start[2]] }
}

export function stepPatrol(state: PatrolState, waypoints: Vec3Tuple[], speed: number, dt: number): PatrolState {
  if (waypoints.length < 2 || speed <= 0 || dt <= 0) return state
  const lengths: number[] = []
  let total = 0
  for (let i = 0; i < waypoints.length - 1; i += 1) {
    const a = waypoints[i]
    const b = waypoints[i + 1]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    lengths.push(len)
    total += len
  }
  if (total <= 0) return state

  let progress = state.progress + state.direction * speed * dt
  let direction = state.direction
  if (progress >= total) {
    progress = total
    direction = -1
  } else if (progress <= 0) {
    progress = 0
    direction = 1
  }

  let rem = progress
  let pos = waypoints[0]
  let facing = state.facing
  for (let i = 0; i < lengths.length; i += 1) {
    if (rem <= lengths[i] || i === lengths.length - 1) {
      const a = waypoints[i]
      const b = waypoints[i + 1]
      const t = lengths[i] === 0 ? 0 : rem / lengths[i]
      pos = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
      const dx = (b[0] - a[0]) * direction
      const dz = (b[2] - a[2]) * direction
      if (Math.hypot(dx, dz) > 0.001) facing = Math.atan2(dx, dz)
      break
    }
    rem -= lengths[i]
  }
  return { progress, direction, facing, position: pos }
}

export function classifyEnemyContact(
  playerPos: Vec3,
  playerVelY: number,
  playerState: PlayerStateName,
  playerFacing: number,
  enemyPos: Vec3,
): EnemyContactOutcome {
  if (playerState === 'Respawn') return 'none'
  const horiz = Math.hypot(playerPos.x - enemyPos.x, playerPos.z - enemyPos.z)
  const dy = Math.abs(playerPos.y - enemyPos.y)

  if (playerState === 'Slap' && dy < 1.35) {
    const ox = playerPos.x + Math.sin(playerFacing) * 0.9
    const oz = playerPos.z + Math.cos(playerFacing) * 0.9
    if (Math.hypot(enemyPos.x - ox, enemyPos.z - oz) <= liveConfig.slapRange || horiz <= 1.25) {
      return 'slap'
    }
  }

  const feetY = playerPos.y - feetOffset()
  if (horiz < 0.88 && feetY >= enemyPos.y - 0.05 && feetY <= enemyPos.y + 0.65 && playerVelY <= 1.5) {
    return 'stomp'
  }

  if (horiz < 0.74 && dy < 0.82) {
    return 'hazard'
  }
  return 'none'
}

export function evaluateSpikeCycle(elapsedMs: number, periodMs: number, activeMs: number): SpikeCycle {
  const safePeriod = Math.max(100, periodMs)
  const safeActive = Math.min(safePeriod - 10, Math.max(10, activeMs))
  const inactiveMs = safePeriod - safeActive
  const telegraphMs = Math.min(550, inactiveMs * 0.45)
  const dormantEnd = inactiveMs - telegraphMs
  const t = ((elapsedMs % safePeriod) + safePeriod) % safePeriod

  if (t < dormantEnd) return { phase: 'dormant', extension: 0, jitter: 0 }
  if (t < inactiveMs) {
    const u = telegraphMs > 0 ? (t - dormantEnd) / telegraphMs : 1
    return {
      phase: 'telegraph',
      extension: 0.14 + 0.08 * u,
      jitter: Math.sin(t * 0.09) * 0.045 * (0.4 + 0.6 * u),
    }
  }
  const a = (t - inactiveMs) / safeActive
  const ext = a < 0.12 ? a / 0.12 : a > 0.88 ? (1 - a) / 0.12 : 1
  return { phase: 'active', extension: Math.max(0.2, ext), jitter: 0 }
}

export function hitsActiveSpike(
  playerPos: Vec3,
  playerState: PlayerStateName,
  spikePos: Vec3Tuple,
  spikeSize: Vec3Tuple,
  cycle: SpikeCycle,
): boolean {
  if (cycle.phase !== 'active' || playerState === 'Respawn') return false
  const hitX = Math.abs(playerPos.x - spikePos[0]) < spikeSize[0] * 0.5 + 0.26
  const hitZ = Math.abs(playerPos.z - spikePos[2]) < spikeSize[2] * 0.5 + 0.26
  if (!hitX || !hitZ) return false
  const feetY = playerPos.y - feetOffset()
  const topY = spikePos[1] + spikeSize[1] * cycle.extension
  return feetY <= topY + 0.12 && playerPos.y >= spikePos[1] - 0.3
}
