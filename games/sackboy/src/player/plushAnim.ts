import type { MeshBasicMaterial } from 'three'
import { playGrabSound, playSlapSound, playThrowSound } from '../art/slapSound'
import { liveConfig } from './config'
import type { PlushRigRefs } from './PlushMesh'
import type { PlayerSim, PlayerStateName } from './types'

const SLAP_VISUAL_SEC = 0.26
const GRAB_VISUAL_SEC = 0.24

export type PlushAnimState = {
  clock: number; walkPhase: number; rollSpin: number; landSquash: number
  wasGrounded: boolean; prevVy: number; prevState: PlayerStateName; prevSlapMs: number
  prevCarrying: boolean; grabTimer: number
  slapTimer: number; slapSide: -1 | 1; sx: number; sy: number; sz: number
  pitch: number; torsoYaw: number; rollZ: number
}

export function createPlushAnimState(): PlushAnimState {
  return {
    clock: 0, walkPhase: 0, rollSpin: 0, landSquash: 0, wasGrounded: true, prevVy: 0,
    prevState: 'Idle', prevSlapMs: 0, prevCarrying: false, grabTimer: 0,
    slapTimer: 0, slapSide: -1, sx: 1, sy: 1, sz: 1, pitch: 0, torsoYaw: 0, rollZ: 0,
  }
}

const damp = (cur: number, tgt: number, lam: number, dt: number) => cur + (tgt - cur) * (1 - Math.exp(-lam * dt))
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

export function triggerPlushGrabAttempt(a: PlushAnimState, carryingNow: boolean): void {
  if (!carryingNow) {
    a.grabTimer = GRAB_VISUAL_SEC
    playGrabSound(false)
  }
}

export function computeSlapArc(slapTimer: number, side: -1 | 1) {
  const p = 1 - slapTimer / SLAP_VISUAL_SEC
  const ext = Math.sin(Math.PI * clamp01((p - 0.04) / 0.88))
  let sweep: number
  if (p < 0.18) sweep = side * (0.35 + 0.72 * (p / 0.18))
  else if (p < 0.64) {
    const k = (p - 0.18) / 0.46
    sweep = side * (1.07 - 1.98 * (1 - (1 - k) ** 3))
  } else sweep = -side * 0.91 * (1 - (p - 0.64) / 0.36)
  const swooshAlpha = p > 0.16 && p < 0.68 ? Math.sin(Math.PI * ((p - 0.16) / 0.52)) * 0.52 : 0
  return { ext, sweep, swooshAlpha }
}

