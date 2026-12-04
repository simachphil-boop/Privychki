import { Capacitor, registerPlugin } from '@capacitor/core'

export interface BlockerState {
  permission: boolean
  enabled: boolean
  selected: string[]
}

export interface LaunchableApp {
  id: string
  label: string
}

export const nativeBlocker = registerPlugin<{
  getState(): Promise<BlockerState>
  listApps(): Promise<{ apps: LaunchableApp[] }>
  openSettings(): Promise<void>
  configure(options: { enabled: boolean; selected: string[] }): Promise<BlockerState>
  setDeadline(options: { deadline: number | null }): Promise<void>
}>('FocusBlocker')

export const hasNativeBlocker = (): boolean =>
  Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('FocusBlocker')

let pending = Promise.resolve()

export function withNativeBlocker<T>(action: () => Promise<T>): Promise<T> {
  const result = pending.then(action)
  pending = result.then(() => undefined, () => undefined)
  return result
}
