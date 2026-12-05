import { App } from '@capacitor/app'
import { Capacitor, registerPlugin } from '@capacitor/core'
import { avatarPng } from '../avatar/draw'
import { navigate } from '../../lib/router'
import { getData, useStore, useToday } from '../../store/store'
import { planWidget, type WidgetMood } from './plan'

const HabitWidget = registerPlugin<{
  sync(options: { snapshot: string }): Promise<void>
  pin(): Promise<{ requested: boolean }>
}>('HabitWidget')

export const hasNativeHabitWidget = (): boolean =>
  Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('HabitWidget')

let pending = Promise.resolve()
let previous = ''
let lastCharacter: unknown
let images: Partial<Record<WidgetMood, string>> = {}

export function syncHabitWidget(): Promise<void> {
  if (!hasNativeHabitWidget()) return Promise.resolve()
  pending = pending.then(async () => {
    const data = getData()
    const { character } = data.settings
    if (character !== lastCharacter) {
      images = {}
      if (character) {
        try {
          const [calm, due, done] = await Promise.all([
            avatarPng(character, 'calm'), avatarPng(character, 'due'), avatarPng(character, 'done'),
          ])
          images = { calm, due, done }
          lastCharacter = character
        } catch {
          // The Android receiver can draw a built-in illustration when canvas is unavailable.
        }
      } else lastCharacter = undefined
    }
    const plan = planWidget(data)
    const snapshot = JSON.stringify({ ...plan, images: plan.hasHabits ? images : {} })
    if (snapshot === previous) return
    await HabitWidget.sync({ snapshot })
    previous = snapshot
  }).catch(() => {
    // A subsequent data change or resume can retry the native update.
  })
  return pending
}

export async function pinHabitWidget(): Promise<boolean> {
  if (!hasNativeHabitWidget()) return false
  await syncHabitWidget()
  return (await HabitWidget.pin()).requested
}

function openWidgetTarget(value: string) {
  try {
    const url = new URL(value)
    if (url.protocol !== 'app.dayflow.tracker:' || url.hostname !== 'habit-widget') return
    const id = url.searchParams.get('id')
    const habit = getData().habits.find(h => h.id === id && h.showInWidget && !h.archivedAt)
    navigate(habit ? `habits/${encodeURIComponent(habit.id)}` : 'today')
  } catch {
    // Other app links are handled independently.
  }
}

export function initHabitWidget() {
  if (!hasNativeHabitWidget()) return
  const refresh = () => void syncHabitWidget()
  refresh()
  useToday.subscribe(refresh)
  useStore.subscribe((next, prev) => {
    if (next.habits !== prev.habits || next.logs !== prev.logs || next.settings !== prev.settings) refresh()
  })
  void App.addListener('resume', refresh)
  void App.addListener('appUrlOpen', event => openWidgetTarget(event.url))
  void App.getLaunchUrl().then(event => { if (event) openWidgetTarget(event.url) }).catch(() => {})
}
