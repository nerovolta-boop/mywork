import type { RefObject } from 'react'
import { DoubleSide, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, type Group, type Mesh } from 'three'
import { getHeroKnitMaterial, getSackHeadGeometry } from '../art/heroKnit'

export type PlushRigRefs = {
  squashGroup: RefObject<Group | null>
  tumbleGroup: RefObject<Group | null>
  headGroup: RefObject<Group | null>
  leftArm: RefObject<Group | null>
  rightArm: RefObject<Group | null>
  leftSleeve: RefObject<Mesh | null>
  rightSleeve: RefObject<Mesh | null>
  leftHand: RefObject<Group | null>
  rightHand: RefObject<Group | null>
  slapSwoosh: RefObject<Mesh | null>
  leftLeg: RefObject<Group | null>
  rightLeg: RefObject<Group | null>
  zipperPull: RefObject<Group | null>
}

type PlushMaterials = {
  beadEye: MeshPhysicalMaterial
  mouthCavity: MeshStandardMaterial
  tongue: MeshStandardMaterial
  whipStitch: MeshStandardMaterial
  zipperTape: MeshStandardMaterial
  zipperMetal: MeshStandardMaterial
  swoosh: MeshBasicMaterial
}

let plushMats: PlushMaterials | null = null

function getPlushMaterials(): PlushMaterials {
  if (plushMats) return plushMats
  plushMats = {
    beadEye: new MeshPhysicalMaterial({
      color: '#0e0a08',
      roughness: 0.08,
      metalness: 0.04,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    }),
    mouthCavity: new MeshStandardMaterial({ color: '#0d0705', roughness: 0.98, metalness: 0 }),
    tongue: new MeshStandardMaterial({ color: '#d96c5d', roughness: 0.68, metalness: 0 }),
    whipStitch: new MeshStandardMaterial({ color: '#cbb08e', roughness: 0.9, metalness: 0 }),
    zipperTape: new MeshStandardMaterial({ color: '#1b130e', roughness: 0.92, metalness: 0 }),
    zipperMetal: new MeshStandardMaterial({ color: '#cfd7e0', roughness: 0.24, metalness: 0.84 }),
    swoosh: new MeshBasicMaterial({
      color: '#fff4dc',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: DoubleSide,
    }),
  }
  return plushMats
}

const FINGERS: ReadonlyArray<{ z: number; y: number; len: number; rx: number }> = [
  { z: 0.04, y: -0.074, len: 0.036, rx: 0.16 },
  { z: 0.013, y: -0.082, len: 0.042, rx: 0.05 },
  { z: -0.013, y: -0.078, len: 0.038, rx: -0.05 },
  { z: -0.039, y: -0.068, len: 0.03, rx: -0.16 },
]

const TOP_SEAM_X = [-0.24, -0.16, -0.08, 0, 0.08, 0.16, 0.24]
const SIDE_STITCH_Y = [-0.03, -0.1, -0.17, -0.24]
const ARM_STITCH_T = [0.22, 0.48, 0.74]
const ZIP_TEETH = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]

function PlushHand({ side, handRef }: { side: -1 | 1; handRef: RefObject<Group | null> }) {
  const knit = getHeroKnitMaterial()
  const mats = getPlushMaterials()
  return (
    <group ref={handRef} position={[side * 0.02, -0.23, 0.01]}>
      <mesh position={[side * 0.018, 0.025, 0.01]} rotation={[0.3, 0, side * 0.4]} material={mats.whipStitch}>
        <boxGeometry args={[0.024, 0.008, 0.012]} />
      </mesh>
      <mesh castShadow position={[0, -0.018, 0]} scale={[0.72, 1.05, 1.18]} material={knit}>
        <sphereGeometry args={[0.066, 14, 14]} />
      </mesh>
      <mesh castShadow position={[0, -0.024, 0.064]} rotation={[-0.72, 0, 0]} material={knit}>
        <capsuleGeometry args={[0.019, 0.034, 6, 10]} />
      </mesh>
      {FINGERS.map((f, idx) => (
        <mesh key={idx} castShadow position={[0, f.y, f.z]} rotation={[f.rx, 0, 0]} material={knit}>
          <capsuleGeometry args={[0.017, f.len, 6, 10]} />
        </mesh>
      ))}
    </group>
  )
}

