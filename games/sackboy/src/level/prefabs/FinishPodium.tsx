import { useFrame } from '@react-three/fiber'
import { RigidBody } from '@react-three/rapier'
import { getMaterial } from '../../art/materials'
import { getGameState, runtime, setGameState } from '../../engine/store'
import type { Vec3Tuple } from '../schema'

type Props = {
  position: Vec3Tuple
}

export function FinishPodium({ position }: Props) {
  useFrame(() => {
    if (getGameState().finished) return
    const player = runtime.playerPos
    const close =
      Math.hypot(player.x - position[0], player.z - position[2]) < 1.4 && Math.abs(player.y - position[1]) < 2.2
    if (close) setGameState({ finished: true })
  })

  return (
    <RigidBody type="fixed" position={position} colliders="cuboid">
      <mesh castShadow receiveShadow material={getMaterial('feltGreen')}>
        <cylinderGeometry args={[1.3, 1.5, 0.4, 24]} />
      </mesh>
      <mesh position={[0, 0.7, 0]} material={getMaterial('buttonRed')}>
        <sphereGeometry args={[0.28, 16, 16]} />
      </mesh>
    </RigidBody>
  )
}
