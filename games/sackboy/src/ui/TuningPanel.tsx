import { useState } from 'react'
import { DEFAULT_PLAYER, liveConfig, resetLiveConfig, type PlayerConfig } from '../player/config'

const FIELDS: { key: keyof PlayerConfig; label: string; min: number; max: number; step: number }[] = [
  { key: 'runSpeed', label: 'Run speed', min: 3, max: 14, step: 0.1 },
  { key: 'gravity', label: 'Gravity', min: 10, max: 50, step: 0.5 },
  { key: 'jumpImpulse', label: 'Jump impulse', min: 6, max: 18, step: 0.1 },
  { key: 'coyoteMs', label: 'Coyote time (ms)', min: 0, max: 250, step: 5 },
  { key: 'cameraDistance', label: 'Camera distance', min: 5, max: 16, step: 0.1 },
  { key: 'cameraHeight', label: 'Camera height', min: 2, max: 9, step: 0.1 },
]

export function TuningPanel() {
  const [open, setOpen] = useState(false)
  const [, bump] = useState(0)

  return (
    <div className="tuning">
      <div className="tuning-card">
        <button type="button" onClick={() => setOpen((value) => !value)}>
          {open ? 'Hide tuning' : 'Show tuning'}
        </button>
        {open ? (
          <>
            {FIELDS.map((field) => (
              <label key={field.key}>
                <span>{field.label}</span>
                <span>{Number(liveConfig[field.key]).toFixed(field.step < 1 ? 1 : 0)}</span>
                <input
                  type="range"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={liveConfig[field.key]}
                  onChange={(event) => {
                    liveConfig[field.key] = Number(event.target.value)
                    bump((n) => n + 1)
                  }}
                />
              </label>
            ))}
            <button
              type="button"
              onClick={() => {
                resetLiveConfig()
                bump((n) => n + 1)
              }}
            >
              Reset defaults ({DEFAULT_PLAYER.runSpeed})
            </button>
          </>
        ) : null}
      </div>
    </div>
  )
}
