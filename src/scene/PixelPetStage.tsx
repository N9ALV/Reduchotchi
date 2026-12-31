import { useEffect, useMemo, useState } from 'react'
import { CARE_ACTION_CONFIG } from '../config/balance'
import { INCIDENT_BY_ID } from '../config/pets'
import type { CareAction, KeepsakeId } from '../game/types'
import type { PetRendererProps } from './PetRenderer'
import {
  ACTION_EFFECT_GRIDS,
  INCIDENT_GRIDS,
  PASSED_GRID,
  POOP_GRID,
  ROOM_KEEPSAKE_GRIDS,
  SICK_GRID,
  SLEEPING_FRAMES,
  WEARABLE_GRIDS,
  ZZZ_GRID,
  getPetFrames,
  getSpriteDimensions,
  type PixelGrid,
} from './pixelSprites'

const CARE_ACTION_SET = new Set<CareAction>([
  'feed',
  'play',
  'wash',
  'rest',
  'medicine',
  'cuddle',
  'explore',
])

const isCareAction = (action: PetRendererProps['lastAction']): action is CareAction => (
  action !== null && CARE_ACTION_SET.has(action as CareAction)
)

const isWearable = (
  id: KeepsakeId | null,
): id is 'star-ribbon' | 'sprout-crown' | 'moon-charm' => (
  id === 'star-ribbon' || id === 'sprout-crown' || id === 'moon-charm'
)

const isRoomItem = (
  id: KeepsakeId | null,
): id is 'memory-lantern' | 'tiny-garden' | 'dream-mobile' => (
  id === 'memory-lantern' || id === 'tiny-garden' || id === 'dream-mobile'
)

function PixelSprite({
  grid,
  palette,
  className,
  label,
}: {
  grid: PixelGrid
  palette: Record<string, string>
  className?: string
  label?: string
}) {
  const { width, height } = getSpriteDimensions(grid)
  const rects = useMemo(() => {
    const out: Array<{ key: string; x: number; y: number; fill: string }> = []
    for (let y = 0; y < grid.length; y += 1) {
      const row = grid[y]
      for (let x = 0; x < row.length; x += 1) {
        const ch = row[x]
        if (ch === '.' || ch === ' ') continue
        const fill = palette[ch]
        if (fill) {
          out.push({ key: `${x}-${y}`, x, y, fill })
        }
      }
    }
    return out
  }, [grid, palette])

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {rects.map((rect) => (
        <rect key={rect.key} x={rect.x} y={rect.y} width={1} height={1} fill={rect.fill} />
      ))}
    </svg>
  )
}

function PixelScenery({ themeId, isSleeping }: { themeId: string; isSleeping: boolean }) {
  const opacity = isSleeping ? 0.35 : 0.92
  if (themeId === 'cyber') {
    return (
      <svg className="pixel-scenery" viewBox="0 0 80 34" preserveAspectRatio="xMidYMax meet" shapeRendering="crispEdges" aria-hidden="true" style={{ opacity }}>
        <rect x="2" y="10" width="11" height="24" fill="#211563" />
        <rect x="4" y="14" width="2" height="2" fill="#6dffcb" />
        <rect x="8" y="18" width="2" height="2" fill="#ff61d8" />
        <rect x="15" y="16" width="9" height="18" fill="#2b1e7a" />
        <rect x="18" y="20" width="2" height="2" fill="#fff0a8" />
        <rect x="57" y="12" width="10" height="22" fill="#2b1e7a" />
        <rect x="60" y="16" width="2" height="2" fill="#75fff1" />
        <rect x="69" y="8" width="10" height="26" fill="#211563" />
        <rect x="72" y="12" width="2" height="2" fill="#ff61d8" />
      </svg>
    )
  }
  if (themeId === 'moss') {
    return (
      <svg className="pixel-scenery" viewBox="0 0 80 34" preserveAspectRatio="xMidYMax meet" shapeRendering="crispEdges" aria-hidden="true" style={{ opacity }}>
        <rect x="8" y="20" width="4" height="14" fill="#f2dfb5" />
        <rect x="3" y="14" width="14" height="6" fill="#d6755f" />
        <rect x="5" y="11" width="10" height="3" fill="#d6755f" />
        <rect x="6" y="15" width="2" height="2" fill="#fff6e4" />
        <rect x="12" y="13" width="2" height="2" fill="#fff6e4" />
        <rect x="67" y="18" width="4" height="16" fill="#f2dfb5" />
        <rect x="62" y="12" width="14" height="6" fill="#efc86a" />
        <rect x="64" y="9" width="10" height="3" fill="#efc86a" />
        <rect x="66" y="13" width="2" height="2" fill="#fff6e4" />
      </svg>
    )
  }
  if (themeId === 'moon') {
    return (
      <svg className="pixel-scenery" viewBox="0 0 80 34" preserveAspectRatio="xMidYMax meet" shapeRendering="crispEdges" aria-hidden="true" style={{ opacity }}>
        <rect x="60" y="3" width="10" height="10" fill="#fff4c4" />
        <rect x="63" y="3" width="7" height="7" fill={isSleeping ? '#1b1d36' : '#8a91c9'} />
        <rect x="10" y="6" width="2" height="2" fill="#fff" />
        <rect x="24" y="11" width="2" height="2" fill="#fff4c4" />
        <rect x="48" y="5" width="2" height="2" fill="#fff" />
        <rect x="2" y="24" width="18" height="10" fill="#4f5a8f" />
        <rect x="60" y="25" width="18" height="9" fill="#4f5a8f" />
      </svg>
    )
  }
  return (
    <svg className="pixel-scenery" viewBox="0 0 80 34" preserveAspectRatio="xMidYMax meet" shapeRendering="crispEdges" aria-hidden="true" style={{ opacity }}>
      <rect x="8" y="18" width="4" height="16" fill="#6e4d3c" />
      <rect x="2" y="8" width="16" height="10" fill="#ff9ca4" />
      <rect x="5" y="4" width="10" height="4" fill="#ffc5bd" />
      <rect x="11" y="10" width="2" height="2" fill="#fff5e1" />
      <rect x="68" y="20" width="3" height="14" fill="#6e4d3c" />
      <rect x="62" y="11" width="15" height="9" fill="#ffb3ba" />
      <rect x="65" y="8" width="9" height="3" fill="#ffd6cb" />
      <rect x="69" y="13" width="2" height="2" fill="#fff5e1" />
    </svg>
  )
}

