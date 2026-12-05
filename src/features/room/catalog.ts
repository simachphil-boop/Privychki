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

function reward(
  id: string, slot: RewardSlot, cost: number, icon: string,
  ru: string, en: string, noteRu: string, noteEn: string,
  position?: readonly [number, number],
): RewardItem {
  return { id, slot, cost, icon, name: { ru, en }, description: { ru: noteRu, en: noteEn }, position }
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
  reward('zen', 'theme', 140, '🍵', 'Тихий рёкан', 'Quiet ryokan', 'Татами, сёдзи и уголок для чая.', 'Tatami, shoji and a tea corner.'),
  reward('library', 'theme', 170, '📚', 'Старая библиотека', 'Old library', 'Высокие стеллажи и мягкое кресло.', 'Tall bookcases and a soft armchair.'),
  reward('greenhouse', 'theme', 180, '🌿', 'Оранжерея', 'Greenhouse', 'Плетёное кресло среди зелени.', 'A wicker seat among lush greenery.'),
  reward('neon', 'theme', 200, '🕹️', 'Неоновая станция', 'Neon station', 'Футуристическая игровая комната.', 'A futuristic gaming room.'),
  reward('coast', 'theme', 145, '🐚', 'Дом у моря', 'Seaside house', 'Белые арки, плитка и морской свет.', 'White arches, tiles and coastal light.'),
  reward('cabin', 'theme', 165, '🪵', 'Горное шале', 'Mountain chalet', 'Камин и вид на заснеженные сосны.', 'A fireplace and snowy pine views.'),
  reward('deco', 'theme', 190, '🪞', 'Гостиная ар-деко', 'Art Deco lounge', 'Изумрудные ткани и золотые детали.', 'Emerald fabrics and gold accents.'),
  reward('observatory', 'theme', 220, '🔭', 'Обсерватория', 'Observatory', 'Большое окно в звёздное небо.', 'A wide window onto a starry sky.'),
  reward('memphis', 'theme', 150, '🎲', 'Мемфис', 'Memphis', 'Яркая геометрия и округлая мебель.', 'Playful geometry and rounded furniture.'),
  reward('scandi', 'theme', 150, '🪑', 'Скандинавский дом', 'Scandinavian home', 'Светлый дуб, лён и мягкие нейтральные тона.', 'Light oak, linen and soft neutrals.'),
  reward('adobe', 'theme', 150, '🏜️', 'Пустынный дом', 'Desert retreat', 'Глиняные арки и плетёные детали.', 'Earthen arches and woven details.'),
  reward('loft', 'theme', 150, '🧱', 'Кирпичный лофт', 'Brick loft', 'Кирпич, большие окна и рабочий уголок.', 'Brick walls, big windows and a work corner.'),
  reward('amber', 'palette', 35, '🍯', 'Медовый свет', 'Honey light', 'Тёплый янтарный оттенок.', 'A warm amber tint.'),
  reward('mist', 'palette', 35, '🌫️', 'Утренний туман', 'Morning mist', 'Прохладная приглушённая палитра.', 'A muted, cool palette.'),
  reward('lavender', 'palette', 45, '🪻', 'Лавандовый вечер', 'Lavender evening', 'Мягкие лиловые полутона.', 'Soft lilac tones.'),
  reward('peach', 'palette', 40, '🍑', 'Персиковое утро', 'Peach morning', 'Тёплые персиковые полутона.', 'Warm peach tones.'),
  reward('mint', 'palette', 40, '🍃', 'Мятная свежесть', 'Fresh mint', 'Лёгкие зелёные полутона.', 'Light green tones.'),
  reward('moon', 'palette', 55, '🌙', 'Лунный свет', 'Moonlight', 'Глубокие синие тени.', 'Deep blue shadows.'),
  reward('cactus', 'plant', 30, '🌵', 'Маленький кактус', 'Little cactus', 'Колючий сосед для комнаты.', 'A prickly room companion.', [73, 72]),
  reward('orchid', 'plant', 75, '🌺', 'Цветущая орхидея', 'Blooming orchid', 'Яркий акцент среди мебели.', 'A bright accent among the furniture.', [73, 72]),
  reward('penguin', 'toy', 45, '🐧', 'Плюшевый пингвин', 'Plush penguin', 'Пухлый приятель для комнаты.', 'A soft room companion.', [29, 65]),
  reward('globe', 'radio', 50, '🌍', 'Настольный глобус', 'Desktop globe', 'Маленькая карта мира.', 'A little model of the world.', [50, 45]),
  reward('lantern', 'light', 45, '🏮', 'Бумажный фонарь', 'Paper lantern', 'Мягкое свечение в углу комнаты.', 'A soft glow in the corner.', [67, 35]),
  reward('candle', 'light', 30, '🕯️', 'Восковая свеча', 'Wax candle', 'Мягкий свет для вечера.', 'Soft light for the evening.', [67, 35]),
  reward('rug-sage', 'rug', 50, '🟢', 'Шалфейный ковёр', 'Sage rug', 'Круглый ковёр из мягкой ткани.', 'A round rug in soft fabric.', [49, 77]),
  reward('rug-clay', 'rug', 60, '🟠', 'Терракотовый ковёр', 'Terracotta rug', 'Глубокий глиняный оттенок.', 'A deep earthen tone.', [49, 77]),
  reward('print', 'wallArt', 55, '🖼️', 'Пейзаж в раме', 'Framed landscape', 'Пейзаж для свободной стены.', 'A landscape for an empty wall.', [37, 34]),
  reward('stars', 'wallArt', 65, '🌠', 'Звёздный постер', 'Star poster', 'Ночное небо в небольшой раме.', 'A little framed night sky.', [37, 34]),
  reward('cat', 'avatar', 35, '🐱', 'Котёнок', 'Kitten', 'Усатый аватар для профиля.', 'A whiskered profile avatar.'),
  reward('owl', 'avatar', 95, '🦉', 'Совёнок', 'Owlet', 'Пернатый аватар для профиля.', 'A feathered profile avatar.'),
  reward('frog', 'avatar', 85, '🐸', 'Лягушонок', 'Little frog', 'Зелёный аватар для профиля.', 'A green profile avatar.'),
]

export function rewardBalance(rewards: Rewards): number {
  const earned = STARTING_POINTS
    + Object.keys(rewards.habitClaims).length * HABIT_REWARD
    + Object.values(rewards.focusClaims).reduce<number>((sum, value) => sum + (value === true ? FOCUS_REWARD : value), 0)
  const spent = REWARD_CATALOG.reduce((total, item) => rewards.owned.includes(item.id) ? total + item.cost : total, 0)
  return Math.max(0, earned - spent)
}
