import { useRef, type RefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import { useRapier, type RapierCollider, type RapierRigidBody } from '@react-three/rapier'
import type { Mesh } from 'three'

type Props = {
  body: RefObject<RapierRigidBody | null>
  collider: RefObject<RapierCollider | null>
}

export function DropShadow({ body, collider }: Props) {
  const mesh = useRef<Mesh>(null)
  const { world, rapier } = useRapier()

  useFrame(() => {
    const rb = body.current
    const blob = mesh.current
    if (!rb || !blob) return
    const p = rb.translation()
    const ray = new rapier.Ray({ x: p.x, y: p.y, z: p.z }, { x: 0, y: -1, z: 0 })
    const hit = world.castRay(ray, 18, true, undefined, undefined, collider.current ?? undefined, rb)
    if (!hit) {
      blob.visible = false
      return
    }
    blob.visible = true
    const y = p.y - hit.timeOfImpact + 0.03
    blob.position.set(p.x, y, p.z)
    const height = Math.max(0.2, hit.timeOfImpact)
    const scale = Math.max(0.45, 1.15 - height * 0.08)
    blob.scale.setScalar(scale)
    const mat = blob.material
    if (!Array.isArray(mat) && 'opacity' in mat) mat.opacity = Math.max(0.18, 0.5 - height * 0.04)
  })

  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <circleGeometry args={[0.55, 24]} />
      <meshBasicMaterial color="#2a1b10" transparent opacity={0.4} depthWrite={false} />
    </mesh>
  )
}
