import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { liveConfig } from '../player/config'
import type { Vec3 } from '../player/state'
import { runtime } from './store'
import { desiredCameraPose, smoothPose, type CameraPose } from './cameraRig'

type Props = {
  rail: Vec3[]
}

export function CameraRig({ rail }: Props) {
  const { camera } = useThree()
  const pose = useRef<CameraPose | null>(null)

  useFrame((_, dt) => {
    const target = desiredCameraPose(rail, runtime.playerPos, runtime.facing, liveConfig)
    pose.current = pose.current ? smoothPose(pose.current, target, dt, liveConfig.cameraLerp) : target
    camera.position.set(pose.current.position.x, pose.current.position.y, pose.current.position.z)
    camera.lookAt(pose.current.lookAt.x, pose.current.lookAt.y, pose.current.lookAt.z)
    runtime.cameraForward = pose.current.forward
    runtime.cameraRight = pose.current.right
  })

  return null
}
