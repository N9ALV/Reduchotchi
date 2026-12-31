import {
  BASE_DECAY_PER_MINUTE,
  CARE_GROWTH_COOLDOWN_MS,
  CARE_TRAIT,
  INITIAL_INCIDENT_DELAY_MS,
  INCIDENT_REWARD_GROWTH,
  INCIDENT_REWARD_SPARKS,
  MINUTE_MS,
  PACING_PRESETS,
  POOP_CONFIG,
  SICKNESS_CONFIG,
  STAKES_RULES,
} from '../config/balance.ts'
import {
  GROWTH_STAGES,
  INCIDENT_BY_ID,
  INCIDENT_IDS,
  INCIDENTS,
  KEEPSAKE_BY_ID,
  KEEPSAKE_IDS,
  KEEPSAKES,
  PERSONALITY_IDS,
  PERSONALITIES,
  isIncidentId,
  isKeepsakeId,
  isPersonalityId,
  type GrowthStageDefinition,
  type IncidentDefinition,
  type KeepsakeDefinition,
  type PersonalityDefinition,
} from '../config/pets.ts'
import type {
  ActiveIncident,
  GameMode,
  GameSnapshot,
  IncidentId,
  KeepsakeCategory,
  KeepsakeId,
  PacingPreset,
  PersonalityId,
  PersonalityScores,
  PetNeeds,
} from './types.ts'

export {
  CARE_GROWTH_COOLDOWN_MS,
  CARE_TRAIT,
  GROWTH_STAGES,
  INCIDENT_BY_ID,
  INCIDENT_IDS,
  INCIDENT_REWARD_GROWTH,
  INCIDENT_REWARD_SPARKS,
  INCIDENTS,
  INITIAL_INCIDENT_DELAY_MS,
  KEEPSAKE_BY_ID,
  KEEPSAKE_IDS,
  KEEPSAKES,
  MINUTE_MS,
  PERSONALITY_IDS,
  PERSONALITIES,
  isIncidentId,
  isKeepsakeId,
  isPersonalityId,
}

export type { GrowthStageDefinition, IncidentDefinition, KeepsakeDefinition, PersonalityDefinition }

export const getDominantPersonality = (
  scores: PersonalityScores,
  focus: PersonalityId,
): PersonalityId => {
  const highest = Math.max(...PERSONALITY_IDS.map((id) => scores[id]))
  if (scores[focus] === highest) return focus
  return PERSONALITY_IDS.find((id) => scores[id] === highest) ?? 'gentle'
}

export const applyTraitAward = (
  scores: PersonalityScores,
  trait: PersonalityId,
  amount: number,
): PersonalityScores => {
  const reduction = amount / 2
  return {
    gentle: Math.max(1, scores.gentle + (trait === 'gentle' ? amount : -reduction)),
    playful: Math.max(1, scores.playful + (trait === 'playful' ? amount : -reduction)),
    curious: Math.max(1, scores.curious + (trait === 'curious' ? amount : -reduction)),
  }
}

export const getGrowthStage = (
  points: number,
  hatched = true,
): GrowthStageDefinition => {
  if (!hatched) return GROWTH_STAGES[0]
  if (points >= 320) return GROWTH_STAGES[3]
  if (points >= 120) return GROWTH_STAGES[2]
  return GROWTH_STAGES[1]
}

export const getGrowthProgress = (points: number, hatched = true) => {
  const stage = getGrowthStage(points, hatched)
  if (!hatched) {
    return { stage, percent: 0, remaining: 0 }
  }
  if (stage.nextAt === null) {
    return { stage, percent: 100, remaining: 0 }
  }
  const range = stage.nextAt - stage.minimum
  const progress = Math.max(0, points - stage.minimum)
  return {
    stage,
    percent: Math.min(100, (progress / range) * 100),
    remaining: Math.max(0, stage.nextAt - points),
  }
}

export const utcDateKey = (timestamp: number) => new Date(timestamp).toISOString().slice(0, 10)

export const getIncidentDelayMs = (seed: number, pacing: PacingPreset = 'classic') => {
  const [minDelay, maxDelay] = PACING_PRESETS[pacing].incidentDelayRangeMinutes
  const span = Math.max(1, maxDelay - minDelay + 1)
  return (minDelay + (Math.abs(Math.trunc(seed)) % span)) * MINUTE_MS
}

export const selectIncidentId = (seed: number): IncidentId => (
  INCIDENTS[Math.abs(Math.trunc(seed)) % INCIDENTS.length].id
)

export const clampPercent = (value: number) => Math.max(0, Math.min(100, value))

export interface TimedState {
  hatched: boolean
  needs: PetNeeds
  mode: GameMode
  pacing: PacingPreset
  isSleeping: boolean
  isSick: boolean
  isDead: boolean
  poopCount: number
  poopProgressMinutes: number
  lastUpdated: number
  ageMinutes: number
  activeIncident: ActiveIncident | null
  nextIncidentAt: number | null
  actionNonce: number
  storyIndex: number
  ownedItemIds: readonly KeepsakeId[]
}

