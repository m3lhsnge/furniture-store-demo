import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

let rememberSession: boolean | null = null
const browserStorage = typeof window === 'undefined' ? undefined : {
  getItem(storageKey: string) {
    return window.sessionStorage.getItem(storageKey) ?? window.localStorage.getItem(storageKey)
  },
  setItem(storageKey: string, value: string) {
    const persistent = rememberSession ?? (window.sessionStorage.getItem(storageKey) === null && window.localStorage.getItem(storageKey) !== null)
    const target = persistent ? window.localStorage : window.sessionStorage
    const other = persistent ? window.sessionStorage : window.localStorage
    target.setItem(storageKey, value)
    other.removeItem(storageKey)
  },
  removeItem(storageKey: string) {
    window.sessionStorage.removeItem(storageKey)
    window.localStorage.removeItem(storageKey)
    rememberSession = null
  },
}

function storedAccessToken(): string | null {
  for (const store of [window.sessionStorage, window.localStorage]) {
    for (let index = 0; index < store.length; index++) {
      const storageKey = store.key(index)
      if (!storageKey || !/^sb-.+-auth-token$/.test(storageKey)) continue
      try { return JSON.parse(store.getItem(storageKey) || 'null')?.access_token ?? null } catch { return null }
    }
  }
  return null
}

// supabase-js mirrors auth events to every open tab, but sessions that are not remembered live
// in this tab's sessionStorage only. Another tab signing in or out must not replace this tab's
// session in the UI, so listeners accept only events that match what this tab has stored.
export function isLocalAuthEvent(session: { access_token: string } | null) {
  if (typeof window === 'undefined') return true
  try { return (session?.access_token ?? null) === storedAccessToken() } catch { return true }
}

export function setRememberSession(remember: boolean) {
  rememberSession = remember
}

// The client consumes and clears the URL hash during start-up, before the lazily loaded
// account page can see it, so the recovery state is captured here and kept per tab.
const recoveryKey = 'nordic-password-recovery'

function markPasswordRecovery() {
  try { window.sessionStorage.setItem(recoveryKey, '1') } catch { /* Storage unavailable. */ }
}

export function isPasswordRecoveryPending() {
  try { return typeof window !== 'undefined' && window.sessionStorage.getItem(recoveryKey) === '1' } catch { return false }
}

export function clearPasswordRecovery() {
  try { window.sessionStorage.removeItem(recoveryKey) } catch { /* Storage unavailable. */ }
}

if (typeof window !== 'undefined') {
  const params = new URLSearchParams(window.location.hash.slice(1))
  if (params.get('type') === 'recovery' && params.has('access_token')) markPasswordRecovery()
}

// No configuration means local demo mode. Never use secret/service-role keys here.
export const supabase = url && key ? createClient(url, key, { auth: { storage: browserStorage } }) : null

supabase?.auth.onAuthStateChange(event => {
  if (event === 'PASSWORD_RECOVERY') markPasswordRecovery()
  else if (event === 'SIGNED_OUT') clearPasswordRecovery()
})
