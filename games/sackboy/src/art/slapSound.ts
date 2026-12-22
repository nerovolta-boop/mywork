let audioCtx: AudioContext | null = null
let noiseBuffer: AudioBuffer | null = null
let slapCount = 0

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!audioCtx) audioCtx = new Ctor()
  return audioCtx
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer
  const length = Math.floor(ctx.sampleRate * 0.25)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1
  noiseBuffer = buffer
  return buffer
}

export function bindSlapAudioUnlock(): () => void {
  if (typeof window === 'undefined') return () => {}
  const unlock = () => {
    const ctx = getContext()
    if (ctx && ctx.state === 'suspended') void ctx.resume()
  }
  window.addEventListener('keydown', unlock, { passive: true })
  window.addEventListener('pointerdown', unlock, { passive: true })
  return () => {
    window.removeEventListener('keydown', unlock)
    window.removeEventListener('pointerdown', unlock)
  }
}

export function playSlapSound(): void {
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()

  slapCount += 1
  const pitch = (slapCount % 2 === 0 ? 1.05 : 0.96) * (0.98 + Math.random() * 0.05)
  const now = ctx.currentTime
  const noise = getNoiseBuffer(ctx)

  const master = ctx.createGain()
  master.gain.setValueAtTime(0.85, now)
  master.connect(ctx.destination)

  const whooshSrc = ctx.createBufferSource()
  whooshSrc.buffer = noise
  const whooshFilter = ctx.createBiquadFilter()
  whooshFilter.type = 'bandpass'
  whooshFilter.Q.setValueAtTime(2.2, now)
  whooshFilter.frequency.setValueAtTime(520 * pitch, now)
  whooshFilter.frequency.exponentialRampToValueAtTime(2100 * pitch, now + 0.026)
  const whooshGain = ctx.createGain()
  whooshGain.gain.setValueAtTime(0.001, now)
  whooshGain.gain.linearRampToValueAtTime(0.24, now + 0.018)
  whooshGain.gain.exponentialRampToValueAtTime(0.001, now + 0.055)
  whooshSrc.connect(whooshFilter).connect(whooshGain).connect(master)
  whooshSrc.start(now)
  whooshSrc.stop(now + 0.06)

  for (const tr of [
    { offset: 0.018, freq: 1650 * pitch, q: 1.5, peak: 0.72, dur: 0.048 },
    { offset: 0.028, freq: 2450 * pitch, q: 1.8, peak: 0.85, dur: 0.062 },
  ]) {
    const t0 = now + tr.offset
    const src = ctx.createBufferSource()
    src.buffer = noise
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.setValueAtTime(680, t0)
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.setValueAtTime(tr.freq, t0)
    bp.Q.setValueAtTime(tr.q, t0)
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.001, t0)
    env.gain.linearRampToValueAtTime(tr.peak, t0 + 0.0018)
    env.gain.exponentialRampToValueAtTime(0.001, t0 + tr.dur)
    src.connect(hp).connect(bp).connect(env).connect(master)
    src.start(t0)
    src.stop(t0 + tr.dur + 0.01)
  }

  const tImpact = now + 0.02
  const thump = ctx.createOscillator()
  thump.type = 'triangle'
  thump.frequency.setValueAtTime(245 * pitch, tImpact)
  thump.frequency.exponentialRampToValueAtTime(68, tImpact + 0.058)
  const thumpGain = ctx.createGain()
  thumpGain.gain.setValueAtTime(0.001, tImpact)
  thumpGain.gain.linearRampToValueAtTime(0.55, tImpact + 0.0025)
  thumpGain.gain.exponentialRampToValueAtTime(0.001, tImpact + 0.068)
  thump.connect(thumpGain).connect(master)
  thump.start(tImpact)
  thump.stop(tImpact + 0.075)
}

export function playGrabSound(acquired: boolean): void {
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  const now = ctx.currentTime
  const noise = getNoiseBuffer(ctx)

  // Soft wool-fabric reach rustle
  const src = ctx.createBufferSource()
  src.buffer = noise
  const bp = ctx.createBiquadFilter()
  bp.type = 'bandpass'
  bp.frequency.setValueAtTime(acquired ? 920 : 1200, now)
  bp.Q.setValueAtTime(1.8, now)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.001, now)
  g.gain.linearRampToValueAtTime(acquired ? 0.22 : 0.14, now + 0.015)
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.08)
  src.connect(bp).connect(g).connect(ctx.destination)
  src.start(now)
  src.stop(now + 0.09)

  if (acquired) {
    // Warm cardboard pickup pop-thump
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(150, now + 0.01)
    osc.frequency.exponentialRampToValueAtTime(265, now + 0.065)
    const og = ctx.createGain()
    og.gain.setValueAtTime(0.001, now + 0.01)
    og.gain.linearRampToValueAtTime(0.32, now + 0.02)
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.085)
    osc.connect(og).connect(ctx.destination)
    osc.start(now + 0.01)
    osc.stop(now + 0.09)
  }
}

export function playThrowSound(): void {
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(310, now)
  osc.frequency.exponentialRampToValueAtTime(125, now + 0.09)
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.001, now)
  g.gain.linearRampToValueAtTime(0.34, now + 0.012)
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.1)
  osc.connect(g).connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.11)
}
