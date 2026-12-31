import { useRef, useState, type ChangeEvent } from 'react'
import { PACING_PRESETS, STAKES_RULES } from '../config/balance'
import { SAVE_SCHEMA_VERSION } from '../game/save'
import { useGameStore } from '../game/store'
import { copyText, downloadJsonFile } from '../platform/device'

type VaultStatus = { tone: 'ok' | 'error'; message: string } | null

const MAX_FILE_BYTES = 200_000

interface PocketVaultProps {
  debugOpen: boolean
  onToggleDebug: () => void
}

export function PocketVault({ debugOpen, onToggleDebug }: PocketVaultProps) {
  const exportSave = useGameStore((state) => state.exportSave)
  const importSave = useGameStore((state) => state.importSave)
  const petName = useGameStore((state) => state.petName)
  const renamePet = useGameStore((state) => state.renamePet)
  const mode = useGameStore((state) => state.mode)
  const setMode = useGameStore((state) => state.setMode)
  const pacing = useGameStore((state) => state.pacing)
  const setPacing = useGameStore((state) => state.setPacing)
  const reset = useGameStore((state) => state.reset)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [pasted, setPasted] = useState('')
  const [nameDraft, setNameDraft] = useState(petName)
  const [status, setStatus] = useState<VaultStatus>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  const downloadBackup = () => {
    const backup = exportSave()
    const ok = downloadJsonFile(backup.fileName, backup.contents)
    if (ok) {
      setStatus({ tone: 'ok', message: `Saved ${backup.fileName} (schema v${SAVE_SCHEMA_VERSION}).` })
    } else {
      setStatus({ tone: 'error', message: 'This browser blocked the download. Try copying the JSON text instead.' })
    }
  }

  const copyBackup = async () => {
    const backup = exportSave()
    const copied = await copyText(backup.contents)
    if (copied) {
      setStatus({ tone: 'ok', message: `Backup JSON copied to clipboard (schema v${SAVE_SCHEMA_VERSION}).` })
    } else {
      setStatus({ tone: 'error', message: 'Clipboard access was refused. Use Download JSON instead.' })
    }
  }

  const restore = (contents: string) => {
    const result = importSave(contents)
    if (result.ok) {
      setPasted('')
      setNameDraft(useGameStore.getState().petName)
      setStatus({ tone: 'ok', message: 'Backup restored. Your pet state is back.' })
      return
    }
    setStatus({ tone: 'error', message: result.error })
  }

  const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    if (file.size > MAX_FILE_BYTES) {
      setStatus({ tone: 'error', message: 'That file is too large to be a Reduchotchi save.' })
      return
    }

    try {
      restore(await file.text())
    } catch {
      setStatus({ tone: 'error', message: 'That file could not be read. Try exporting a fresh backup.' })
    }
  }

  const handleRename = () => {
    const next = nameDraft.trim()
    if (!next) return
    renamePet(next)
    setStatus({ tone: 'ok', message: `Renamed pet to ${next}.` })
  }

  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true)
      return
    }
    setConfirmReset(false)
    reset()
    setNameDraft('Mori')
    setStatus({ tone: 'ok', message: 'Reset complete. A fresh egg is ready to hatch.' })
  }

  return (
    <section id="settings-section" className="vault-section" aria-labelledby="vault-title">
      <div className="vault-heading">
        <div>
          <p className="eyebrow">SETTINGS & SAVE DATA · SCHEMA v{SAVE_SCHEMA_VERSION}</p>
          <h2 id="vault-title">Settings &amp;<br /><em>Save Vault.</em></h2>
        </div>
        <p>Everything stays on this device in local storage. Export a JSON snapshot before testing resets or moving phones.</p>
      </div>

      <div className="settings-strip">
        <article className="vault-card">
          <h3>Pet &amp; Rules</h3>
          <div className="rename-row">
            <label htmlFor="pet-rename-input">Pet name</label>
            <div>
              <input
                id="pet-rename-input"
                type="text"
                maxLength={30}
                value={nameDraft}
                onChange={(event) => setNameDraft(event.target.value)}
                placeholder={petName}
              />
              <button type="button" onClick={handleRename}>RENAME</button>
            </div>
          </div>

          <div className="setting-toggle-group">
            <span>Stakes Mode</span>
            <div className="mode-switch" role="group" aria-label="Stakes mode">
              {(['cozy', 'classic'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={mode === id}
                  className={mode === id ? 'active' : ''}
                  onClick={() => setMode(id)}
                >
                  {STAKES_RULES[id].label.toUpperCase()}
                </button>
              ))}
            </div>
            <small>{STAKES_RULES[mode].description}</small>
          </div>

          <div className="setting-toggle-group">
            <span>Pacing Preset</span>
            <div className="mode-switch" role="group" aria-label="Pacing preset">
              {(['casual', 'classic'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={pacing === id}
                  className={pacing === id ? 'active' : ''}
                  onClick={() => setPacing(id)}
                >
                  {PACING_PRESETS[id].label.toUpperCase()}
                </button>
              ))}
            </div>
            <small>{PACING_PRESETS[pacing].description}</small>
          </div>

          <div className="vault-actions">
            <button type="button" onClick={onToggleDebug}>
              {debugOpen ? 'HIDE PLAYTEST DRAWER' : 'OPEN PLAYTEST DRAWER (#debug)'}
            </button>
            <button
              type="button"
              className={confirmReset ? 'vault-danger-confirm' : 'vault-danger'}
              onClick={handleReset}
            >
              {confirmReset ? 'TAP AGAIN TO RESET TO EGG' : 'RESET TO EGG'}
            </button>
          </div>
        </article>

        <article className="vault-card">
          <h3>Export Save</h3>
          <p>Download a readable JSON copy of {petName}’s stats, stage, memories, Sparks, and keepsakes (`schemaVersion: {SAVE_SCHEMA_VERSION}`).</p>
          <div className="vault-actions">
            <button type="button" className="vault-primary" onClick={downloadBackup}>DOWNLOAD .JSON</button>
            <button type="button" onClick={() => void copyBackup()}>COPY JSON</button>
          </div>
        </article>

        <article className="vault-card">
          <h3>Import Save</h3>
          <p>Upload a `.json` file or paste exported save text. Schema validation runs before restoring.</p>
          <div className="vault-actions">
            <button type="button" className="vault-primary" onClick={() => fileInputRef.current?.click()}>
              CHOOSE .JSON FILE
            </button>
            <input
              ref={fileInputRef}
              className="vault-file"
              type="file"
              accept="application/json,.json"
              onChange={(event) => void chooseFile(event)}
              aria-label="Choose a Reduchotchi backup file"
            />
          </div>
          <label className="vault-paste" htmlFor="vault-paste-field">
            <span>Or paste save JSON</span>
            <textarea
              id="vault-paste-field"
              rows={3}
              value={pasted}
              spellCheck={false}
              placeholder='{ "app": "reduchotchi", "schemaVersion": 4, … }'
              onChange={(event) => setPasted(event.target.value)}
            />
          </label>
          <button type="button" className="vault-restore" disabled={!pasted.trim()} onClick={() => restore(pasted)}>
            RESTORE FROM TEXT
          </button>
        </article>
      </div>

      <p className={`vault-status ${status?.tone === 'error' ? 'is-error' : ''}`} role="status" aria-live="polite">
        {status?.message ?? `Backups are plain JSON (schema v${SAVE_SCHEMA_VERSION}). Nothing is uploaded, and no account is required.`}
      </p>
    </section>
  )
}
