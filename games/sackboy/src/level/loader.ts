import type { LevelDef, LevelObject, Vec3Tuple } from './schema'

export type SpawnedLevel = {
  def: LevelDef
  bellsTotal: number
  orbsTotal: number
  rail: { x: number; y: number; z: number }[]
}

export function tupleToVec(tuple: Vec3Tuple) {
  return { x: tuple[0], y: tuple[1], z: tuple[2] }
}

export function prepareLevel(def: LevelDef): SpawnedLevel {
  let bellsTotal = 0
  let orbsTotal = 0
  for (const object of def.objects) {
    if (object.type === 'collectabell') bellsTotal += 1
    if (object.type === 'orb') orbsTotal += 1
  }
  return {
    def,
    bellsTotal,
    orbsTotal,
    rail: def.cameraRail.map(tupleToVec),
  }
}

export function objectKey(object: LevelObject, index: number): string {
  if ('id' in object && object.id) return object.id
  return `${object.type}-${index}`
}
