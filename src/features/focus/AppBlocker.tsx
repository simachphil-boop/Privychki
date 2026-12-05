import { App } from '@capacitor/app'
import { ExternalLink, ShieldCheck } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Lang } from '../../store/types'
import { hasNativeBlocker, nativeBlocker, withNativeBlocker, type BlockerState, type LaunchableApp } from './appBlockerNative'
import { FOCUS_RESET_EVENT } from './storage'
import './appBlocker.css'

const copy = {
  ru: {
    title: 'Блокировка приложений',
    description: 'Выбери приложения, которые отвлекают. Во время работы Dayflow вернёт тебя на главный экран Android при попытке открыть их. На паузе и перерыве приложения доступны.',
    consent: 'Android попросит включить службу Dayflow в специальных возможностях. Она получает имя открытого приложения, чтобы сверить его с твоим списком. Содержимое экрана и сообщения ей недоступны.',
    settings: 'Открыть настройки Android',
    enable: 'Блокировать выбранные приложения',
    apps: 'Отвлекающие приложения',
    selected: (n: number) => `Выбрано: ${n}`,
    choose: 'Выбрать приложения',
    empty: 'Подходящих приложений не найдено.',
    unavailable: 'Блокировка приложений доступна в Android-версии Dayflow.',
    active: 'Блокировка действует до паузы или конца рабочего отрезка.',
    error: 'Не удалось применить блокировку. Проверь настройки Android.',
  },
  en: {
    title: 'App blocking',
    description: 'Choose the apps that distract you. During work intervals, Dayflow returns you to Android Home if you try to open them. Pauses and breaks let you use them as usual.',
    consent: 'Android will ask you to enable the Dayflow accessibility service. It receives the open app’s identifier to check against your list. It cannot access screen contents or messages.',
    settings: 'Open Android settings',
    enable: 'Block selected apps',
    apps: 'Distracting apps',
    selected: (n: number) => `${n} selected`,
    choose: 'Choose apps',
    empty: 'No eligible apps found.',
    unavailable: 'App blocking is available in Dayflow for Android.',
    active: 'Blocking is active until you pause or this work interval ends.',
    error: 'Couldn’t apply blocking. Check your Android settings.',
  },
} as const

export function AppBlocker({ lang, workDeadline }: { lang: Lang; workDeadline: number | null }) {
  const t = copy[lang]
  const supported = hasNativeBlocker()
  const [state, setState] = useState<BlockerState>()
  const [apps, setApps] = useState<LaunchableApp[]>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const deadline = useRef(workDeadline)
  deadline.current = workDeadline

  function enqueue(run: () => Promise<void>) {
    return withNativeBlocker(run).catch(() => setError(true))
  }

  useEffect(() => {
    if (!supported) return
    let cancelled = false
    const refresh = () => enqueue(async () => {
      const current = await nativeBlocker.getState()
      if (cancelled) return
      setState(current)
      setError(false)
    })
    void refresh()
    const listener = App.addListener('resume', refresh)
    window.addEventListener(FOCUS_RESET_EVENT, refresh)
    return () => {
      cancelled = true
      window.removeEventListener(FOCUS_RESET_EVENT, refresh)
      void listener.then((handle) => handle.remove()).catch(() => {})
    }
  }, [supported])

  const ready = state !== undefined
  const enabled = state?.enabled === true && state.permission && state.selected.length > 0
  useEffect(() => {
    if (!supported || !ready) return
    void enqueue(async () => {
      await nativeBlocker.setDeadline({ deadline: enabled ? deadline.current : null })
      setError(false)
    })
  }, [enabled, ready, supported, workDeadline])

  function configure(next: Pick<BlockerState, 'enabled' | 'selected'>) {
    setBusy(true)
    void enqueue(async () => {
      const current = await nativeBlocker.configure(next)
      await nativeBlocker.setDeadline({ deadline: current.enabled && current.permission && current.selected.length ? deadline.current : null })
      setState(current)
      setError(false)
    }).finally(() => setBusy(false))
  }

  function loadApps() {
    setBusy(true)
    void enqueue(async () => {
      const { apps } = await nativeBlocker.listApps()
      const current = await nativeBlocker.getState()
      setApps(apps)
      setState(current)
      setError(false)
    }).finally(() => setBusy(false))
  }

  return (
    <section className="focus-card app-blocker" aria-labelledby="focus-app-blocker">
      <h2 id="focus-app-blocker"><ShieldCheck size={18} aria-hidden />{t.title}</h2>
      {!supported ? <p>{t.unavailable}</p> : (
        <>
          <p>{t.description}</p>
          {state && !state.permission && (
            <>
              <p>{t.consent}</p>
              <button type="button" onClick={() => void enqueue(() => nativeBlocker.openSettings())}>
                {t.settings}<ExternalLink size={14} aria-hidden />
              </button>
            </>
          )}
          {state?.permission && (
            <>
              <label className="app-blocker__switch">
                <input type="checkbox" checked={state.enabled} disabled={busy || (!state.enabled && !state.selected.length)}
                  onChange={(event) => configure({ enabled: event.currentTarget.checked, selected: state.selected })} />
                {t.enable}
              </label>
              <details onToggle={(event) => { if (event.currentTarget.open) loadApps() }}>
                <summary>{t.choose} · {t.selected(state.selected.length)}</summary>
                <div className="app-blocker__list" role="group" aria-label={t.apps} aria-busy={busy}>
                  {apps?.length === 0 && <p>{t.empty}</p>}
                  {apps?.map((app) => (
                    <label key={app.id}>
                      <input type="checkbox" disabled={busy} checked={state.selected.includes(app.id)}
                        onChange={(event) => {
                          const selected = event.currentTarget.checked
                            ? [...state.selected, app.id]
                            : state.selected.filter((id) => id !== app.id)
                          configure({ enabled: state.enabled && selected.length > 0, selected })
                        }} />
                      <span>{app.label}</span>
                    </label>
                  ))}
                </div>
              </details>
              {enabled && workDeadline !== null && !error && <p role="status">{t.active}</p>}
            </>
          )}
          {error && <p role="alert">{t.error}</p>}
        </>
      )}
    </section>
  )
}
