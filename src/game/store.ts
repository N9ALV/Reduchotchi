import { create } from 'zustand'
import {
  ACTIVITY_SCORE_LIMIT,
  CARE_ACTION_CONFIG,
  CARE_GROWTH_COOLDOWN_MS,
  CARE_GROWTH_POINTS,
  CARE_TRAIT,
  INCIDENT_REWARD_GROWTH,
  INCIDENT_REWARD_SPARKS,
  MINUTE_MS,
  SICKNESS_CONFIG,
} from '../config/balance'
import {
  INCIDENT_BY_ID,
  KEEPSAKE_BY_ID,
  isKeepsakeId,
} from '../config/pets'
import { saveRepository } from '../persistence/LocalStorageSaveRepository'
import {
  advanceSimulatedTime,
  applyTraitAward,
  canPurchaseKeepsake,
  isEquippable,
  scheduleIncidentAfterResolution,
  selectIncidentId,
  settleTimedState,
  utcDateKey,
} from './progression'
import { freshSnapshot } from './save'
import { isStoryUnlocked, STORY_EVENTS } from './stories'
import {
  clampNeed,
  type CareAction,
  type GameMode,
  type GameSnapshot,
  type KeepsakeId,
  type MiniGameId,
  type PacingPreset,
  type PetNeeds,
  type ThemeId,
  type TimeScale,
} from './types'

export { getStoryBondRequirement, isStoryUnlocked, STORY_COUNT, STORY_EVENTS } from './stories'

export interface SaveExport {
  contents: string
  fileName: string
}

export type SaveImportResult = { ok: true } | { ok: false; error: string }

const normalizeActivityScore = (gameId: MiniGameId, score: number) => {
  if (!Number.isFinite(score)) return 0
  return Math.max(0, Math.min(ACTIVITY_SCORE_LIMIT[gameId], Math.floor(score)))
}

const applyCareEffects = (current: PetNeeds, action: CareAction) => {
  const needs = { ...current }
  const effects = CARE_ACTION_CONFIG[action].effects
  for (const key of Object.keys(effects) as (keyof PetNeeds)[]) {
    needs[key] = clampNeed(needs[key] + (effects[key] ?? 0))
  }
  return needs
}

const pickSnapshot = (state: GameState): GameSnapshot => ({
  speciesId: state.speciesId,
  hatched: state.hatched,
  petName: state.petName,
  needs: state.needs,
  bond: state.bond,
  ageMinutes: state.ageMinutes,
  mode: state.mode,
  pacing: state.pacing,
  isSleeping: state.isSleeping,
  isSick: state.isSick,
  isDead: state.isDead,
  poopCount: state.poopCount,
  poopProgressMinutes: state.poopProgressMinutes,
  themeId: state.themeId,
  lastUpdated: state.lastUpdated,
  lastAction: state.lastAction,
  actionNonce: state.actionNonce,
  storyIndex: state.storyIndex,
  storyOpen: state.storyOpen,
  lastReply: state.lastReply,
  sparks: state.sparks,
  playStreak: state.playStreak,
  lastActivityDate: state.lastActivityDate,
  activityBest: state.activityBest,
  personalityScores: state.personalityScores,
  personalityFocus: state.personalityFocus,
  growthPoints: state.growthPoints,
  growthCooldownUntil: state.growthCooldownUntil,
  lastGrowthActivityDate: state.lastGrowthActivityDate,
  activeIncident: state.activeIncident,
  nextIncidentAt: state.nextIncidentAt,
  ownedItemIds: state.ownedItemIds,
  equippedWearable: state.equippedWearable,
  equippedRoomItem: state.equippedRoomItem,
})

const cleanName = (raw: string, fallback = 'Mori') => {
  const trimmed = raw.trim().slice(0, 30)
  return trimmed || fallback
}

interface GameState extends GameSnapshot {
  /** Non-persisted simulation multiplier for playtesting (0 = paused, 1/10/100x). */
  timeScale: TimeScale
  tick: (realDeltaMs?: number) => void
  flushSave: () => void
  hatchEgg: (name: string) => void
  renamePet: (name: string) => void
  care: (action: CareAction) => void
  toggleSleep: () => void
  completeActivity: (gameId: MiniGameId, score: number) => void
  chooseStory: (choiceIndex: number) => void
  purchaseKeepsake: (itemId: KeepsakeId) => void
  toggleKeepsake: (itemId: KeepsakeId) => void
  openStory: () => void
  closeStory: () => void
  setTheme: (themeId: ThemeId) => void
  setMode: (mode: GameMode) => void
  setPacing: (pacing: PacingPreset) => void
  setTimeScale: (scale: TimeScale) => void
  fastForward: (minutes: number) => void
  debugTriggerHungerDrop: () => void
  debugSpawnPoop: () => void
  debugTriggerSickness: () => void
  debugForceNextStage: () => void
  debugTriggerIncident: () => void
  exportSave: () => SaveExport
  importSave: (contents: string) => SaveImportResult
  reset: () => void
}

