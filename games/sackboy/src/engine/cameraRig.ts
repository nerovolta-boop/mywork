import type { PlayerConfig } from '../player/config'
import type { Vec3 } from '../player/state'

export type CameraPose = {
  position: Vec3
  lookAt: Vec3
  forward: Vec3
  right: Vec3
}

function distSq(a: Vec3, b: Vec3): number {
  const dx = a.x - b.x
  const dy = a.y - b.y
  const dz = a.z - b.z
  return dx * dx + dy * dy + dz * dz
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

function lerpVec(a: Vec3, b: Vec3, t: number): Vec3 {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) }
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1
  return { x: v.x / len, y: v.y / len, z: v.z / len }
}

export function closestPointOnRail(rail: Vec3[], point: Vec3): { point: Vec3; tangent: Vec3 } {
  if (rail.length === 0) return { point: { ...point }, tangent: { x: 1, y: 0, z: 0 } }
  if (rail.length === 1) return { point: { ...rail[0] }, tangent: { x: 1, y: 0, z: 0 } }

  let best = rail[0]
  let bestDist = Number.POSITIVE_INFINITY
  let tangent: Vec3 = { x: 1, y: 0, z: 0 }

  for (let i = 0; i < rail.length - 1; i += 1) {
    const a = rail[i]
    const b = rail[i + 1]
    const ab = { x: b.x - a.x, y: b.y - a.y, z: b.z - a.z }
    const ap = { x: point.x - a.x, y: point.y - a.y, z: point.z - a.z }
    const abLenSq = ab.x * ab.x + ab.y * ab.y + ab.z * ab.z || 1
    const t = Math.max(0, Math.min(1, (ap.x * ab.x + ap.y * ab.y + ap.z * ab.z) / abLenSq))
    const candidate = { x: a.x + ab.x * t, y: a.y + ab.y * t, z: a.z + ab.z * t }
    const d = distSq(candidate, point)
    if (d < bestDist) {
      bestDist = d
      best = candidate
      tangent = normalize(ab)
    }
  }

  return { point: best, tangent }
}

export function desiredCameraPose(rail: Vec3[], player: Vec3, facing: number, cfg: PlayerConfig): CameraPose {
  const { point, tangent } = closestPointOnRail(rail, player)
  const side = normalize({ x: -tangent.z, y: 0, z: tangent.x })
  const railPos = rail.length
    ? point
    : { x: player.x - Math.sin(facing) * cfg.cameraDistance, y: player.y + cfg.cameraHeight, z: player.z + cfg.cameraDistance }

  const position = {
    x: railPos.x + side.x * 0.15,
    y: lerp(railPos.y, player.y + cfg.cameraHeight, 0.45),
    z: railPos.z + side.z * 0.15,
  }

  if (rail.length === 0) {
    position.x = player.x - Math.sin(facing) * 0.2
    position.y = player.y + cfg.cameraHeight
    position.z = player.z + cfg.cameraDistance
  }

  const lookAt = {
    x: player.x + Math.sin(facing) * cfg.cameraLookAhead,
    y: player.y + 0.7,
    z: player.z + Math.cos(facing) * cfg.cameraLookAhead,
  }

  const forward = normalize({ x: lookAt.x - position.x, y: 0, z: lookAt.z - position.z })
  const right = normalize({ x: -forward.z, y: 0, z: forward.x })
  return { position, lookAt, forward, right }
}

export function smoothPose(current: CameraPose, target: CameraPose, dt: number, lerpRate: number): CameraPose {
  const t = 1 - Math.exp(-lerpRate * dt)
  return {
    position: lerpVec(current.position, target.position, t),
    lookAt: lerpVec(current.lookAt, target.lookAt, t),
    forward: target.forward,
    right: target.right,
  }
}
