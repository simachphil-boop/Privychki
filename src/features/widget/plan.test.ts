import { describe, expect, it } from 'vitest'
import type { AppData, Habit, Schedule } from '../../store/types'
import { planWidget } from './plan'

const habit = (id: string, schedule: Schedule = { kind: 'daily' }): Habit => ({
  id, schedule, name: id, description: '', icon: 'check', color: 'pine', category: 'health',
  type: 'boolean', target: 1, unit: '', checklist: [], reminderTime: null,
  startDate: '2026-11-01', goalCount: null, archivedAt: null, createdAt: '2026-11-01',
  showInWidget: true,
})

describe('home screen widget plan', () => {
  const settings = { lang: 'ru', weekStart: 1 } as AppData['settings']

  it('only shows opted-in, active habits and changes mood when completed', () => {
    const habits = [habit('Journal'), { ...habit('Rest'), showInWidget: false }, { ...habit('Old'), archivedAt: '2026-12-01' }]
    const logs = { Journal: { '2026-12-01': { value: 1 } } }
    const plan = planWidget({ habits, logs, settings }, '2026-12-01', 2)
    expect(plan.days['2026-12-01']).toEqual({ mood: 'done', title: 'Journal', habitId: 'Journal', pending: 0 })
    expect(plan.days['2026-12-02']).toEqual({ mood: 'due', title: 'Journal', habitId: 'Journal', pending: 1 })
    expect(planWidget({ habits: habits.slice(1), logs, settings }, '2026-12-01').days).toEqual({})
  })

  it('prefers unfinished habits with an earlier reminder and respects weekly quota', () => {
    const habits = [
      { ...habit('Quota', { kind: 'perWeek', count: 1 }), reminderTime: '07:00' },
      { ...habit('Early'), reminderTime: '08:00' },
      habit('Later'),
    ]
    const logs = { Quota: { '2026-11-30': { value: 1 } } }
    const plan = planWidget({ habits, logs, settings }, '2026-12-01', 1)
    expect(plan.days['2026-12-01']).toEqual({ mood: 'due', title: 'Early', habitId: 'Early', pending: 2 })
    expect(planWidget({ habits: habits.slice(0, 1), logs, settings }, '2026-12-01', 1).days['2026-12-01']).toEqual({ mood: 'calm' })
  })
})