const initialSnapshot = (): GameSnapshot => {
  const loaded = saveRepository.load(Date.now())
  return loaded ?? freshSnapshot(Date.now())
}

export const useGameStore = create<GameState>()((set, get) => ({
  ...initialSnapshot(),
  timeScale: 1,

  tick: (realDeltaMs) => set((state) => {
    const now = Date.now()
    if (state.timeScale === 0) {
      return { lastUpdated: now }
    }
    if (state.timeScale > 1) {
      const elapsedMs = realDeltaMs ?? Math.max(0, Math.min(10_000, now - state.lastUpdated))
      const simulatedMinutes = (elapsedMs * state.timeScale) / MINUTE_MS
      return advanceSimulatedTime(state, simulatedMinutes, now)
    }
    return settleTimedState(state, now)
  }),

  flushSave: () => {
    const state = get()
    saveRepository.save(pickSnapshot(state), Date.now())
  },

  hatchEgg: (name) => set((state) => {
    if (state.hatched) return state
    const now = Date.now()
    const petName = cleanName(name, state.petName)
    return {
      ...freshSnapshot(now),
      speciesId: state.speciesId,
      themeId: state.themeId,
      mode: state.mode,
      pacing: state.pacing,
      hatched: true,
      petName,
      lastUpdated: now,
      lastAction: 'hatch',
      actionNonce: state.actionNonce + 1,
      storyOpen: false,
      lastReply: `${petName} hatched! Say hello.`,
    }
  }),

  renamePet: (name) => set((state) => {
    const petName = cleanName(name, state.petName)
    return {
      petName,
      lastReply: `Name updated to ${petName}.`,
    }
  }),

  toggleSleep: () => set((state) => {
    if (!state.hatched || state.isDead) return state
    const settled = settleTimedState(state, Date.now())
    const nextSleeping = !settled.isSleeping
    return {
      ...settled,
      isSleeping: nextSleeping,
      lastAction: 'rest',
      actionNonce: state.actionNonce + 1,
      lastReply: nextSleeping
        ? `${state.petName} curled up for a nap. Lights off.`
        : `${state.petName} woke up and stretched!`,
    }
  }),

  care: (action) => set((state) => {
    if (!state.hatched || state.isDead) return state
    const sampledNow = Date.now()
    const settled = settleTimedState(state, sampledNow)
    if (settled.isDead) return settled

    const now = settled.lastUpdated

    // Clicking Sleep/Rest toggles lights on/off.
    if (action === 'rest') {
      const nextSleeping = !settled.isSleeping
      const needs = nextSleeping ? applyCareEffects(settled.needs, 'rest') : settled.needs
      return {
        ...settled,
        needs,
        isSleeping: nextSleeping,
        lastAction: 'rest',
        actionNonce: state.actionNonce + 1,
        lastReply: nextSleeping
          ? `Lights off. ${state.petName} is resting.`
          : `Lights on! ${state.petName} is awake.`,
      }
    }

    const growthReady = now >= state.growthCooldownUntil
    const trait = CARE_TRAIT[action]
    let growthPoints = state.growthPoints + (growthReady ? CARE_GROWTH_POINTS : 0)
    const personalityScores = growthReady
      ? applyTraitAward(state.personalityScores, trait, 3)
      : state.personalityScores
    const personalityFocus = growthReady ? trait : state.personalityFocus
    let sparks = state.sparks
    let activeIncident = settled.activeIncident
    let nextIncidentAt = settled.nextIncidentAt
    let isSick = settled.isSick
    let poopCount = settled.poopCount
    let poopProgressMinutes = settled.poopProgressMinutes
    let isSleeping = settled.isSleeping
    let lastReply = growthReady
      ? `${trait[0].toUpperCase()}${trait.slice(1)} imprint · +${CARE_GROWTH_POINTS} growth.`
      : null

    if (action === 'wash' && poopCount > 0) {
      poopCount = 0
      poopProgressMinutes = 0
      lastReply = `${state.petName}'s room is spotless again!`
    }

    if (action === 'medicine') {
      if (isSick) {
        isSick = false
        lastReply = `${state.petName} took medicine and feels much better!`
      } else {
        lastReply = `${state.petName} feels fine, just a tiny vitamin boost.`
      }
    }

    if (action === 'play' || action === 'explore' || action === 'feed') {
      isSleeping = false
    }

    if (activeIncident && INCIDENT_BY_ID[activeIncident.id].action === action) {
      const resolvedId = activeIncident.id
      sparks += INCIDENT_REWARD_SPARKS
      growthPoints += INCIDENT_REWARD_GROWTH
      activeIncident = null
      nextIncidentAt = scheduleIncidentAfterResolution(
        now,
        state.actionNonce,
        state.storyIndex,
        resolvedId,
        state.ownedItemIds.length,
        state.pacing,
      )
      lastReply = `${INCIDENT_BY_ID[resolvedId].title} cleared with ${CARE_ACTION_CONFIG[action].label.toLowerCase()}. +${INCIDENT_REWARD_SPARKS} Sparks · +${INCIDENT_REWARD_GROWTH} growth.`
    }

    const nextBond = clampNeed(state.bond + CARE_ACTION_CONFIG[action].bondGain)
    const storyReady = isStoryUnlocked(state.storyIndex, nextBond)

    return {
      ...settled,
      needs: applyCareEffects(settled.needs, action),
      bond: nextBond,
      sparks,
      isSleeping,
      isSick,
      poopCount,
      poopProgressMinutes,
      growthPoints,
      growthCooldownUntil: growthReady ? now + CARE_GROWTH_COOLDOWN_MS : state.growthCooldownUntil,
      personalityScores,
      personalityFocus,
      activeIncident,
      nextIncidentAt,
      lastAction: action,
      actionNonce: state.actionNonce + 1,
      storyOpen: state.storyOpen || storyReady,
      lastReply,
    }
  }),

  completeActivity: (gameId, score) => set((state) => {
    if (!state.hatched || state.isDead) return state
    const settled = settleTimedState(state, Date.now())
    if (settled.isDead) return settled
    const safeScore = normalizeActivityScore(gameId, score)
    const today = utcDateKey(settled.lastUpdated)
    const previousActivity = state.lastActivityDate
      ? Date.parse(`${state.lastActivityDate}T00:00:00Z`)
      : null
    const daysSinceLastActivity = previousActivity === null
      ? null
      : Math.round((Date.parse(`${today}T00:00:00Z`) - previousActivity) / 86_400_000)

    let playStreak = 1
    if (daysSinceLastActivity === 0) playStreak = state.playStreak
    if (daysSinceLastActivity === 1) playStreak = state.playStreak + 1

    const reward = Math.max(3, Math.floor(safeScore / 2))
    const canEarnDailyGrowth = state.lastGrowthActivityDate !== today
    const growthAward = canEarnDailyGrowth ? 6 : 0
    const trait = gameId === 'star-catch' ? 'playful' : 'curious'
    const personalityScores = canEarnDailyGrowth
      ? applyTraitAward(state.personalityScores, trait, 3)
      : state.personalityScores
    const personalityFocus = canEarnDailyGrowth ? trait : state.personalityFocus
    const lastGrowthActivityDate = canEarnDailyGrowth ? today : state.lastGrowthActivityDate
    const growthMessage = canEarnDailyGrowth ? ' and a +6 growth echo' : ''

    return {
      ...settled,
      isSleeping: false,
      sparks: state.sparks + reward,
      playStreak,
      lastActivityDate: today,
      lastGrowthActivityDate,
      growthPoints: state.growthPoints + growthAward,
      personalityScores,
      personalityFocus,
      activityBest: { ...state.activityBest, [gameId]: Math.max(state.activityBest[gameId], safeScore) },
      needs: {
        ...settled.needs,
        joy: clampNeed(settled.needs.joy + Math.min(28, 8 + safeScore)),
        energy: clampNeed(settled.needs.energy - 6),
        hunger: clampNeed(settled.needs.hunger - 2),
      },
      bond: clampNeed(state.bond + 2 + safeScore / 10),
      lastAction: 'activity' as const,
      actionNonce: state.actionNonce + 1,
      lastReply: `${state.petName} found ${reward} Sparks${growthMessage} in the Arcade!`,
    }
  }),

  chooseStory: (choiceIndex) => set((state) => {
    const event = STORY_EVENTS[state.storyIndex]
    const choice = event?.choices[choiceIndex]
    if (!choice || !state.hatched || state.isDead) return state
    const settled = settleTimedState(state, Date.now())
    return {
      ...settled,
      bond: clampNeed(state.bond + choice.bond),
      needs: { ...settled.needs, joy: clampNeed(settled.needs.joy + choice.joy) },
      personalityScores: applyTraitAward(state.personalityScores, choice.trait, 5),
      personalityFocus: choice.trait,
      growthPoints: state.growthPoints + 12,
      storyIndex: state.storyIndex + 1,
      storyOpen: false,
      lastAction: 'story',
      actionNonce: state.actionNonce + 1,
      lastReply: `${choice.reply} · +12 growth.`,
    }
  }),

  purchaseKeepsake: (itemId) => set((state) => {
    if (!isKeepsakeId(itemId) || !canPurchaseKeepsake(state.sparks, state.ownedItemIds, itemId)) {
      return state
    }
    const item = KEEPSAKE_BY_ID[itemId]
    return {
      sparks: state.sparks - item.cost,
      ownedItemIds: [...state.ownedItemIds, itemId],
      lastAction: 'workshop',
      actionNonce: state.actionNonce + 1,
      lastReply: `${item.name} joined ${state.petName}'s keepsake collection.`,
    }
  }),

  toggleKeepsake: (itemId) => set((state) => {
    if (!isKeepsakeId(itemId)) return state
    const item = KEEPSAKE_BY_ID[itemId]
    if (!isEquippable(state.ownedItemIds, itemId, item.category)) return state
    const key = item.category === 'wearable' ? 'equippedWearable' : 'equippedRoomItem'
    const equipped = state[key] === itemId ? null : itemId
    return {
      [key]: equipped,
      lastAction: 'workshop',
      actionNonce: state.actionNonce + 1,
      lastReply: equipped
        ? `${item.name} is now part of ${state.petName}'s world.`
        : `${item.name} returned to the keepsake drawer.`,
    }
  }),

  openStory: () => set((state) => ({
    storyOpen: state.hatched && !state.isDead && isStoryUnlocked(state.storyIndex, state.bond),
  })),
  closeStory: () => set({ storyOpen: false }),
  setTheme: (themeId) => set({ themeId, lastReply: null }),
  setMode: (mode) => set((state) => {
    const settled = settleTimedState(state, Date.now())
    return {
      ...settled,
      mode,
      isDead: mode === 'cozy' ? false : settled.isDead,
      lastReply: mode === 'cozy'
        ? 'Cozy mode active: your pet can get grumpy, never dies.'
        : 'Classic mode active: neglect and illness can be fatal.',
    }
  }),
  setPacing: (pacing) => set((state) => ({
    ...settleTimedState(state, Date.now()),
    pacing,
    lastReply: pacing === 'casual'
      ? 'Casual pacing: slow decay (1–2 check-ins/day).'
      : 'Classic pacing: brisk decay for active play.',
  })),
  setTimeScale: (timeScale) => set(() => ({
    timeScale,
    lastUpdated: Date.now(),
    lastReply: timeScale === 0 ? 'Simulation paused.' : `Simulation speed set to ${timeScale}x.`,
  })),

  fastForward: (minutes) => set((state) => {
    const now = Date.now()
    const next = advanceSimulatedTime(state, minutes, now)
    const label = minutes >= 1440
      ? `+${Math.round(minutes / 1440)} day`
      : `+${Math.round(minutes / 60)} hour`
    return {
      ...next,
      lastReply: `Fast-forwarded ${label} of care time.`,
    }
  }),

  debugTriggerHungerDrop: () => set((state) => {
    if (!state.hatched) return { lastReply: 'Hatch the egg first to drop hunger.' }
    return {
      needs: { ...state.needs, hunger: 14 },
      lastReply: `[Debug] ${state.petName}'s hunger dropped to 14%.`,
    }
  }),

  debugSpawnPoop: () => set((state) => {
    if (!state.hatched) return { lastReply: 'Hatch the egg first to spawn poop.' }
    const poopCount = Math.min(4, state.poopCount + 1)
    const hygiene = clampNeed(state.needs.hygiene - 15)
    return {
      poopCount,
      needs: { ...state.needs, hygiene },
      isSick: state.isSick || poopCount >= 3,
      lastReply: `[Debug] Poop spawned (${poopCount}/4).`,
    }
  }),

  debugTriggerSickness: () => set((state) => {
    if (!state.hatched) return { lastReply: 'Hatch the egg first to trigger sickness.' }
    return {
      isSick: true,
      needs: {
        ...state.needs,
        health: Math.min(state.needs.health, SICKNESS_CONFIG.healthTriggerThreshold - 4),
      },
      lastReply: `[Debug] ${state.petName} caught a bug! Use Medicine to cure.`,
    }
  }),

  debugForceNextStage: () => set((state) => {
    const now = Date.now()
    if (!state.hatched) {
      return {
        ...freshSnapshot(now),
        speciesId: state.speciesId,
        themeId: state.themeId,
        mode: state.mode,
        pacing: state.pacing,
        hatched: true,
        petName: state.petName,
        lastUpdated: now,
        lastAction: 'hatch',
        actionNonce: state.actionNonce + 1,
        lastReply: `[Debug] Hatched ${state.petName} into Seedling stage.`,
      }
    }
    if (state.growthPoints < 120) {
      return {
        growthPoints: 120,
        lastAction: 'workshop',
        actionNonce: state.actionNonce + 1,
        lastReply: `[Debug] ${state.petName} evolved to Bloom!`,
      }
    }
    if (state.growthPoints < 320) {
      return {
        growthPoints: 320,
        lastAction: 'workshop',
        actionNonce: state.actionNonce + 1,
        lastReply: `[Debug] ${state.petName} evolved to Luminary!`,
      }
    }
    return { lastReply: `[Debug] ${state.petName} is already at the final stage (Luminary).` }
  }),

  debugTriggerIncident: () => set((state) => {
    if (!state.hatched || state.isDead) {
      return { lastReply: 'Hatch a living pet first to spawn an incident.' }
    }
    const now = Date.now()
    const incidentId = selectIncidentId(state.actionNonce + Math.floor(state.ageMinutes) + 1)
    return {
      activeIncident: { id: incidentId, startedAt: now, lastPenaltyAt: now },
      nextIncidentAt: null,
      lastReply: `[Debug] Incident spawned: ${INCIDENT_BY_ID[incidentId].title}.`,
    }
  }),

  exportSave: () => saveRepository.exportJson(pickSnapshot(get()), Date.now()),

  importSave: (contents) => {
    const parsed = saveRepository.importJson(contents, Date.now())
    if (!parsed.ok) return { ok: false, error: parsed.error }
    const nextState: GameSnapshot = {
      ...parsed.snapshot,
      storyOpen: false,
      lastAction: null,
      lastReply: `${parsed.snapshot.petName} woke up from a restored backup (v${parsed.schemaVersion}).`,
    }
    set(nextState)
    saveRepository.save(nextState, Date.now())
    return { ok: true }
  },

  reset: () => {
    saveRepository.reset()
    const fresh = freshSnapshot(Date.now())
    set((state) => ({
      ...fresh,
      themeId: state.themeId,
      mode: state.mode,
      pacing: state.pacing,
      timeScale: 1,
      lastReply: 'A fresh egg appeared. Name your new friend and hatch!',
    }))
    saveRepository.save(pickSnapshot(get()), Date.now())
  },
}))

