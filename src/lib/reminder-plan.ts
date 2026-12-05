import type { AppData, DateKey, TimeStr } from '../store/types'
import { addDays, fromKey, toKey } from './dates'
import { fmtTime } from './format'
import type { Dict } from './i18n'
import { doneOn, isDueOn } from './schedule'
import { reminderOccursOn } from './select'

export interface ReminderOccurrence {
  day: DateKey
  key: string
  title: string
  body: string
  at: Date
}

export const REMINDER_GRACE_MS = 15 * 60_000
export const TEST_NOTIFICATION_ID = 9999
const HORIZON_DAYS = 14
const MAX_SCHEDULED = 60

export function remindersForDay(data: AppData, copy: Dict['notify'], day: DateKey): ReminderOccurrence[] {
  const { notifications, timeFormat, weekStart } = data.settings
  if (!notifications.enabled) return []
  const result: ReminderOccurrence[] = []
  const add = (kind: 'h' | 't' | 'r', id: string, time: TimeStr, title: string, message: (time: string) => string) => {
    const at = fromKey(day)
    const [hours, minutes] = time.split(':').map(Number)
    at.setHours(hours, minutes, 0, 0)
    result.push({ day, key: `${kind}|${id}|${time}`, title, body: message(fmtTime(time, timeFormat)), at })
  }

  if (notifications.habits) {
    for (const habit of data.habits) {
      if (habit.reminderTime && isDueOn(habit, data.logs, day, weekStart) && !doneOn(habit, data.logs, day)) {
        add('h', habit.id, habit.reminderTime, habit.name, copy.habit)
      }
    }
  }
  if (notifications.tasks) {
    for (const task of data.tasks) {
      if (task.date === day && task.time && task.remind && !task.done && !task.archivedAt) {
        add('t', task.id, task.time, task.title, copy.task)
      }
    }
  }
  if (notifications.reminders) {
    for (const reminder of data.reminders) {
      if (reminder.enabled && reminderOccursOn(reminder, day)) {
        add('r', reminder.id, reminder.time, reminder.title, copy.reminder)
      }
    }
  }
  return result
}

export const occurrenceKey = (item: ReminderOccurrence): string => `${item.day}|${item.key}`

export function dueReminders(data: AppData, copy: Dict['notify'], now: Date): ReminderOccurrence[] {
  const day = toKey(now)
  const firstDay = toKey(new Date(now.getTime() - REMINDER_GRACE_MS))
  const items = remindersForDay(data, copy, day)
  if (firstDay !== day) items.push(...remindersForDay(data, copy, firstDay))
  return items.filter(({ at }) => at <= now && now.getTime() - at.getTime() < REMINDER_GRACE_MS)
    .sort((a, b) => a.at.getTime() - b.at.getTime())
}

interface PlannedAlarm {
  id: number
  occurrence: ReminderOccurrence
}

export function nativeReminderPlan(data: AppData, copy: Dict['notify'], now: Date): PlannedAlarm[] {
  const day = toKey(now)
  const future: ReminderOccurrence[] = []
  const recent = remindersForDay(data, copy, addDays(day, -1))
  for (let offset = 0; offset < HORIZON_DAYS; offset++) {
    for (const item of remindersForDay(data, copy, addDays(day, offset))) {
      if (item.at > now) future.push(item)
      else recent.push(item)
    }
  }
  const plan = [...recent, ...future.sort((a, b) => a.at.getTime() - b.at.getTime()).slice(0, MAX_SCHEDULED)]
  const ids = new Set<number>()
  return plan.map(occurrence => {
    const key = occurrenceKey(occurrence)
    let hash = 2166136261
    for (let i = 0; i < key.length; i++) hash = Math.imul(hash ^ key.charCodeAt(i), 16777619)
    // Keep IDs in a separate range from the test notification and pre-upgrade alarm IDs.
    let id = (hash & 0x3fffffff) + 10_000
    while (ids.has(id)) id++
    ids.add(id)
    return { id, occurrence }
  })
}

export function alarmToken(occurrence: ReminderOccurrence, exact: boolean): string {
  return JSON.stringify([occurrenceKey(occurrence), occurrence.at.getTime(), exact])
}
