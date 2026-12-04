import { hasNativeBlocker, nativeBlocker } from './appBlockerNative'

export const FOCUS_STORAGE_KEY = 'dayflow-focus-v1'
export const FOCUS_RESET_EVENT = 'dayflow:reset-focus'

export function resetFocus() {
  try {
    localStorage.removeItem(FOCUS_STORAGE_KEY)
  } catch {
    // The timer may still be active in memory when storage is disabled.
  }
  if (hasNativeBlocker()) {
    void nativeBlocker.setDeadline({ deadline: null })
      .then(() => nativeBlocker.configure({ enabled: false, selected: [] }))
      .catch(() => {})
  }
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(FOCUS_RESET_EVENT))
}
