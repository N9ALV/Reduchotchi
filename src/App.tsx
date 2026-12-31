import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useState, type CSSProperties, type FormEvent } from 'react'
import { useNostalgiaMusic } from './audio/chiptune'
import { CARE_ACTION_CONFIG, PACING_PRESETS, RETURN_BRIEF_MINUTES, STAKES_RULES } from './config/balance'
import { INCIDENT_BY_ID, THEME_BY_ID, THEMES } from './config/pets'
import { getDominantPersonality, getGrowthStage, MINUTE_MS, settleTimedState } from './game/progression'
import { getStoryBondRequirement, isStoryUnlocked, STORY_EVENTS, useGameStore } from './game/store'
import { getMood, hasCozyRunawayWarning, type CareAction, type GameSnapshot, type IncidentId, type NeedKey } from './game/types'
import { vibrate } from './platform/device'
import { ActivityArcade } from './ui/ActivityArcade'
import { FirstRunTutorial } from './ui/FirstRunTutorial'
import { GrowthStudio } from './ui/GrowthStudio'
import { CareIcon, HeaderIcon, NavIcon, StatIcon } from './ui/NintendoIcons'
import { PlaytestDrawer } from './ui/PlaytestDrawer'
import { PocketVault } from './ui/PocketVault'

const Retro3DPetStage = lazy(() => (
  import('./scene/Retro3DPetStage').then((module) => ({ default: module.Retro3DPetStage }))
))

type AppTab = 'pet' | 'games' | 'growth' | 'settings'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean
}

const isIosDevice = () => {
  const navigatorWithStandalone = navigator as NavigatorWithStandalone
  return /iPad|iPhone|iPod/.test(navigator.userAgent)
    || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    || navigatorWithStandalone.standalone === true
}

const isStandaloneDisplay = () => (
  window.matchMedia('(display-mode: standalone)').matches
  || (navigator as NavigatorWithStandalone).standalone === true
)

const CARE_BUTTONS: readonly CareAction[] = [
  'feed',
  'play',
  'wash',
  'rest',
  'medicine',
  'cuddle',
  'explore',
]

const NEEDS: readonly { id: NeedKey; label: string; glyph: string }[] = [
  { id: 'hunger', label: 'Full', glyph: '●' },
  { id: 'joy', label: 'Joy', glyph: '✦' },
  { id: 'hygiene', label: 'Clean', glyph: '◇' },
  { id: 'energy', label: 'Rest', glyph: '☾' },
  { id: 'health', label: 'Health', glyph: '♥' },
]

const NEED_ACTION: Record<NeedKey, CareAction> = {
  hunger: 'feed',
  joy: 'play',
  hygiene: 'wash',
  energy: 'rest',
  health: 'medicine',
}

interface ReturnBrief {
  awayMinutes: number
  changedNeed: NeedKey
  needDrop: number
  incidentId: IncidentId | null
  recommendedAction: CareAction
}

const createReturnBrief = (snapshot: GameSnapshot, now = Date.now()): ReturnBrief | null => {
  if (!snapshot.hatched || snapshot.isDead) return null
  const awayMinutes = Math.floor(Math.max(0, now - snapshot.lastUpdated) / MINUTE_MS)
  if (awayMinutes < RETURN_BRIEF_MINUTES) return null

  const settled = settleTimedState(snapshot, now)
  const changedNeed = NEEDS.reduce((largest, need) => (
    snapshot.needs[need.id] - settled.needs[need.id] > snapshot.needs[largest.id] - settled.needs[largest.id]
      ? need
      : largest
  ))
  const lowestNeed = NEEDS.reduce((lowest, need) => (
    settled.needs[need.id] < settled.needs[lowest.id] ? need : lowest
  ))
  const incidentId = settled.activeIncident?.id ?? null

  return {
    awayMinutes,
    changedNeed: changedNeed.id,
    needDrop: Math.max(0, Math.round(snapshot.needs[changedNeed.id] - settled.needs[changedNeed.id])),
    incidentId,
    recommendedAction: settled.isSick
      ? 'medicine'
      : incidentId
        ? INCIDENT_BY_ID[incidentId].action
        : NEED_ACTION[lowestNeed.id],
  }
}

