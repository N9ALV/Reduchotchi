/**
 * Thin platform wrappers for browser-only APIs.
 * Keeping these isolated makes it straightforward to swap in Capacitor
 * plugins (@capacitor/haptics, @capacitor/clipboard, @capacitor/filesystem,
 * @capacitor/local-notifications) when packaging an Android .apk.
 */

export function vibrate(pattern: number | number[] = 18): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern)
    }
  } catch {
    // Ignore vibration failures on unsupported devices.
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fall through to legacy copy attempt.
  }

  try {
    if (typeof document === 'undefined') return false
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    textarea.remove()
    return copied
  } catch {
    return false
  }
}

export function downloadJsonFile(fileName: string, contents: string): boolean {
  try {
    if (typeof document === 'undefined' || typeof URL === 'undefined') return false
    const blob = new Blob([contents], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = fileName
    document.body.append(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    return true
  } catch {
    return false
  }
}

export function createAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    return AudioCtx ? new AudioCtx() : null
  } catch {
    return null
  }
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  try {
    if (typeof window === 'undefined' || typeof Notification === 'undefined') {
      return 'unsupported'
    }
    if (Notification.permission === 'granted' || Notification.permission === 'denied') {
      return Notification.permission
    }
    return await Notification.requestPermission()
  } catch {
    return 'unsupported'
  }
}
