import { App as NativeApp } from '@capacitor/app'
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core'
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem'
import { LocalNotifications } from '@capacitor/local-notifications'
import { Share } from '@capacitor/share'
import { getData, useStore } from '../store/store'
import { useUi } from '../store/ui'
import { getT } from './i18n'
import { TEST_NOTIFICATION_ID, alarmToken, nativeReminderPlan } from './reminder-plan'

/** True inside the Android/iOS app shell, false in a browser. */
export const isNative = Capacitor.isNativePlatform()

export type Permission = 'granted' | 'denied' | 'default' | 'unsupported'

export async function nativePermission(request: boolean): Promise<Permission> {
  try {
    const result = request ? await LocalNotifications.requestPermissions() : await LocalNotifications.checkPermissions()
    if (result.display === 'granted') return (await LocalNotifications.areEnabled()).value ? 'granted' : 'denied'
    return result.display === 'denied' ? 'denied' : 'default'
  } catch {
    return 'unsupported'
  }
}

export const hasAndroidExactSettings = Capacitor.getPlatform() === 'android'

export async function nativeExactPermission(): Promise<boolean | undefined> {
  if (!hasAndroidExactSettings) return undefined
  try {
    return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted'
  } catch {
    return undefined
  }
}

/** Open Android's special-access settings only from an explicit user action. */
export async function requestNativeExactPermission() {
  if (!hasAndroidExactSettings) return
  await LocalNotifications.changeExactNotificationSetting()
  await syncNativeSchedule()
}

let syncing = Promise.resolve()

async function reconcileNativeSchedule(rearm: boolean) {
  const data = getData()
  const now = new Date()
  const pending = (await LocalNotifications.getPending()).notifications.filter(item => item.id !== TEST_NOTIFICATION_ID)
  const byId = new Map(pending.map(item => [item.id, item]))
  const allowed = data.settings.notifications.enabled && await nativePermission(false) === 'granted'
  const exact = allowed && await nativeExactPermission() === true
  const keep = new Set<number>()
  const schedule = []

  if (allowed) {
    for (const { id, occurrence } of nativeReminderPlan(data, getT().notify, now)) {
      const old = byId.get(id)
      const token = alarmToken(occurrence, exact)
      if (occurrence.at <= now) {
        // Leave delayed inexact alarms alone. Do not recreate an alarm that has already fired.
        if (old?.extra?.dayflowToken === alarmToken(occurrence, false) || old?.extra?.dayflowToken === alarmToken(occurrence, true)) {
          keep.add(id)
        }
        continue
      }
      keep.add(id)
      if (!rearm && old?.extra?.dayflowToken === token && old.title === occurrence.title && old.body === occurrence.body) continue
      schedule.push({
        id, title: occurrence.title, body: occurrence.body,
        extra: { dayflowToken: token },
        isExactNotification: exact,
        schedule: { at: occurrence.at, allowWhileIdle: true },
      })
    }
  }
  if (schedule.length) await LocalNotifications.schedule({ notifications: schedule })
  const stale = pending.filter(item => !keep.has(item.id))
  if (stale.length) await LocalNotifications.cancel({ notifications: stale.map(({ id }) => ({ id })) })
}

/** Synchronise only changed alarms. An unrelated edit must not interrupt delivery. */
export function syncNativeSchedule(rearm = false): Promise<void> {
  if (!isNative) return Promise.resolve()
  syncing = syncing.then(() => reconcileNativeSchedule(rearm)).catch(() => {
    // The next launch, foreground transition, or reminder edit retries the current plan.
  })
  return syncing
}

export async function nativeTestNotification() {
  if (await nativePermission(false) !== 'granted') throw new Error('Notifications disabled')
  await LocalNotifications.schedule({
    notifications: [{ id: TEST_NOTIFICATION_ID, title: 'Dayflow', body: getT().notify.test, isExactNotification: false }],
  })
}

/** Saves a text file to the app cache and opens the system share sheet for it. */
export async function nativeShareFile(filename: string, text: string) {
  const file = await Filesystem.writeFile({ path: filename, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 })
  await Share.share({ title: filename, files: [file.uri] })
}

export function setNativeBarStyle(theme: 'light' | 'dark') {
  if (!isNative) return
  // "Dark" means a dark background, i.e. light status-bar icons.
  SystemBars.setStyle({ style: theme === 'dark' ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {})
}

/** Wires up the pieces that only exist in the app shell. Safe to call in a browser. */
export function initNative() {
  if (!isNative) return
  // A force-stop may remove Android alarms even when the plugin still has their records.
  void syncNativeSchedule(true)

  let timer: ReturnType<typeof setTimeout> | undefined
  useStore.subscribe((state, previous) => {
    if (
      state.habits === previous.habits && state.logs === previous.logs &&
      state.tasks === previous.tasks && state.reminders === previous.reminders &&
      state.settings.notifications === previous.settings.notifications &&
      state.settings.lang === previous.settings.lang &&
      state.settings.timeFormat === previous.settings.timeFormat &&
      state.settings.weekStart === previous.settings.weekStart
    ) return
    clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
      void syncNativeSchedule()
    }, 350)
  })

  // Apply edits before the app is suspended and move the planning window on resume.
  void NativeApp.addListener('appStateChange', ({ isActive }) => {
    if (!isActive && timer !== undefined) {
      clearTimeout(timer)
      timer = undefined
      void syncNativeSchedule()
    }
  })
  void NativeApp.addListener('resume', () => void syncNativeSchedule())

  void NativeApp.addListener('backButton', ({ canGoBack }) => {
    const ui = useUi.getState()
    if (ui.confirm) ui.closeConfirm()
    else if (ui.sheet) ui.closeSheet()
    else if (canGoBack) window.history.back()
    else void NativeApp.exitApp()
  })
}
