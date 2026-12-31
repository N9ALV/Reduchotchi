import { migrateAndNormalizeSnapshot, SAVE_SCHEMA_VERSION } from '../game/save.ts'
import type { GameSnapshot } from '../game/types.ts'
import {
  LEGACY_SAVE_APP_IDS,
  SAVE_APP_ID,
  SAVE_TRANSFER_FORMAT,
  type SaveExportPayload,
  type SaveParseResult,
  type SaveRepository,
  type VersionedSaveEnvelope,
} from './SaveRepository.ts'

export const STORAGE_KEY = 'reduchotchi-save-v1'
export const LEGACY_STORAGE_KEY = 'pocket-worlds-save-v1'
const MAX_TRANSFER_LENGTH = 200_000

const isRecord = (value: unknown): value is Record<string, unknown> => (
  typeof value === 'object' && value !== null && !Array.isArray(value)
)

const acceptedAppId = (app: unknown): boolean => (
  app === undefined
  || app === SAVE_APP_ID
  || (typeof app === 'string' && LEGACY_SAVE_APP_IDS.includes(app))
)

const extractSchemaVersion = (parsed: Record<string, unknown>): number => {
  if (typeof parsed.schemaVersion === 'number' && Number.isFinite(parsed.schemaVersion)) {
    return Math.max(1, Math.floor(parsed.schemaVersion))
  }
  if (typeof parsed.saveVersion === 'number' && Number.isFinite(parsed.saveVersion)) {
    return Math.max(1, Math.floor(parsed.saveVersion))
  }
  if (typeof parsed.version === 'number' && Number.isFinite(parsed.version)) {
    return Math.max(1, Math.floor(parsed.version))
  }
  return 3
}

export const createSaveEnvelope = (
  snapshot: GameSnapshot,
  now = Date.now(),
): VersionedSaveEnvelope => ({
  app: SAVE_APP_ID,
  format: SAVE_TRANSFER_FORMAT,
  schemaVersion: SAVE_SCHEMA_VERSION,
  exportedAt: new Date(now).toISOString(),
  snapshot,
})

export const buildSaveFileName = (petName: string, now = Date.now()) => {
  const safeName = petName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'mori'
  return `reduchotchi-${safeName}-${new Date(now).toISOString().slice(0, 10)}.json`
}

export const parseVersionedSave = (text: string, now = Date.now()): SaveParseResult => {
  const trimmed = text.trim()
  if (!trimmed) {
    return { ok: false, error: 'Paste or choose an exported Reduchotchi save first.' }
  }
  if (trimmed.length > MAX_TRANSFER_LENGTH) {
    return { ok: false, error: 'That file is too large to be a Reduchotchi save.' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch {
    return { ok: false, error: 'That does not look like save data. Expected a JSON file.' }
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: 'That save file is not in a readable format.' }
  }

  // Supports both Reduchotchi envelopes (`{ schemaVersion, snapshot }`),
  // legacy Tamagochi envelopes (`{ saveVersion, snapshot }`), and Zustand persist (`{ version, state }`).
  const wrappedSnapshot = isRecord(parsed.snapshot)
    ? parsed.snapshot
    : isRecord(parsed.state)
      ? parsed.state
      : null

  if (wrappedSnapshot && !acceptedAppId(parsed.app)) {
    return { ok: false, error: 'That backup belongs to a different app.' }
  }

  const candidate = wrappedSnapshot ?? parsed
  const looksLikeSave = (
    'needs' in candidate
    || 'petName' in candidate
    || 'growthPoints' in candidate
    || 'hatched' in candidate
  )
  if (!looksLikeSave) {
    return { ok: false, error: 'No Reduchotchi save data was found in that file.' }
  }

  const schemaVersion = extractSchemaVersion(parsed)
  return {
    ok: true,
    schemaVersion,
    snapshot: migrateAndNormalizeSnapshot(candidate, schemaVersion, now),
  }
}

export class LocalStorageSaveRepository implements SaveRepository {
  load(now = Date.now()): GameSnapshot | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null
      const currentRaw = window.localStorage.getItem(STORAGE_KEY)
      if (currentRaw) {
        const parsed = parseVersionedSave(currentRaw, now)
        if (parsed.ok) return parsed.snapshot
      }

      const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY)
      if (legacyRaw) {
        const parsed = parseVersionedSave(legacyRaw, now)
        if (parsed.ok) {
          this.save(parsed.snapshot, now)
          return parsed.snapshot
        }
      }
    } catch {
      // Ignore storage access errors (private browsing, restricted WebView).
    }
    return null
  }

  save(snapshot: GameSnapshot, now = Date.now()): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return
      const envelope = createSaveEnvelope(snapshot, now)
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope))
    } catch {
      // Storage quota or restricted mode; app keeps running in memory.
    }
  }

  reset(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore removal errors.
    }
  }

  exportJson(snapshot: GameSnapshot, now = Date.now()): SaveExportPayload {
    const normalized = migrateAndNormalizeSnapshot(snapshot, SAVE_SCHEMA_VERSION, now)
    return {
      contents: JSON.stringify(createSaveEnvelope(normalized, now), null, 2),
      fileName: buildSaveFileName(normalized.petName, now),
    }
  }

  importJson(contents: string, now = Date.now()): SaveParseResult {
    return parseVersionedSave(contents, now)
  }
}

export const saveRepository: SaveRepository = new LocalStorageSaveRepository()
