import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { loadLevel } from '../level/catalog'
import { LevelObjects } from '../level/Level'
import { prepareLevel, tupleToVec } from '../level/loader'
import { clearRegistry } from '../level/registry'
import { Player } from '../player/Player'
import { CameraRig } from './CameraRig'
import { bindInput } from './input'
import { PHYSICS_TIMESTEP } from './physics'
import { resetLevelProgress, setGameState, useGameState } from './store'

function FpsMeter() {
  const acc = useRef(0)
  useFrame((_, dt) => {
    acc.current += dt
    if (acc.current < 0.25 || dt <= 0) return
    setGameState({ fps: 1 / dt })
    acc.current = 0
  })
  return null
}

function Stage() {
  const { levelId } = useGameState()
  const spawned = useMemo(() => prepareLevel(loadLevel(levelId)), [levelId])

  useEffect(() => {
    clearRegistry()
    resetLevelProgress(tupleToVec(spawned.def.spawn), spawned.bellsTotal, spawned.orbsTotal, spawned.def.killY)
  }, [spawned])

  return (
    <>
      <color attach="background" args={['#d7c09a']} />
      <fog attach="fog" args={['#d7c09a', 18, 48]} />
      <hemisphereLight args={['#fff1d6', '#7a5a38', 0.85]} />
      <directionalLight
        castShadow
        position={[8, 16, 10]}
        intensity={1.35}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <Physics gravity={[0, -28, 0]} timeStep={PHYSICS_TIMESTEP} interpolate>
        <LevelObjects key={`level-${levelId}`} def={spawned.def} />
        <Player key={`player-${levelId}`} />
      </Physics>
      <CameraRig rail={spawned.rail} />
      <FpsMeter />
    </>
  )
}

export function Game() {
  useEffect(() => bindInput(), [])

  return (
    <Canvas shadows="percentage" dpr={[1, 1.5]} camera={{ fov: 50, near: 0.1, far: 80, position: [0, 6, 13] }}>
      <Stage />
    </Canvas>
  )
}