export interface TimedSettlement {
  needs: PetNeeds
  isSleeping: boolean
  isSick: boolean
  isDead: boolean
  poopCount: number
  poopProgressMinutes: number
  lastUpdated: number
  ageMinutes: number
  activeIncident: ActiveIncident | null
  nextIncidentAt: number | null
}

/**
 * Pure, deterministic elapsed-time simulation step.
 * Calculates all stat decay, sleep recovery, poop spawning, sickness checks,
 * incident spawns, and Cozy vs Classic stakes strictly from elapsed UTC time.
 */
export const settleTimedState = (state: TimedState, sampledNow: number): TimedSettlement => {
  const now = Math.max(state.lastUpdated, sampledNow)

  if (!state.hatched || state.isDead) {
    return {
      needs: { ...state.needs },
      isSleeping: false,
      isSick: state.isDead ? state.isSick : false,
      isDead: state.isDead,
      poopCount: state.poopCount,
      poopProgressMinutes: state.poopProgressMinutes,
      lastUpdated: now,
      ageMinutes: state.ageMinutes,
      activeIncident: state.activeIncident,
      nextIncidentAt: state.nextIncidentAt,
    }
  }

  const rawMinutes = Math.max(0, (now - state.lastUpdated) / MINUTE_MS)
  const rules = STAKES_RULES[state.mode]
  const pacing = PACING_PRESETS[state.pacing]
  const elapsedMinutes = rules.offlineCapMinutes === null
    ? rawMinutes
    : Math.min(rawMinutes, rules.offlineCapMinutes)
  const pace = pacing.decayMultiplier
  const floor = rules.needFloor

  // Split elapsed time between sleeping and awake phases so sleep wakes up at 100% energy.
  let sleepMinutes = 0
  let awakeMinutes = elapsedMinutes
  let isSleeping = state.isSleeping
  let energy = state.needs.energy

  if (isSleeping && elapsedMinutes > 0) {
    const energyNeeded = Math.max(0, 100 - energy)
    const minutesToFull = energyNeeded / BASE_DECAY_PER_MINUTE.sleepEnergyRegen
    if (elapsedMinutes >= minutesToFull) {
      sleepMinutes = minutesToFull
      awakeMinutes = Math.max(0, elapsedMinutes - minutesToFull)
      energy = 100
      isSleeping = false
    } else {
      sleepMinutes = elapsedMinutes
      awakeMinutes = 0
      energy = clampPercent(energy + sleepMinutes * BASE_DECAY_PER_MINUTE.sleepEnergyRegen)
    }
  }

  if (awakeMinutes > 0) {
    energy = Math.max(floor, energy - awakeMinutes * BASE_DECAY_PER_MINUTE.energy * pace)
  }

  // Hunger decays slower while asleep.
  const hungerDecay = (
    sleepMinutes * BASE_DECAY_PER_MINUTE.hunger * BASE_DECAY_PER_MINUTE.sleepHungerMultiplier
    + awakeMinutes * BASE_DECAY_PER_MINUTE.hunger
  ) * pace
  const hunger = Math.max(floor, state.needs.hunger - hungerDecay)

  // Joy decays while awake.
  const joy = Math.max(floor, state.needs.joy - awakeMinutes * BASE_DECAY_PER_MINUTE.joy * pace)

  // Deterministic poop accumulation during awake time.
  let poopCount = Math.max(0, Math.min(POOP_CONFIG.maxCount, Math.floor(state.poopCount)))
  let poopProgressMinutes = Math.max(0, state.poopProgressMinutes)
  if (awakeMinutes > 0 && poopCount < POOP_CONFIG.maxCount) {
    poopProgressMinutes += awakeMinutes
    while (poopProgressMinutes >= pacing.poopIntervalMinutes && poopCount < POOP_CONFIG.maxCount) {
      poopProgressMinutes -= pacing.poopIntervalMinutes
      poopCount += 1
    }
    if (poopCount >= POOP_CONFIG.maxCount) {
      poopProgressMinutes = 0
    }
  }

  // Hygiene decays faster when poop is sitting in the room.
  const poopPenalty = poopCount * BASE_DECAY_PER_MINUTE.poopHygienePenaltyPerUnit
  const hygiene = Math.max(
    floor,
    state.needs.hygiene - elapsedMinutes * (BASE_DECAY_PER_MINUTE.hygiene + poopPenalty) * pace,
  )

  // Sickness triggers from excessive poop, poor hygiene, or severe hunger in Classic mode.
  let isSick = state.isSick
  if (
    poopCount >= POOP_CONFIG.sickThresholdCount
    || hygiene < SICKNESS_CONFIG.hygieneTriggerThreshold
    || (state.mode === 'classic' && hunger < SICKNESS_CONFIG.hungerClassicTriggerThreshold)
  ) {
    isSick = true
  }

  // Health recovery vs neglect/sickness penalty.
  const struggling = hunger < 18 || hygiene < 16
  let healthDelta: number
  if (isSick) {
    healthDelta = -elapsedMinutes * BASE_DECAY_PER_MINUTE.sickHealthPenalty * pace
  } else if (struggling) {
    healthDelta = -elapsedMinutes * BASE_DECAY_PER_MINUTE.healthStrugglePenalty * pace
  } else {
    healthDelta = elapsedMinutes * BASE_DECAY_PER_MINUTE.healthRecovery * pace
  }
  let health = Math.max(rules.healthFloor, Math.min(100, state.needs.health + healthDelta))

  let activeIncident = state.activeIncident
  let nextIncidentAt = state.nextIncidentAt

  if (activeIncident) {
    const penaltyStart = Math.max(activeIncident.lastPenaltyAt, state.lastUpdated)
    const penaltyMinutes = Math.min(60, Math.max(0, (now - penaltyStart) / MINUTE_MS))
    if (state.mode === 'classic') {
      health = Math.max(
        rules.healthFloor,
        Math.min(100, health - penaltyMinutes * BASE_DECAY_PER_MINUTE.incidentClassicHealthPenalty),
      )
    }
    activeIncident = {
      ...activeIncident,
      lastPenaltyAt: Math.max(activeIncident.lastPenaltyAt, now),
    }
    nextIncidentAt = null
  } else if (nextIncidentAt !== null && now >= nextIncidentAt) {
    const seed = state.actionNonce + state.storyIndex + Math.floor(state.ageMinutes + rawMinutes) + state.ownedItemIds.length
    activeIncident = {
      id: selectIncidentId(seed),
      startedAt: now,
      lastPenaltyAt: now,
    }
    nextIncidentAt = null
  }

  // Stakes enforcement: Classic allows death at 0 health; Cozy never dies.
  let isDead = false
  if (rules.canDie && health <= 0) {
    isDead = true
    isSleeping = false
    health = 0
  }

  return {
    needs: { hunger, joy, hygiene, energy, health },
    isSleeping,
    isSick,
    isDead,
    poopCount,
    poopProgressMinutes,
    lastUpdated: now,
    ageMinutes: state.ageMinutes + rawMinutes,
    activeIncident,
    nextIncidentAt,
  }
}

