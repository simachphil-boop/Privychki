export const choices = {
  species: ['cat', 'fox', 'rabbit', 'bear', 'owl', 'frog'],
  style: ['storybook', 'sticker', 'pixel', 'sketch'],
  eyes: ['round', 'bright', 'sleepy', 'wink'],
  marks: ['plain', 'freckles', 'blush', 'mask'],
  outfit: ['plain', 'sweater', 'scarf', 'overalls', 'hoodie'],
  accessory: ['none', 'glasses', 'bow', 'star', 'headphones', 'flower'],
} as const

export const colors = [
  '#f1ded3', '#edb899', '#d48564', '#b25d47', '#76534a', '#513e65',
  '#d8b7df', '#8d80bd', '#89a8d1', '#397e92', '#afcda8', '#658960',
  '#dfb957', '#f4d786', '#dd8aa5', '#575767',
] as const

type Choice = keyof typeof choices
export type Character = { [K in Choice]: (typeof choices)[K][number] } & {
  fur: (typeof colors)[number]
  accent: (typeof colors)[number]
  backdrop: (typeof colors)[number]
}
export type Mood = 'calm' | 'due' | 'done'

export const defaultCharacter: Character = {
  species: 'fox', style: 'storybook', eyes: 'round', marks: 'freckles',
  outfit: 'scarf', accessory: 'none', fur: '#d48564', accent: '#397e92', backdrop: '#afcda8',
}

export function readCharacter(value: unknown): Character | undefined {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return
  const raw = value as Record<string, unknown>
  const next = { ...defaultCharacter }
  for (const key of Object.keys(choices) as Choice[]) {
    Object.assign(next, { [key]: choices[key].find(option => option === raw[key]) ?? next[key] })
  }
  for (const key of ['fur', 'accent', 'backdrop'] as const) {
    next[key] = colors.find(option => option === raw[key]) ?? next[key]
  }
  return next
}
