import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group } from 'three'
import { getGameState, runtime, setGameState, useGameState } from '../../engine/store'
import type { Vec3Tuple } from '../schema'

type Props = {
  id: string
  kind: 'collectabell' | 'orb'
  position: Vec3Tuple
}

export function Collectible({ id, kind, position }: Props) {
  const group = useRef<Group>(null)
  const taken = Boolean(useGameState().collected[id])

  const spin = useRef(0)

  useFrame((_, dt) => {
    spin.current += dt
    if (group.current) {
      group.current.rotation.y = spin.current * 1.8
      group.current.position.y = position[1] + Math.sin(spin.current * 3 + position[0]) * 0.12
    }
    if (taken) return
    const player = runtime.playerPos
    const close = Math.hypot(player.x - position[0], player.y - position[1], player.z - position[2]) < 1.05
    if (!close) return
    const state = getGameState()
    if (state.collected[id]) return
    setGameState({
      collected: { ...state.collected, [id]: true },
      bells: kind === 'collectabell' ? state.bells + 1 : state.bells,
      orbs: kind === 'orb' ? state.orbs + 1 : state.orbs,
    })
  })

  if (taken) return null

  const color = kind === 'orb' ? '#f2d36b' : '#f0c14a'
  return (
    <group ref={group} position={position}>
      <mesh castShadow>
        {kind === 'orb' ? <sphereGeometry args={[0.28, 16, 16]} /> : <torusGeometry args={[0.22, 0.08, 10, 18]} />}
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.25} emissive={color} emissiveIntensity={0.18} />
      </mesh>
    </group>
  )
}