export function PlushMesh({ refs }: { refs: PlushRigRefs }) {
  const knit = getHeroKnitMaterial()
  const headGeo = getSackHeadGeometry()
  const mats = getPlushMaterials()

  return (
    <group ref={refs.squashGroup} position={[0, -0.68, 0]}>
      <group ref={refs.tumbleGroup} position={[0, 0.64, 0]}>
        {/* Big Flat-Topped Chunky Dark-Knit Pillow-Sack Head */}
        <group ref={refs.headGroup} position={[0, 0.06, 0]}>
          <mesh castShadow receiveShadow position={[0, 0.27, 0]} geometry={headGeo} material={knit} />

          {/* Coarse tan whip-stitches across flat sewn sack-top ridge */}
          {TOP_SEAM_X.map((x, idx) => (
            <mesh
              key={idx}
              position={[x, 0.562 - Math.abs(x) * 0.03, 0]}
              rotation={[0.15 * (idx % 2 === 0 ? 1 : -1), 0.2, 0]}
              material={mats.whipStitch}
            >
              <boxGeometry args={[0.012, 0.016, 0.048]} />
            </mesh>
          ))}

          {/* Wide-set recessed glossy jet-black dome bead eyes */}
          <mesh
            castShadow
            position={[-0.142, 0.365, 0.258]}
            rotation={[-0.1, -0.24, -0.14]}
            scale={[1.05, 0.88, 0.68]}
            material={mats.beadEye}
          >
            <sphereGeometry args={[0.046, 16, 14]} />
          </mesh>
          <mesh
            castShadow
            position={[0.142, 0.365, 0.258]}
            rotation={[-0.1, 0.24, 0.14]}
            scale={[1.05, 0.88, 0.68]}
            material={mats.beadEye}
          >
            <sphereGeometry args={[0.046, 16, 14]} />
          </mesh>

          {/* Deep dark recessed open mouth cavity + coral-pink plush tongue */}
          <mesh position={[0, 0.198, 0.172]} scale={[1.65, 0.76, 0.65]} material={mats.mouthCavity}>
            <sphereGeometry args={[0.125, 18, 14]} />
          </mesh>
          <mesh position={[-0.018, 0.148, 0.205]} rotation={[0.28, 0, -0.06]} scale={[1.28, 0.42, 0.92]} material={mats.tongue}>
            <sphereGeometry args={[0.056, 14, 12]} />
          </mesh>
        </group>

        {/* Compact Slim Dark-Knit Torso + Side Whip-Stitches */}
        <mesh castShadow receiveShadow position={[0, -0.16, 0]} scale={[0.96, 1, 0.86]} material={knit}>
          <capsuleGeometry args={[0.168, 0.21, 10, 18]} />
        </mesh>
        {SIDE_STITCH_Y.map((y) => (
          <group key={y}>
            <mesh position={[-0.162, y, 0.01]} rotation={[0.2, 0, 0.25]} material={mats.whipStitch}>
              <boxGeometry args={[0.026, 0.008, 0.016]} />
            </mesh>
            <mesh position={[0.162, y, 0.01]} rotation={[-0.2, 0, -0.25]} material={mats.whipStitch}>
              <boxGeometry args={[0.026, 0.008, 0.016]} />
            </mesh>
          </group>
        ))}

        {/* Chunky Interlocking Brushed-Silver Metal Zipper + Slotted Angled Pull-Tab */}
        <mesh position={[0, -0.145, 0.142]} material={mats.zipperTape}>
          <boxGeometry args={[0.054, 0.27, 0.014]} />
        </mesh>
        {ZIP_TEETH.map((i) => (
          <mesh
            key={i}
            position={[(i % 2 === 0 ? -1 : 1) * 0.008, -0.035 - i * 0.024, 0.151]}
            material={mats.zipperMetal}
          >
            <boxGeometry args={[0.026, 0.012, 0.012]} />
          </mesh>
        ))}
        <mesh castShadow position={[0, -0.015, 0.156]} material={mats.zipperMetal}>
          <boxGeometry args={[0.044, 0.044, 0.024]} />
        </mesh>
        <group ref={refs.zipperPull} position={[0.005, -0.022, 0.168]} rotation={[0, 0, 0.58]}>
          <mesh castShadow position={[-0.013, -0.058, 0.006]} material={mats.zipperMetal}>
            <boxGeometry args={[0.009, 0.11, 0.01]} />
          </mesh>
          <mesh castShadow position={[0.013, -0.058, 0.006]} material={mats.zipperMetal}>
            <boxGeometry args={[0.009, 0.11, 0.01]} />
          </mesh>
          <mesh castShadow position={[0, -0.11, 0.006]} material={mats.zipperMetal}>
            <boxGeometry args={[0.034, 0.012, 0.01]} />
          </mesh>
        </group>

        {/* Horizontal Slap Motion Swoosh Arc */}
        <mesh
          ref={refs.slapSwoosh}
          visible={false}
          position={[0, -0.04, 0.18]}
          rotation={[Math.PI / 2, 0, -Math.PI * 0.85]}
          scale={[1, 1, 0.22]}
          material={mats.swoosh}
        >
          <torusGeometry args={[0.72, 0.045, 6, 22, Math.PI * 0.72]} />
        </mesh>

        {/* Slim Whip-Stitched Dark-Knit Arms + Articulated 5-Finger Hands */}
        <group ref={refs.leftArm} position={[-0.175, -0.03, 0]}>
          <mesh ref={refs.leftSleeve} castShadow position={[-0.015, -0.115, 0]} material={knit}>
            <capsuleGeometry args={[0.054, 0.135, 8, 12]} />
          </mesh>
          {ARM_STITCH_T.map((t) => (
            <mesh key={t} position={[-0.058, -0.03 - t * 0.17, 0.016]} rotation={[0.25, 0, 0.35]} material={mats.whipStitch}>
              <boxGeometry args={[0.024, 0.008, 0.012]} />
            </mesh>
          ))}
          <PlushHand side={-1} handRef={refs.leftHand} />
        </group>
        <group ref={refs.rightArm} position={[0.175, -0.03, 0]}>
          <mesh ref={refs.rightSleeve} castShadow position={[0.015, -0.115, 0]} material={knit}>
            <capsuleGeometry args={[0.054, 0.135, 8, 12]} />
          </mesh>
          {ARM_STITCH_T.map((t) => (
            <mesh key={t} position={[0.058, -0.03 - t * 0.17, 0.016]} rotation={[-0.25, 0, -0.35]} material={mats.whipStitch}>
              <boxGeometry args={[0.024, 0.008, 0.012]} />
            </mesh>
          ))}
          <PlushHand side={1} handRef={refs.rightHand} />
        </group>

        {/* Slim Knitted Legs & Plush Feet */}
        <group ref={refs.leftLeg} position={[-0.088, -0.34, 0]}>
          <mesh castShadow position={[0, -0.11, 0]} material={knit}>
            <capsuleGeometry args={[0.062, 0.11, 8, 12]} />
          </mesh>
          <mesh castShadow position={[0, -0.235, 0.038]} scale={[0.98, 0.65, 1.36]} material={knit}>
            <sphereGeometry args={[0.076, 12, 12]} />
          </mesh>
        </group>
        <group ref={refs.rightLeg} position={[0.088, -0.34, 0]}>
          <mesh castShadow position={[0, -0.11, 0]} material={knit}>
            <capsuleGeometry args={[0.062, 0.11, 8, 12]} />
          </mesh>
          <mesh castShadow position={[0, -0.235, 0.038]} scale={[0.98, 0.65, 1.36]} material={knit}>
            <sphereGeometry args={[0.076, 12, 12]} />
          </mesh>
        </group>
      </group>
    </group>
  )
}
