import { Block } from './prefabs/Block'
import { BouncePad } from './prefabs/BouncePad'
import { Checkpoint } from './prefabs/Checkpoint'
import { Collectible } from './prefabs/Collectible'
import { Crate } from './prefabs/Crate'
import { CrumbleBlock } from './prefabs/CrumbleBlock'
import { FinishPodium } from './prefabs/FinishPodium'
import { MovingPlatform } from './prefabs/MovingPlatform'
import { Gate, SwitchPad } from './prefabs/SwitchDoor'
import { objectKey } from './loader'
import type { LevelDef } from './schema'

export function LevelObjects({ def }: { def: LevelDef }) {
  return (
    <>
      {def.objects.map((object, index) => {
        const key = objectKey(object, index)
        switch (object.type) {
          case 'block':
            return <Block key={key} position={object.position} size={object.size} material={object.material} />
          case 'movingPlatform':
            return (
              <MovingPlatform
                key={key}
                id={key}
                position={object.position}
                size={object.size}
                waypoints={object.waypoints}
                speed={object.speed}
                material={object.material}
              />
            )
          case 'bouncePad':
            return <BouncePad key={key} position={object.position} impulse={object.impulse} material={object.material} />
          case 'crumble':
            return (
              <CrumbleBlock
                key={key}
                position={object.position}
                size={object.size}
                delayMs={object.delayMs}
                respawnMs={object.respawnMs}
                material={object.material}
              />
            )
          case 'switch':
            return (
              <SwitchPad
                key={key}
                id={object.id}
                position={object.position}
                target={object.target}
                mode={object.mode}
                material={object.material}
              />
            )
          case 'door':
            return <Gate key={key} id={object.id} position={object.position} size={object.size} material={object.material} kind="door" />
          case 'bridge':
            return <Gate key={key} id={object.id} position={object.position} size={object.size} material={object.material} kind="bridge" />
          case 'checkpoint':
            return <Checkpoint key={key} id={object.id} position={object.position} />
          case 'collectabell':
          case 'orb':
            return <Collectible key={key} id={object.id} kind={object.type} position={object.position} />
          case 'crate':
            return <Crate key={key} id={object.id} position={object.position} />
          case 'finish':
            return <FinishPodium key={key} position={object.position} />
          default:
            return null
        }
      })}
    </>
  )
}
