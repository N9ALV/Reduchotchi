import type {
  CareAction,
  GameMode,
  MiniGameId,
  PacingPreset,
  PersonalityId,
  PetNeeds,
  TimeScale,
} from '../game/types'

export const MINUTE_MS = 60_000
export const CARE_GROWTH_COOLDOWN_MS = MINUTE_MS
export const CARE_GROWTH_POINTS = 4
export const INCIDENT_REWARD_SPARKS = 8
export const INCIDENT_REWARD_GROWTH = 10

export const TIME_SCALE_OPTIONS: readonly TimeScale[] = [0, 1, 10, 100]

export interface PacingPresetDefinition {
  id: PacingPreset
  label: string
  description: string
  decayMultiplier: number
  poopIntervalMinutes: number
  incidentDelayRangeMinutes: readonly [number, number]
}

export const PACING_PRESETS: Record<PacingPreset, PacingPresetDefinition> = {
  casual: {
    id: 'casual',
    label: 'Casual',
    description: 'Slow decay — check in 1–2× per day.',
    decayMultiplier: 0.25,
    poopIntervalMinutes: 240,
    incidentDelayRangeMinutes: [180, 300],
  },
  classic: {
    id: 'classic',
    label: 'Classic',
    description: 'Frequent attention needed throughout the day.',
    decayMultiplier: 1.0,
    poopIntervalMinutes: 45,
    incidentDelayRangeMinutes: [12, 18],
  },
}

export interface StakesRuleDefinition {
  id: GameMode
  label: string
  description: string
  needFloor: number
  healthFloor: number
  canDie: boolean
  offlineCapMinutes: number | null
  runawayWarningThreshold: number
}

export const STAKES_RULES: Record<GameMode, StakesRuleDefinition> = {
  cozy: {
    id: 'cozy',
    label: 'Cozy',
    description: 'Gets grumpy or warns about wandering off, never dies.',
    needFloor: 18,
    healthFloor: 18,
    canDie: false,
    offlineCapMinutes: 12 * 60,
    runawayWarningThreshold: 22,
  },
  classic: {
    id: 'classic',
    label: 'Classic',
    description: 'Neglect and untreated sickness can be fatal.',
    needFloor: 0,
    healthFloor: 0,
    canDie: true,
    offlineCapMinutes: null,
    runawayWarningThreshold: 20,
  },
}

export const BASE_DECAY_PER_MINUTE = {
  hunger: 0.55,
  joy: 0.38,
  hygiene: 0.28,
  energy: 0.32,
  healthRecovery: 0.08,
  healthStrugglePenalty: 0.4,
  incidentClassicHealthPenalty: 0.12,
  sickHealthPenalty: 0.45,
  poopHygienePenaltyPerUnit: 0.12,
  sleepEnergyRegen: 0.9,
  sleepHungerMultiplier: 0.4,
} as const

export const POOP_CONFIG = {
  maxCount: 4,
  sickThresholdCount: 3,
} as const

export const SICKNESS_CONFIG = {
  hygieneTriggerThreshold: 18,
  hungerClassicTriggerThreshold: 12,
  healthTriggerThreshold: 32,
  medicineHealthBoost: 24,
} as const

export const INITIAL_NEED_LEVELS: PetNeeds = {
  hunger: 78,
  joy: 72,
  hygiene: 84,
  energy: 76,
  health: 92,
}

export interface CareActionConfig {
  id: CareAction
  icon: string
  label: string
  hint: string
  trait: PersonalityId
  bondGain: number
  effects: Partial<PetNeeds>
  feedback: { title: string; detail: string }
}

/**
 * Edit care action costs, rewards, icons, and labels here instead of engine code.
 */
export const CARE_ACTION_CONFIG: Record<CareAction, CareActionConfig> = {
  feed: {
    id: 'feed',
    icon: '●',
    label: 'Feed',
    hint: '+ hunger',
    trait: 'gentle',
    bondGain: 1.5,
    effects: { hunger: 26, health: 3, hygiene: -4 },
    feedback: { title: 'SNACK TIME!', detail: 'Munch · munch · happy crunch' },
  },
  play: {
    id: 'play',
    icon: '✦',
    label: 'Play',
    hint: '+ joy',
    trait: 'playful',
    bondGain: 3,
    effects: { joy: 28, energy: -10, hunger: -4 },
    feedback: { title: 'ZOOMIES!', detail: 'Bounce · spin · sparkle' },
  },
  wash: {
    id: 'wash',
    icon: '≈',
    label: 'Clean',
    hint: '+ hygiene · scoop',
    trait: 'curious',
    bondGain: 1.5,
    effects: { hygiene: 34, joy: 4 },
    feedback: { title: 'SQUEAKY CLEAN!', detail: 'Scoop · scrub · shine' },
  },
  rest: {
    id: 'rest',
    icon: '☾',
    label: 'Sleep',
    hint: 'lights · + energy',
    trait: 'gentle',
    bondGain: 1.5,
    effects: { energy: 14, health: 4, hunger: -2 },
    feedback: { title: 'DREAM MODE', detail: 'Lights down · cozy snooze' },
  },
  medicine: {
    id: 'medicine',
    icon: '+',
    label: 'Medicine',
    hint: 'cure sickness',
    trait: 'gentle',
    bondGain: 2,
    effects: { health: SICKNESS_CONFIG.medicineHealthBoost, joy: -2 },
    feedback: { title: 'ALL BETTER!', detail: 'Warm tonic · gentle heal' },
  },
  cuddle: {
    id: 'cuddle',
    icon: '♥',
    label: 'Cuddle',
    hint: '+ bond',
    trait: 'gentle',
    bondGain: 4,
    effects: { joy: 16, health: 3, energy: 2 },
    feedback: { title: 'BIG CUDDLE!', detail: 'Hold close · feel safe' },
  },
  explore: {
    id: 'explore',
    icon: '↗',
    label: 'Explore',
    hint: '+ discovery',
    trait: 'curious',
    bondGain: 3,
    effects: { joy: 22, energy: -13, hunger: -9, hygiene: -3 },
    feedback: { title: 'ADVENTURE!', detail: 'Step out · look around' },
  },
}

export const CARE_ACTION_ORDER: readonly CareAction[] = [
  'feed',
  'play',
  'wash',
  'rest',
  'medicine',
  'cuddle',
  'explore',
]

export const CARE_TRAIT: Readonly<Record<CareAction, PersonalityId>> = Object.fromEntries(
  CARE_ACTION_ORDER.map((id) => [id, CARE_ACTION_CONFIG[id].trait]),
) as Record<CareAction, PersonalityId>

export const ACTIVITY_SCORE_LIMIT: Record<MiniGameId, number> = {
  'star-catch': 100,
  'memory-flip': 20,
}

export const INITIAL_INCIDENT_DELAY_MS = 2 * MINUTE_MS
export const RETURN_BRIEF_MINUTES = 30
