import { lazy, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { useNostalgiaMusic } from './audio/chiptune'
import { CARE_ACTION_CONFIG, PACING_PRESETS, RETURN_BRIEF_MINUTES, STAKES_RULES } from './config/balance'
import { INCIDENT_BY_ID, THEME_BY_ID, THEMES } from './config/pets'
import { getDominantPersonality, getGrowthStage, MINUTE_MS, settleTimedState } from './game/progression'
import { getStoryBondRequirement, isStoryUnlocked, STORY_EVENTS, useGameStore } from './game/store'
import { getMood, hasCozyRunawayWarning, type CareAction, type GameSnapshot, type IncidentId, type NeedKey } from './game/types'
import { vibrate } from './platform/device'
import { FallbackPetView } from './scene/FallbackPetView'
import type { PetRendererProps } from './scene/PetRenderer'
import { ActivityArcade } from './ui/ActivityArcade'
import { FirstRunTutorial } from './ui/FirstRunTutorial'
import { GrowthStudio } from './ui/GrowthStudio'
import { PlaytestDrawer } from './ui/PlaytestDrawer'
import { PocketVault } from './ui/PocketVault'

const PetScene = lazy(() => import('./scene/PetScene').then((module) => ({ default: module.PetScene })))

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

const isCompactScene = () => window.matchMedia('(max-width: 430px), (pointer: coarse)').matches

const CARE_BUTTONS: readonly CareAction[] = [
  'feed',
  'play',
  'wash',
  'rest',
  'medicine',
  'cuddle',
  'explore',
]

const CARE_ACTION_SET = new Set<CareAction>(CARE_BUTTONS)
const isCareAction = (action: string | null): action is CareAction => (
  action !== null && CARE_ACTION_SET.has(action as CareAction)
)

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
  if (minutes < 60) return `${minutes} MINUTES`
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} HOURS`
  return `${Math.floor(minutes / (24 * 60))} DAYS`
}

const moodCopyFor = (mood: ReturnType<typeof getMood>, name: string): readonly [string, string] => {
  switch (mood) {
    case 'egg':
      return ['EGG READY', 'Tap Hatch Egg to meet your new friend.']
    case 'sleeping':
      return ['SLEEPING', `${name} is resting peacefully. Lights off.`]
    case 'sick':
      return ['SICK', `${name} needs medicine right away.`]
    case 'passed':
      return ['AT PEACE', `${name} has passed away in Classic mode.`]
    case 'radiant':
      return ['GLOWING', `${name} is brighter than the morning.`]
    case 'happy':
      return ['CONTENT', 'A tiny, happy hum fills the room.']
    case 'peckish':
      return ['PECKISH', `${name} keeps glancing toward the snacks.`]
    case 'sleepy':
      return ['DROWSY', 'Those little eyelids are getting heavy.']
    case 'grumpy':
      return ['FUSSY', 'Something feels a little out of tune.']
    case 'unwell':
      return ['NEEDS CARE', `Stay close. ${name} needs gentle attention.`]
  }
}

function Gauge({ label, glyph, value }: { label: string; glyph: string; value: number }) {
  const rounded = Math.round(value)
  return (
    <div className="gauge-row">
      <span className="gauge-glyph" aria-hidden="true">{glyph}</span>
      <span className="gauge-label">{label}</span>
      <div
        className={`gauge-track ${rounded <= 22 ? 'is-low' : ''}`}
        role="meter"
        aria-label={`${label} ${rounded}%`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={rounded}
      >
        <span className="gauge-fill" style={{ width: `${rounded}%` }} />
      </div>
      <span className="gauge-value">{rounded}</span>
    </div>
  )
}

export default function App() {
  const game = useGameStore()
  const music = useNostalgiaMusic()
  const sceneWrapRef = useRef<HTMLDivElement>(null)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [debugOpen, setDebugOpen] = useState(() => window.location.hash === '#debug')
  const [eggName, setEggName] = useState(() => game.petName || 'Mori')
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [installGuideOpen, setInstallGuideOpen] = useState(false)
  const [isIos] = useState(isIosDevice)
  const [isInstalled, setIsInstalled] = useState(isStandaloneDisplay)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [compactScene, setCompactScene] = useState(isCompactScene)
  const [sceneInView, setSceneInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(() => document.visibilityState === 'visible')
  const [returnBrief, setReturnBrief] = useState<ReturnBrief | null>(() => createReturnBrief(game))

  const theme = THEME_BY_ID[game.themeId]
  const mood = getMood(game.needs, {
    hatched: game.hatched,
    isSleeping: game.isSleeping,
    isSick: game.isSick,
    isDead: game.isDead,
  })
  const moodCopy = moodCopyFor(mood, game.petName)
  const story = STORY_EVENTS[game.storyIndex]
  const storyUnlocked = game.hatched && !game.isDead && isStoryUnlocked(game.storyIndex, game.bond)
  const storyRequirement = getStoryBondRequirement(game.storyIndex)
  const activeAction = isCareAction(game.lastAction) ? game.lastAction : null
  const actionFeedback = activeAction ? CARE_ACTION_CONFIG[activeAction].feedback : null
  const personality = getDominantPersonality(game.personalityScores, game.personalityFocus)
  const growthStage = getGrowthStage(game.growthPoints, game.hatched)
  const incidentAction = game.activeIncident ? INCIDENT_BY_ID[game.activeIncident.id].action : null
  const returnAction = returnBrief ? CARE_ACTION_CONFIG[returnBrief.recommendedAction] : null
  const returnNeed = returnBrief ? NEEDS.find((need) => need.id === returnBrief.changedNeed) : null
  const returnIncident = returnBrief?.incidentId ? INCIDENT_BY_ID[returnBrief.incidentId] : null
  const showCozyWarning = hasCozyRunawayWarning(game)
  const sceneActive = sceneInView && pageVisible && !tutorialOpen && !installGuideOpen && !game.storyOpen

  let noticeLabel = `${game.petName.toUpperCase()}’S SIGNAL`
  if (game.lastAction === 'story') noticeLabel = 'MEMORY SAVED'
  if (game.lastAction === 'activity') noticeLabel = 'ARCADE SIGNAL'
  if (game.lastAction === 'workshop') noticeLabel = 'WORKSHOP'
  if (game.lastAction === 'hatch') noticeLabel = 'NEW FRIEND'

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
    const handleHashChange = () => {
      setDebugOpen(window.location.hash === '#debug')
    }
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
    const media = window.matchMedia('(max-width: 430px), (pointer: coarse)')
    const update = () => setCompactScene(media.matches)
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

    const scene = sceneWrapRef.current
    const observer = typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => setSceneInView(entry.isIntersecting), { threshold: 0.05 })

    if (scene) observer?.observe(scene)
    document.addEventListener('visibilitychange', updateVisibility)
    window.addEventListener('focus', handleFocus)
    window.addEventListener('pagehide', handlePageHide)
    updateVisibility()
    return () => {
      observer?.disconnect()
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

  const ageLabel = game.ageMinutes < 60
    ? `${Math.max(0, Math.floor(game.ageMinutes))} MIN`
    : game.ageMinutes < 24 * 60
      ? `${Math.floor(game.ageMinutes / 60)} HR`
      : `${Math.floor(game.ageMinutes / (24 * 60))} D`

  const rendererProps: PetRendererProps = {
    theme,
    mood,
    petName: game.petName,
    lastAction: game.lastAction,
    actionNonce: game.actionNonce,
    reducedMotion,
    compact: compactScene,
    active: sceneActive,
    personality,
    growthStage: growthStage.id,
    hatched: game.hatched,
    isSleeping: game.isSleeping,
    isSick: game.isSick,
    isDead: game.isDead,
    poopCount: game.poopCount,
    incidentId: game.activeIncident?.id ?? null,
    wearableId: game.equippedWearable,
    roomItemId: game.equippedRoomItem,
    onPlay: () => {
      if (!game.hatched) {
        game.hatchEgg(eggName)
        vibrate([18, 40, 26])
        return
      }
      care('play')
    },
  }

  return (
    <div className="app" style={themeStyle}>
      <header className="topbar">
        <a className="brand" href="#home" aria-label="Reduchotchi home">
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>REDU<br />CHOTCHI</span>
        </a>
        <div className="topbar-actions">
          {game.timeScale !== 1 && (
            <button type="button" className="debug-pill" onClick={toggleDebugDrawer}>
              {game.timeScale === 0 ? 'PAUSED' : `${game.timeScale}x`}
            </button>
          )}
          <span className="save-status"><i /> LOCAL SAVE</span>
          {!isInstalled && (installPrompt || isIos) && (
            <button type="button" className="text-button install-button" onClick={() => void install()}>
              <span className="install-label-long">INSTALL APP</span>
              <span className="install-label-short">INSTALL</span>
            </button>
          )}
          <button
            type="button"
            className={`icon-button ${debugOpen ? 'playing' : ''}`}
            onClick={toggleDebugDrawer}
            aria-label="Toggle playtest debug drawer"
            title="Playtest Drawer (#debug)"
          >
            ⚙
          </button>
          <button type="button" className="icon-button" onClick={() => setTutorialOpen(true)} aria-label="Open tutorial">
            ?
          </button>
          <button
            type="button"
            className={`icon-button music-button ${music.isPlaying ? 'playing' : ''}`}
            onClick={() => void music.toggle()}
            aria-label={music.isPlaying ? 'Stop nostalgic music' : 'Play nostalgic music'}
            title={music.isPlaying ? 'Music on' : 'Play music'}
          >
            {music.isPlaying ? '♫' : '♪'}
          </button>
        </div>
      </header>

      {returnBrief && returnAction && returnNeed && (
        <section className="return-brief" aria-labelledby="return-brief-title" aria-live="polite">
          <span className="return-brief-mark" aria-hidden="true">↺</span>
          <div className="return-brief-copy">
            <p className="eyebrow">POCKET RETURN SIGNAL · AWAY {formatAwayTime(returnBrief.awayMinutes)}</p>
            <h2 id="return-brief-title">Welcome back. {game.petName} kept the light on.</h2>
            <p>
              {returnIncident
                ? `${returnIncident.title} is waiting for your help.`
                : `${returnNeed.label} changed most${returnBrief.needDrop > 0 ? `, down ${returnBrief.needDrop} points` : ''}. Ready for a quick check-in.`}
            </p>
          </div>
          <div className="return-brief-actions">
            <button type="button" className="primary" onClick={() => care(returnBrief.recommendedAction)}>
              <span aria-hidden="true">{returnAction.icon}</span> CARE NOW · {returnAction.label.toUpperCase()}
            </button>
            <button type="button" onClick={() => setReturnBrief(null)}>NOT NOW</button>
          </div>
        </section>
      )}

      {game.isDead && (
        <section className="status-banner is-classic-dead" role="alert">
          <div>
            <p className="eyebrow">CLASSIC MODE · END OF JOURNEY</p>
            <h2>{game.petName} passed away at {ageLabel}.</h2>
            <p>Neglect or untreated sickness caused health to reach 0 in Classic mode. Switch to Cozy mode to prevent death, or start fresh with a new egg.</p>
          </div>
          <button type="button" className="primary" onClick={game.reset}>HATCH NEW EGG</button>
        </section>
      )}

      {!game.isDead && showCozyWarning && (
        <section className="status-banner is-cozy-warning" role="status" aria-live="polite">
          <div>
            <p className="eyebrow">COZY MODE · RUNAWAY WARNING</p>
            <h2>{game.petName} is feeling grumpy and neglected!</h2>
            <p>In Cozy mode your pet won’t die, but low stats, sickness, or poop need attention soon.</p>
          </div>
          <button
            type="button"
            className="primary"
            onClick={() => care(game.isSick ? 'medicine' : game.poopCount >= 3 ? 'wash' : 'feed')}
          >
            HELP {game.petName.toUpperCase()}
          </button>
        </section>
      )}

      <main id="home" className="game-layout">
        <section className="hero-copy" aria-labelledby="pet-title">
          <p className="eyebrow">
            {growthStage.name.toUpperCase()}
            {game.hatched ? ` · ${personality.toUpperCase()} SOUL` : ' · TAP TO HATCH'}
          </p>
          <h1 id="pet-title">
            {game.hatched ? (
              <>Meet<br /><em>{game.petName}.</em></>
            ) : (
              <>A tiny<br /><em>egg waits.</em></>
            )}
          </h1>
          <p className="hero-note">Mobile-first virtual pet prototype built for quick playtesting.</p>
        </section>

        <section className="device-stage" aria-label={`${game.petName}'s ${theme.name} device`}>
          <div className="device-shadow" />
          <div className="device">
            <div className="device-loop"><span /></div>
            <div className="device-label"><b>{theme.number}</b><span>{theme.name}</span><i>{game.isDead ? 'RESTING' : game.isSleeping ? 'SLEEP' : 'ONLINE'}</i></div>
            <div className="screen-bezel">
              <div className="screen-meta">
                <span>{moodCopy[0]}</span>
                <span>AGE {ageLabel}</span>
              </div>
              <div ref={sceneWrapRef} className="scene-wrap">
                <Suspense fallback={<FallbackPetView {...rendererProps} />}>
                  <PetScene {...rendererProps} />
                </Suspense>
                <div className="screen-badges" aria-live="polite">
                  {game.isSleeping && !game.isDead && <span className="screen-badge sleep">ZZZ SLEEPING</span>}
                  {game.isSick && !game.isDead && <span className="screen-badge sick">! SICK</span>}
                  {game.poopCount > 0 && <span className="screen-badge poop">POOP ×{game.poopCount}</span>}
                </div>
                {game.hatched && !game.isDead && (
                  <button type="button" className="scene-play-button" onClick={() => care('play')}>
                    PLAY WITH {game.petName.toUpperCase()}
                  </button>
                )}
                {activeAction && actionFeedback && (
                  <div key={`action-${game.actionNonce}`} className={`action-feedback action-feedback-${activeAction}`} role="status" aria-live="polite">
                    <i className="action-feedback-burst" aria-hidden="true" />
                    <span aria-hidden="true">{CARE_ACTION_CONFIG[activeAction].icon}</span>
                    <strong>{actionFeedback.title}</strong>
                    <small>{actionFeedback.detail}</small>
                  </div>
                )}
                <div className="scanlines" aria-hidden="true" />
              </div>
              <div className="screen-caption">
                <strong>{game.hatched ? game.petName : 'Mystery Egg'}</strong>
                <span>{moodCopy[1]}</span>
              </div>
            </div>
            <div className="hardware-controls" aria-label="Quick care controls">
              {(['feed', 'play', 'wash'] as const).map((actionId) => (
                <button
                  key={actionId}
                  type="button"
                  disabled={!game.hatched || game.isDead}
                  onClick={() => care(actionId)}
                  aria-label={CARE_ACTION_CONFIG[actionId].label}
                >
                  {CARE_ACTION_CONFIG[actionId].icon}
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside id="care-panel" className="care-panel" aria-label="Pet care panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">TODAY&apos;S SIGNAL</p>
              <h2>{moodCopy[0]}</h2>
            </div>
            <span className={`mood-orb mood-${mood}`} aria-hidden="true" />
          </div>

          {!game.hatched ? (
            <form className="hatch-card" onSubmit={handleHatch}>
              <p className="eyebrow">STEP 1 · NAME &amp; HATCH</p>
              <h3>Ready to meet your pet?</h3>
              <p>Give your friend a name and crack the shell to begin the prototype loop.</p>
              <label htmlFor="egg-name-input">Pet name</label>
              <input
                id="egg-name-input"
                type="text"
                maxLength={30}
                value={eggName}
                onChange={(event) => setEggName(event.target.value)}
                placeholder="Mori"
              />
              <button type="submit" className="hatch-submit">HATCH EGG →</button>
            </form>
          ) : (
            <>
              <div className="mode-switch" aria-label="Stakes mode">
                <button
                  type="button"
                  aria-pressed={game.mode === 'cozy'}
                  className={game.mode === 'cozy' ? 'active' : ''}
                  onClick={() => game.setMode('cozy')}
                >
                  COZY
                </button>
                <button
                  type="button"
                  aria-pressed={game.mode === 'classic'}
                  className={game.mode === 'classic' ? 'active' : ''}
                  onClick={() => game.setMode('classic')}
                >
                  CLASSIC
                </button>
              </div>
              <div className="mode-caption">
                <span>{STAKES_RULES[game.mode].label}: {game.mode === 'cozy' ? 'never dies' : 'neglect can kill'}</span>
                <span>{PACING_PRESETS[game.pacing].label} pace</span>
              </div>

              <div className="gauges">
                {NEEDS.map((need) => <Gauge key={need.id} {...need} value={game.needs[need.id]} />)}
              </div>

              <div className="bond-line">
                <span>BOND</span>
                <strong>{Math.round(game.bond)}%</strong>
              </div>
              <div className="reward-strip" aria-label="Arcade progress">
                <span>✦ {game.sparks} SPARKS</span>
                <span>↻ {game.playStreak} DAY</span>
              </div>

              <div className="care-actions">
                {CARE_BUTTONS.map((actionId) => {
                  const action = CARE_ACTION_CONFIG[actionId]
                  const rescuesPet = incidentAction === actionId
                  const isMedicineUrgent = actionId === 'medicine' && game.isSick && !game.isDead
                  const isCleanUrgent = actionId === 'wash' && game.poopCount > 0 && !game.isDead
                  const label = actionId === 'rest'
                    ? (game.isSleeping ? 'Wake Up' : 'Sleep')
                    : action.label
                  const hint = rescuesPet
                    ? 'RESCUE · TRY THIS'
                    : isMedicineUrgent
                      ? 'SICK · CURE NOW'
                      : isCleanUrgent
                        ? `POOP ×${game.poopCount}`
                        : actionId === 'rest' && game.isSleeping
                          ? 'lights on'
                          : action.hint

                  return (
                    <button
                      key={actionId}
                      type="button"
                      disabled={game.isDead}
                      className={rescuesPet || isMedicineUrgent || isCleanUrgent ? 'rescue-action' : ''}
                      aria-label={`${label}${rescuesPet ? ', resolves active incident' : ''}`}
                      onClick={() => care(actionId)}
                    >
                      <span aria-hidden="true">{action.icon}</span>
                      <b>{label}</b>
                      <small>{hint}</small>
                    </button>
                  )
                })}
                <a className="arcade-jump-button" href="#arcade-section">
                  <span aria-hidden="true">◆</span>
                  <b>Arcade</b>
                  <small>mini-games</small>
                </a>
              </div>

              <button type="button" className="story-button" onClick={game.openStory} disabled={!storyUnlocked}>
                <span>{!story ? 'ALL MEMORIES FOUND' : storyUnlocked ? 'OPEN NEXT MEMORY' : `NEXT MEMORY AT ${storyRequirement}% BOND`}</span>
                <b>→</b>
              </button>
            </>
          )}
        </aside>
      </main>

      {game.lastReply && !game.storyOpen && (
        <div className="reply-toast" role="status">
          <span>{noticeLabel}</span>
          {game.lastReply}
        </div>
      )}

      <GrowthStudio />
      <ActivityArcade />

      <section className="theme-section" aria-labelledby="theme-title">
        <div className="section-lead">
          <p className="eyebrow">DEVICE COLLECTION</p>
          <h2 id="theme-title">One friend.<br /><em>Many worlds.</em></h2>
          <p>Every shell changes the room inside—not just the color outside.</p>
        </div>
        <div className="theme-list">
          {THEMES.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`theme-card ${item.id === theme.id ? 'selected' : ''}`}
              style={{ '--card-color': item.shell, '--card-accent': item.accent } as CSSProperties}
              onClick={() => game.setTheme(item.id)}
              aria-pressed={item.id === theme.id}
            >
              <span className="mini-device"><i /><b>◉‿◉</b></span>
              <span className="theme-copy">
                <small>{item.number}</small>
                <strong>{item.name}</strong>
                <em>{item.tagline}</em>
              </span>
              <span className="select-dot" aria-hidden="true" />
            </button>
          ))}
        </div>
      </section>

      <PocketVault debugOpen={debugOpen} onToggleDebug={toggleDebugDrawer} />

      <footer>
        <span>REDUCHOTCHI · MIT OPEN-SOURCE PROTOTYPE</span>
        <button type="button" onClick={toggleDebugDrawer}>
          {debugOpen ? 'HIDE #debug' : 'PLAYTEST #debug'}
        </button>
      </footer>

      {game.storyOpen && story && (
        <div className="story-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) game.closeStory() }}>
          <section className="story-dialog" role="dialog" aria-modal="true" aria-labelledby="story-title">
            <button type="button" className="dialog-close" onClick={game.closeStory} aria-label="Close story">×</button>
            <div className="story-art" aria-hidden="true"><span>✦</span><i /><b>◉‿◉</b></div>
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
              <small>Your choices shape {game.petName}&apos;s future evolution.</small>
            </div>
          </section>
        </div>
      )}

      {installGuideOpen && (
        <div className="install-overlay" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setInstallGuideOpen(false) }}>
          <section className="install-dialog" role="dialog" aria-modal="true" aria-labelledby="install-title">
            <button type="button" className="dialog-close" onClick={() => setInstallGuideOpen(false)} aria-label="Close installation guide">×</button>
            <div className="install-art" aria-hidden="true">
              <span className="install-device">◉‿◉</span>
              <i>↑</i>
            </div>
            <div className="install-copy">
              <p className="eyebrow">ADD TO YOUR HOME SCREEN</p>
              <h2 id="install-title">Keep {game.petName}<br /><em>in your pocket.</em></h2>
              <ol className="install-steps">
                <li><b>1</b><span><strong>Tap Share</strong> in Safari&apos;s toolbar.</span></li>
                <li><b>2</b><span><strong>Choose Add to Home Screen</strong> from the share menu.</span></li>
                <li><b>3</b><span><strong>Tap Add</strong> to install Reduchotchi.</span></li>
              </ol>
              <p className="install-note">Once installed, Reduchotchi opens full-screen and keeps your pet available offline.</p>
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
