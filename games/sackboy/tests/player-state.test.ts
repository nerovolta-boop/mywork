import { describe, expect, it } from 'vitest'
import { DEFAULT_PLAYER } from '../src/player/config'
import {
  createPlayerSim,
  emptyInput,
  requestRespawn,
  stepPlayer,
  type PlayerSim,
} from '../src/player/state'

const DT = 1 / 60

function groundedSim(): PlayerSim {
  const sim = createPlayerSim({ x: 0, y: 1.2, z: 0 }, DEFAULT_PLAYER)
  sim.grounded = true
  return sim
}

function stepN(sim: PlayerSim, frames: number, grounded = sim.grounded): PlayerSim {
  let current = sim
  for (let i = 0; i < frames; i += 1) {
    current.grounded = grounded
    current = stepPlayer(current, emptyInput(), DT, DEFAULT_PLAYER).sim
  }
  current.grounded = grounded
  return current
}

describe('player state machine', () => {
  it('allows a coyote jump within 120ms of leaving the ground', () => {
    let sim = groundedSim()
    sim = stepPlayer(sim, emptyInput(), DT, DEFAULT_PLAYER).sim
    sim.grounded = false
    sim = stepN(sim, 6, false)
    const input = emptyInput()
    input.jumpPressed = true
    input.jumpHeld = true
    const result = stepPlayer(sim, input, DT, DEFAULT_PLAYER)
    expect(result.events).toContain('jump')
    expect(result.sim.velocity.y).toBeGreaterThan(8)
  })

  it('rejects a jump after coyote time expires', () => {
    let sim = groundedSim()
    sim.grounded = false
    sim.coyoteMs = 0
    sim = stepN(sim, 2, false)
    sim.coyoteMs = 0
    const input = emptyInput()
    input.jumpPressed = true
    const result = stepPlayer(sim, input, DT, DEFAULT_PLAYER)
    expect(result.events).not.toContain('jump')
  })

  it('buffers a jump pressed shortly before landing', () => {
    let sim = groundedSim()
    sim.grounded = false
    sim.coyoteMs = 0
    const press = emptyInput()
    press.jumpPressed = true
    sim = stepPlayer(sim, press, DT, DEFAULT_PLAYER).sim
    sim.grounded = false
    sim.coyoteMs = 0
    sim = stepN(sim, 4, false)
    sim.grounded = true
    const result = stepPlayer(sim, emptyInput(), DT, DEFAULT_PLAYER)
    expect(result.events).toContain('jump')
  })

  it('enters flutter hover while jump is held in the air', () => {
    let sim = groundedSim()
    const jump = emptyInput()
    jump.jumpPressed = true
    jump.jumpHeld = true
    sim = stepPlayer(sim, jump, DT, DEFAULT_PLAYER).sim
    sim.grounded = false
    const hold = emptyInput()
    hold.jumpHeld = true
    for (let i = 0; i < 40; i += 1) {
      sim = stepPlayer(sim, hold, DT, DEFAULT_PLAYER).sim
      sim.grounded = false
    }
    expect(sim.state).toBe('FlutterHover')
    expect(sim.velocity.y).toBeGreaterThanOrEqual(-DEFAULT_PLAYER.flutterFallSpeed - 0.001)
  })

  it('enforces roll cooldown', () => {
    let sim = groundedSim()
    const roll = emptyInput()
    roll.rollPressed = true
    let result = stepPlayer(sim, roll, DT, DEFAULT_PLAYER)
    expect(result.events).toContain('roll')
    sim = result.sim
    sim.grounded = true
    sim = stepN(sim, 20, true)
    result = stepPlayer(sim, roll, DT, DEFAULT_PLAYER)
    expect(result.events).not.toContain('roll')
    sim = result.sim
    sim.grounded = true
    sim = stepN(sim, 50, true)
    result = stepPlayer(sim, roll, DT, DEFAULT_PLAYER)
    expect(result.events).toContain('roll')
  })

  it('respawns at the saved point after the respawn timer', () => {
    let sim = groundedSim()
    sim.position = { x: 9, y: -20, z: 3 }
    sim = requestRespawn(sim, DEFAULT_PLAYER)
    expect(sim.state).toBe('Respawn')
    sim = stepN(sim, 50, true)
    expect(sim.state).toBe('Idle')
    expect(sim.position).toEqual({ x: 0, y: 1.2, z: 0 })
  })
})
