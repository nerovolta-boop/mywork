import { isMaterialKey, type MaterialKey } from '../art/materials'

export type Vec3Tuple = [number, number, number]

export type BlockObject = { type: 'block'; id?: string; position: Vec3Tuple; size: Vec3Tuple; material?: MaterialKey }

export type MovingPlatformObject = {
  type: 'movingPlatform'
  id?: string
  position: Vec3Tuple
  size: Vec3Tuple
  waypoints: Vec3Tuple[]
  speed?: number
  material?: MaterialKey
}

export type BouncePadObject = { type: 'bouncePad'; id?: string; position: Vec3Tuple; impulse?: number; material?: MaterialKey }

export type CrumbleObject = {
  type: 'crumble'
  id?: string
  position: Vec3Tuple
  size: Vec3Tuple
  delayMs?: number
  respawnMs?: number
  material?: MaterialKey
}

export type SwitchObject = {
  type: 'switch'
  id: string
  position: Vec3Tuple
  target: string
  mode?: 'latch' | 'hold'
  material?: MaterialKey
}

export type DoorObject = { type: 'door'; id: string; position: Vec3Tuple; size: Vec3Tuple; material?: MaterialKey }
export type BridgeObject = { type: 'bridge'; id: string; position: Vec3Tuple; size: Vec3Tuple; material?: MaterialKey }
export type CheckpointObject = { type: 'checkpoint'; id: string; position: Vec3Tuple }
export type CollectibleObject = { type: 'collectabell' | 'orb'; id: string; position: Vec3Tuple }
export type CrateObject = { type: 'crate'; id: string; position: Vec3Tuple }
export type FinishObject = { type: 'finish'; id?: string; position: Vec3Tuple }

export type PatrolEnemyObject = {
  type: 'patrolEnemy'
  id?: string
  position: Vec3Tuple
  waypoints: Vec3Tuple[]
  speed?: number
  material?: MaterialKey
}

export type SpikeHazardObject = {
  type: 'spikeHazard'
  id?: string
  position: Vec3Tuple
  size: Vec3Tuple
  periodMs: number
  activeMs: number
  material?: MaterialKey
}

export type LevelObject =
  | BlockObject
  | MovingPlatformObject
  | BouncePadObject
  | CrumbleObject
  | SwitchObject
  | DoorObject
  | BridgeObject
  | CheckpointObject
  | CollectibleObject
  | CrateObject
  | FinishObject
  | PatrolEnemyObject
  | SpikeHazardObject

export type LevelDef = {
  id: string
  name: string
  spawn: Vec3Tuple
  killY: number
  cameraRail: Vec3Tuple[]
  objects: LevelObject[]
}

export class LevelSchemaError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LevelSchemaError'
  }
}

