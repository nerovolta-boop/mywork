import type { PlayerConfig } from './config'
import type { PlayerInput, PlayerSim, PlayerStateName, StepResult, Vec3 } from './types'

export type { PlayerEvent, PlayerInput, PlayerSim, PlayerStateName, StepResult, Vec3 } from './types'
export { createPlayerSim, emptyInput, requestRespawn } from './types'

function horizSpeed(sim: PlayerSim): number {
  return Math.hypot(sim.velocity.x, sim.velocity.z)
}

function applyMove(
  sim: PlayerSim,
  input: PlayerInput,
  dt: number,
  cfg: PlayerConfig,
  camForward: Vec3,
  camRight: Vec3,
): void {
  const wishX = camRight.x * input.moveX + camForward.x * input.moveZ
  const wishZ = camRight.z * input.moveX + camForward.z * input.moveZ
  const wishLen = Math.hypot(wishX, wishZ)
  const nx = wishLen > 0.001 ? wishX / wishLen : 0
  const nz = wishLen > 0.001 ? wishZ / wishLen : 0
  if (wishLen > 0.15) sim.facing = Math.atan2(nx, nz)

  if (sim.state === 'Roll') {
    sim.velocity.x = Math.sin(sim.facing) * cfg.rollSpeed
    sim.velocity.z = Math.cos(sim.facing) * cfg.rollSpeed
    return
  }

  const speed = sim.carrying ? cfg.carrySpeed : cfg.runSpeed
  const control = sim.grounded ? 1 : cfg.airControl
  const targetX = nx * speed * Math.min(1, wishLen)
  const targetZ = nz * speed * Math.min(1, wishLen)
  const blend = Math.min(1, (sim.grounded ? 14 : 8) * control * dt)
  sim.velocity.x += (targetX - sim.velocity.x) * blend
  sim.velocity.z += (targetZ - sim.velocity.z) * blend
}

function nextLocomotionState(sim: PlayerSim): PlayerStateName {
  if (sim.state === 'Roll' || sim.state === 'Slap' || sim.state === 'Respawn') return sim.state
  if (!sim.grounded && sim.state === 'FlutterHover') return 'FlutterHover'
  if (!sim.grounded) return 'Jump'
  if (sim.carrying) return 'GrabCarry'
  return horizSpeed(sim) > 0.45 ? 'Run' : 'Idle'
}

export function stepPlayer(
  sim: PlayerSim,
  input: PlayerInput,
  dt: number,
  cfg: PlayerConfig,
  camForward: Vec3 = { x: 0, y: 0, z: -1 },
  camRight: Vec3 = { x: 1, y: 0, z: 0 },
): StepResult {
  const next: PlayerSim = {
    ...sim,
    position: { ...sim.position },
    velocity: { ...sim.velocity },
    spawn: { ...sim.spawn },
  }
  const events: StepResult['events'] = []
  const dtMs = dt * 1000

  next.rollCooldownMs = Math.max(0, next.rollCooldownMs - dtMs)
  next.slapCooldownMs = Math.max(0, next.slapCooldownMs - dtMs)

  if (next.state === 'Respawn') {
    next.respawnMs -= dtMs
    next.velocity = { x: 0, y: 0, z: 0 }
    if (next.respawnMs <= 0) {
      next.position = { ...next.spawn }
      next.state = 'Idle'
      next.grounded = true
      next.flutterMs = cfg.flutterDurationMs
      next.coyoteMs = cfg.coyoteMs
      events.push('respawned')
    }
    return { sim: next, events }
  }

  if (next.grounded) next.coyoteMs = cfg.coyoteMs
  else next.coyoteMs = Math.max(0, next.coyoteMs - dtMs)

  if (input.jumpPressed) next.jumpBufferMs = cfg.jumpBufferMs
  else next.jumpBufferMs = Math.max(0, next.jumpBufferMs - dtMs)

  if (next.state === 'Roll') {
    next.rollMs -= dtMs
    if (next.rollMs <= 0) next.state = next.grounded ? 'Idle' : 'Jump'
  }

  if (next.state === 'Slap') {
    next.slapMs -= dtMs
    if (next.slapMs <= 0) next.state = next.carrying ? 'GrabCarry' : next.grounded ? 'Idle' : 'Jump'
  }

  if (input.rollPressed && next.grounded && next.rollCooldownMs <= 0 && next.state !== 'Roll' && next.state !== 'Slap') {
    next.state = 'Roll'
    next.rollMs = cfg.rollDurationMs
    next.rollCooldownMs = cfg.rollCooldownMs
    events.push('roll')
  }

  if (input.slapPressed && next.slapCooldownMs <= 0 && next.state !== 'Roll') {
    next.slapMs = cfg.slapDurationMs
    next.slapCooldownMs = cfg.slapCooldownMs
    if (next.carrying) {
      next.carrying = false
      events.push('throw')
    } else {
      next.state = 'Slap'
      events.push('slap')
    }
  }

  if (input.grabPressed && next.state !== 'Roll') {
    if (next.carrying) {
      next.carrying = false
      events.push('throw')
    } else {
      events.push('grab')
    }
  }

  const canJump = next.grounded || next.coyoteMs > 0
  if (next.jumpBufferMs > 0 && canJump && next.state !== 'Roll') {
    next.velocity.y = cfg.jumpImpulse
    next.grounded = false
    next.coyoteMs = 0
    next.jumpBufferMs = 0
    next.jumpCutApplied = false
    next.state = 'Jump'
    events.push('jump')
  }

  if (input.jumpReleased && next.velocity.y > 0 && !next.jumpCutApplied) {
    next.velocity.y *= cfg.jumpCut
    next.jumpCutApplied = true
  }

  const fluttering =
    !next.grounded && input.jumpHeld && next.flutterMs > 0 && next.velocity.y <= 1.6 && next.state !== 'Roll'

  if (fluttering) {
    next.flutterMs = Math.max(0, next.flutterMs - dtMs)
    next.state = 'FlutterHover'
  } else if (next.grounded) {
    next.flutterMs = cfg.flutterDurationMs
  }

  if (!next.grounded) {
    if (fluttering) {
      next.velocity.y -= cfg.flutterGravity * dt
      if (next.velocity.y < -cfg.flutterFallSpeed) next.velocity.y = -cfg.flutterFallSpeed
    } else {
      next.velocity.y -= cfg.gravity * dt
    }
  } else if (next.velocity.y < 0 && next.state !== 'Jump') {
    next.velocity.y = 0
  }

  applyMove(next, input, dt, cfg, camForward, camRight)
  next.state = nextLocomotionState(next)
  return { sim: next, events }
}
