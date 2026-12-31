import type {
  ActionSignal,
  GrowthStageId,
  IncidentId,
  KeepsakeId,
  PersonalityId,
  PetMood,
  ThemeDefinition,
} from '../game/types'

/**
 * State-driven renderer contract.
 * Swap PetScene (3D WebGL) with FallbackPetView (2D SVG/CSS) or any future
 * canvas/sprite renderer without modifying simulation or store logic.
 */
export interface PetRendererProps {
  theme: ThemeDefinition
  mood: PetMood
  petName: string
  lastAction: ActionSignal
  actionNonce: number
  reducedMotion: boolean
  compact: boolean
  active: boolean
  personality: PersonalityId
  growthStage: GrowthStageId
  hatched: boolean
  isSleeping: boolean
  isSick: boolean
  isDead: boolean
  poopCount: number
  incidentId: IncidentId | null
  wearableId: KeepsakeId | null
  roomItemId: KeepsakeId | null
  onPlay: () => void
}
