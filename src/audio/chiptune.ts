import { useCallback, useEffect, useState } from 'react'
import { createAudioContext } from '../platform/device'
import type { CareAction } from '../game/types'

/**
 * Sparse, airy pentatonic piano/celesta phrase inspired by sunlit meadow
 * exploration — calm breathing pauses between soft harmonic chimes.
 */
const AMBIENT_PHRASE: ReadonlyArray<{ note: number; harmony?: number; delayMs: number }> = [
  { note: 523.25, delayMs: 650 },
  { note: 659.25, harmony: 392.0, delayMs: 900 },
  { note: 783.99, delayMs: 1450 },
  { note: 0, delayMs: 1100 },
  { note: 659.25, delayMs: 750 },
  { note: 587.33, harmony: 329.63, delayMs: 1200 },
  { note: 523.25, delayMs: 1600 },
  { note: 0, delayMs: 1200 },
  { note: 440.0, harmony: 293.66, delayMs: 850 },
  { note: 587.33, delayMs: 950 },
  { note: 659.25, delayMs: 1650 },
  { note: 0, delayMs: 1800 },
]

class AmbientWildPlayer {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private timer: number | null = null
  private step = 0

  get isPlaying() {
    return this.timer !== null
  }

  private async ensureContext() {
    if (!this.context || this.context.state === 'closed') {
      const ctx = createAudioContext()
      if (!ctx) return null
      this.context = ctx
      this.master = this.context.createGain()
      this.master.gain.value = 0.65
      this.master.connect(this.context.destination)
    }
    if (this.context.state === 'suspended') await this.context.resume()
    return this.context
  }

  private chime(frequency: number, duration: number, volume: number) {
    if (!this.context || !this.master || frequency <= 0) return
    const now = this.context.currentTime

    // Warm soft fundamental (sine)
    const sine = this.context.createOscillator()
    const sineGain = this.context.createGain()
    sine.type = 'sine'
    sine.frequency.setValueAtTime(frequency, now)
    sineGain.gain.setValueAtTime(0.0001, now)
    sineGain.gain.linearRampToValueAtTime(volume, now + 0.045)
    sineGain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
    sine.connect(sineGain).connect(this.master)
    sine.start(now)
    sine.stop(now + duration + 0.05)

    // Delicate airy overtone (triangle, quiet & short)
    const over = this.context.createOscillator()
    const overGain = this.context.createGain()
    over.type = 'triangle'
    over.frequency.setValueAtTime(frequency * 2, now)
    overGain.gain.setValueAtTime(0.0001, now)
    overGain.gain.linearRampToValueAtTime(volume * 0.14, now + 0.025)
    overGain.gain.exponentialRampToValueAtTime(0.0001, now + duration * 0.45)
    over.connect(overGain).connect(this.master)
    over.start(now)
    over.stop(now + duration * 0.5)
  }

  private scheduleNext = () => {
    const entry = AMBIENT_PHRASE[this.step % AMBIENT_PHRASE.length]
    if (entry.note > 0) {
      this.chime(entry.note, 2.2, 0.06)
    }
    if (entry.harmony) {
      this.chime(entry.harmony, 2.8, 0.032)
    }
    this.step += 1
    this.timer = window.setTimeout(this.scheduleNext, entry.delayMs)
  }

  async start() {
    const ctx = await this.ensureContext()
    if (!ctx || this.timer !== null) return
    this.step = 0
    this.scheduleNext()
  }

  stop() {
    if (this.timer !== null) window.clearTimeout(this.timer)
    this.timer = null
  }

  async playSfx(action: CareAction) {
    const ctx = await this.ensureContext()
    if (!ctx) return
    // Gentle pentatonic wooden/harp intervals for each action
    const notes: Record<CareAction, readonly [number, number]> = {
      feed: [392.0, 523.25],
      play: [523.25, 659.25],
      wash: [587.33, 783.99],
      rest: [329.63, 261.63],
      medicine: [440.0, 659.25],
      cuddle: [523.25, 783.99],
      explore: [659.25, 880.0],
    }
    const [first, second] = notes[action]
    this.chime(first, 0.55, 0.065)
    window.setTimeout(() => this.chime(second, 0.72, 0.05), 95)
  }

  dispose() {
    this.stop()
    if (this.context && this.context.state !== 'closed') void this.context.close()
    this.context = null
    this.master = null
  }
}

const player = new AmbientWildPlayer()

export function useNostalgiaMusic() {
  const [isPlaying, setIsPlaying] = useState(false)

  const toggle = useCallback(async () => {
    if (player.isPlaying) {
      player.stop()
      setIsPlaying(false)
      return
    }
    await player.start()
    setIsPlaying(player.isPlaying)
  }, [])

  const playSfx = useCallback((action: CareAction) => {
    void player.playSfx(action)
  }, [])

  useEffect(() => () => player.dispose(), [])

  return { isPlaying, toggle, playSfx }
}
