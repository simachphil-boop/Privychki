import { describe, expect, it } from 'vitest'
import { en } from '../locales/en'
import { emptyData, type ReminderInput } from '../store/store'
import { TEST_NOTIFICATION_ID, alarmToken, dueReminders, nativeReminderPlan } from './reminder-plan'

function makeData(reminders: ReminderInput[]) {
  const data = emptyData()
  return {
    ...data,
    settings: { ...data.settings, notifications: { ...data.settings.notifications, enabled: true } },
    reminders: reminders.map((reminder, i) => ({ ...reminder, id: `reminder-${i}`, createdAt: '' })),
  }
}

const daily = { title: 'Journal', time: '23:54', date: '2026-03-05', repeat: 'daily', enabled: true } as const

describe('reminder plan', () => {
  it('catches up across midnight based on the supplied clock and respects the grace period', () => {
    const data = makeData([daily])
    const due = dueReminders(data, en.notify, new Date(2026, 2, 6, 0, 0))
    expect(due.map(item => item.day)).toEqual(['2026-03-05'])
    expect(dueReminders(data, en.notify, new Date(2026, 2, 6, 0, 9))).toEqual([])
  })

  it('keeps stable occurrence IDs as the schedule advances, including delayed reminders', () => {
    const data = makeData([daily])
    const match = (plan: ReturnType<typeof nativeReminderPlan>) =>
      plan.find(item => item.occurrence.day === '2026-03-06')!
    const before = match(nativeReminderPlan(data, en.notify, new Date(2026, 2, 5, 23, 50)))
    const after = match(nativeReminderPlan(data, en.notify, new Date(2026, 2, 7, 0, 10)))
    expect(after.id).toBe(before.id)
    expect(after.id).not.toBe(TEST_NOTIFICATION_ID)
    expect(alarmToken(after.occurrence, false)).toBe(alarmToken(before.occurrence, false))
    expect(alarmToken(after.occurrence, true)).not.toBe(alarmToken(after.occurrence, false))
  })

  it('does not plan any reminders when delivery is disabled', () => {
    const data = makeData([daily])
    data.settings.notifications.enabled = false
    expect(nativeReminderPlan(data, en.notify, new Date(2026, 2, 6, 0, 0))).toEqual([])
  })
})
