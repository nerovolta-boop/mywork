import type { LevelDef, LevelObject, Vec3Tuple } from './schema'

export type SpawnEntry = {
  key: string
  object: LevelObject
}

export type SpawnedLevel = {
  def: LevelDef
  bellsTotal: number
  orbsTotal: number
  enemiesTotal: number
  hazardsTotal: number
  rail: { x: number; y: number; z: number }[]
  spawns: SpawnEntry[]
}

export function tupleToVec(tuple: Vec3Tuple) {
  return { x: tuple[0], y: tuple[1], z: tuple[2] }
}

export function objectKey(object: LevelObject, index: number): string {
  if ('id' in object && object.id) return object.id
  return `${object.type}-${index}`
}

export function buildSpawnList(def: LevelDef): SpawnEntry[] {
  return def.objects.map((object, index) => {
    const key = objectKey(object, index)
    if (object.type === 'patrolEnemy') {
      return { key, object: { ...object, speed: object.speed ?? 2.4 } }
    }
    if (object.type === 'spikeHazard') {
      return { key, object }
    }
    return { key, object }
  })
}

export function prepareLevel(def: LevelDef): SpawnedLevel {
  let bellsTotal = 0
  let orbsTotal = 0
  let enemiesTotal = 0
  let hazardsTotal = 0
  for (const object of def.objects) {
    if (object.type === 'collectabell') bellsTotal += 1
    if (object.type === 'orb') orbsTotal += 1
    if (object.type === 'patrolEnemy') enemiesTotal += 1
    if (object.type === 'spikeHazard') hazardsTotal += 1
  }
  return {
    def,
    bellsTotal,
    orbsTotal,
    enemiesTotal,
    hazardsTotal,
    rail: def.cameraRail.map(tupleToVec),
    spawns: buildSpawnList(def),
  }
}
