import type { SpeciesId } from '../config/pets'

export type ThemeId = 'wild' | 'sakura' | 'cyber' | 'moss' | 'moon'
export type GameMode = 'cozy' | 'classic'
export type PacingPreset = 'casual' | 'classic'
export type TimeScale = 0 | 1 | 10 | 100
export type NeedKey = 'hunger' | 'joy' | 'hygiene' | 'energy' | 'health'
export type PetNeeds = Record<NeedKey, number>
export type CareAction = 'feed' | 'play' | 'wash' | 'rest' | 'medicine' | 'cuddle' | 'explore'
export type MiniGameId = 'star-catch' | 'memory-flip'
export type PetMood =
  | 'egg'
  | 'sleeping'
  | 'sick'
  | 'passed'
  | 'radiant'
  | 'happy'
  | 'peckish'
  | 'sleepy'
  | 'grumpy'
  | 'unwell'
export type PersonalityId = 'gentle' | 'playful' | 'curious'
export type GrowthStageId = 'egg' | 'seedling' | 'bloom' | 'luminary'
export type IncidentId = 'static-cloud' | 'tangled-sprout' | 'wandering-signal'
export type KeepsakeId =
  | 'star-ribbon'
  | 'sprout-crown'
  | 'moon-charm'
  | 'memory-lantern'
  | 'tiny-garden'
  | 'dream-mobile'
export type KeepsakeCategory = 'wearable' | 'room'
export type ActionSignal = CareAction | 'story' | 'activity' | 'workshop' | 'hatch' | null
export type PersonalityScores = Record<PersonalityId, number>

export interface ActiveIncident {
  id: IncidentId
  startedAt: number
  lastPenaltyAt: number
}

export interface ThemeDefinition {
  id: ThemeId
  name: string
  number: string
  tagline: string
  shell: string
  shellDark: string
  accent: string
  ink: string
  screen: string
  sky: string
  ground: string
  glow: string
  particle: string
}

export interface StoryChoice {
  label: string
  reply: string
  bond: number
  joy: number
  trait: PersonalityId
}

export interface StoryEvent {
  eyebrow: string
  title: string
  body: string
  choices: readonly StoryChoice[]
}

export interface GameSnapshot {
  speciesId: SpeciesId
  hatched: boolean
  petName: string
  needs: PetNeeds
  bond: number
  ageMinutes: number
  mode: GameMode
  pacing: PacingPreset
  isSleeping: boolean
  isSick: boolean
  isDead: boolean
  poopCount: number
  poopProgressMinutes: number
  themeId: ThemeId
  lastUpdated: number
  lastAction: ActionSignal
  actionNonce: number
  storyIndex: number
  storyOpen: boolean
  lastReply: string | null
  sparks: number
  playStreak: number
  lastActivityDate: string | null
  activityBest: Record<MiniGameId, number>
  personalityScores: PersonalityScores
  personalityFocus: PersonalityId
  growthPoints: number
  growthCooldownUntil: number
  lastGrowthActivityDate: string | null
  activeIncident: ActiveIncident | null
  nextIncidentAt: number | null
  ownedItemIds: KeepsakeId[]
  equippedWearable: KeepsakeId | null
  equippedRoomItem: KeepsakeId | null
}

export interface MoodFlags {
  hatched?: boolean
  isSleeping?: boolean
  isSick?: boolean
  isDead?: boolean
}

export const clampNeed = (value: number) => Math.max(0, Math.min(100, value))

export const getMood = (needs: PetNeeds, flags?: MoodFlags): PetMood => {
  if (flags?.isDead) return 'passed'
  if (flags?.hatched === false) return 'egg'
  if (flags?.isSick) return 'sick'
  if (flags?.isSleeping) return 'sleeping'
  if (needs.health < 30) return 'unwell'
  if (needs.energy < 24) return 'sleepy'
  if (needs.hunger < 28) return 'peckish'
  if (needs.joy < 28 || needs.hygiene < 22) return 'grumpy'
  const average = Object.values(needs).reduce((sum, value) => sum + value, 0) / 5
  return average > 88 ? 'radiant' : average > 64 ? 'happy' : 'peckish'
}

export const hasCozyRunawayWarning = (
  snapshot: Pick<GameSnapshot, 'mode' | 'hatched' | 'isDead' | 'needs' | 'isSick' | 'poopCount'>,
): boolean => {
  if (snapshot.mode !== 'cozy' || !snapshot.hatched || snapshot.isDead) return false
  return (
    snapshot.needs.hunger <= 22
    || snapshot.needs.hygiene <= 22
    || snapshot.needs.health <= 22
    || snapshot.isSick
    || snapshot.poopCount >= 3
  )
}
