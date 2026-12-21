import { useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { getMaterial, type MaterialKey } from '../../art/materials'
import { runtime } from '../../engine/store'
import type { Vec3Tuple } from '../schema'

type Props = {
  position: Vec3Tuple
  size: Vec3Tuple
  delayMs?: number
  respawnMs?: number
  material?: MaterialKey
}

export function CrumbleBlock({
  position,
  size,
  delayMs = 650,
  respawnMs = 2600,
  material = 'cardboard',
}: Props) {
  const body = useRef<RapierRigidBody>(null)
  const [alive, setAlive] = useState(true)
  const shake = useRef(0)
  const timer = useRef(0)
  const phase = useRef<'idle' | 'shake' | 'gone'>('idle')

  useFrame((_, dt) => {
    const rb = body.current
    if (!rb) return
    const player = runtime.playerPos
    const onTop =
      Math.abs(player.x - position[0]) < size[0] * 0.55 &&
      Math.abs(player.z - position[2]) < size[2] * 0.55 &&
      player.y > position[1] &&
      player.y < position[1] + size[1] + 1.4

    if (phase.current === 'idle' && onTop) {
      phase.current = 'shake'
      timer.current = delayMs
    }

    if (phase.current === 'shake') {
      timer.current -= dt * 1000
      shake.current = Math.sin(timer.current * 0.04) * 0.06
      rb.setNextKinematicTranslation({
        x: position[0] + shake.current,
        y: position[1],
        z: position[2],
      })
      if (timer.current <= 0) {
        phase.current = 'gone'
        timer.current = respawnMs
        setAlive(false)
        rb.setEnabled(false)
      }
    } else if (phase.current === 'gone') {
      timer.current -= dt * 1000
      if (timer.current <= 0) {
        phase.current = 'idle'
        shake.current = 0
        setAlive(true)
        rb.setEnabled(true)
        rb.setTranslation({ x: position[0], y: position[1], z: position[2] }, true)
      }
    }
  })

  return (
    <RigidBody ref={body} type="kinematicPosition" position={position} colliders="cuboid">
      <mesh castShadow receiveShadow visible={alive} material={getMaterial(material)}>
        <boxGeometry args={size} />
      </mesh>
    </RigidBody>
  )
}