/**
 * Full-bleed retro pixel-art room & pet renderer.
 * Zero plastic toy shell — the pet lives directly inside the mobile screen.
 */
export function PixelPetStage({
  theme,
  mood,
  petName,
  lastAction,
  actionNonce,
  reducedMotion,
  active,
  growthStage,
  hatched,
  isSleeping,
  isSick,
  isDead,
  poopCount,
  incidentId,
  wearableId,
  roomItemId,
  onPlay,
  sparks = 0,
  bond = 0,
}: PetRendererProps & { sparks?: number; bond?: number }) {
  const [frame, setFrame] = useState<0 | 1>(0)
  const [burstAction, setBurstAction] = useState<CareAction | null>(null)

  useEffect(() => {
    if (!active || reducedMotion || isDead) return
    const ms = isSleeping ? 900 : 520
    const timer = window.setInterval(() => {
      setFrame((prev) => (prev === 0 ? 1 : 0))
    }, ms)
    return () => window.clearInterval(timer)
  }, [active, reducedMotion, isDead, isSleeping])

  useEffect(() => {
    if (!isCareAction(lastAction) || isDead || actionNonce === 0) return
    setBurstAction(lastAction)
    const timer = window.setTimeout(() => setBurstAction(null), 1_450)
    return () => window.clearTimeout(timer)
  }, [actionNonce, lastAction, isDead])

  const petBodyColor = isDead ? '#dbe3ee' : isSick ? '#a7c989' : theme.accent
  const petPalette: Record<string, string> = {
    K: '#231a26',
    B: petBodyColor,
    L: '#fff6e4',
    S: isDead ? '#bac6d6' : isSick ? '#7ea364' : theme.shellDark,
    E: '#1a1420',
    W: '#ffffff',
    C: isSick ? '#9ec08c' : '#ff8c9e',
    G: '#5cb86e',
    Y: '#ffd85b',
  }

  const propPalette: Record<string, string> = {
    K: '#231a26',
    B: '#7a4c2e',
    L: '#b0784d',
    S: '#54321c',
    W: '#e8f9ff',
    Y: '#ffe066',
    C: '#ff7096',
    G: '#5cb86e',
  }

  let activeGrid: PixelGrid
  if (isDead) {
    activeGrid = PASSED_GRID
  } else if (!hatched) {
    activeGrid = getPetFrames('egg')[frame]
  } else if (isSick) {
    activeGrid = SICK_GRID
  } else if (isSleeping) {
    activeGrid = SLEEPING_FRAMES[frame]
  } else {
    activeGrid = getPetFrames(growthStage)[frame]
  }

  const skyTop = isSleeping ? '#181a33' : isDead ? '#64708a' : theme.sky
  const skyBottom = isSleeping ? '#25294d' : isDead ? '#8e9ab0' : theme.screen
  const groundColor = isSleeping ? '#23313d' : isDead ? '#6f7c8e' : theme.ground
  const actionFeedback = burstAction ? CARE_ACTION_CONFIG[burstAction].feedback : null
  const incident = incidentId && hatched && !isDead ? INCIDENT_BY_ID[incidentId] : null

  return (
    <section
      className={`pixel-stage ${isSleeping ? 'is-sleeping' : ''} ${isSick ? 'is-sick' : ''} ${isDead ? 'is-dead' : ''} ${theme.id === 'cyber' ? 'is-dark-theme' : ''}`}
      style={{
        background: `linear-gradient(180deg, ${skyTop} 0%, ${skyBottom} 74%, ${groundColor} 74%, ${groundColor} 100%)`,
      }}
      aria-label={`${petName}'s pixel room — ${mood}`}
    >
      <div className="pixel-grid-overlay" aria-hidden="true" />
      <PixelScenery themeId={theme.id} isSleeping={isSleeping || isDead} />

      <div className="stage-hud">
        <div className="stage-hud-left">
          {isSleeping && !isDead && <span className="hud-chip sleep">ZZZ SLEEP</span>}
          {isSick && !isDead && <span className="hud-chip sick">! SICK</span>}
          {poopCount > 0 && <span className="hud-chip poop">POOP ×{poopCount}</span>}
          {incident && <span className="hud-chip incident">! {incident.title.toUpperCase()}</span>}
        </div>
        {hatched && (
          <div className="stage-hud-right">
            <span className="hud-chip stat">✦ {sparks}</span>
            <span className="hud-chip stat">♥ {Math.round(bond)}%</span>
          </div>
        )}
      </div>

      {isSleeping && !isDead && (
        <div className="stage-stars" aria-hidden="true">
          <span style={{ left: '16%', top: '20%' }} />
          <span style={{ left: '42%', top: '12%' }} />
          <span style={{ left: '78%', top: '18%' }} />
          <span style={{ left: '66%', top: '28%' }} />
        </div>
      )}

      {isRoomItem(roomItemId) && (
        <div className="stage-keepsake" aria-hidden="true">
          <PixelSprite grid={ROOM_KEEPSAKE_GRIDS[roomItemId]} palette={propPalette} className="pixel-prop" />
        </div>
      )}

      {incident && (
        <div className="stage-incident-sprite" title={incident.title} aria-hidden="true">
          <PixelSprite grid={INCIDENT_GRIDS[incident.id]} palette={propPalette} className="pixel-prop" />
        </div>
      )}

      <button
        type="button"
        className={`stage-pet-btn ${burstAction ? `anim-${burstAction}` : ''} ${!hatched ? 'is-egg' : ''}`}
        onClick={onPlay}
        aria-label={hatched ? `Tap to play with ${petName}` : 'Tap egg to hatch'}
      >
        <div className="pet-sprite-wrap">
          {hatched && !isDead && isWearable(wearableId) && (
            <div className={`pet-wearable wearable-${wearableId}`} aria-hidden="true">
              <PixelSprite grid={WEARABLE_GRIDS[wearableId]} palette={propPalette} className="pixel-prop" />
            </div>
          )}
          <PixelSprite
            grid={activeGrid}
            palette={petPalette}
            className="pixel-pet-sprite"
            label={`${petName} (${growthStage}, ${mood})`}
          />
          {isSleeping && !isDead && (
            <PixelSprite grid={ZZZ_GRID} palette={propPalette} className="pet-zzz-sprite" />
          )}
          {burstAction && !isDead && (
            <PixelSprite
              key={`${burstAction}-${actionNonce}`}
              grid={ACTION_EFFECT_GRIDS[burstAction]}
              palette={propPalette}
              className="pet-burst-sprite"
            />
          )}
        </div>
        <span className="pet-ground-shadow" aria-hidden="true" />
      </button>

      {poopCount > 0 && (
        <div className="stage-poops" aria-label={`${poopCount} poop piles in the room`}>
          {Array.from({ length: poopCount }, (_, idx) => (
            <PixelSprite
              key={idx}
              grid={POOP_GRID}
              palette={propPalette}
              className="pixel-poop-sprite"
            />
          ))}
        </div>
      )}

      {actionFeedback && (
        <div key={`pill-${actionNonce}`} className="stage-feedback-pill" role="status" aria-live="polite">
          <strong>{actionFeedback.title}</strong>
          <span>{actionFeedback.detail}</span>
        </div>
      )}

      <div className="stage-floor-line" aria-hidden="true" />
    </section>
  )
}
