import { PACING_PRESETS, STAKES_RULES, TIME_SCALE_OPTIONS } from '../config/balance'
import { getGrowthStage } from '../game/progression'
import { SAVE_SCHEMA_VERSION } from '../game/save'
import { useGameStore } from '../game/store'
import { getMood } from '../game/types'

interface PlaytestDrawerProps {
  open: boolean
  onClose: () => void
}

const formatAge = (ageMinutes: number) => {
  if (ageMinutes < 60) return `${Math.floor(ageMinutes)}m`
  if (ageMinutes < 24 * 60) return `${(ageMinutes / 60).toFixed(1)}h`
  return `${(ageMinutes / (24 * 60)).toFixed(1)}d`
}

export function PlaytestDrawer({ open, onClose }: PlaytestDrawerProps) {
  const game = useGameStore()
  if (!open) return null

  const stage = getGrowthStage(game.growthPoints, game.hatched)
  const mood = getMood(game.needs, {
    hatched: game.hatched,
    isSleeping: game.isSleeping,
    isSick: game.isSick,
    isDead: game.isDead,
  })

  return (
    <aside className="debug-drawer" aria-label="Stakeholder Playtest and Debug Drawer">
      <header className="debug-header">
        <div>
          <p className="eyebrow">PLAYTEST DRAWER · #debug</p>
          <h2>Live Tuning</h2>
        </div>
        <button type="button" className="debug-close" onClick={onClose} aria-label="Close playtest drawer">
          ×
        </button>
      </header>

      <div className="debug-stats" aria-label="Current pet snapshot">
        <span><b>STAGE</b>{stage.name}</span>
        <span><b>MOOD</b>{mood}</span>
        <span><b>AGE</b>{formatAge(game.ageMinutes)}</span>
        <span><b>POOP</b>{game.poopCount}/4</span>
        <span><b>FLAGS</b>{game.isDead ? 'passed' : game.isSick ? 'sick' : game.isSleeping ? 'sleep' : 'ok'}</span>
        <span><b>SCHEMA</b>v{SAVE_SCHEMA_VERSION}</span>
      </div>

      <section className="debug-group">
        <h3>Time Multiplier</h3>
        <div className="debug-btn-row four">
          {TIME_SCALE_OPTIONS.map((scale) => (
            <button
              key={scale}
              type="button"
              className={game.timeScale === scale ? 'active' : ''}
              aria-pressed={game.timeScale === scale}
              onClick={() => game.setTimeScale(scale)}
            >
              {scale === 0 ? 'PAUSE' : `${scale}x`}
            </button>
          ))}
        </div>
        <div className="debug-btn-row two">
          <button type="button" onClick={() => game.fastForward(60)}>+1 HOUR</button>
          <button type="button" onClick={() => game.fastForward(24 * 60)}>+1 DAY</button>
        </div>
      </section>

      <section className="debug-group">
        <h3>Instant Event Triggers</h3>
        <div className="debug-btn-row two">
          <button type="button" onClick={game.debugTriggerHungerDrop}>DROP HUNGER</button>
          <button type="button" onClick={game.debugSpawnPoop}>SPAWN POOP</button>
          <button type="button" onClick={game.debugTriggerSickness}>TRIGGER SICKNESS</button>
          <button type="button" onClick={game.toggleSleep} disabled={!game.hatched || game.isDead}>
            {game.isSleeping ? 'WAKE UP' : 'TOGGLE SLEEP'}
          </button>
          <button type="button" onClick={game.debugForceNextStage}>NEXT EVOLUTION</button>
          <button type="button" onClick={game.debugTriggerIncident} disabled={!game.hatched || game.isDead}>
            SPAWN INCIDENT
          </button>
        </div>
        <button type="button" className="debug-danger" onClick={game.reset}>
          RESET BACK TO EGG
        </button>
      </section>

      <section className="debug-group">
        <h3>Design-Fork: Stakes Mode</h3>
        <div className="debug-btn-row two">
          {(['cozy', 'classic'] as const).map((modeId) => {
            const rule = STAKES_RULES[modeId]
            return (
              <button
                key={modeId}
                type="button"
                className={game.mode === modeId ? 'active' : ''}
                aria-pressed={game.mode === modeId}
                onClick={() => game.setMode(modeId)}
              >
                <strong>{rule.label.toUpperCase()}</strong>
                <small>{rule.canDie ? 'Neglect kills' : 'Never dies'}</small>
              </button>
            )
          })}
        </div>
      </section>

      <section className="debug-group">
        <h3>Design-Fork: Pacing Preset</h3>
        <div className="debug-btn-row two">
          {(['casual', 'classic'] as const).map((pacingId) => {
            const preset = PACING_PRESETS[pacingId]
            return (
              <button
                key={pacingId}
                type="button"
                className={game.pacing === pacingId ? 'active' : ''}
                aria-pressed={game.pacing === pacingId}
                onClick={() => game.setPacing(pacingId)}
              >
                <strong>{preset.label.toUpperCase()}</strong>
                <small>{preset.id === 'casual' ? '1–2× / day' : 'Brisk decay'}</small>
              </button>
            )
          })}
        </div>
      </section>
    </aside>
  )
}
