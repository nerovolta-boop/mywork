import { beforeEach, describe, expect, it } from 'vitest'
import { consumeHazardRespawn, requestHazardRespawn, resetIntents } from '../src/engine/intents'
import {
  classifyEnemyContact,
  createPatrolState,
  evaluateSpikeCycle,
  hitsActiveSpike,
  stepPatrol,
} from '../src/level/enemyLogic'
import { clearRegistry, getEnemies, registerEnemy } from '../src/level/registry'
import type { Vec3Tuple } from '../src/level/schema'

describe('patrolEnemy & spikeHazard behavior', () => {
  beforeEach(() => {
    resetIntents()
    clearRegistry()
  })

  it('patrols back and forth along waypoints and reverses at endpoints', () => {
    const waypoints: Vec3Tuple[] = [
      [0, 1, 0],
      [4, 1, 0],
    ]
    let state = createPatrolState(waypoints)
    state = stepPatrol(state, waypoints, 2, 1)
    expect(state.position[0]).toBeCloseTo(2, 3)
    expect(state.direction).toBe(1)

    state = stepPatrol(state, waypoints, 2, 1.2)
    expect(state.position[0]).toBeCloseTo(4, 3)
    expect(state.direction).toBe(-1)

    state = stepPatrol(state, waypoints, 2, 1)
    expect(state.position[0]).toBeCloseTo(2, 3)
  })

  it('defeats patrolEnemy on downward jump-stomp or slap, and respawns player on side contact', () => {
    const enemyPos = { x: 10, y: 0.88, z: 0 }

    // Downward jump-stomp from above (feet at 1.72 - 0.70 = 1.02 >= 0.83, falling vy = -4)
    expect(classifyEnemyContact({ x: 10.1, y: 1.72, z: 0 }, -4, 'Jump', 0, enemyPos)).toBe('stomp')

    // Slap attack from in front within slapRange
    expect(classifyEnemyContact({ x: 10, y: 1.2, z: -1.1 }, 0, 'Slap', 0, enemyPos)).toBe('slap')

    // Horizontal side contact on flat ground (feet at 1.20 - 0.70 = 0.50 < 0.83)
    expect(classifyEnemyContact({ x: 10.45, y: 1.2, z: 0 }, 0, 'Run', 0, enemyPos)).toBe('hazard')

    // Ignored while already respawning
    expect(classifyEnemyContact({ x: 10.2, y: 1.2, z: 0 }, 0, 'Respawn', 0, enemyPos)).toBe('none')
  })

  it('telegraphs spikeHazard before extending and only triggers respawn while active', () => {
    const periodMs = 2000
    const activeMs = 600
    // inactiveMs = 1400, telegraphMs = 550 => dormant [0, 850), telegraph [850, 1400), active [1400, 2000)
    const dormant = evaluateSpikeCycle(200, periodMs, activeMs)
    const telegraph = evaluateSpikeCycle(1100, periodMs, activeMs)
    const active = evaluateSpikeCycle(1700, periodMs, activeMs)

    expect(dormant.phase).toBe('dormant')
    expect(dormant.extension).toBe(0)

    expect(telegraph.phase).toBe('telegraph')
    expect(telegraph.extension).toBeGreaterThan(0.1)
    expect(telegraph.extension).toBeLessThan(0.3)

    expect(active.phase).toBe('active')
    expect(active.extension).toBeCloseTo(1, 2)

    const spikePos: Vec3Tuple = [20, 1.7, 0]
    const spikeSize: Vec3Tuple = [1.8, 0.75, 4.0]
    const onPad = { x: 20, y: 2.4, z: 0 }

    expect(hitsActiveSpike(onPad, 'Run', spikePos, spikeSize, dormant)).toBe(false)
    expect(hitsActiveSpike(onPad, 'Run', spikePos, spikeSize, telegraph)).toBe(false)
    expect(hitsActiveSpike(onPad, 'Run', spikePos, spikeSize, active)).toBe(true)
    expect(hitsActiveSpike(onPad, 'Respawn', spikePos, spikeSize, active)).toBe(false)
  })

  it('queues hazard respawn intents and manages registered enemies cleanly', () => {
    expect(consumeHazardRespawn()).toBe(false)
    requestHazardRespawn()
    expect(consumeHazardRespawn()).toBe(true)
    expect(consumeHazardRespawn()).toBe(false)

    let alive = true
    const unregister = registerEnemy({
      id: 'e-1',
      getPosition: () => ({ x: 1, y: 1, z: 0 }),
      defeat: () => {
        alive = false
      },
      isAlive: () => alive,
    })
    expect(getEnemies()).toHaveLength(1)
    getEnemies()[0].defeat()
    expect(alive).toBe(false)
    unregister()
    expect(getEnemies()).toHaveLength(0)
  })
})
