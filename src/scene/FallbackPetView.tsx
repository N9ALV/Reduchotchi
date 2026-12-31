import { Component, type ReactNode } from 'react'
import type { PetRendererProps } from './PetRenderer'

const FACE_BY_MOOD: Record<PetRendererProps['mood'], string> = {
  egg: '( · )',
  sleeping: '(-‿-)',
  sick: '(x_x)',
  passed: '(˘˘)♡',
  radiant: '(^‿^)',
  happy: '(◉‿◉)',
  peckish: '(•o•)',
  sleepy: '(˘‿˘)',
  grumpy: '(Ò_Ó)',
  unwell: '(;_;)',
}

/**
 * Lightweight 2D CSS/SVG fallback renderer implementing PetRendererProps.
 * Proves the renderer swap seam and keeps the app fully playable on devices
 * without WebGL support.
 */
export function FallbackPetView({
  theme,
  mood,
  petName,
  growthStage,
  isSleeping,
  isSick,
  isDead,
  poopCount,
  onPlay,
}: PetRendererProps) {
  return (
    <button
      type="button"
      className={`fallback-pet fallback-${mood}`}
      onClick={onPlay}
      style={{
        background: `linear-gradient(180deg, ${isSleeping ? theme.ink : theme.sky} 0%, ${theme.ground} 100%)`,
        color: theme.ink,
      }}
      aria-label={`Interact with ${petName}`}
    >
      <div className="fallback-pet-body" style={{ background: isDead ? '#e8ecf2' : theme.accent }}>
        {growthStage === 'egg' ? (
          <div className="fallback-egg">
            <span className="fallback-speckle" />
            <span className="fallback-speckle two" />
          </div>
        ) : (
          <span className="fallback-face">{FACE_BY_MOOD[mood]}</span>
        )}
        {isSick && !isDead && <span className="fallback-badge sick">SICK</span>}
        {isSleeping && !isDead && <span className="fallback-badge sleep">ZZZ</span>}
      </div>
      {poopCount > 0 && (
        <div className="fallback-poops" aria-label={`${poopCount} poop piles`}>
          {Array.from({ length: poopCount }, (_, i) => (
            <span key={i} className="fallback-poop" aria-hidden="true">●</span>
          ))}
        </div>
      )}
    </button>
  )
}

interface BoundaryProps {
  fallback: ReactNode
  children: ReactNode
}

interface BoundaryState {
  hasError: boolean
}

export class SceneErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false }

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true }
  }

  componentDidCatch() {
    // Gracefully fall back to 2D renderer.
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}
