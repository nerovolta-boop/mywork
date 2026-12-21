let bounceImpulse = 0

export function requestBounce(impulse: number): void {
  bounceImpulse = Math.max(bounceImpulse, impulse)
}

export function consumeBounce(): number {
  const value = bounceImpulse
  bounceImpulse = 0
  return value
}
