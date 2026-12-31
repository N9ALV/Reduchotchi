import type {
  GrowthStageId,
  IncidentId,
  KeepsakeCategory,
  KeepsakeId,
  PersonalityId,
  CareAction,
  ThemeDefinition,
  ThemeId,
} from '../game/types'

export type SpeciesId = 'mori'

export interface SpeciesDefinition {
  id: SpeciesId
  name: string
  defaultPetName: string
  tagline: string
  accentOverride?: string
  stages: readonly GrowthStageId[]
}

export interface PersonalityDefinition {
  id: PersonalityId
  name: string
  glyph: string
  description: string
}

export interface GrowthStageDefinition {
  id: GrowthStageId
  name: string
  minimum: number
  nextAt: number | null
}

export interface IncidentDefinition {
  id: IncidentId
  title: string
  glyph: string
  story: string
  action: CareAction
}

export interface KeepsakeDefinition {
  id: KeepsakeId
  name: string
  glyph: string
  category: KeepsakeCategory
  cost: number
  description: string
}

/**
 * Add new species here to expand the pet catalog without modifying engine code.
 */
export const SPECIES_CATALOG: readonly SpeciesDefinition[] = [
  {
    id: 'mori',
    name: 'Mori',
    defaultPetName: 'Mori',
    tagline: 'A curious pocket spirit shaped by how you care.',
    stages: ['egg', 'seedling', 'bloom', 'luminary'],
  },
]

export const SPECIES_BY_ID = Object.fromEntries(
  SPECIES_CATALOG.map((species) => [species.id, species]),
) as Record<SpeciesId, SpeciesDefinition>

export const DEFAULT_SPECIES_ID: SpeciesId = 'mori'

export const isSpeciesId = (value: unknown): value is SpeciesId => (
  typeof value === 'string' && value in SPECIES_BY_ID
)

/**
 * Four-stage lifecycle: Egg (before hatching) -> Seedling -> Bloom -> Luminary.
 */
export const GROWTH_STAGES: readonly GrowthStageDefinition[] = [
  { id: 'egg', name: 'Egg', minimum: -1, nextAt: 0 },
  { id: 'seedling', name: 'Seedling', minimum: 0, nextAt: 120 },
  { id: 'bloom', name: 'Bloom', minimum: 120, nextAt: 320 },
  { id: 'luminary', name: 'Luminary', minimum: 320, nextAt: null },
]

export const PERSONALITIES: readonly PersonalityDefinition[] = [
  { id: 'gentle', name: 'Gentle', glyph: '♥', description: 'Patient care leaves a warm, steady glow.' },
  { id: 'playful', name: 'Playful', glyph: '✦', description: 'Games and bright surprises make your pet sparkle.' },
  { id: 'curious', name: 'Curious', glyph: '◎', description: 'Discovery and thoughtful rituals open new paths.' },
]

export const INCIDENTS: readonly IncidentDefinition[] = [
  { id: 'static-cloud', title: 'A Static Cloud', glyph: '⌁', story: 'A fuzzy little storm is following your friend around the room.', action: 'cuddle' },
  { id: 'tangled-sprout', title: 'The Tangled Sprout', glyph: '≈', story: 'Silver garden threads have wrapped around their paws.', action: 'wash' },
  { id: 'wandering-signal', title: 'A Wandering Signal', glyph: '↗', story: 'A tiny signal is calling from just beyond the pocket world.', action: 'explore' },
]

