import { useEffect, useRef, type RefObject } from 'react'
import { useBeforePhysicsStep, useRapier, type RapierCollider, type RapierRigidBody } from '@react-three/rapier'
import type { KinematicCharacterController } from '@dimforge/rapier3d-compat'
import { liveConfig } from './config'
import { createPlayerSim, requestRespawn, stepPlayer, type PlayerSim } from './state'
import { applyCarry, handleEvents } from './interact'
import { pollInput } from '../engine/input'
import { consumeBounce } from '../engine/intents'
import { PHYSICS_TIMESTEP } from '../engine/physics'
import { getGameState, runtime, setPlayerStateIfChanged } from '../engine/store'
import { getCrates, getPlatform } from '../level/registry'

type Refs = {
  body: RefObject<RapierRigidBody | null>
  collider: RefObject<RapierCollider | null>
}

export function usePlayerController({ body, collider }: Refs) {
  const { world } = useRapier()
  const sim = useRef<PlayerSim | null>(null)
  const controller = useRef<KinematicCharacterController | null>(null)

  useEffect(() => {
    const next = world.createCharacterController(0.02)
    next.enableAutostep(0.35, 0.2, true)
    next.enableSnapToGround(0.35)
    next.setMaxSlopeClimbAngle((50 * Math.PI) / 180)
    next.setApplyImpulsesToDynamicBodies(true)
    next.setCharacterMass(1.2)
    controller.current = next
    return () => {
      controller.current = null
      world.removeCharacterController(next)
    }
  }, [world])

  useEffect(() => {
    const spawn = getGameState().checkpoint
    sim.current = createPlayerSim(spawn, liveConfig)
    const rb = body.current
    if (rb) rb.setTranslation(spawn, true)
  }, [body])

  useBeforePhysicsStep(() => {
    const rb = body.current
    const col = collider.current
    const ctrl = controller.current
    if (!rb || !col || !ctrl) return

    const game = getGameState()
    if (!sim.current) sim.current = createPlayerSim(game.checkpoint, liveConfig)

    const translation = rb.translation()
    sim.current.position = { x: translation.x, y: translation.y, z: translation.z }
    sim.current.spawn = { ...game.checkpoint }

    if (sim.current.position.y < runtime.killY && sim.current.state !== 'Respawn') {
      sim.current = requestRespawn(sim.current, liveConfig)
    }

    const input = pollInput()
    const stepped = stepPlayer(
      sim.current,
      input,
      PHYSICS_TIMESTEP,
      liveConfig,
      runtime.cameraForward,
      runtime.cameraRight,
    )
    sim.current = handleEvents(stepped.sim, stepped.events)

    const bounce = consumeBounce()
    if (bounce > 0) {
      sim.current.velocity.y = bounce
      sim.current.grounded = false
      sim.current.state = 'Jump'
    }

    let dx = sim.current.velocity.x * PHYSICS_TIMESTEP
    let dy = sim.current.velocity.y * PHYSICS_TIMESTEP
    let dz = sim.current.velocity.z * PHYSICS_TIMESTEP
    if (sim.current.state === 'Respawn') {
      dx = 0
      dy = 0
      dz = 0
    }

    const carriedId = getGameState().carryingId
    const carriedHandle = carriedId ? getCrates().find((c) => c.id === carriedId)?.body.handle : undefined
    ctrl.computeColliderMovement(col, { x: dx, y: dy, z: dz }, undefined, undefined, (hit) => {
      const h = hit.parent()?.handle
      return h !== rb.handle && h !== carriedHandle
    })
    const movement = ctrl.computedMovement()
    let px = 0
    let py = 0
    let pz = 0
    if (ctrl.computedGrounded()) {
      for (let i = 0; i < ctrl.numComputedCollisions(); i += 1) {
        const hit = ctrl.computedCollision(i)
        const data = hit?.collider?.parent()?.userData as { kind?: string; id?: string } | undefined
        if (data?.kind === 'platform' && data.id) {
          const platform = getPlatform(data.id)
          if (platform) {
            px += platform.delta.x
            py += platform.delta.y
            pz += platform.delta.z
          }
        }
      }
    }

    const nextPos = {
      x: translation.x + movement.x + px,
      y: translation.y + movement.y + py,
      z: translation.z + movement.z + pz,
    }

    if (sim.current.state === 'Respawn' && sim.current.respawnMs <= PHYSICS_TIMESTEP * 1000) {
      nextPos.x = game.checkpoint.x
      nextPos.y = game.checkpoint.y
      nextPos.z = game.checkpoint.z
    }

    rb.setNextKinematicTranslation(nextPos)
    sim.current.grounded = ctrl.computedGrounded()
    sim.current.position = nextPos
    runtime.playerPos = nextPos
    runtime.facing = sim.current.facing
    applyCarry(sim.current)
    setPlayerStateIfChanged(sim.current.state)
  })

  return sim
}
