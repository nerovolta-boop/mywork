import type { RapierRigidBody } from '@react-three/rapier'
import type { Vec3 } from '../player/state'

export type CrateActor = {
  id: string
  body: RapierRigidBody
}

export type PlatformActor = {
  id: string
  delta: Vec3
}

export type SwitchActor = {
  id: string
  target: string
  mode: 'latch' | 'hold'
  position: Vec3
}

export type EnemyActor = {
  id: string
  getPosition: () => Vec3
  defeat: () => void
  isAlive: () => boolean
}

const crates = new Map<string, CrateActor>()
const platforms = new Map<string, PlatformActor>()
const switches = new Map<string, SwitchActor>()
const enemies = new Map<string, EnemyActor>()

export function registerCrate(actor: CrateActor): () => void {
  crates.set(actor.id, actor)
  return () => {
    crates.delete(actor.id)
  }
}

export function getCrates(): CrateActor[] {
  return [...crates.values()]
}

export function registerPlatform(actor: PlatformActor): () => void {
  platforms.set(actor.id, actor)
  return () => {
    platforms.delete(actor.id)
  }
}

export function getPlatform(id: string): PlatformActor | undefined {
  return platforms.get(id)
}

export function registerSwitch(actor: SwitchActor): () => void {
  switches.set(actor.id, actor)
  return () => {
    switches.delete(actor.id)
  }
}

export function getSwitches(): SwitchActor[] {
  return [...switches.values()]
}

export function registerEnemy(actor: EnemyActor): () => void {
  enemies.set(actor.id, actor)
  return () => {
    enemies.delete(actor.id)
  }
}

export function getEnemies(): EnemyActor[] {
  return [...enemies.values()]
}

export function clearRegistry(): void {
  crates.clear()
  platforms.clear()
  switches.clear()
  enemies.clear()
}
