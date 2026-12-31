import {
  buildSaveFileName,
  createSaveEnvelope,
  parseVersionedSave,
  saveRepository,
} from '../persistence/LocalStorageSaveRepository.ts'
import {
  SAVE_APP_ID,
  SAVE_SCHEMA_VERSION,
  SAVE_TRANSFER_FORMAT,
  type SaveParseResult,
  type VersionedSaveEnvelope,
} from '../persistence/SaveRepository.ts'
import type { GameSnapshot } from './types.ts'

export {
  SAVE_APP_ID,
  SAVE_SCHEMA_VERSION,
  SAVE_TRANSFER_FORMAT,
}

export type SaveTransferFile = VersionedSaveEnvelope
export type { SaveParseResult }

export const createSaveTransferFile = createSaveEnvelope
export const serializeSave = (snapshot: GameSnapshot, now = Date.now()) => (
  saveRepository.exportJson(snapshot, now).contents
)
export const saveFileName = buildSaveFileName
export const parseSaveTransfer = parseVersionedSave
