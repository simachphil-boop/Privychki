import { Check, ChevronDown, SlidersHorizontal } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { useLang } from '../../lib/i18n'
import { useStore } from '../../store/store'
import { ROOM_LAYERS, ROOM_PRESETS, ROOM_SWATCHES, type RoomLayer } from './design'

const labels = {
  ru: {
    title: 'Редактор комнаты', original: 'Без акцента', reset: 'Сбросить цвета',
    swatches: ['Слоновая кость', 'Лён', 'Орех', 'Какао', 'Уголь', 'Лососевый',
      'Терракота', 'Абрикос', 'Мёд', 'Охра', 'Фисташка', 'Шалфей',
      'Мох', 'Эвкалипт', 'Бирюза', 'Туман', 'Джинсовый', 'Чернильный',
      'Индиго', 'Лаванда', 'Сирень', 'Орхидея', 'Пудровая роза', 'Слива'],
    layers: { ambience: 'Общий тон', textile: 'Ковёр', cushion: 'Подушка', planter: 'Кашпо', art: 'Картина', lamp: 'Светильник', window: 'Свет окна' },
    presets: { linen: 'Лён', forest: 'Лес', dusk: 'Сумерки', sunset: 'Закат' },
  },
  en: {
    title: 'Room editor', original: 'No accent', reset: 'Reset colors',
    swatches: ['Ivory', 'Linen', 'Walnut', 'Cocoa', 'Charcoal', 'Salmon',
      'Terracotta', 'Apricot', 'Honey', 'Ochre', 'Pistachio', 'Sage',
      'Moss', 'Eucalyptus', 'Teal', 'Mist', 'Denim', 'Ink',
      'Indigo', 'Lavender', 'Lilac', 'Orchid', 'Dusty rose', 'Plum'],
    layers: { ambience: 'Room tint', textile: 'Rug', cushion: 'Cushion', planter: 'Planter', art: 'Wall art', lamp: 'Lamp', window: 'Window light' },
    presets: { linen: 'Linen', forest: 'Forest', dusk: 'Dusk', sunset: 'Sunset' },
  },
} as const

export function RoomEditor() {
  const t = labels[useLang()]
  const colors = useStore(s => s.rewards.roomColors)
  const setColors = useStore(s => s.setRoomColors)
  const [layer, setLayer] = useState<RoomLayer>('ambience')

  return (
    <details className="room-editor">
      <summary><SlidersHorizontal size={17} aria-hidden />{t.title}<ChevronDown className="room-editor__chevron" size={16} aria-hidden /></summary>
      <div className="room-editor__choices">
        {Object.entries(ROOM_PRESETS).map(([id, preset]) => (
          <button type="button" className="room-editor__preset" key={id} onClick={() => setColors(preset)}>
            <span style={{ '--preset-a': preset.ambience, '--preset-b': preset.cushion, '--preset-c': preset.textile } as CSSProperties} aria-hidden />
            {t.presets[id as keyof typeof t.presets]}
          </button>
        ))}
      </div>
      <div className="room-filters room-editor__layers" role="group" aria-label={t.title}>
        {ROOM_LAYERS.map(id => (
          <button type="button" key={id} aria-pressed={id === layer} onClick={() => setLayer(id)}>{t.layers[id]}</button>
        ))}
      </div>
      <div className="room-editor__swatches" role="group" aria-label={t.layers[layer]}>
        {ROOM_SWATCHES.map((color, index) => (
          <button type="button" key={color} style={{ backgroundColor: color }} aria-label={t.swatches[index]} title={t.swatches[index]}
            aria-pressed={color === colors[layer]} onClick={() => setColors({ ...colors, [layer]: color })}>
              {color === colors[layer] && <Check size={16} aria-hidden />}
          </button>
        ))}
      </div>
      <div className="room-editor__actions">
        <button type="button" className="link" disabled={!colors[layer]} onClick={() => setColors({ ...colors, [layer]: undefined })}>{t.original}</button>
        <button type="button" className="link" disabled={!Object.keys(colors).length} onClick={() => setColors({})}>{t.reset}</button>
      </div>
    </details>
  )
}