/**
 * Advances simulation time by `deltaMinutes` (used by debug fast-forward buttons
 * and >1x time multipliers) and re-anchors timestamps back to `realNow` so saved
 * JSON never contains future timestamps that fail validation.
 */
export const advanceSimulatedTime = <T extends TimedState & Pick<GameSnapshot, 'growthCooldownUntil'>>(
  state: T,
  deltaMinutes: number,
  realNow = Date.now(),
): TimedSettlement & { growthCooldownUntil: number } => {
  const safeDeltaMinutes = Math.max(0, deltaMinutes)
  const deltaMs = safeDeltaMinutes * MINUTE_MS
  const virtualNow = state.lastUpdated + deltaMs
  const settled = settleTimedState(state, virtualNow)

  const shiftPast = (timestamp: number) => Math.max(0, Math.min(realNow, timestamp - deltaMs))

  const activeIncident = settled.activeIncident
    ? {
        id: settled.activeIncident.id,
        startedAt: shiftPast(settled.activeIncident.startedAt),
        lastPenaltyAt: shiftPast(settled.activeIncident.lastPenaltyAt),
      }
    : null

  const nextIncidentAt = activeIncident
    ? null
    : settled.nextIncidentAt !== null
      ? Math.max(0, settled.nextIncidentAt - deltaMs)
      : null

  return {
    ...settled,
    lastUpdated: realNow,
    activeIncident,
    nextIncidentAt,
    growthCooldownUntil: Math.max(0, state.growthCooldownUntil - deltaMs),
  }
}

export const scheduleIncidentAfterResolution = (
  now: number,
  actionNonce: number,
  storyIndex: number,
  incidentId: IncidentId,
  ownedItemCount: number,
  pacing: PacingPreset = 'classic',
) => {
  const incidentIndex = INCIDENT_IDS.indexOf(incidentId)
  const seed = actionNonce + storyIndex + Math.max(0, incidentIndex) + ownedItemCount
  return now + getIncidentDelayMs(seed, pacing)
}

export const canPurchaseKeepsake = (
  sparks: number,
  owned: readonly KeepsakeId[],
  itemId: KeepsakeId,
) => {
  const item = KEEPSAKE_BY_ID[itemId]
  return !owned.includes(itemId) && sparks >= item.cost
}

export const isEquippable = (
  owned: readonly KeepsakeId[],
  itemId: KeepsakeId,
  category: KeepsakeCategory,
) => owned.includes(itemId) && KEEPSAKE_BY_ID[itemId].category === category
