import { ArrowUpRight, Check, House, Sparkles, Timer } from 'lucide-react'
import { useRef, useState, type CSSProperties } from 'react'
import { useLang, useT } from '../../lib/i18n'
import { navigate } from '../../lib/router'
import { useStore } from '../../store/store'
import { useUi } from '../../store/ui'
import { Button, cx } from '../../ui/kit'
import { FOCUS_REWARD, HABIT_REWARD, REWARD_CATALOG, rewardBalance } from './catalog'
import { ROOM_LAYERS } from './design'
import { RoomEditor } from './RoomEditor'
import roomPicture from './room.webp'
import studioPicture from './studio.webp'
import './room.css'

const art = import.meta.glob<string>('./interiors/*.webp', { eager: true, import: 'default', query: '?url' })
const picture = (theme: string) => theme === 'studio'
  ? studioPicture : art[`./interiors/${theme}.webp`] || roomPicture
const filters = ['all', 'theme', 'palette', 'decor', 'avatar'] as const
type Filter = (typeof filters)[number]

function RoomScene({ compact = false, preview }: { compact?: boolean; preview?: string }) {
  const t = useT().room
  const lang = useLang()
  const equipped = useStore((s) => s.rewards.equipped)
  const colors = useStore((s) => s.rewards.roomColors)
  const decorations = REWARD_CATALOG.flatMap((item) =>
    item.position && equipped[item.slot] === item.id ? [{ item, position: item.position }] : [])
  const theme = preview ?? equipped.theme ?? ''
  const mascot = REWARD_CATALOG.find((item) => item.id === equipped.avatar)
  return (
    <figure className={cx('room-scene', compact && 'room-scene--compact')} data-room-theme={theme} data-room-palette={equipped.palette}>
      <img src={picture(theme)} alt={t.scene} width="1200" height="800" />
      {ROOM_LAYERS.map(layer => colors[layer] && (
        <span key={layer} className="room-layer" data-layer={layer} aria-hidden style={{ '--layer-color': colors[layer] } as CSSProperties} />
      ))}
      {decorations.map(({ item, position }) => (
        <span key={item.id} className="room-scene__decoration" data-decor={item.slot} data-item={item.id} style={{ left: position[0] + '%', top: position[1] + '%' }} role="img" aria-label={item.name[lang]}>{item.slot !== 'rug' && item.icon}</span>
      ))}
      {mascot && <span className="room-scene__mascot" role="img" aria-label={mascot.name[lang]}>{mascot.icon}</span>}
    </figure>
  )
}

export function TodayModes() {
  const t = useT()
  const balance = useStore((s) => rewardBalance(s.rewards))
  return (
    <aside className="today-modes" aria-label={t.room.modes}>
      <a className="today-room" href="#/room">
        <RoomScene compact />
        <span className="today-room__caption"><span><House size={16} aria-hidden />{t.room.title}</span><span className="room-coins"><Sparkles size={14} aria-hidden />{balance}</span></span>
      </a>
      <a className="today-focus" href="#/focus">
        <span className="today-focus__icon"><Timer size={21} aria-hidden /></span>
        <span><strong>{t.nav.focus}</strong><small>{t.room.focusHint}</small></span>
        <ArrowUpRight size={17} aria-hidden />
      </a>
    </aside>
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
