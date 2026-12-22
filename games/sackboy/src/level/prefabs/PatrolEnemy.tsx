import { useEffect, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { getMaterial, type MaterialKey } from '../../art/materials'
import { requestBounce, requestHazardRespawn } from '../../engine/intents'
import { getGameState, runtime } from '../../engine/store'
import { classifyEnemyContact, createPatrolState, stepPatrol } from '../enemyLogic'
import { registerEnemy } from '../registry'
import type { Vec3Tuple } from '../schema'

type Props = {
  id: string
  position: Vec3Tuple
  waypoints: Vec3Tuple[]
  speed?: number
  material?: MaterialKey
}

export function PatrolEnemy({ id, position, waypoints, speed = 2.4, material = 'burlap' }: Props) {
  const group = useRef<Group>(null)
  const patrol = useRef(createPatrolState(waypoints, position))
  const aliveRef = useRef(true)
  const squashTimer = useRef(0)
  const waddle = useRef(0)
  const [hidden, setHidden] = useState(false)

  const defeat = () => {
    if (!aliveRef.current) return
    aliveRef.current = false
    squashTimer.current = 0.26
  }

  useEffect(() => {
    return registerEnemy({
      id,
      getPosition: () => {
        const p = patrol.current.position
        return { x: p[0], y: p[1], z: p[2] }
      },
      defeat,
      isAlive: () => aliveRef.current,
    })
  }, [id])

  useFrame((_, rawDt) => {
    if (hidden) return
    const dt = Math.min(0.05, rawDt)
    const g = group.current
    if (!aliveRef.current) {
      squashTimer.current -= dt
      if (g) g.scale.set(1.38, Math.max(0.12, squashTimer.current * 1.4), 1.38)
      if (squashTimer.current <= 0) setHidden(true)
      return
    }

    patrol.current = stepPatrol(patrol.current, waypoints, speed, dt)
    waddle.current += dt * speed * 4.2
    const [ex, ey, ez] = patrol.current.position
    if (g) {
      g.position.set(ex, ey + Math.abs(Math.sin(waddle.current)) * 0.05, ez)
      g.rotation.set(0, patrol.current.facing, Math.sin(waddle.current) * 0.09)
    }

    const outcome = classifyEnemyContact(
      runtime.playerPos,
      runtime.playerVelY,
      getGameState().playerState,
      runtime.facing,
      { x: ex, y: ey, z: ez },
    )
    if (outcome === 'stomp') {
      defeat()
      requestBounce(11.0)
    } else if (outcome === 'slap') {
      defeat()
    } else if (outcome === 'hazard') {
      requestHazardRespawn()
    }
  })

  if (hidden) return null

  return (
    <group ref={group} position={position}>
      {/* Squat craft chaser body + glossy red button shell */}
      <mesh castShadow receiveShadow position={[0, -0.04, 0]} material={getMaterial(material)}>
        <sphereGeometry args={[0.38, 18, 16]} />
      </mesh>
      <mesh castShadow position={[0, 0.16, 0]} material={getMaterial('buttonRed')}>
        <cylinderGeometry args={[0.3, 0.38, 0.2, 18]} />
      </mesh>
      {/* Angry wooden brows & dark button eyes */}
      <mesh position={[-0.13, 0.12, 0.34]} rotation={[0, 0, -0.32]} material={getMaterial('wood')}>
        <boxGeometry args={[0.16, 0.045, 0.06]} />
      </mesh>
      <mesh position={[0.13, 0.12, 0.34]} rotation={[0, 0, 0.32]} material={getMaterial('wood')}>
        <boxGeometry args={[0.16, 0.045, 0.06]} />
      </mesh>
      <mesh position={[-0.12, 0.04, 0.35]}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshStandardMaterial color="#18110d" roughness={0.18} />
      </mesh>
      <mesh position={[0.12, 0.04, 0.35]}>
        <sphereGeometry args={[0.055, 12, 12]} />
        <meshStandardMaterial color="#18110d" roughness={0.18} />
      </mesh>
      {/* Stubby wooden craft feet */}
      <mesh castShadow position={[-0.16, -0.34, 0.06]} material={getMaterial('wood')}>
        <boxGeometry args={[0.16, 0.1, 0.26]} />
      </mesh>
      <mesh castShadow position={[0.16, -0.34, 0.06]} material={getMaterial('wood')}>
        <boxGeometry args={[0.16, 0.1, 0.26]} />
      </mesh>
    </group>
  )
}
