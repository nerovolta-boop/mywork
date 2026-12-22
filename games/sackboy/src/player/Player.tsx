import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, type RapierCollider, type RapierRigidBody } from '@react-three/rapier'
import type { Group, Mesh } from 'three'
import { bindSlapAudioUnlock } from '../art/slapSound'
import { consumeHazardRespawn } from '../engine/intents'
import { getGameState, runtime, setGameState } from '../engine/store'
import { getCrates } from '../level/registry'
import { liveConfig } from './config'
import { usePlayerController } from './controller'
import { DropShadow } from './DropShadow'
import { PlushMesh, type PlushRigRefs } from './PlushMesh'
import { createPlushAnimState, triggerPlushGrabAttempt, updatePlushRig } from './plushAnim'
import { requestRespawn } from './state'

export function Player() {
  const body = useRef<RapierRigidBody>(null)
  const collider = useRef<RapierCollider>(null)
  const visual = useRef<Group>(null)
  const squashGroup = useRef<Group>(null)
  const tumbleGroup = useRef<Group>(null)
  const headGroup = useRef<Group>(null)
  const leftArm = useRef<Group>(null)
  const rightArm = useRef<Group>(null)
  const leftSleeve = useRef<Mesh>(null)
  const rightSleeve = useRef<Mesh>(null)
  const leftHand = useRef<Group>(null)
  const rightHand = useRef<Group>(null)
  const slapSwoosh = useRef<Mesh>(null)
  const leftLeg = useRef<Group>(null)
  const rightLeg = useRef<Group>(null)
  const zipperPull = useRef<Group>(null)

  const rigRefs: PlushRigRefs = {
    squashGroup,
    tumbleGroup,
    headGroup,
    leftArm,
    rightArm,
    leftSleeve,
    rightSleeve,
    leftHand,
    rightHand,
    slapSwoosh,
    leftLeg,
    rightLeg,
    zipperPull,
  }

  const simRef = usePlayerController({ body, collider })
  const spawn = getGameState().spawn
  const anim = useRef(createPlushAnimState())

  useEffect(() => {
    const unbindAudio = bindSlapAudioUnlock()
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' && !e.repeat) {
        triggerPlushGrabAttempt(anim.current, Boolean(simRef.current?.carrying))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      unbindAudio()
      window.removeEventListener('keydown', onKey)
    }
  }, [simRef])

  useEffect(() => {
    const rb = body.current
    if (rb) rb.setTranslation(spawn, true)
  }, [spawn])

  useFrame((_, rawDt) => {
    const dt = Math.min(0.05, rawDt)
    const sim = simRef.current
    if (sim) {
      runtime.playerVelY = sim.velocity.y
      if (consumeHazardRespawn() && sim.state !== 'Respawn') {
        const carriedId = getGameState().carryingId
        if (carriedId) {
          getCrates().find((c) => c.id === carriedId)?.body.setBodyType(0, true)
          setGameState({ carryingId: null })
        }
        Object.assign(sim, requestRespawn(sim, liveConfig))
        setGameState({ playerState: 'Respawn' })
      }
    }
    if (!visual.current) return
    visual.current.rotation.y = runtime.facing
    updatePlushRig(anim.current, rigRefs, sim, getGameState().playerState, dt)
  })

  return (
    <>
      <RigidBody
        ref={body}
        type="kinematicPosition"
        colliders={false}
        position={[spawn.x, spawn.y, spawn.z]}
        enabledRotations={[false, false, false]}
      >
        <CapsuleCollider ref={collider} args={[liveConfig.halfHeight, liveConfig.radius]} />
        <group ref={visual}>
          <PlushMesh refs={rigRefs} />
        </group>
      </RigidBody>
      <DropShadow body={body} collider={collider} />
    </>
  )
}
