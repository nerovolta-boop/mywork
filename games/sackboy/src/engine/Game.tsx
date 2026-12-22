import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Physics } from '@react-three/rapier'
import { ACESFilmicToneMapping } from 'three'
import { StudioLighting } from '../art/StudioLighting'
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
    resetLevelProgress(tupleToVec(spawned.def.spawn), spawned.bellsTotal, spawned.orbsTotal, spawned.def.killY)
    return () => clearRegistry()
  }, [spawned])

  return (
    <>
      <StudioLighting />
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
    <Canvas
      shadows="soft"
      dpr={[1, 1.75]}
      gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      camera={{ fov: 48, near: 0.1, far: 95, position: [0, 6, 13] }}
    >
      <Stage />
    </Canvas>
  )
}
