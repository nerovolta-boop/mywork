import { LEVEL_IDS } from '../level/catalog'
import { setGameState, useGameState, type LevelId } from '../engine/store'

export function Hud() {
  const game = useGameState()

  return (
    <div className="hud">
      <div className="hud-card hud-row">
        <strong>Craftworld</strong>
        <span>Collectabells {game.bells}/{game.bellsTotal}</span>
        <span>Dreamer Orbs {game.orbs}/{game.orbsTotal}</span>
        <span>State {game.playerState}</span>
        <span>{Math.round(game.fps)} FPS</span>
      </div>
      <div className="hud-card hud-row">
        <label>
          Level{' '}
          <select
            value={game.levelId}
            onChange={(event) => setGameState({ levelId: event.target.value as LevelId })}
          >
            {LEVEL_IDS.map((id) => (
              <option key={id} value={id}>
                {id}
              </option>
            ))}
          </select>
        </label>
      </div>
      {game.finished ? (
        <div className="banner">
          <strong>Stage clear!</strong>
          <div>Collectabells {game.bells} · Orbs {game.orbs}</div>
        </div>
      ) : null}
    </div>
  )
}
