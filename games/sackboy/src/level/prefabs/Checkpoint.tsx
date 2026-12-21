import { useFrame } from '@react-three/fiber'
import { getMaterial } from '../../art/materials'
import { getGameState, runtime, setGameState, useGameState } from '../../engine/store'
import { feetOffset } from '../../player/config'
import type { Vec3Tuple } from '../schema'

type Props = {
  id: string
  position: Vec3Tuple
}

export function Checkpoint({ position }: Props) {
  const active =
    Math.hypot(
      useGameState().checkpoint.x - position[0],
      useGameState().checkpoint.z - position[2],
    ) < 0.2

  useFrame(() => {
    const player = runtime.playerPos
    const close =
      Math.hypot(player.x - position[0], player.z - position[2]) < 1.3 && Math.abs(player.y - position[1]) < 2
    if (!close) return
    const spawn = { x: position[0], y: position[1] + feetOffset() + 0.1, z: position[2] }
    const current = getGameState().checkpoint
    if (Math.hypot(current.x - spawn.x, current.z - spawn.z) > 0.05) {
      setGameState({ checkpoint: spawn })
    }
  })

  return (
    <group position={position}>
      <mesh position={[0, 1.1, 0]} material={getMaterial('wood')}>
        <cylinderGeometry args={[0.08, 0.1, 2.2, 10]} />
      </mesh>
      <mesh position={[0.45, 1.85, 0]} material={getMaterial(active ? 'feltGreen' : 'buttonRed')}>
        <boxGeometry args={[0.9, 0.5, 0.08]} />
      </mesh>
      <mesh position={[0, 0.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.75, 20]} />
        <meshStandardMaterial color={active ? '#7dce6a' : '#e8c98a'} />
      </mesh>
    </group>
  )
}
