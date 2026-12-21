import { Game } from './engine/Game'
import { Hud } from './ui/Hud'
import { TuningPanel } from './ui/TuningPanel'

export function App() {
  return (
    <>
      <Game />
      <Hud />
      <TuningPanel />
    </>
  )
}