function fail(path: string, expected: string): never {
  throw new LevelSchemaError(`${path} must be ${expected}`)
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asNumber(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(path, 'a finite number')
  return value
}

function asPositiveNumber(value: unknown, path: string): number {
  const n = asNumber(value, path)
  if (n <= 0) fail(path, 'a positive number')
  return n
}

function asString(value: unknown, path: string): string {
  if (typeof value !== 'string' || value.length === 0) fail(path, 'a non-empty string')
  return value
}

function asVec3(value: unknown, path: string): Vec3Tuple {
  if (!Array.isArray(value) || value.length !== 3) fail(path, 'a [x, y, z] tuple')
  return [asNumber(value[0], `${path}[0]`), asNumber(value[1], `${path}[1]`), asNumber(value[2], `${path}[2]`)]
}

function asPositiveSize(value: unknown, path: string): Vec3Tuple {
  const size = asVec3(value, path)
  if (size[0] <= 0 || size[1] <= 0 || size[2] <= 0) fail(path, 'positive [x, y, z] dimensions')
  return size
}

function asMaterial(value: unknown, path: string): MaterialKey | undefined {
  if (value === undefined) return undefined
  const key = asString(value, path)
  if (!isMaterialKey(key)) fail(path, 'a known material key')
  return key
}

function asOptionalId(value: unknown, path: string): string | undefined {
  return value === undefined ? undefined : asString(value, path)
}

function parseObject(raw: unknown, path: string): LevelObject {
  if (!isRecord(raw)) fail(path, 'an object')
  const type = asString(raw.type, `${path}.type`)
  const material = asMaterial(raw.material, `${path}.material`)

  switch (type) {
    case 'block':
      return { type, id: asOptionalId(raw.id, `${path}.id`), position: asVec3(raw.position, `${path}.position`), size: asVec3(raw.size, `${path}.size`), material }
    case 'movingPlatform': {
      if (!Array.isArray(raw.waypoints) || raw.waypoints.length < 2) fail(`${path}.waypoints`, 'at least 2 points')
      return {
        type,
        id: asOptionalId(raw.id, `${path}.id`),
        position: asVec3(raw.position, `${path}.position`),
        size: asVec3(raw.size, `${path}.size`),
        waypoints: raw.waypoints.map((point, i) => asVec3(point, `${path}.waypoints[${i}]`)),
        speed: raw.speed === undefined ? undefined : asNumber(raw.speed, `${path}.speed`),
        material,
      }
    }
    case 'bouncePad':
      return {
        type,
        id: asOptionalId(raw.id, `${path}.id`),
        position: asVec3(raw.position, `${path}.position`),
        impulse: raw.impulse === undefined ? undefined : asNumber(raw.impulse, `${path}.impulse`),
        material,
      }
    case 'crumble':
      return {
        type,
        id: asOptionalId(raw.id, `${path}.id`),
        position: asVec3(raw.position, `${path}.position`),
        size: asVec3(raw.size, `${path}.size`),
        delayMs: raw.delayMs === undefined ? undefined : asNumber(raw.delayMs, `${path}.delayMs`),
        respawnMs: raw.respawnMs === undefined ? undefined : asNumber(raw.respawnMs, `${path}.respawnMs`),
        material,
      }
    case 'switch': {
      const mode = raw.mode === undefined ? undefined : asString(raw.mode, `${path}.mode`)
      if (mode !== undefined && mode !== 'latch' && mode !== 'hold') fail(`${path}.mode`, '"latch" or "hold"')
      return { type, id: asString(raw.id, `${path}.id`), position: asVec3(raw.position, `${path}.position`), target: asString(raw.target, `${path}.target`), mode, material }
    }
    case 'door':
    case 'bridge':
      return { type, id: asString(raw.id, `${path}.id`), position: asVec3(raw.position, `${path}.position`), size: asVec3(raw.size, `${path}.size`), material }
    case 'checkpoint':
    case 'collectabell':
    case 'orb':
    case 'crate':
      return { type, id: asString(raw.id, `${path}.id`), position: asVec3(raw.position, `${path}.position`) }
    case 'finish':
      return { type, id: asOptionalId(raw.id, `${path}.id`), position: asVec3(raw.position, `${path}.position`) }
    case 'patrolEnemy': {
      if (!Array.isArray(raw.waypoints) || raw.waypoints.length < 2) fail(`${path}.waypoints`, 'at least 2 points')
      return {
        type,
        id: asOptionalId(raw.id, `${path}.id`),
        position: asVec3(raw.position, `${path}.position`),
        waypoints: raw.waypoints.map((point, i) => asVec3(point, `${path}.waypoints[${i}]`)),
        speed: raw.speed === undefined ? undefined : asPositiveNumber(raw.speed, `${path}.speed`),
        material,
      }
    }
    case 'spikeHazard': {
      const periodMs = asPositiveNumber(raw.periodMs, `${path}.periodMs`)
      const activeMs = asPositiveNumber(raw.activeMs, `${path}.activeMs`)
      if (activeMs >= periodMs) fail(`${path}.activeMs`, 'smaller than periodMs')
      return {
        type,
        id: asOptionalId(raw.id, `${path}.id`),
        position: asVec3(raw.position, `${path}.position`),
        size: asPositiveSize(raw.size, `${path}.size`),
        periodMs,
        activeMs,
        material,
      }
    }
    default:
      fail(`${path}.type`, 'a supported prefab type')
  }
}

export function validateLevel(data: unknown): LevelDef {
  if (!isRecord(data)) fail('level', 'an object')
  if (!Array.isArray(data.cameraRail) || data.cameraRail.length < 2) fail('level.cameraRail', 'at least 2 points')
  if (!Array.isArray(data.objects) || data.objects.length === 0) fail('level.objects', 'a non-empty array')

  return {
    id: asString(data.id, 'level.id'),
    name: asString(data.name, 'level.name'),
    spawn: asVec3(data.spawn, 'level.spawn'),
    killY: asNumber(data.killY, 'level.killY'),
    cameraRail: data.cameraRail.map((point, i) => asVec3(point, `level.cameraRail[${i}]`)),
    objects: data.objects.map((object, i) => parseObject(object, `level.objects[${i}]`)),
  }
}
