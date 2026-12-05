import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { LocalNotificationSchema } from '@capacitor/local-notifications'
import { emptyData, useStore } from '../store/store'
import { nativeTestNotification, requestNativeExactPermission, syncNativeSchedule } from './native'

const fake = vi.hoisted(() => {
  const data = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
    removeItem: (key: string) => data.delete(key),
  })
  const pending = new Map<number, LocalNotificationSchema>()
  const permission = { exact: false, display: true }
  return {
    pending, permission,
    schedule: vi.fn(async ({ notifications }: { notifications: LocalNotificationSchema[] }) => {
      for (const notification of notifications) pending.set(notification.id, notification)
    }),
    cancel: vi.fn(async ({ notifications }: { notifications: { id: number }[] }) => {
      for (const { id } of notifications) pending.delete(id)
    }),
    changeExactNotificationSetting: vi.fn(async () => { permission.exact = true }),
  }
})
vi.mock('@capacitor/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@capacitor/core')>()
  return { ...actual, Capacitor: { ...actual.Capacitor, isNativePlatform: () => true, getPlatform: () => 'android' } }
})
vi.mock('@capacitor/local-notifications', () => ({
  LocalNotifications: {
    checkPermissions: async () => ({ display: 'granted' }),
    areEnabled: async () => ({ value: fake.permission.display }),
    getPending: async () => ({ notifications: [...fake.pending.values()] }),
    checkExactNotificationSetting: async () => ({ exact_alarm: fake.permission.exact ? 'granted' : 'denied' }),
    changeExactNotificationSetting: fake.changeExactNotificationSetting,
    schedule: fake.schedule,
    cancel: fake.cancel,
  },
}))

const store = useStore.getState

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(new Date(2026, 2, 6, 9))
  fake.pending.clear()
  fake.permission.exact = false
  fake.permission.display = true
  vi.clearAllMocks()
  const data = emptyData()
  store().replaceData({
    ...data,
    settings: { ...data.settings, lang: 'en', notifications: { ...data.settings.notifications, enabled: true } },
  })
})
afterEach(() => vi.useRealTimers())

describe('Android reminder delivery', () => {
  it('schedules silently when exact access is denied and preserves a delayed alarm on resume', async () => {
    store().addReminder({ title: 'Study', date: '2026-03-06', time: '09:15', repeat: 'none', enabled: true })
    await syncNativeSchedule()
    expect(fake.schedule).toHaveBeenCalledOnce()
    expect([...fake.pending.values()][0].isExactNotification).toBe(false)
    expect(fake.changeExactNotificationSetting).not.toHaveBeenCalled()
    vi.setSystemTime(new Date(2026, 2, 6, 9, 20))
    await syncNativeSchedule()
    expect(fake.schedule).toHaveBeenCalledOnce()
    expect(fake.cancel).not.toHaveBeenCalled()
  })

  it('updates future alarms when exact permission is deliberately granted and leaves the test notification alone', async () => {
    const id = store().addReminder({ title: 'Study', date: '2026-03-06', time: '09:15', repeat: 'none', enabled: true })
    await syncNativeSchedule()
    await nativeTestNotification()
    expect(fake.pending.get(9999)?.schedule).toBeUndefined()
    await requestNativeExactPermission()
    expect(fake.changeExactNotificationSetting).toHaveBeenCalledOnce()
    const planned = [...fake.pending.values()].find(item => item.id !== 9999)
    expect(planned?.isExactNotification).toBe(true)
    store().deleteReminder(id)
    await syncNativeSchedule()
    expect([...fake.pending.keys()]).toEqual([9999])
  })

  it('cancels regular alarms when system notifications are turned off', async () => {
    store().addReminder({ title: 'Study', date: '2026-03-06', time: '09:15', repeat: 'none', enabled: true })
    await syncNativeSchedule()
    fake.permission.display = false
    await syncNativeSchedule()
    expect(fake.pending.size).toBe(0)
    await expect(nativeTestNotification()).rejects.toThrow()
  })
})
