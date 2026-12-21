import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RigidBody } from '@react-three/rapier'
import { getMaterial, type MaterialKey } from '../../art/materials'
import { runtime } from '../../engine/store'
import { requestBounce } from '../../engine/intents'
import type { Vec3Tuple } from '../schema'

type Props = {
  position: Vec3Tuple
  impulse?: number
  material?: MaterialKey
}

export function BouncePad({ position, impulse = 16, material = 'buttonRed' }: Props) {
  const cooldown = useRef(0)

  useFrame((_, dt) => {
    cooldown.current = Math.max(0, cooldown.current - dt)
    if (cooldown.current > 0) return
    const player = runtime.playerPos
    const dx = player.x - position[0]
    const dz = player.z - position[2]
    const dy = player.y - position[1]
    if (dx * dx + dz * dz < 0.85 && dy > 0.2 && dy < 1.5) {
      cooldown.current = 0.35
      requestBounce(impulse)
    }
  })

  return (
    <RigidBody type="fixed" position={position} colliders="cuboid">
      <mesh castShadow receiveShadow material={getMaterial(material)}>
        <cylinderGeometry args={[0.7, 0.78, 0.28, 20]} />
      </mesh>
    </RigidBody>
  )
}
