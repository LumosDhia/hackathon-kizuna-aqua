// The visitor's own Anthropic API key, kept only in this browser. It is sent to the Aqua server with each
// request (X-Anthropic-Key) so the AI features can call Claude, and the server never stores it.
// By default it lives only until the tab closes (sessionStorage); "remember" keeps it on this device (localStorage).
const KEY = 'aqua_anthropic_key'

/** The key may only travel over https, or to this computer during development. */
export function aiKeyTransportSafe(): boolean {
  if (typeof location === 'undefined') return false
  if (location.protocol === 'https:') return true
  return ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
}

export function getAiKey(): string {
  if (!aiKeyTransportSafe()) return ''
  try {
    return sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export function aiKeyRemembered(): boolean {
  try {
    return Boolean(localStorage.getItem(KEY))
  } catch {
    return false
  }
}

export function setAiKey(value: string, remember = false): void {
  try {
    sessionStorage.removeItem(KEY)
    localStorage.removeItem(KEY)
    const v = value.trim()
    if (v) (remember ? localStorage : sessionStorage).setItem(KEY, v)
  } catch {
    /* storage blocked: the key just is not kept */
  }
}

export function maskAiKey(value: string): string {
  return value.length > 8 ? `…${value.slice(-4)}` : '…'
}
