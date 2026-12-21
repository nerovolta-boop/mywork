export type PlayerConfig = {
  runSpeed: number
  carrySpeed: number
  airControl: number
  gravity: number
  jumpImpulse: number
  jumpCut: number
  flutterDurationMs: number
  flutterGravity: number
  flutterFallSpeed: number
  rollSpeed: number
  rollDurationMs: number
  rollCooldownMs: number
  slapRange: number
  slapDurationMs: number
  slapCooldownMs: number
  grabRange: number
  throwImpulse: number
  coyoteMs: number
  jumpBufferMs: number
  respawnMs: number
  radius: number
  halfHeight: number
  cameraDistance: number
  cameraHeight: number
  cameraLookAhead: number
  cameraLerp: number
}

export const DEFAULT_PLAYER: PlayerConfig = {
  runSpeed: 7.2,
  carrySpeed: 5.1,
  airControl: 0.7,
  gravity: 28,
  jumpImpulse: 11.4,
  jumpCut: 0.42,
  flutterDurationMs: 900,
  flutterGravity: 6.2,
  flutterFallSpeed: 2.3,
  rollSpeed: 13.5,
  rollDurationMs: 280,
  rollCooldownMs: 700,
  slapRange: 1.7,
  slapDurationMs: 220,
  slapCooldownMs: 420,
  grabRange: 1.55,
  throwImpulse: 9.5,
  coyoteMs: 120,
  jumpBufferMs: 120,
  respawnMs: 700,
  radius: 0.38,
  halfHeight: 0.32,
  cameraDistance: 9.5,
  cameraHeight: 4.2,
  cameraLookAhead: 2.4,
  cameraLerp: 4.5,
}

/** Live values mutated by the tuning panel. */
export const liveConfig: PlayerConfig = { ...DEFAULT_PLAYER }

export function resetLiveConfig(): void {
  Object.assign(liveConfig, DEFAULT_PLAYER)
}

export function feetOffset(cfg: PlayerConfig = liveConfig): number {
  return cfg.halfHeight + cfg.radius
}
