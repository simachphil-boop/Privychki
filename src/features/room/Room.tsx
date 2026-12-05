import { CharacterArt } from '../avatar/CharacterArt'
import { Check, Sparkles } from 'lucide-react'
import { useRef, useState, type CSSProperties } from 'react'
import { useLang, useT } from '../../lib/i18n'
import { navigate } from '../../lib/router'
import { useStore } from '../../store/store'
import { useUi } from '../../store/ui'
import { Button } from '../../ui/kit'
import { FOCUS_REWARD, HABIT_REWARD, REWARD_CATALOG, rewardBalance } from './catalog'
import { ROOM_LAYERS } from './design'
import { RoomEditor } from './RoomEditor'
import { roomPlacement } from './placement'
import roomPicture from './room.webp'
import studioPicture from './studio.webp'
import './room.css'

const art = import.meta.glob<string>('./interiors/*.webp', { eager: true, import: 'default', query: '?url' })
const picture = (theme: string) => theme === 'studio'
  ? studioPicture : art[`./interiors/${theme}.webp`] || roomPicture
const filters = ['all', 'theme', 'palette', 'decor', 'avatar'] as const
type Filter = (typeof filters)[number]

function anchorStyle(position?: readonly [number, number]): CSSProperties {
  return position ? { '--anchor-x': position[0] + '%', '--anchor-y': position[1] + '%' } as CSSProperties : {}
}

function RoomScene({ preview }: { preview?: string }) {
  const t = useT().room
  const lang = useLang()
  const equipped = useStore((s) => s.rewards.equipped)
  const colors = useStore((s) => s.rewards.roomColors)
  const theme = preview ?? equipped.theme ?? ''
  const placement = roomPlacement(theme)
  const decorations = REWARD_CATALOG.flatMap((item) => {
    const position = placement.decor(item.slot)
    return position && equipped[item.slot] === item.id ? [{ item, position }] : []
  })
  const character = useStore(s => s.settings.character)
  const mascot = REWARD_CATALOG.find((item) => item.id === equipped.avatar)
  return (
    <figure className="room-scene" data-room-theme={theme} data-room-palette={equipped.palette}>
      <img className="room-scene__art" src={picture(theme)} alt={t.scene} width="1200" height="800" />
      {equipped.palette && <span className="room-scene__palette" aria-hidden />}
      {ROOM_LAYERS.map(layer => colors[layer] && !(layer === 'textile' && equipped.rug) && (
        <span key={layer} className="room-layer" data-layer={layer} aria-hidden
          style={{ ...anchorStyle(placement.layer(layer, equipped)), '--layer-color': colors[layer] } as CSSProperties} />
      ))}
      {decorations.map(({ item, position }) => (
        <span key={item.id} className="room-scene__decoration" data-decor={item.slot} data-item={item.id} role="img" aria-label={item.name[lang]}
          style={{ ...anchorStyle(position), '--layer-color': item.slot === 'rug' ? colors.textile : undefined } as CSSProperties}>
          {item.slot !== 'rug' && item.icon}
        </span>
      ))}
      {character ? <span className="room-scene__mascot" role="img" aria-label={lang === 'ru' ? 'Твой аватар' : 'Your avatar'} style={anchorStyle(placement.mascot)}>
        <CharacterArt character={character} size={36} />
      </span> : mascot && <span className="room-scene__mascot" style={anchorStyle(placement.mascot)} role="img" aria-label={mascot.name[lang]}>{mascot.icon}</span>}
    </figure>
  )
}

export function Room() {
  const t = useT().room
  const lang = useLang()
  const rewards = useStore((s) => s.rewards)
  const buyReward = useStore((s) => s.buyReward)
  const toggleReward = useStore((s) => s.toggleReward)
  const toast = useUi((s) => s.toast)
  const [filter, setFilter] = useState<Filter>('all')
  const [inventory, setInventory] = useState(false)
  const [preview, setPreview] = useState<string>()
  const previewPanel = useRef<HTMLDivElement>(null)
  const balance = rewardBalance(rewards)
  const selected = REWARD_CATALOG.filter((item) => (filter === 'all' ||
    (filter === 'decor' ? !['theme', 'palette', 'avatar'].includes(item.slot) : item.slot === filter)) &&
    (!inventory || rewards.owned.includes(item.id)))

  return (
    <main className="page room-page">
      <header className="room-header">
        <div>
          <h1 className="page-header__title">{t.title}</h1>
          <p className="page-header__status">{t.subtitle}</p>
        </div>
        <span className="room-coins room-coins--large"><Sparkles size={19} aria-hidden /><strong>{balance}</strong><span>{t.points}</span></span>
      </header>
      <div className="room-dashboard">
        <div className="room-preview" ref={previewPanel}>
          <RoomScene preview={preview} />
          {preview && <div className="room-preview__caption room-preview__try">
            <span>{t.previewing(REWARD_CATALOG.find(item => item.id === preview)?.name[lang] ?? '')}</span>
            <Button size="sm" onClick={() => setPreview(undefined)}>{t.closePreview}</Button>
          </div>}
          <div className="room-preview__caption">
            <span>{t.earn(HABIT_REWARD, FOCUS_REWARD)}</span>
            <Button onClick={() => navigate('focus')}>{t.startFocus}</Button>
          </div>
          <RoomEditor />
        </div>
        <section className="room-shop" aria-labelledby="room-shop-title">
          <div className="room-shop__head">
            <h2 id="room-shop-title">{inventory ? t.inventory : t.shop}</h2>
            <button type="button" className="link" onClick={() => setInventory(!inventory)}>{inventory ? t.shop : t.inventory}</button>
          </div>
          <div className="room-filters" aria-label={t.filtersLabel}>
            {filters.map((id) => (
              <button type="button" key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>{t.filters[id]}</button>
            ))}
          </div>
          <div className="room-items">
            {selected.length === 0 && <p className="room-items__empty">{t.empty}</p>}
            {selected.map((item) => {
              const owned = rewards.owned.includes(item.id)
              const active = rewards.equipped[item.slot] === item.id
              return (
                <article className="room-item" key={item.id}>
                  <span className="room-item__icon" aria-hidden>
                    {item.slot === 'theme' ? <img src={picture(item.id)} data-room-theme={item.id} alt="" loading="lazy" /> : item.icon}
                  </span>
                  <div className="room-item__copy">
                    <h3>{item.name[lang]}</h3>
                    <p>{item.description[lang]}</p>
                    {item.slot === 'theme' && <button type="button" className="link room-item__try" aria-pressed={preview === item.id}
                      onClick={() => {
                        if (preview === item.id) {
                          setPreview(undefined)
                          return
                        }
                        setPreview(item.id)
                        if ((previewPanel.current?.getBoundingClientRect().top ?? 0) < 0) {
                          previewPanel.current?.scrollIntoView({ block: 'start' })
                        }
                      }}>{t.preview}</button>}
                  </div>
                  {owned ? (
                    <Button onClick={() => { toggleReward(item.id); setPreview(undefined) }}>{active && <Check size={14} aria-hidden />}{active ? t.remove : t.equip}</Button>
                  ) : (
                    <Button disabled={balance < item.cost} aria-label={t.buy(item.name[lang], item.cost)} onClick={() => {
                      if (buyReward(item.id)) { setPreview(undefined); toast(t.purchased(item.name[lang])) }
                    }}><Sparkles size={14} aria-hidden />{item.cost}</Button>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      </div>
    </main>
  )
}
