import { RigidBody } from '@react-three/rapier'
import { getMaterial, type MaterialKey } from '../../art/materials'
import type { Vec3Tuple } from '../schema'

type Props = {
  position: Vec3Tuple
  size: Vec3Tuple
  material?: MaterialKey
}

export function Block({ position, size, material = 'greybox' }: Props) {
  return (
    <RigidBody type="fixed" position={position} colliders="cuboid">
      <mesh castShadow receiveShadow material={getMaterial(material)}>
        <boxGeometry args={size} />
      </mesh>
    </RigidBody>
  )
}
