import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Mesh } from 'three'
import { getMaterial, type MaterialKey } from '../../art/materials'
import { requestHazardRespawn } from '../../engine/intents'
import { getGameState, runtime } from '../../engine/store'
import { evaluateSpikeCycle, hitsActiveSpike } from '../enemyLogic'
import type { Vec3Tuple } from '../schema'

type Props = {
  position: Vec3Tuple
  size: Vec3Tuple
  periodMs: number
  activeMs: number
  material?: MaterialKey
}

export function SpikeHazard({ position, size, periodMs, activeMs, material = 'wood' }: Props) {
  const housing = useRef<Group>(null)
  const spikesGroup = useRef<Group>(null)
  const warningTrim = useRef<Mesh>(null)
  const elapsedMs = useRef(0)

  const spikeOffsets = useMemo(() => {
    const cols = Math.max(2, Math.round(size[0] / 0.55))
    const rows = Math.max(2, Math.round(size[2] / 0.55))
    const pts: Array<[number, number]> = []
    for (let ix = 0; ix < cols; ix += 1) {
      const ox = cols === 1 ? 0 : ((ix / (cols - 1)) - 0.5) * (size[0] * 0.72)
      for (let iz = 0; iz < rows; iz += 1) {
        const oz = rows === 1 ? 0 : ((iz / (rows - 1)) - 0.5) * (size[2] * 0.72)
        pts.push([ox, oz])
      }
    }
    return pts
  }, [size])

  useFrame((_, rawDt) => {
    const dt = Math.min(0.05, rawDt)
    elapsedMs.current += dt * 1000
    const cycle = evaluateSpikeCycle(elapsedMs.current, periodMs, activeMs)

    if (housing.current) {
      housing.current.position.set(position[0] + cycle.jitter, position[1], position[2])
    }
    if (spikesGroup.current) {
      const visibleExt = Math.max(0.02, cycle.extension)
      spikesGroup.current.visible = cycle.extension > 0.01
      spikesGroup.current.scale.set(1, visibleExt, 1)
      spikesGroup.current.position.y = 0.06
    }
    if (warningTrim.current) {
      warningTrim.current.visible = cycle.phase !== 'dormant'
    }

    if (hitsActiveSpike(runtime.playerPos, getGameState().playerState, position, size, cycle)) {
      requestHazardRespawn()
    }
  })

  const coneRadius = Math.min(0.2, Math.min(size[0], size[2]) * 0.22)
  const spikeHeight = Math.max(0.35, size[1])

  return (
    <group ref={housing} position={position}>
      {/* Craft slotted hazard base plate */}
      <mesh castShadow receiveShadow position={[0, 0.04, 0]} material={getMaterial(material)}>
        <boxGeometry args={[size[0], 0.12, size[2]]} />
      </mesh>
      {/* Warning red-button trim pulsing during telegraph & active phases */}
      <mesh ref={warningTrim} visible={false} position={[0, 0.11, 0]} material={getMaterial('buttonRed')}>
        <boxGeometry args={[size[0] * 0.94, 0.04, size[2] * 0.94]} />
      </mesh>
      {/* Pop-up craft spikes anchored at base */}
      <group ref={spikesGroup} visible={false} position={[0, 0.06, 0]}>
        {spikeOffsets.map(([ox, oz], idx) => (
          <mesh key={idx} castShadow position={[ox, spikeHeight * 0.5, oz]} material={getMaterial('buttonRed')}>
            <coneGeometry args={[coneRadius, spikeHeight, 8]} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
