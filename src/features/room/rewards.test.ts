import { beforeEach, describe, expect, it, vi } from 'vitest'
import { parseImport, serialize } from '../../lib/backup'
import { addDays, todayKey } from '../../lib/dates'
import { emptyData, getData, useStore } from '../../store/store'
import { FOCUS_REWARD, HABIT_REWARD, STARTING_POINTS, rewardBalance } from './catalog'
import { ROOM_PRESETS, ROOM_LAYERS, ROOM_SWATCHES } from './design'
import { habitClaimKey } from './rewards'

vi.hoisted(() => {
  const values = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
    removeItem: (key: string) => values.delete(key),
  })
})

const store = useStore.getState
const balance = () => rewardBalance(store().rewards)

function addHabit() {
  return store().addHabit({
    name: 'Walk',
    description: '',
    icon: 'check',
    color: 'pine',
    category: 'health',
    type: 'numeric',
    target: 3,
    unit: '',
    checklist: [],
    schedule: { kind: 'daily' },
    reminderTime: null,
    startDate: todayKey(),
    goalCount: null,
  })
}

beforeEach(() => store().resetAll())

describe('room rewards', () => {
  it('awards each completed habit/day once through the regular log flow', () => {
    const id = addHabit()
    const today = todayKey()
    store().setLog(id, today, { value: 2 })
    expect(balance()).toBe(STARTING_POINTS)
    store().setLog(id, today, { value: 3 })
    expect(balance()).toBe(STARTING_POINTS + HABIT_REWARD)
    store().toggleHabit(id, today)
    store().toggleHabit(id, today)
    store().toggleHabit(id, addDays(today, 1))
    expect(balance()).toBe(STARTING_POINTS + HABIT_REWARD)
  })

  it('claims focus once per ID and prevents purchases that exceed the balance', () => {
    store().claimFocusReward('session-1')
    store().claimFocusReward('session-1')
    expect(balance()).toBe(STARTING_POINTS + FOCUS_REWARD)
    expect(store().buyReward('fox')).toBe(false)
    expect(store().buyReward('fern')).toBe(true)
    expect(store().buyReward('fern')).toBe(false)
    expect(store().rewards.equipped.plant).toBe('fern')
    store().toggleReward('fern')
    expect(store().rewards.equipped.plant).toBeUndefined()
    expect(balance()).toBe(FOCUS_REWARD)
  })

  it('keeps elapsed-minute awards alongside fixed session rewards and preserves combinations on import', () => {
    store().claimFocusReward('timer')
    store().claimFocusReward('stopwatch', 185)
    store().claimFocusReward('stopwatch', 240)
    store().claimFocusReward('too-short', 0)
    store().claimFocusReward('invalid', 241)
    expect(balance()).toBe(STARTING_POINTS + FOCUS_REWARD + 185)

    expect(store().buyReward('zen')).toBe(true)
    expect(store().buyReward('amber')).toBe(true)
    expect(store().buyReward('rug-sage')).toBe(true)
    const imported = parseImport(serialize(getData()))
    expect(imported.rewards.focusClaims).toEqual({ timer: true, stopwatch: 185 })
    expect(imported.rewards.equipped).toEqual({ theme: 'zen', palette: 'amber', rug: 'rug-sage' })
    expect(rewardBalance(imported.rewards)).toBe(balance())
  })

  it('saves independent color layers and discards invalid imported values', () => {
    store().setRoomColors({ ...ROOM_PRESETS.forest, cushion: 'unsafe-css' })
    const restored = parseImport(serialize(getData()))
    expect(restored.rewards.roomColors.ambience).toBe(ROOM_PRESETS.forest.ambience)
    expect(restored.rewards.roomColors.cushion).toBeUndefined()
    expect(Object.keys(restored.rewards.roomColors)).toHaveLength(6)
    expect((new Set(ROOM_SWATCHES).size + 1) ** ROOM_LAYERS.length).toBe(6_103_515_625)
    expect(balance()).toBe(STARTING_POINTS)
  })

  it('round-trips reward data and seeds existing completed logs from old exports', () => {
    const id = addHabit()
    const today = todayKey()
    store().toggleHabit(id, today)
    store().claimFocusReward('session-1')
    store().buyReward('fern')
    expect(parseImport(serialize(getData())).rewards).toEqual(store().rewards)

    const oldData = {
      ...emptyData(),
      habits: store().habits,
      logs: { [id]: { [today]: { value: 3 }, [addDays(today, 1)]: { value: 3 } } },
      rewards: undefined,
    }
    const imported = parseImport(JSON.stringify({ app: 'dayflow', data: oldData }))
    expect(imported.rewards.habitClaims).toEqual({ [habitClaimKey(id, today)]: true })
    expect(rewardBalance(imported.rewards)).toBe(STARTING_POINTS + HABIT_REWARD)
  })
})
