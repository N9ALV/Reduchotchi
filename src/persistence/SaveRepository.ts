import type { GameSnapshot } from '../game/types.ts'
import { SAVE_SCHEMA_VERSION } from '../game/save.ts'

export { SAVE_SCHEMA_VERSION }
export const SAVE_APP_ID = 'reduchotchi'
export const LEGACY_SAVE_APP_IDS: readonly string[] = ['tamagochi']
export const SAVE_TRANSFER_FORMAT = 1

export interface VersionedSaveEnvelope {
  app: string
  format: number
  schemaVersion: number
  exportedAt: string
  snapshot: GameSnapshot
}

export type SaveParseResult =
  | { ok: true; snapshot: GameSnapshot; schemaVersion: number }
  | { ok: false; error: string }

export interface SaveExportPayload {
  contents: string
  fileName: string
}

/**
 * Abstracted persistence boundary.
 * Swap the implementation (e.g. Supabase, Cloudflare D1, Capacitor Preferences)
 * in one file without touching simulation logic or React components.
 */
export interface SaveRepository {
  load(now?: number): GameSnapshot | null
  save(snapshot: GameSnapshot, now?: number): void
  reset(): void
  exportJson(snapshot: GameSnapshot, now?: number): SaveExportPayload
  importJson(contents: string, now?: number): SaveParseResult
}