const formatAwayTime = (minutes: number) => {
  if (minutes < 60) return `${minutes}m`
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h`
  return `${Math.floor(minutes / (24 * 60))}d`
}

const formatAge = (ageMinutes: number) => {
  if (ageMinutes < 60) return `${Math.max(0, Math.floor(ageMinutes))}m`
  if (ageMinutes < 24 * 60) return `${Math.floor(ageMinutes / 60)}h`
  return `${Math.floor(ageMinutes / (24 * 60))}d`
}

function StatBar({ id, label, value }: { id: NeedKey; label: string; value: number }) {
  const rounded = Math.round(value)
  const tone = rounded <= 22 ? 'is-low' : rounded <= 45 ? 'is-mid' : ''
  return (
    <div className={`stat-pill ${tone}`}>
      <div className="stat-pill-top">
        <StatIcon need={id} />
        <b>{label}</b>
        <strong>{rounded}</strong>
      </div>
      <div
        className="stat-pill-track"
        role="meter"
        aria-label={`${label} ${rounded}%`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
      >
        <span style={{ width: `${rounded}%` }} />
      </div>
    </div>
  )
}

export default function App() {
  const game = useGameStore()
  const music = useNostalgiaMusic()
  const [activeTab, setActiveTab] = useState<AppTab>('pet')
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [debugOpen, setDebugOpen] = useState(() => window.location.hash === '#debug')
  const [eggName, setEggName] = useState(() => game.petName || 'Mori')
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installGuideOpen, setInstallGuideOpen] = useState(false)
  const [isIos] = useState(isIosDevice)
  const [isInstalled, setIsInstalled] = useState(isStandaloneDisplay)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState === 'visible')
  const [returnBrief, setReturnBrief] = useState<ReturnBrief | null>(() => createReturnBrief(game))

  const theme = THEME_BY_ID[game.themeId]
  const mood = getMood(game.needs, {
    hatched: game.hatched,
    isSleeping: game.isSleeping,
    isSick: game.isSick,
    isDead: game.isDead,
  })
  const story = STORY_EVENTS[game.storyIndex]
  const storyUnlocked = game.hatched && !game.isDead && isStoryUnlocked(game.storyIndex, game.bond)
  const storyRequirement = getStoryBondRequirement(game.storyIndex)
  const personality = getDominantPersonality(game.personalityScores, game.personalityFocus)
  const growthStage = getGrowthStage(game.growthPoints, game.hatched)
  const incidentAction = game.activeIncident ? INCIDENT_BY_ID[game.activeIncident.id].action : null
  const returnAction = returnBrief ? CARE_ACTION_CONFIG[returnBrief.recommendedAction] : null
  const showCozyWarning = hasCozyRunawayWarning(game)
  const stageActive = activeTab === 'pet' && pageVisible && !tutorialOpen && !installGuideOpen && !game.storyOpen

  useLayoutEffect(() => {
    useGameStore.getState().tick()
  }, [])

  useEffect(() => {
    const stepMs = game.timeScale > 1 ? 1_000 : 5_000
    const interval = window.setInterval(() => {
      useGameStore.getState().tick(game.timeScale > 1 ? stepMs : undefined)
    }, stepMs)
    return () => window.clearInterval(interval)
  }, [game.timeScale])

  useEffect(() => {
    const handleHashChange = () => setDebugOpen(window.location.hash === '#debug')
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(media.matches)
    update()
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const updateVisibility = () => {
      const visible = document.visibilityState === 'visible'
      setPageVisible(visible)
      if (visible) {
        useGameStore.getState().tick()
      } else {
        useGameStore.getState().flushSave()
      }
    }
    const handleFocus = () => useGameStore.getState().tick()
    const handlePageHide = () => useGameStore.getState().flushSave()

    document.addEventListener('visibilitychange', updateVisibility)
    window.addEventListener('focus', handleFocus)
    window.addEventListener('pagehide', handlePageHide)
    updateVisibility()
    return () => {
      document.removeEventListener('visibilitychange', updateVisibility)
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('pagehide', handlePageHide)
    }
  }, [])

  useEffect(() => {
    const displayMode = window.matchMedia('(display-mode: standalone)')
    const updateInstalledState = () => setIsInstalled(isStandaloneDisplay())
    const capture = (event: Event) => {
      event.preventDefault()
      setInstallPrompt(event as BeforeInstallPromptEvent)
      setIsInstalled(false)
    }
    const installed = () => {
      setInstallPrompt(null)
      setInstallGuideOpen(false)
      setIsInstalled(true)
    }

    window.addEventListener('beforeinstallprompt', capture)
    window.addEventListener('appinstalled', installed)
    displayMode.addEventListener('change', updateInstalledState)
    updateInstalledState()

    return () => {
      window.removeEventListener('beforeinstallprompt', capture)
      window.removeEventListener('appinstalled', installed)
      displayMode.removeEventListener('change', updateInstalledState)
    }
  }, [])

  const themeStyle = useMemo(() => ({
    '--shell': theme.shell,
    '--shell-dark': theme.shellDark,
    '--accent': theme.accent,
    '--ink': theme.ink,
    '--screen': theme.screen,
    '--glow': theme.glow,
  }) as CSSProperties, [theme])

  const care = (action: CareAction) => {
    if (!game.hatched || game.isDead) return
    setReturnBrief(null)
    game.care(action)
    vibrate(14)
    music.playSfx(action)
  }

  const handleHatch = (event: FormEvent) => {
    event.preventDefault()
    game.hatchEgg(eggName)
    vibrate([18, 40, 26])
    music.playSfx('play')
  }

  const toggleDebugDrawer = () => {
    setDebugOpen((prev) => {
      const next = !prev
      if (next) {
        window.history.replaceState(null, '', '#debug')
      } else if (window.location.hash === '#debug') {
        window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
      }
      return next
    })
  }

  const closeDebugDrawer = () => {
    setDebugOpen(false)
    if (window.location.hash === '#debug') {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`)
    }
  }

  const install = async () => {
    if (isIos) {
      setInstallGuideOpen(true)
      return
    }
    if (installPrompt) {
      await installPrompt.prompt()
      await installPrompt.userChoice
      setInstallPrompt(null)
    }
  }

  return (
    <div className="app app-shell" style={themeStyle}>
      <header className="app-header">
        <div className="header-identity">
          <span className="header-title">{game.hatched ? game.petName : 'Reduchotchi'}</span>
          <span className="header-sub">
            {growthStage.name.toUpperCase()}
            {game.hatched ? ` · ${formatAge(game.ageMinutes)}` : ''}
          </span>
        </div>
        <div className="header-actions">
          {game.timeScale !== 1 && (
            <button type="button" className="debug-pill" onClick={toggleDebugDrawer}>
              {game.timeScale === 0 ? 'PAUSE' : `${game.timeScale}x`}
            </button>
          )}
          {!isInstalled && (installPrompt || isIos) && (
            <button type="button" className="header-text-btn" onClick={() => void install()}>
              INSTALL
            </button>
          )}
          <button
            type="button"
            className={`header-icon-btn ${debugOpen ? 'active' : ''}`}
            onClick={toggleDebugDrawer}
            aria-label="Toggle playtest debug drawer"
            title="Playtest Drawer (#debug)"
          >
            <HeaderIcon kind="debug" />
          </button>
          <button
            type="button"
            className="header-icon-btn"
            onClick={() => setTutorialOpen(true)}
            aria-label="Open guide"
          >
            <HeaderIcon kind="guide" />
          </button>
          <button
            type="button"
            className={`header-icon-btn ${music.isPlaying ? 'active' : ''}`}
            onClick={() => void music.toggle()}
            aria-label={music.isPlaying ? 'Stop music' : 'Play music'}
          >
            <HeaderIcon kind={music.isPlaying ? 'music-on' : 'music-off'} />
          </button>
        </div>
      </header>

      <main className="app-main">
        {activeTab === 'pet' && (
          <div className="pet-screen">
            {returnBrief && returnAction && !game.isDead && (
              <div className="compact-alert is-return" role="status" aria-live="polite">
                <span>Away {formatAwayTime(returnBrief.awayMinutes)} · {returnAction.label} recommended</span>
                <div>
                  <button type="button" onClick={() => care(returnBrief.recommendedAction)}>CARE</button>
                  <button type="button" className="ghost" onClick={() => setReturnBrief(null)}>×</button>
                </div>
              </div>
            )}

            {game.isDead && (
              <div className="compact-alert is-dead" role="alert">
                <span>{game.petName} passed away ({formatAge(game.ageMinutes)}) · Classic mode</span>
                <button type="button" onClick={game.reset}>NEW EGG</button>
              </div>
            )}

            {!game.isDead && showCozyWarning && (
              <div className="compact-alert is-warning" role="status">
                <span>{game.petName} feels neglected! (Cozy warning — won&apos;t die)</span>
                <button
                  type="button"
                  onClick={() => care(game.isSick ? 'medicine' : game.poopCount >= 3 ? 'wash' : 'feed')}
                >
                  HELP
                </button>
              </div>
            )}

            <Suspense fallback={<div className="pet-stage-3d stage-loading" style={{ background: theme.sky }}>Loading 3D room…</div>}>
              <Retro3DPetStage
                theme={theme}
                mood={mood}
                petName={game.petName}
                lastAction={game.lastAction}
                actionNonce={game.actionNonce}
                reducedMotion={reducedMotion}
                compact
                active={stageActive}
                personality={personality}
                growthStage={growthStage.id}
                hatched={game.hatched}
                isSleeping={game.isSleeping}
                isSick={game.isSick}
                isDead={game.isDead}
                poopCount={game.poopCount}
                incidentId={game.activeIncident?.id ?? null}
                wearableId={game.equippedWearable}
                roomItemId={game.equippedRoomItem}
                sparks={game.sparks}
                bond={game.bond}
                onPlay={() => {
                  if (!game.hatched) {
                    game.hatchEgg(eggName)
                    vibrate([18, 40, 26])
                    return
                  }
                  care('play')
                }}
              />
            </Suspense>

            <section className="control-deck" aria-label={game.hatched ? 'Pet stats and care actions' : 'Hatch your egg'}>
              {!game.hatched ? (
                <form className="hatch-dock" onSubmit={handleHatch}>
                  <div className="hatch-dock-row">
                    <label htmlFor="egg-name-input">Name your pet</label>
                    <div className="backdrop-dots" role="group" aria-label="Room backdrop">
                      {THEMES.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={`backdrop-dot ${item.id === theme.id ? 'active' : ''}`}
                          style={{ background: item.sky, borderColor: item.id === theme.id ? '#231a26' : 'transparent' }}
                          aria-label={`${item.name} backdrop`}
                          aria-pressed={item.id === theme.id}
                          onClick={() => game.setTheme(item.id)}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="hatch-dock-inputs">
                    <input
                      id="egg-name-input"
                      type="text"
                      maxLength={30}
                      value={eggName}
                      onChange={(event) => setEggName(event.target.value)}
                      placeholder="Mori"
                    />
                    <button type="submit" className="hatch-submit">HATCH EGG</button>
                  </div>
                </form>
              ) : (
                <>
                  <div className="stat-grid">
                    {NEEDS.map((need) => (
                      <StatBar key={need.id} id={need.id} label={need.label} value={game.needs[need.id]} />
                    ))}
                  </div>

                  <div className="care-dock">
                    {CARE_BUTTONS.map((actionId) => {
                      const action = CARE_ACTION_CONFIG[actionId]
                      const rescuesPet = incidentAction === actionId
                      const isMedicineUrgent = actionId === 'medicine' && game.isSick && !game.isDead
                      const isCleanUrgent = actionId === 'wash' && game.poopCount > 0 && !game.isDead
                      const label = actionId === 'rest'
                        ? (game.isSleeping ? 'Wake' : 'Sleep')
                        : action.label
                      const badge = isCleanUrgent ? `×${game.poopCount}` : isMedicineUrgent || rescuesPet ? '!' : null

                      return (
                        <button
                          key={actionId}
                          type="button"
                          disabled={game.isDead}
                          className={`care-tile tile-${actionId} ${rescuesPet || isMedicineUrgent || isCleanUrgent ? 'is-urgent' : ''} ${actionId === 'rest' && game.isSleeping ? 'is-active' : ''}`}
                          aria-label={`${label}${rescuesPet ? ', resolves active incident' : ''}`}
                          onClick={() => care(actionId)}
                        >
                          {badge && <em className="tile-badge">{badge}</em>}
                          <span className="tile-icon-medallion" aria-hidden="true">
                            <CareIcon action={actionId} isSleeping={game.isSleeping} />
                          </span>
                          <b>{label}</b>
                        </button>
                      )
                    })}
                    <button
                      type="button"
                      className={`care-tile tile-story ${storyUnlocked ? 'is-memory-ready' : ''}`}
                      disabled={!story || !storyUnlocked}
                      onClick={game.openStory}
                    >
                      {storyUnlocked && <em className="tile-badge">★</em>}
                      <span className="tile-icon-medallion" aria-hidden="true">
                        <CareIcon action="story" />
                      </span>
                      <b>{!story ? 'Done' : storyUnlocked ? 'Journal' : `${storyRequirement}%`}</b>
                    </button>
                  </div>

                  <div className="deck-footer-line">
                    <span className="deck-reply" role="status">
                      {game.lastReply ?? `${STAKES_RULES[game.mode].label} · ${PACING_PRESETS[game.pacing].label} pace`}
                    </span>
                  </div>
                </>
              )}
            </section>
          </div>
        )}

        {activeTab === 'games' && (
          <div className="tab-panel">
            <ActivityArcade />
          </div>
        )}

        {activeTab === 'growth' && (
          <div className="tab-panel">
            <GrowthStudio />
            <section className="room-theme-panel" aria-labelledby="room-theme-title">
              <p className="eyebrow">ROOM BACKDROP</p>
              <h3 id="room-theme-title">Swap your pet&apos;s room</h3>
              <div className="room-theme-grid">
                {THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={`room-theme-btn ${item.id === theme.id ? 'active' : ''}`}
                    aria-pressed={item.id === theme.id}
                    onClick={() => game.setTheme(item.id)}
                  >
                    <i style={{ background: `linear-gradient(180deg, ${item.sky} 0%, ${item.ground} 100%)` }} />
                    <span>
                      <strong>{item.name}</strong>
                      <small>{item.tagline}</small>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="tab-panel">
            <PocketVault debugOpen={debugOpen} onToggleDebug={toggleDebugDrawer} />
          </div>
        )}
      </main>

      <nav className="bottom-nav" aria-label="Primary navigation">
        {([
          { id: 'pet', label: 'Pet' },
          { id: 'games', label: 'Games' },
          { id: 'growth', label: 'Growth', dot: Boolean(game.activeIncident) },
          { id: 'settings', label: 'Settings' },
        ] as const).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={activeTab === tab.id ? 'active' : ''}
            aria-current={activeTab === tab.id ? 'page' : undefined}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="nav-icon-wrap" aria-hidden="true">
              <NavIcon tab={tab.id} />
              {'dot' in tab && tab.dot && <i className="nav-dot" />}
            </span>
            <b>{tab.label}</b>
          </button>
        ))}
      </nav>

      {game.storyOpen && story && (
        <div className="story-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) game.closeStory() }}>
          <section className="story-dialog" role="dialog" aria-modal="true" aria-labelledby="story-title">
            <button type="button" className="dialog-close" onClick={game.closeStory} aria-label="Close story">×</button>
            <div className="story-content">
              <p className="eyebrow">{story.eyebrow}</p>
              <h2 id="story-title">{story.title}</h2>
              <p>{story.body}</p>
              <div className="story-choices">
                {story.choices.map((choice, index) => (
                  <button key={choice.label} type="button" onClick={() => game.chooseStory(index)}>
                    <span>{choice.label}</span>
                    <b>→</b>
                  </button>
                ))}
              </div>
              <small>Your choices shape {game.petName}&apos;s evolution.</small>
            </div>
          </section>
        </div>
      )}

      {installGuideOpen && (
        <div className="install-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setInstallGuideOpen(false) }}>
          <section className="install-dialog" role="dialog" aria-modal="true" aria-labelledby="install-title">
            <button type="button" className="dialog-close" onClick={() => setInstallGuideOpen(false)} aria-label="Close installation guide">×</button>
            <div className="install-copy">
              <p className="eyebrow">ADD TO HOME SCREEN</p>
              <h2 id="install-title">Install Reduchotchi</h2>
              <ol className="install-steps">
                <li><b>1</b><span><strong>Tap Share</strong> in Safari&apos;s toolbar.</span></li>
                <li><b>2</b><span><strong>Choose Add to Home Screen</strong>.</span></li>
                <li><b>3</b><span><strong>Tap Add</strong> to launch full-screen offline.</span></li>
              </ol>
              <button type="button" className="install-done" onClick={() => setInstallGuideOpen(false)}>GOT IT</button>
            </div>
          </section>
        </div>
      )}

      <FirstRunTutorial open={tutorialOpen} onFinish={() => setTutorialOpen(false)} />
      <PlaytestDrawer open={debugOpen} onClose={closeDebugDrawer} />
    </div>
  )
}
