import type { RapierRigidBody } from '@react-three/rapier'
import { liveConfig } from './config'
import { getCrates, getEnemies, getSwitches } from '../level/registry'
import { getGameState, setGameState } from '../engine/store'
import type { PlayerEvent, PlayerSim } from './state'

export function nearestCrate(origin: { x: number; y: number; z: number }, range: number) {
  let best: { id: string; body: RapierRigidBody; dist: number } | null = null
  for (const crate of getCrates()) {
    const t = crate.body.translation()
    const dist = Math.hypot(t.x - origin.x, t.y - origin.y, t.z - origin.z)
    if (dist <= range && (!best || dist < best.dist)) best = { id: crate.id, body: crate.body, dist }
  }
  return best
}

export function applyCarry(sim: PlayerSim): void {
  const id = getGameState().carryingId
  if (!id) return
  const crate = getCrates().find((item) => item.id === id)
  if (!crate) return
  crate.body.setBodyType(2, true)
  crate.body.setNextKinematicTranslation({
    x: sim.position.x + Math.sin(sim.facing) * 0.9,
    y: sim.position.y + 0.16,
    z: sim.position.z + Math.cos(sim.facing) * 0.9,
  })
}

function slapNearby(sim: PlayerSim): void {
  const origin = {
    x: sim.position.x + Math.sin(sim.facing) * 0.9,
    y: sim.position.y,
    z: sim.position.z + Math.cos(sim.facing) * 0.9,
  }
  const crate = nearestCrate(origin, liveConfig.slapRange)
  crate?.body.applyImpulse(
    { x: Math.sin(sim.facing) * 6, y: 2.2, z: Math.cos(sim.facing) * 6 },
    true,
  )
  for (const enemy of getEnemies()) {
    if (!enemy.isAlive()) continue
    const ep = enemy.getPosition()
    const distOrigin = Math.hypot(ep.x - origin.x, ep.z - origin.z)
    const distBody = Math.hypot(ep.x - sim.position.x, ep.z - sim.position.z)
    if ((distOrigin <= liveConfig.slapRange || distBody <= 1.25) && Math.abs(ep.y - sim.position.y) < 1.35) {
      enemy.defeat()
    }
  }
  const state = getGameState()
  let switches = state.switches
  for (const pad of getSwitches()) {
    const dist = Math.hypot(pad.position.x - origin.x, pad.position.z - origin.z)
    if (dist <= liveConfig.slapRange && pad.mode === 'latch' && !switches[pad.target]) {
      switches = { ...switches, [pad.target]: true }
    }
  }
  if (switches !== state.switches) setGameState({ switches })
}

export function handleEvents(sim: PlayerSim, events: PlayerEvent[]): PlayerSim {
  const next = { ...sim }
  for (const event of events) {
    if (event === 'grab') {
      const crate = nearestCrate(next.position, liveConfig.grabRange)
      if (crate) {
        next.carrying = true
        setGameState({ carryingId: crate.id })
      }
    }
    if (event === 'throw') {
      const id = getGameState().carryingId
      const crate = getCrates().find((item) => item.id === id)
      if (crate) {
        crate.body.setBodyType(0, true)
        crate.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
        crate.body.applyImpulse(
          {
            x: Math.sin(next.facing) * liveConfig.throwImpulse,
            y: 3.4,
            z: Math.cos(next.facing) * liveConfig.throwImpulse,
          },
          true,
        )
      }
      next.carrying = false
      setGameState({ carryingId: null })
    }
    if (event === 'slap') slapNearby(next)
  }
  return next
}
