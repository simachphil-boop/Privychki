import { ChevronDown, Pencil, Shuffle } from 'lucide-react'
import { useState } from 'react'
import { useLang } from '../../lib/i18n'
import { useStore } from '../../store/store'
import { CharacterArt } from './CharacterArt'
import { choices, colors, defaultCharacter, type Character, type Mood } from './design'
import './character.css'

const dictionaries = {
  ru: {
    title: 'Мультяшный аватар', hint: 'Этот персонаж появится в профиле и на виджете привычки.',
    name: ['Персонаж', 'Стиль', 'Глаза', 'Отметины', 'Одежда', 'Аксессуар'],
    options: [
      ['Кот', 'Лиса', 'Кролик', 'Медведь', 'Сова', 'Лягушка'],
      ['Иллюстрация', 'Стикер', 'Пиксель', 'Рисунок'],
      ['Круглые', 'С бликом', 'Сонные', 'Подмигивание'],
      ['Без отметин', 'Веснушки', 'Румянец', 'Маска'],
      ['Без одежды', 'Свитер', 'Шарф', 'Комбинезон', 'Худи'],
      ['Без аксессуара', 'Очки', 'Бант', 'Звёздочка', 'Наушники', 'Цветок'],
    ],
    color: ['Цвет персонажа', 'Цвет одежды', 'Фон'],
    shades: ['Молочный', 'Персиковый', 'Карамельный', 'Терракотовый', 'Каштановый', 'Сливовый', 'Сиреневый', 'Лавандовый', 'Небесный', 'Бирюзовый', 'Мятный', 'Шалфейный', 'Горчичный', 'Лимонный', 'Розовый', 'Графитовый'],
    moods: ['Обычный', 'Напоминает', 'Выполнено'],
    save: 'Сохранить аватар', remove: 'Убрать аватар', random: 'Случайный', saved: 'Аватар сохранён', removed: 'Аватар убран',
  },
  en: {
    title: 'Cartoon avatar', hint: 'Your character appears on your profile and habit widget.',
    name: ['Character', 'Style', 'Eyes', 'Markings', 'Clothing', 'Accessory'],
    options: [
      ['Cat', 'Fox', 'Rabbit', 'Bear', 'Owl', 'Frog'],
      ['Storybook', 'Sticker', 'Pixel', 'Sketch'],
      ['Round', 'Bright', 'Sleepy', 'Wink'],
      ['None', 'Freckles', 'Blush', 'Mask'],
      ['None', 'Sweater', 'Scarf', 'Overalls', 'Hoodie'],
      ['None', 'Glasses', 'Bow', 'Star', 'Headphones', 'Flower'],
    ],
    color: ['Character color', 'Outfit color', 'Background'],
    shades: ['Ivory', 'Peach', 'Caramel', 'Terracotta', 'Chestnut', 'Plum', 'Lilac', 'Lavender', 'Sky', 'Teal', 'Mint', 'Sage', 'Mustard', 'Lemon', 'Rose', 'Graphite'],
    moods: ['Default', 'Reminder', 'Completed'],
    save: 'Save avatar', remove: 'Remove avatar', random: 'Randomize', saved: 'Avatar saved', removed: 'Avatar removed',
  },
}
const moodChoices: Mood[] = ['calm', 'due', 'done']
const colorFields = ['fur', 'accent', 'backdrop'] as const
const optionFields = Object.keys(choices) as (keyof typeof choices)[]
const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)]

export function CharacterEditor() {
  const t = dictionaries[useLang()]
  const character = useStore(s => s.settings.character)
  const updateSettings = useStore(s => s.updateSettings)
  const [draft, setDraft] = useState(character ?? defaultCharacter)
  const [mood, setMood] = useState<Mood>('calm')
  const [feedback, setFeedback] = useState('')
  const change = (patch: Partial<Character>) => {
    setFeedback('')
    setDraft(current => ({ ...current, ...patch }))
  }

  return (
    <details className="character-editor" onToggle={event => {
      if (event.currentTarget.open) {
        setDraft(character ?? defaultCharacter)
        setMood('calm')
        setFeedback('')
      }
    }}>
      <summary><Pencil size={17} aria-hidden />{t.title}<ChevronDown size={16} aria-hidden /></summary>
      <div className="character-editor__body">
        <div className="character-editor__preview">
          <CharacterArt character={draft} mood={mood} size={146} />
          <div className="character-editor__moods" role="group" aria-label={t.title}>
            {moodChoices.map((id, index) => <button key={id} type="button" aria-pressed={id === mood} onClick={() => setMood(id)}>{t.moods[index]}</button>)}
          </div>
          <p>{t.hint}</p>
          <button className="character-editor__random" type="button" onClick={() => change({
            species: pick(choices.species), style: pick(choices.style), eyes: pick(choices.eyes),
            marks: pick(choices.marks), outfit: pick(choices.outfit), accessory: pick(choices.accessory),
            fur: pick(colors), accent: pick(colors), backdrop: pick(colors),
          })}><Shuffle size={14} aria-hidden />{t.random}</button>
        </div>
        <div className="character-editor__fields">
          <div className="character-editor__selects">
            {optionFields.map((field, index) => (
              <label key={field}>{t.name[index]}
                <select aria-label={t.name[index]} value={draft[field]} onChange={event => {
                  const value = choices[field].find(option => option === event.target.value)
                  if (value) change({ [field]: value })
                }}>
                  {choices[field].map((id, option) => <option key={id} value={id}>{t.options[index][option]}</option>)}
                </select>
              </label>
            ))}
          </div>
          {colorFields.map((field, index) => (
            <div className="character-editor__palette" key={field} role="group" aria-label={t.color[index]}>
              <span>{t.color[index]}</span>
              <div>{colors.map((color, shade) => (
                <button key={color} type="button" title={t.shades[shade]} aria-label={t.shades[shade]} aria-pressed={draft[field] === color}
                  style={{ backgroundColor: color }} onClick={() => change({ [field]: color })}>
                  {draft[field] === color && <span aria-hidden="true">✓</span>}
                </button>
              ))}</div>
            </div>
          ))}
          <div className="character-editor__actions">
            <button type="button" className="btn btn--primary" onClick={() => {
              updateSettings({ character: draft })
              setFeedback(t.saved)
            }}>{t.save}</button>
            {character && <button type="button" className="link" onClick={() => {
              updateSettings({ character: undefined })
              setFeedback(t.removed)
            }}>{t.remove}</button>}
            <span className="character-editor__feedback" role="status">{feedback}</span>
          </div>
        </div>
      </div>
    </details>
  )
}
