import { isValidKey, todayKey } from '../../lib/dates'
import { isDone } from '../../lib/schedule'
import type { DateKey, Habit, Logs, Rewards } from '../../store/types'
import { REWARD_CATALOG } from './catalog'
import { readRoomColors } from './design'

export const emptyRewards = (): Rewards => ({
  habitClaims: {},
  focusClaims: {},
  owned: [],
  equipped: {},
  roomColors: {},
})

export const habitClaimKey = (habitId: string, date: DateKey): string => JSON.stringify([habitId, date])

function historicalClaims(habits: Habit[], logs: Logs): Rewards['habitClaims'] {
  const today = todayKey()
  const claims: Rewards['habitClaims'] = {}
  for (const habit of habits) {
    for (const [date, log] of Object.entries(logs[habit.id] ?? {})) {
      if (isValidKey(date) && date <= today && isDone(habit, log)) claims[habitClaimKey(habit.id, date)] = true
    }
  }
  return claims
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

function claims(value: unknown): Record<string, true> {
  if (!isObject(value)) return {}
  return Object.fromEntries(Object.entries(value).filter(
    (entry): entry is [string, true] => entry[1] === true,
  ))
}

/** Preserve existing rewards and grant one-time credit for old backups and installations. */
export function restoreRewards(value: unknown, habits: Habit[], logs: Logs): Rewards {
  if (!isObject(value)) return { ...emptyRewards(), habitClaims: historicalClaims(habits, logs) }
  const rawOwned = Array.isArray(value.owned) ? value.owned : []
  const rawEquipped = isObject(value.equipped) ? value.equipped : {}
  const owned = REWARD_CATALOG.filter((item) => rawOwned.includes(item.id))
  const equipped: Rewards['equipped'] = {}
  for (const item of owned) {
    if (rawEquipped[item.slot] === item.id) equipped[item.slot] = item.id
  }
  return {
    habitClaims: claims(value.habitClaims),
    focusClaims: isObject(value.focusClaims) ? Object.fromEntries(Object.entries(value.focusClaims).filter(
      (entry): entry is [string, true | number] => entry[1] === true ||
        (typeof entry[1] === 'number' && Number.isInteger(entry[1]) && entry[1] >= 1 && entry[1] <= 240),
    )) : {},
    owned: owned.map((item) => item.id),
    equipped,
    roomColors: readRoomColors(value.roomColors),
  }
}
