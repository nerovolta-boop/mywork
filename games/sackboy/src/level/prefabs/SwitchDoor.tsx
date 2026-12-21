import { useFrame } from '@react-three/fiber'
import { RigidBody } from '@react-three/rapier'
import { getMaterial, type MaterialKey } from '../../art/materials'
import { getGameState, runtime, setGameState, useGameState } from '../../engine/store'
import { getCrates, registerSwitch } from '../registry'
import { useEffect } from 'react'
import type { Vec3Tuple } from '../schema'

type SwitchProps = {
  id: string
  position: Vec3Tuple
  target: string
  mode?: 'latch' | 'hold'
  material?: MaterialKey
}

type GateProps = {
  id: string
  position: Vec3Tuple
  size: Vec3Tuple
  material?: MaterialKey
  kind: 'door' | 'bridge'
}

export function SwitchPad({ id, position, target, mode = 'latch', material = 'buttonRed' }: SwitchProps) {
  const active = Boolean(useGameState().switches[target])

  useEffect(
    () =>
      registerSwitch({
        id,
        target,
        mode,
        position: { x: position[0], y: position[1], z: position[2] },
      }),
    [id, target, mode, position],
  )

  useFrame(() => {
    const state = getGameState()
    const player = runtime.playerPos
    const nearPlayer =
      Math.hypot(player.x - position[0], player.z - position[2]) < 0.95 && Math.abs(player.y - position[1]) < 1.6
    const crateOn = getCrates().some((crate) => {
      const t = crate.body.translation()
      return Math.hypot(t.x - position[0], t.z - position[2]) < 0.95 && Math.abs(t.y - position[1]) < 1.4
    })
    const pressed = nearPlayer || crateOn
    if (mode === 'hold') {
      if (Boolean(state.switches[target]) !== pressed) {
        setGameState({ switches: { ...state.switches, [target]: pressed } })
      }
    } else if (pressed && !state.switches[target]) {
      setGameState({ switches: { ...state.switches, [target]: true } })
    }
  })

  return (
    <group position={position}>
      <mesh receiveShadow material={getMaterial(active ? 'feltGreen' : material)}>
        <cylinderGeometry args={[0.55, 0.6, 0.16, 18]} />
      </mesh>
      <mesh position={[0, 0.55, 0]} material={getMaterial('wood')}>
        <boxGeometry args={[0.08, 0.9, 0.08]} />
      </mesh>
      <mesh position={[0.18, 0.95, 0]} rotation={[0, 0, active ? 0.6 : -0.2]} material={getMaterial(material)}>
        <boxGeometry args={[0.42, 0.18, 0.08]} />
      </mesh>
    </group>
  )
}

export function Gate({ id, position, size, material = 'wood', kind }: GateProps) {
  const open = Boolean(useGameState().switches[id])
  if (kind === 'bridge' ? !open : open) return null
  return (
    <RigidBody type="fixed" position={position} colliders="cuboid">
      <mesh castShadow receiveShadow material={getMaterial(material)}>
        <boxGeometry args={size} />
      </mesh>
    </RigidBody>
  )
}
