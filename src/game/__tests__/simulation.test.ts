import assert from 'node:assert/strict'
import test from 'node:test'
import { MINUTE_MS } from '../../config/balance.ts'
import { advanceSimulatedTime, getGrowthStage, settleTimedState } from '../progression.ts'
import { freshSnapshot, SAVE_SCHEMA_VERSION } from '../save.ts'
import { hasCozyRunawayWarning } from '../types.ts'
import { parseVersionedSave, createSaveEnvelope } from '../../persistence/LocalStorageSaveRepository.ts'

test('unhatched egg does not decay over elapsed time', () => {
  const t0 = 1_700_000_000_000
  const egg = freshSnapshot(t0)
  assert.equal(egg.hatched, false)
  assert.equal(getGrowthStage(egg.growthPoints, egg.hatched).id, 'egg')

  const settled = settleTimedState(egg, t0 + 12 * 60 * MINUTE_MS)
  assert.equal(settled.needs.hunger, egg.needs.hunger)
  assert.equal(settled.needs.health, egg.needs.health)
  assert.equal(settled.poopCount, 0)
  assert.equal(settled.isDead, false)
})

test('offline elapsed time decays faster on classic pacing than casual pacing', () => {
  const t0 = 1_700_000_000_000
  const casualPet = { ...freshSnapshot(t0), hatched: true, pacing: 'casual' as const, mode: 'cozy' as const }
  const classicPet = { ...freshSnapshot(t0), hatched: true, pacing: 'classic' as const, mode: 'cozy' as const }

  const casualAfter = settleTimedState(casualPet, t0 + 180 * MINUTE_MS)
  const classicAfter = settleTimedState(classicPet, t0 + 180 * MINUTE_MS)

  assert.ok(casualAfter.needs.hunger > classicAfter.needs.hunger)
  assert.ok(casualAfter.needs.joy > classicAfter.needs.joy)
  assert.equal(classicAfter.poopCount, 4)
  assert.equal(casualAfter.poopCount, 0)
})

test('sleeping regenerates energy and wakes pet up when energy reaches 100%', () => {
  const t0 = 1_700_000_000_000
  const sleepyPet = {
    ...freshSnapshot(t0),
    hatched: true,
    isSleeping: true,
    pacing: 'classic' as const,
    needs: { ...freshSnapshot(t0).needs, energy: 50 },
  }

  // 30 minutes at 0.9/min = +27 energy (still asleep)
  const midNap = settleTimedState(sleepyPet, t0 + 30 * MINUTE_MS)
  assert.equal(midNap.isSleeping, true)
  assert.ok(midNap.needs.energy > 75 && midNap.needs.energy < 80)

  // 120 minutes wakes the pet after reaching 100 energy and starts decaying afterward
  const afterNap = settleTimedState(sleepyPet, t0 + 120 * MINUTE_MS)
  assert.equal(afterNap.isSleeping, false)
  assert.ok(afterNap.needs.energy > 70 && afterNap.needs.energy < 100)
})

test('cozy mode floors needs and raises runaway warning without death; classic mode can die', () => {
  const t0 = 1_700_000_000_000
  const cozyPet = {
    ...freshSnapshot(t0),
    hatched: true,
    mode: 'cozy' as const,
    pacing: 'classic' as const,
  }
  const cozyLater = settleTimedState(cozyPet, t0 + 72 * 60 * MINUTE_MS)
  assert.equal(cozyLater.isDead, false)
  assert.ok(cozyLater.needs.hunger >= 18)
  assert.ok(cozyLater.needs.health >= 18)
  assert.equal(hasCozyRunawayWarning({ ...cozyPet, ...cozyLater }), true)

  const classicPet = {
    ...freshSnapshot(t0),
    hatched: true,
    mode: 'classic' as const,
    pacing: 'classic' as const,
  }
  const classicLater = settleTimedState(classicPet, t0 + 72 * 60 * MINUTE_MS)
  assert.equal(classicLater.isDead, true)
  assert.equal(classicLater.needs.health, 0)
})

test('advanceSimulatedTime never creates future lastUpdated timestamps', () => {
  const now = 1_700_000_000_000
  const pet = { ...freshSnapshot(now), hatched: true, pacing: 'classic' as const }
  const advanced = advanceSimulatedTime(pet, 60, now)
  assert.equal(advanced.lastUpdated, now)
  assert.ok(advanced.ageMinutes >= 60)
  assert.ok(advanced.needs.hunger < pet.needs.hunger)
})

test('versioned save envelope round-trips and migrates legacy v3 tamagochi saves', () => {
  const now = 1_700_000_000_000
  const pet = {
    ...freshSnapshot(now),
    hatched: true,
    petName: 'Pip',
    growthPoints: 145,
    poopCount: 2,
    isSick: true,
    mode: 'classic' as const,
    pacing: 'classic' as const,
  }

  const json = JSON.stringify(createSaveEnvelope(pet, now))
  const parsed = parseVersionedSave(json, now)
  assert.equal(parsed.ok, true)
  if (parsed.ok) {
    assert.equal(parsed.schemaVersion, SAVE_SCHEMA_VERSION)
    assert.equal(parsed.snapshot.petName, 'Pip')
    assert.equal(parsed.snapshot.hatched, true)
    assert.equal(parsed.snapshot.poopCount, 2)
    assert.equal(parsed.snapshot.isSick, true)
    assert.equal(parsed.snapshot.growthPoints, 145)
  }

  const legacyV3 = JSON.stringify({
    app: 'tamagochi',
    format: 1,
    saveVersion: 3,
    snapshot: {
      petName: 'OldMori',
      needs: { hunger: 60, joy: 70, hygiene: 80, energy: 90, health: 95 },
      bond: 22,
      ageMinutes: 90,
      mode: 'cozy',
      themeId: 'moss',
      lastUpdated: now - 5_000,
    },
  })
  const migrated = parseVersionedSave(legacyV3, now)
  assert.equal(migrated.ok, true)
  if (migrated.ok) {
    assert.equal(migrated.schemaVersion, 3)
    assert.equal(migrated.snapshot.petName, 'OldMori')
    assert.equal(migrated.snapshot.hatched, true)
    assert.equal(migrated.snapshot.themeId, 'moss')
  }
})
