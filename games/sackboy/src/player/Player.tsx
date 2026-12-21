import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, type RapierCollider, type RapierRigidBody } from '@react-three/rapier'
import type { Group } from 'three'
import { getMaterial } from '../art/materials'
import { getGameState, runtime } from '../engine/store'
import { liveConfig } from './config'
import { usePlayerController } from './controller'
import { DropShadow } from './DropShadow'

export function Player() {
  const body = useRef<RapierRigidBody>(null)
  const collider = useRef<RapierCollider>(null)
  const visual = useRef<Group>(null)
  usePlayerController({ body, collider })
  const spawn = getGameState().spawn

  useEffect(() => {
    const rb = body.current
    if (rb) rb.setTranslation(spawn, true)
  }, [spawn])

  useFrame(() => {
    if (!visual.current) return
    visual.current.rotation.y = runtime.facing
    const rolling = getGameState().playerState === 'Roll'
    visual.current.scale.set(rolling ? 1.15 : 1, rolling ? 0.72 : 1, rolling ? 1.15 : 1)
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
          <mesh castShadow position={[0, -0.05, 0]} material={getMaterial('burlap')}>
            <capsuleGeometry args={[0.36, 0.42, 6, 12]} />
          </mesh>
          <mesh position={[0, 0.18, 0.28]} material={getMaterial('buttonRed')}>
            <boxGeometry args={[0.08, 0.42, 0.04]} />
          </mesh>
          <mesh position={[-0.12, 0.22, 0.3]}>
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshStandardMaterial color="#2b2118" />
          </mesh>
          <mesh position={[0.12, 0.22, 0.3]}>
            <sphereGeometry args={[0.07, 12, 12]} />
            <meshStandardMaterial color="#2b2118" />
          </mesh>
        </group>
      </RigidBody>
      <DropShadow body={body} collider={collider} />
    </>
  )
}