export function updatePlushRig(
  a: PlushAnimState,
  refs: PlushRigRefs,
  sim: PlayerSim | null,
  fallbackState: PlayerStateName,
  dt: number,
): void {
  const squash = refs.squashGroup.current
  const tumble = refs.tumbleGroup.current
  if (!squash || !tumble) return

  a.clock += dt
  const state = sim?.state ?? fallbackState
  const slapMs = sim?.slapMs ?? 0
  const vx = sim?.velocity.x ?? 0
  const vy = sim?.velocity.y ?? 0
  const vz = sim?.velocity.z ?? 0
  const grounded = sim?.grounded ?? true
  const carrying = Boolean(sim?.carrying || state === 'GrabCarry')
  const speed = Math.hypot(vx, vz)

  if (carrying && !a.prevCarrying) {
    a.grabTimer = 0
    playGrabSound(true)
  } else if (!carrying && a.prevCarrying) {
    a.grabTimer = GRAB_VISUAL_SEC * 0.75
    playThrowSound()
  }
  a.prevCarrying = carrying
  a.grabTimer = Math.max(0, a.grabTimer - dt)

  if ((state === 'Slap' && a.prevState !== 'Slap') || slapMs > a.prevSlapMs + 25) {
    a.slapSide = a.slapSide === 1 ? -1 : 1
    a.slapTimer = SLAP_VISUAL_SEC
    playSlapSound()
  }
  a.prevState = state
  a.prevSlapMs = slapMs
  a.slapTimer = Math.max(0, a.slapTimer - dt)

  if (!a.wasGrounded && grounded && a.prevVy < -2.2) {
    a.landSquash = Math.min(0.22, Math.abs(a.prevVy) * 0.014 + 0.07)
  }
  a.wasGrounded = grounded
  a.prevVy = vy
  a.landSquash *= Math.exp(-13 * dt)
  if (grounded && speed > 0.35) a.walkPhase += dt * (2.4 + speed * 1.85)

  let targetSy = 1 - a.landSquash, targetSxz = 1 + a.landSquash * 0.62
  let targetPitch = 0, targetYaw = 0, targetRollZ = 0
  let armLX = 0, armRX = 0, armLZ = 0.16, armRZ = -0.16
  let legL = 0, legR = 0, headPitch = 0, headYaw = 0

  if (state === 'Roll') {
    targetSy = 0.74; targetSxz = 1.15
    a.rollSpin = (a.rollSpin + dt * 19) % (Math.PI * 2)
    armLX = -0.9; armRX = -0.9; legL = -0.7; legR = -0.7
  } else {
    a.rollSpin = damp(a.rollSpin > Math.PI ? a.rollSpin - Math.PI * 2 : a.rollSpin, 0, 16, dt)
    if (state === 'FlutterHover') {
      targetSy = 0.96 + Math.sin(a.clock * 16) * 0.03
      targetSxz = 1.04
      targetPitch = 0.1
      legL = Math.sin(a.clock * 28) * 0.56
      legR = -legL
      armLX = -0.25
      armRX = -0.25
      const flap = 0.85 + Math.sin(a.clock * 22) * 0.16
      armLZ = flap
      armRZ = -flap
      headPitch = -0.14
    } else if (state === 'Jump' || !grounded) {
      const stretch = Math.max(-0.06, Math.min(0.14, vy * 0.011))
      targetSy += stretch
      targetSxz -= stretch * 0.45
      targetPitch = Math.max(-0.14, Math.min(0.14, -vy * 0.01))
      armLX = vy > 0 ? -0.72 : -0.35
      armRX = armLX
      armLZ = 0.42
      armRZ = -0.42
      legL = vy > 0 ? 0.28 : -0.22
      legR = vy > 0 ? -0.16 : 0.18
      headPitch = vy > 0 ? -0.12 : 0.1
    } else if (state === 'Run' || (state === 'GrabCarry' && speed > 0.35)) {
      const ratio = Math.min(1, speed / Math.max(1, liveConfig.runSpeed))
      const stride = Math.sin(a.walkPhase)
      const bounce = Math.abs(Math.cos(a.walkPhase)) * 0.045 * ratio
      targetSy += bounce
      targetSxz -= bounce * 0.4
      targetPitch = 0.13 * ratio
      targetRollZ = Math.cos(a.walkPhase) * 0.06 * ratio
      legL = stride * 0.68 * ratio
      legR = -legL
      armLX = -stride * 0.56 * ratio
      armRX = -armLX
      headPitch = -0.05 * ratio
    } else {
      const breath = Math.sin(a.clock * 2.6) * 0.016
      targetSy += breath
      targetSxz -= breath * 0.45
      headYaw = Math.sin(a.clock * 1.3) * 0.05
    }
  }

  let extL = 0
  let extR = 0
  if (carrying) {
    armLX = -1.32
    armRX = -1.32
    armLZ = -0.18
    armRZ = 0.18
    extL = 0.28
    extR = 0.28
  } else if (a.grabTimer > 0 && state !== 'Roll') {
    const gp = Math.sin(Math.PI * (1 - a.grabTimer / GRAB_VISUAL_SEC))
    armLX = -1.45 * gp
    armRX = -1.45 * gp
    armLZ = -0.22 * gp
    armRZ = 0.22 * gp
    extL = 0.42 * gp
    extR = 0.42 * gp
    targetPitch += 0.1 * gp
  }

  let swooshAlpha = 0
  if (a.slapTimer > 0 && state !== 'Roll') {
    const arc = computeSlapArc(a.slapTimer, a.slapSide)
    swooshAlpha = arc.swooshAlpha
    if (a.slapSide === 1) {
      extR = arc.ext; armRX = -Math.PI * 0.5; armRZ = arc.sweep
      armLX = 0.35 * arc.ext; armLZ = 0.48 * arc.ext
    } else {
      extL = arc.ext; armLX = -Math.PI * 0.5; armLZ = arc.sweep
      armRX = 0.35 * arc.ext; armRZ = -0.48 * arc.ext
    }
    targetYaw = -arc.sweep * 0.34
    headYaw = -targetYaw * 0.45
    targetPitch += 0.09 * arc.ext
  }

  if (state === 'Respawn') {
    targetSy = 0.4
    targetSxz = 0.4
  }

  a.sx = damp(a.sx, targetSxz, 16, dt)
  a.sy = damp(a.sy, targetSy, 16, dt)
  a.sz = damp(a.sz, targetSxz, 16, dt)
  a.pitch = damp(a.pitch, targetPitch, 16, dt)
  a.torsoYaw = damp(a.torsoYaw, targetYaw, 22, dt)
  a.rollZ = damp(a.rollZ, targetRollZ, 14, dt)

  squash.scale.set(a.sx, a.sy, a.sz)
  tumble.rotation.set(a.pitch + a.rollSpin, a.torsoYaw, a.rollZ)

  if (refs.headGroup.current) {
    refs.headGroup.current.rotation.x = damp(refs.headGroup.current.rotation.x, headPitch, 14, dt)
    refs.headGroup.current.rotation.y = damp(refs.headGroup.current.rotation.y, headYaw, 16, dt)
  }
  const armRate = a.slapTimer > 0 || a.grabTimer > 0 ? 34 : 18
  if (refs.leftArm.current && refs.rightArm.current) {
    refs.leftArm.current.rotation.x = damp(refs.leftArm.current.rotation.x, armLX, armRate, dt)
    refs.rightArm.current.rotation.x = damp(refs.rightArm.current.rotation.x, armRX, armRate, dt)
    refs.leftArm.current.rotation.z = damp(refs.leftArm.current.rotation.z, armLZ, armRate, dt)
    refs.rightArm.current.rotation.z = damp(refs.rightArm.current.rotation.z, armRZ, armRate, dt)
  }
  for (const [sleeve, hand, ext, side] of [
    [refs.leftSleeve.current, refs.leftHand.current, extL, -1],
    [refs.rightSleeve.current, refs.rightHand.current, extR, 1],
  ] as const) {
    if (sleeve && hand) {
      sleeve.scale.set(1 + ext * 0.15, 1 + ext * 1.55, 1 + ext * 0.15)
      sleeve.position.y = -0.115 - ext * 0.18
      hand.position.y = -0.23 - ext * 0.36
      hand.scale.set(1 + ext * 0.35, 1 + ext * 1.45, 1 + ext * 1.45)
      hand.rotation.y = -side * ext * 0.35
    }
  }
  if (refs.slapSwoosh.current) {
    refs.slapSwoosh.current.visible = swooshAlpha > 0.01
    refs.slapSwoosh.current.scale.set(a.slapSide, 1, 0.22)
    ;(refs.slapSwoosh.current.material as MeshBasicMaterial).opacity = swooshAlpha
  }
  if (refs.leftLeg.current && refs.rightLeg.current) {
    refs.leftLeg.current.rotation.x = damp(refs.leftLeg.current.rotation.x, legL, 18, dt)
    refs.rightLeg.current.rotation.x = damp(refs.rightLeg.current.rotation.x, legR, 18, dt)
  }
  if (refs.zipperPull.current) {
    const zipTarget = -0.12 - Math.min(0.26, speed * 0.03) + Math.sin(a.walkPhase * 2) * 0.08
    refs.zipperPull.current.rotation.x = damp(refs.zipperPull.current.rotation.x, zipTarget, 15, dt)
  }
}
