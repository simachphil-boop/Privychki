import type { Lang, Rewards, RewardSlot } from '../../store/types'

export const STARTING_POINTS = 40
export const HABIT_REWARD = 20
export const FOCUS_REWARD = 25

export interface RewardItem {
  id: string
  slot: RewardSlot
  cost: number
  icon: string
  name: Record<Lang, string>
  description: Record<Lang, string>
  position?: readonly [number, number]
}

export const REWARD_CATALOG: readonly RewardItem[] = [
  {
    id: 'fern', slot: 'plant', cost: 40, icon: '🪴', position: [73, 72],
    name: { ru: 'Домашний папоротник', en: 'Potted fern' },
    description: { ru: 'Зелёный уголок у окна.', en: 'A little greenery by the window.' },
  },
  {
    id: 'plush', slot: 'toy', cost: 60, icon: '🧸', position: [29, 65],
    name: { ru: 'Плюшевый мишка', en: 'Teddy bear' },
    description: { ru: 'Устроится на краю кровати.', en: 'A sleepy guest for the edge of the bed.' },
  },
  {
    id: 'radio', slot: 'radio', cost: 90, icon: '📻', position: [50, 45],
    name: { ru: 'Ретро-проигрыватель', en: 'Retro radio' },
    description: { ru: 'Добавит уюта рабочему столу.', en: 'A warm accent for the desk.' },
  },
  {
    id: 'rose', slot: 'theme', cost: 100, icon: '🌸',
    name: { ru: 'Розовый рассвет', en: 'Rose dawn' },
    description: { ru: 'Розовые оттенки с мягким светом.', en: 'Soft light with a rose palette.' },
  },
  {
    id: 'night', slot: 'theme', cost: 120, icon: '🌌',
    name: { ru: 'Сумерки', en: 'Twilight' },
    description: { ru: 'Прохладное освещение вечерней комнаты.', en: 'The cool light of an evening room.' },
  },
  {
    id: 'studio', slot: 'theme', cost: 160, icon: '🎨',
    name: { ru: 'Мастерская', en: 'Studio' },
    description: { ru: 'Интерьер для новых идей.', en: 'A room for working on new ideas.' },
  },
  {
    id: 'fox', slot: 'avatar', cost: 70, icon: '🦊',
    name: { ru: 'Лисёнок', en: 'Little fox' },
    description: { ru: 'Рыжий аватар для профиля.', en: 'An orange fox for your profile.' },
  },
  {
    id: 'rabbit', slot: 'avatar', cost: 110, icon: '🐰',
    name: { ru: 'Кролик', en: 'Rabbit' },
    description: { ru: 'Аватар с длинными ушками.', en: 'A profile avatar with big ears.' },
  },
  {
    id: 'bear', slot: 'avatar', cost: 140, icon: '🐻',
    name: { ru: 'Медвежонок', en: 'Bear cub' },
    description: { ru: 'Лесной житель для профиля.', en: 'A forest friend for your profile.' },
  },
]

export function rewardBalance(rewards: Rewards): number {
  const earned = STARTING_POINTS
    + Object.keys(rewards.habitClaims).length * HABIT_REWARD
    + Object.keys(rewards.focusClaims).length * FOCUS_REWARD
  const spent = REWARD_CATALOG.reduce((total, item) => rewards.owned.includes(item.id) ? total + item.cost : total, 0)
  return Math.max(0, earned - spent)
}