export const KEEPSAKES: readonly KeepsakeDefinition[] = [
  { id: 'star-ribbon', name: 'Star Ribbon', glyph: '✦', category: 'wearable', cost: 14, description: 'A bright bow for playful days.' },
  { id: 'sprout-crown', name: 'Sprout Crown', glyph: '♧', category: 'wearable', cost: 24, description: 'Two brave leaves grown from a memory.' },
  { id: 'moon-charm', name: 'Moon Charm', glyph: '☾', category: 'wearable', cost: 36, description: 'A quiet orbit worn close to the heart.' },
  { id: 'memory-lantern', name: 'Memory Lantern', glyph: '□', category: 'room', cost: 18, description: 'Keeps one soft story glowing nearby.' },
  { id: 'tiny-garden', name: 'Tiny Garden', glyph: '❋', category: 'room', cost: 30, description: 'A pocket patch of impossible flowers.' },
  { id: 'dream-mobile', name: 'Dream Mobile', glyph: '⋆', category: 'room', cost: 48, description: 'Catches sleepy signals above the room.' },
]

export const THEMES: readonly ThemeDefinition[] = [
  {
    id: 'wild', number: '01', name: 'Wild Glade', tagline: 'Sunlit meadows & ancient mossy stones.',
    shell: '#3b7c71', shellDark: '#23524b', accent: '#ecc86c', ink: '#20272a',
    screen: '#e8efd9', sky: '#9cd2dd', ground: '#6e9c57', glow: '#fff3cc', particle: '#c6fff2',
  },
  {
    id: 'sakura', number: '02', name: 'Sakura Pocket', tagline: 'Petals remember every promise.',
    shell: '#f05f4f', shellDark: '#b7373c', accent: '#ffcf5b', ink: '#291c2b',
    screen: '#f9e7bd', sky: '#ffd6cb', ground: '#85b883', glow: '#fff0ae', particle: '#fff5e1',
  },
  {
    id: 'cyber', number: '03', name: 'Neon Byte', tagline: 'A tiny signal from tomorrow.',
    shell: '#4737d1', shellDark: '#211563', accent: '#6dffcb', ink: '#17152e',
    screen: '#161c43', sky: '#37256f', ground: '#142f43', glow: '#ff61d8', particle: '#75fff1',
  },
  {
    id: 'moss', number: '04', name: 'Moss Shell', tagline: 'Slow mornings grow wild things.',
    shell: '#6e8d5c', shellDark: '#344b36', accent: '#efc86a', ink: '#203027',
    screen: '#d9deb2', sky: '#b9d2a2', ground: '#607d4d', glow: '#e8f3a9', particle: '#fff3c4',
  },
  {
    id: 'moon', number: '05', name: 'Moon Milk', tagline: 'Dreams orbit close to home.',
    shell: '#8c78b8', shellDark: '#4b416d', accent: '#f6dc92', ink: '#25223d',
    screen: '#dce2ec', sky: '#8a91c9', ground: '#59669e', glow: '#fff4c4', particle: '#ffffff',
  },
]

export const THEME_BY_ID = Object.fromEntries(
  THEMES.map((theme) => [theme.id, theme]),
) as Record<ThemeId, ThemeDefinition>

export const PERSONALITY_IDS = PERSONALITIES.map(({ id }) => id)
export const INCIDENT_IDS = INCIDENTS.map(({ id }) => id)
export const KEEPSAKE_IDS = KEEPSAKES.map(({ id }) => id)

export const INCIDENT_BY_ID = Object.fromEntries(
  INCIDENTS.map((incident) => [incident.id, incident]),
) as Record<IncidentId, IncidentDefinition>

export const KEEPSAKE_BY_ID = Object.fromEntries(
  KEEPSAKES.map((item) => [item.id, item]),
) as Record<KeepsakeId, KeepsakeDefinition>

export const isPersonalityId = (value: unknown): value is PersonalityId => (
  typeof value === 'string' && PERSONALITY_IDS.includes(value as PersonalityId)
)
export const isIncidentId = (value: unknown): value is IncidentId => (
  typeof value === 'string' && INCIDENT_IDS.includes(value as IncidentId)
)
export const isKeepsakeId = (value: unknown): value is KeepsakeId => (
  typeof value === 'string' && KEEPSAKE_IDS.includes(value as KeepsakeId)
)
