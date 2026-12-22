let bounceImpulse = 0
let hazardRespawnRequested = false

export function requestBounce(impulse: number): void {
  bounceImpulse = Math.max(bounceImpulse, impulse)
}

export function consumeBounce(): number {
  const value = bounceImpulse
  bounceImpulse = 0
  return value
}

export function requestHazardRespawn(): void {
  hazardRespawnRequested = true
}

export function consumeHazardRespawn(): boolean {
  const value = hazardRespawnRequested
  hazardRespawnRequested = false
  return value
}

export function resetIntents(): void {
  bounceImpulse = 0
  hazardRespawnRequested = false
}
