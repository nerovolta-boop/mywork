import { useEffect, useRef } from 'react'
import { RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { getMaterial } from '../../art/materials'
import { registerCrate } from '../registry'
import type { Vec3Tuple } from '../schema'

type Props = {
  id: string
  position: Vec3Tuple
}

export function Crate({ id, position }: Props) {
  const body = useRef<RapierRigidBody>(null)

  useEffect(() => {
    const rb = body.current
    if (!rb) return
    return registerCrate({ id, body: rb })
  }, [id])

  return (
    <RigidBody
      ref={body}
      type="dynamic"
      position={position}
      colliders="cuboid"
      mass={1.4}
      friction={0.9}
      restitution={0.05}
      linearDamping={0.4}
      angularDamping={0.8}
    >
      <mesh castShadow receiveShadow material={getMaterial('cardboard')}>
        <boxGeometry args={[0.85, 0.85, 0.85]} />
      </mesh>
    </RigidBody>
  )
}
