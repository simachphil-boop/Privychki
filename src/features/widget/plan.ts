import { addDays, todayKey } from '../../lib/dates'
import { doneOn, isDueOn } from '../../lib/schedule'
import type { AppData, DateKey } from '../../store/types'

export type WidgetMood = 'calm' | 'due' | 'done'

interface WidgetDay {
  mood: WidgetMood
  title?: string
  habitId?: string
  pending?: number
}

export function planWidget(
  data: Pick<AppData, 'habits' | 'logs' | 'settings'>,
  today: DateKey = todayKey(),
  horizon = 90,
) {
  const habits = data.habits
    .filter(h => h.showInWidget && !h.archivedAt)
    .sort((a, b) => (a.reminderTime ?? '99:99').localeCompare(b.reminderTime ?? '99:99'))
  const days: Record<DateKey, WidgetDay> = {}
  if (habits.length) {
    for (let offset = 0; offset < horizon; offset++) {
      const date = addDays(today, offset)
      const scheduled = habits.filter(h => isDueOn(h, data.logs, date, data.settings.weekStart))
      const pending = scheduled.filter(h => !doneOn(h, data.logs, date))
      const lead = pending[0] ?? scheduled[0]
      days[date] = {
        mood: pending.length ? 'due' : lead ? 'done' : 'calm',
        ...(lead ? { title: lead.name, habitId: lead.id, pending: pending.length } : {}),
      }
    }
  }
  return { lang: data.settings.lang, hasHabits: habits.length > 0, days }
}