// Automatically persist every state mutation through the abstracted SaveRepository.
let lastPersistedRef: GameSnapshot | null = null
useGameStore.subscribe((state) => {
  const next = pickSnapshot(state)
  if (
    lastPersistedRef
    && lastPersistedRef.lastUpdated === next.lastUpdated
    && lastPersistedRef.actionNonce === next.actionNonce
    && lastPersistedRef.hatched === next.hatched
    && lastPersistedRef.petName === next.petName
    && lastPersistedRef.mode === next.mode
    && lastPersistedRef.pacing === next.pacing
    && lastPersistedRef.themeId === next.themeId
    && lastPersistedRef.isSleeping === next.isSleeping
    && lastPersistedRef.isSick === next.isSick
    && lastPersistedRef.isDead === next.isDead
    && lastPersistedRef.poopCount === next.poopCount
    && lastPersistedRef.growthPoints === next.growthPoints
    && lastPersistedRef.storyOpen === next.storyOpen
    && lastPersistedRef.activeIncident?.id === next.activeIncident?.id
    && lastPersistedRef.needs.hunger === next.needs.hunger
    && lastPersistedRef.needs.health === next.needs.health
    && lastPersistedRef.needs.hygiene === next.needs.hygiene
    && lastPersistedRef.needs.energy === next.needs.energy
    && lastPersistedRef.needs.joy === next.needs.joy
  ) {
    return
  }
  lastPersistedRef = next
  saveRepository.save(next, Date.now())
})
