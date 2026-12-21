import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { getMaterial, type MaterialKey } from '../../art/materials'
import { registerPlatform } from '../registry'
import type { Vec3Tuple } from '../schema'

type Props = {
  id: string
  position: Vec3Tuple
  size: Vec3Tuple
  waypoints: Vec3Tuple[]
  speed?: number
  material?: MaterialKey
}

export function MovingPlatform({ id, size, waypoints, speed = 2.2, material = 'wood' }: Props) {
  const body = useRef<RapierRigidBody>(null)
  const delta = useRef({ x: 0, y: 0, z: 0 })
  const progress = useRef(0)
  const direction = useRef(1)

  useEffect(() => registerPlatform({ id, delta: delta.current }), [id])

  useFrame((_, dt) => {
    const rb = body.current
    if (!rb || waypoints.length < 2) return
    const lengths: number[] = []
    let total = 0
    for (let i = 0; i < waypoints.length - 1; i += 1) {
      const a = waypoints[i]
      const b = waypoints[i + 1]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
      lengths.push(len)
      total += len
    }
    if (total <= 0) return
    progress.current += direction.current * speed * dt
    if (progress.current >= total) {
      progress.current = total
      direction.current = -1
    } else if (progress.current <= 0) {
      progress.current = 0
      direction.current = 1
    }
    let remaining = progress.current
    let target = waypoints[0]
    for (let i = 0; i < lengths.length; i += 1) {
      if (remaining <= lengths[i] || i === lengths.length - 1) {
        const t = lengths[i] === 0 ? 0 : remaining / lengths[i]
        const a = waypoints[i]
        const b = waypoints[i + 1]
        target = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
        break
      }
      remaining -= lengths[i]
    }
    const current = rb.translation()
    delta.current.x = target[0] - current.x
    delta.current.y = target[1] - current.y
    delta.current.z = target[2] - current.z
    rb.setNextKinematicTranslation({ x: target[0], y: target[1], z: target[2] })
    rb.userData = { kind: 'platform', id }
  })

  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      position={waypoints[0]}
      colliders="cuboid"
      userData={{ kind: 'platform', id }}
    >
      <mesh castShadow receiveShadow material={getMaterial(material)}>
        <boxGeometry args={size} />
      </mesh>
    </RigidBody>
  )
}
