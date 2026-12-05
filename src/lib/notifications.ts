import { getData } from '../store/store'
import type { Lang } from '../store/types'
import { toast } from '../store/ui'
import { addDays, toKey } from './dates'
import { getT } from './i18n'
import { isNative, nativePermission, nativeTestNotification, type Permission } from './native'
import { dueReminders, occurrenceKey } from './reminder-plan'

const FIRED_KEY = 'dayflow:fired'

export const notificationsSupported = (): boolean => typeof window !== 'undefined' && 'Notification' in window

export const permissionState = (): Permission => (notificationsSupported() ? Notification.permission : 'unsupported')

/** Current permission; in the app shell this asks the system, in a browser the Notification API. */
export const queryPermission = (): Promise<Permission> => (isNative ? nativePermission(false) : Promise.resolve(permissionState()))

export async function requestPermission(): Promise<Permission> {
  if (isNative) return nativePermission(true)
  if (!notificationsSupported()) return 'unsupported'
  if (Notification.permission !== 'default') return Notification.permission
  try {
    return await Notification.requestPermission()
  } catch {
    return 'denied'
  }
}

async function show(title: string, body: string, tag: string): Promise<boolean> {
  if (permissionState() !== 'granted') return false
  const options: NotificationOptions = { body, tag, icon: './icon-192.png', badge: './icon-192.png' }
  try {
    // Mobile browsers need a service worker with an active registration.
    const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined
    if (registration?.active) {
      await registration.showNotification(title, options)
      return true
    }
  } catch {
    // Try the in-page API on browsers that provide it.
  }
  try {
    new Notification(title, options)
    return true
  } catch {
    return false
  }
}

/** Everything whose time has come during the grace period. */
export function collectDue(now = new Date()) {
  return dueReminders(getData(), getT().notify, now)
}

function readFired(today: string): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(FIRED_KEY) ?? '{}')
    if (!Array.isArray(raw.keys)) return new Set()
    const keys = raw.keys.filter((key: unknown): key is string => typeof key === 'string')
    const yesterday = addDays(today, -1)
    if (raw.date === today || raw.date === yesterday) {
      // Earlier builds stored today's date separately.
      return new Set(keys.map((key: string) => `${raw.date}|${key}`))
    }
    return new Set(keys.filter((key: string) => key.startsWith(`${today}|`) || key.startsWith(`${yesterday}|`)))
  } catch {
    return new Set()
  }
}

const inFlight = new Set<string>()

function tick() {
  const now = new Date()
  const day = toKey(now)
  for (const reminder of collectDue(now)) {
    const key = occurrenceKey(reminder)
    if (inFlight.has(key) || readFired(day).has(key)) continue
    const visible = document.visibilityState === 'visible'
    if (!visible && permissionState() !== 'granted') continue
    if (visible) toast(`${reminder.title} · ${reminder.body}`)

    inFlight.add(key)
    void show(reminder.title, reminder.body, key).then(delivered => {
      if (!visible && !delivered) return
      const fired = readFired(day)
      fired.add(key)
      try {
        localStorage.setItem(FIRED_KEY, JSON.stringify({ keys: [...fired] }))
      } catch {
        // With storage unavailable a reminder may repeat rather than be lost.
      }
    }).finally(() => inFlight.delete(key))
  }
}

/** Checks for due reminders while the browser is running the page. */
export function startReminderLoop(): () => void {
  if (isNative) return () => {}
  tick()
  const id = setInterval(tick, 20_000)
  const onVisible = () => document.visibilityState === 'visible' && tick()
  document.addEventListener('visibilitychange', onVisible)
  window.addEventListener('pageshow', tick)
  return () => {
    clearInterval(id)
    document.removeEventListener('visibilitychange', onVisible)
    window.removeEventListener('pageshow', tick)
  }
}

export const sendTestNotification = async (): Promise<boolean> => {
  if (!isNative) return show('Dayflow', getT().notify.test, 'test')
  try {
    await nativeTestNotification()
    return true
  } catch {
    return false
  }
}

const deliveryCopy = {
  ru: {
    allow: 'Разрешить системные уведомления',
    allowHint: 'Если разрешение уже отклонено, его можно включить в системных настройках уведомлений Dayflow.',
    exact: 'Точное время',
    exactOn: 'Android разрешил точные напоминания.',
    exactOff: 'Android может отложить уведомление. Можно разрешить точные напоминания в настройках.',
    nativeNote: 'Android доставляет запланированные напоминания в фоне. Dayflow обновляет расписание на ближайшие две недели при открытии и изменении планов.',
    browserNote: 'В браузере напоминания проверяются, пока вкладка работает. Закрытая вкладка и приостановка браузера могут остановить проверку.',
    testFailed: 'Пробное уведомление не отправилось. Проверь разрешения и настройку уведомлений Dayflow.',
    settingsFailed: 'Не удалось открыть настройки точного времени.',
  },
  en: {
    allow: 'Allow system notifications',
    allowHint: 'If permission was already denied, you can enable notifications in the system settings for Dayflow.',
    exact: 'Precise timing',
    exactOn: 'Android allows precisely timed reminders.',
    exactOff: 'Android may delay delivery. You can allow precisely timed reminders in settings.',
    nativeNote: 'Android delivers scheduled reminders in the background. Dayflow refreshes the next two weeks when opened or when plans change.',
    browserNote: 'Reminders are checked while the browser runs this tab. Closing it or suspending the browser can stop these checks.',
    testFailed: 'The test notification could not be sent. Check Dayflow’s notification permissions and settings.',
    settingsFailed: 'Precise timing settings could not be opened.',
  },
} as const

export const notificationDeliveryCopy = (lang: Lang) => deliveryCopy[lang]
