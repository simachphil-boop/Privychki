import { ArrowUpRight, Clock3, Focus as FocusIcon, Maximize, Minimize, Pause, Play, RotateCcw, Sparkles, Square } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties } from 'react'
import type { Lang } from '../../store/types'
import { FOCUS_REWARD } from '../room/catalog'
import { AppBlocker } from './AppBlocker'
import { FOCUS_RESET_EVENT, FOCUS_STORAGE_KEY } from './storage'
import {
  clearStudyBreak, completeStudyWork, emptyStudyCycle, nextStudyBreak, readStudyCycle,
  STUDY_LONG_BREAK, STUDY_SESSIONS, STUDY_SHORT_BREAK, STUDY_WORK_MINUTES, type StudyCycle,
} from './study'
import './focus.css'

const MINUTE = 60_000
const STOPWATCH_MAX_MINUTES = 240
const RHYTHM_WORK_MINUTES = 52
const RHYTHM_BREAK_MINUTES = 17
const AWAY_BEFORE_REMINDER = 5_000
const EXTENSION_URL = 'https://github.com/simachphil-boop/Privychki/tree/dayflow-room-focus/browser-extension'
const RHYTHM_SOURCE_URL = 'https://desktime.com/research-hub/52-17-rule'
const modes = { quick: 10, pomodoro: STUDY_WORK_MINUTES, deep: 50, rhythm: RHYTHM_WORK_MINUTES, stopwatch: STOPWATCH_MAX_MINUTES } as const
const modeIds = Object.keys(modes) as Mode[]
const initialFocus = (): FocusState => ({ mode: 'pomodoro', reminder: false, session: null, history: [], study: emptyStudyCycle(), rhythmBreakPending: false })

type Mode = keyof typeof modes
type Phase = 'ready' | 'running' | 'paused' | 'complete'
type Session = { id: string; deadline: number | null; remaining: number; isBreak: boolean; breakMinutes?: number; elapsedAtFinish?: number }
type Completed = { id: string; minutes: number; completedAt: number }
type FocusState = { mode: Mode; reminder: boolean; session: Session | null; history: Completed[]; study: StudyCycle; rhythmBreakPending: boolean }
type Notice = 'done' | 'breakDone' | 'returned' | 'unsaved' | 'fullscreenError'

const words = {
  ru: {
    title: 'Фокус', description: 'Выбери одно дело и выдели на него время.',
    modes: { quick: 'Быстрый старт', pomodoro: 'Учёба', deep: 'Глубокая работа', rhythm: 'Ритм 52/17', stopwatch: 'Секундомер' },
    duration: 'Режим фокуса', minute: 'мин',
    phases: { ready: 'Готово к старту', running: 'Сессия идёт', paused: 'Пауза', complete: 'Сессия завершена' },
    actions: { ready: 'Начать сессию', running: 'На паузу', paused: 'Продолжить', complete: 'Новая сессия' },
    stopwatchSub: 'Отсчёт вперёд', finish: 'Завершить и сохранить',
    stopwatchHint: '1 очко за каждую полную минуту. Через 4 часа сессия сохраняется автоматически.',
    earned: (points: number) => `Начислено очков: ${points}`,
    underMinute: 'Сессия сохранена. Очки начисляются за полные минуты.',
    studyTitle: 'Цикл Помодоро',
    studySchedule: `Работа по ${STUDY_WORK_MINUTES} мин · перерывы ${STUDY_SHORT_BREAK} и ${STUDY_LONG_BREAK} мин`,
    studyProgress: (completed: number) => `Завершено ${completed} из ${STUDY_SESSIONS} сессий`,
    rhythmWork: `${RHYTHM_WORK_MINUTES} мин работы`,
    rhythmRest: `${RHYTHM_BREAK_MINUTES} мин отдыха`,
    rhythmSource: 'Откуда взялся этот ритм',
    rhythmBreak: 'Перерыв',
    shortBreak: 'Короткий перерыв', longBreak: 'Длинный перерыв',
    breakAction: (minutes: number) => `Начать перерыв · ${minutes} мин`,
    skipBreak: 'Пропустить перерыв', reset: 'Сбросить таймер',
    reminder: 'Напомнить о сессии при возврате на вкладку',
    fullscreen: 'На весь экран', exitFullscreen: 'Выйти из полноэкранного режима',
    today: 'Сегодня в фокусе', minutes: 'Минут работы', sessions: 'Сессий завершено',
    reward: `+${FOCUS_REWARD} очков за завершённую рабочую сессию`,
    extensionTitle: 'Блокировка отвлекающих сайтов',
    extensionDescription: 'Расширение для Chrome и Edge блокирует выбранные сайты на время работы.',
    extensionLink: 'Установка расширения',
    notice: {
      done: 'Сессия завершена. Время выдохнуть.',
      breakDone: 'Перерыв завершён. Можно начинать новую сессию.',
      returned: 'Ты вернулся. Можно продолжить выбранное дело.',
      unsaved: 'Прогресс будет доступен до закрытия страницы.',
      fullscreenError: 'Полноэкранный режим сейчас недоступен.',
    },
  },
  en: {
    title: 'Focus', description: 'Pick one task and set aside time for it.',
    modes: { quick: 'Quick start', pomodoro: 'Study', deep: 'Deep work', rhythm: '52/17 rhythm', stopwatch: 'Stopwatch' },
    duration: 'Focus mode', minute: 'min',
    phases: { ready: 'Ready to start', running: 'In progress', paused: 'Paused', complete: 'Session complete' },
    actions: { ready: 'Start session', running: 'Pause', paused: 'Resume', complete: 'New session' },
    stopwatchSub: 'Counts up', finish: 'Finish and save',
    stopwatchHint: '1 point per full minute. The session saves automatically after 4 hours.',
    earned: (points: number) => `Points earned: ${points}`,
    underMinute: 'Session saved. Full minutes earn points.',
    studyTitle: 'Pomodoro cycle',
    studySchedule: `${STUDY_WORK_MINUTES} min study · ${STUDY_SHORT_BREAK} and ${STUDY_LONG_BREAK} min breaks`,
    studyProgress: (completed: number) => `${completed} of ${STUDY_SESSIONS} sessions complete`,
    rhythmWork: `${RHYTHM_WORK_MINUTES} min of work`,
    rhythmRest: `${RHYTHM_BREAK_MINUTES} min of rest`,
    rhythmSource: 'Where this rhythm comes from',
    rhythmBreak: 'Break',
    shortBreak: 'Short break', longBreak: 'Long break',
    breakAction: (minutes: number) => `Start break · ${minutes} min`,
    skipBreak: 'Skip break', reset: 'Reset timer',
    reminder: 'Remind me about my session when I return to this tab',
    fullscreen: 'Full screen', exitFullscreen: 'Exit full screen',
    today: 'Today in focus', minutes: 'Minutes of work', sessions: 'Sessions completed',
    reward: `+${FOCUS_REWARD} points for a completed work session`,
    extensionTitle: 'Block distracting sites',
    extensionDescription: 'The Chrome and Edge extension blocks sites you choose while you work.',
    extensionLink: 'Install the extension',
    notice: {
      done: 'Session complete. Take a moment to breathe.',
      breakDone: 'Break complete. You can start another session.',
      returned: 'Welcome back. You can continue your task.',
      unsaved: 'Progress is available until you close this page.',
      fullscreenError: 'Full screen is currently unavailable.',
    },
  },
} as const

function readFocus(): FocusState | null {
  try {
    const value = JSON.parse(localStorage.getItem(FOCUS_STORAGE_KEY) ?? 'null') as FocusState | null
    if (!value || !modeIds.includes(value.mode) || !Array.isArray(value.history)) return null
    // Older versions offered a short break after a single finished Pomodoro.
    const finishedOldPomodoro = value.mode === 'pomodoro' && value.session && !value.session.isBreak && getPhase(value.session) === 'complete'
    return {
      ...value,
      study: readStudyCycle(value.study ?? (finishedOldPomodoro ? completeStudyWork(emptyStudyCycle()) : undefined)),
      rhythmBreakPending: value.rhythmBreakPending === true,
    }
  } catch {
    return null
  }
}

function getPhase(session: Session | null): Phase {
  if (!session) return 'ready'
  if (session.deadline !== null) return 'running'
  return session.remaining > 0 ? 'paused' : 'complete'
}

function getRemaining(state: FocusState, now: number): number {
  const { session } = state
  if (!session) return modes[state.mode] * MINUTE
  return session.deadline === null ? session.remaining : Math.max(0, session.deadline - now)
}

function getStopwatchElapsed(state: FocusState, now: number): number {
  const duration = STOPWATCH_MAX_MINUTES * MINUTE
  const elapsed = state.session?.elapsedAtFinish ?? duration - getRemaining(state, now)
  return Math.min(duration, Math.max(0, elapsed))
}

function asClock(milliseconds: number, countingUp = false): string {
  const seconds = countingUp ? Math.floor(milliseconds / 1000) : Math.ceil(milliseconds / 1000)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor(seconds / 60)
  return (hours ? [hours, minutes % 60, seconds % 60] : [minutes, seconds % 60])
    .map(unit => String(unit).padStart(2, '0')).join(':')
}

export default function Focus({ lang, onComplete }: { lang: Lang; onComplete: (id: string, points?: number) => void }) {
  const t = words[lang]
  const [state, setState] = useState<FocusState>(() => readFocus() ?? initialFocus())
  const [now, setNow] = useState(Date.now)
  const [notice, setNotice] = useState<Notice | null>(null)
  const [fullscreen, setFullscreen] = useState(false)
  const panel = useRef<HTMLElement>(null)
  const current = useRef(state)
  const leftAt = useRef<number | null>(null)
  const phase = getPhase(state.session)
  const award = useEffectEvent(onComplete)

  function updateState(next: FocusState) {
    current.current = next
    setState(next)
  }

  function store(next: FocusState) {
    try {
      localStorage.setItem(FOCUS_STORAGE_KEY, JSON.stringify(next))
    } catch {
      setNotice('unsaved')
    }
    updateState(next)
  }

  function prepareCompletion(active: FocusState, session: Session, completedAt: number, elapsedAtFinish?: number) {
    const stored = readFocus()
    if (stored && (stored.session?.id !== session.id || stored.session.deadline !== session.deadline || stored.session.remaining !== session.remaining)) {
      updateState(stored)
      return null
    }

    const history = stored?.history ?? active.history
    const trackSession = !session.isBreak && !history.some(entry => entry.id === session.id)
    const stopwatchPoints = elapsedAtFinish === undefined ? undefined : Math.floor(elapsedAtFinish / MINUTE)
    const minutes = stopwatchPoints ?? modes[active.mode]
    let study = active.study
    if (active.mode === 'pomodoro') {
      if (session.isBreak) study = clearStudyBreak(study)
      else if (trackSession) study = completeStudyWork(study)
    }
    const next = {
      ...active,
      session: { ...session, deadline: null, remaining: 0, elapsedAtFinish },
      history: trackSession ? [...history, { id: session.id, minutes, completedAt }] : history,
      study,
      rhythmBreakPending: active.mode === 'rhythm' ? !session.isBreak : active.rhythmBreakPending,
    }
    return { next, shouldAward: trackSession && stopwatchPoints !== 0, points: stopwatchPoints }
  }

  function saveCompletion(next: FocusState) {
    setNotice(next.session?.isBreak ? 'breakDone' : 'done')
    store(next)
  }

  useEffect(() => {
    function tick() {
      const time = Date.now()
      setNow(time)
      const active = current.current
      const { session } = active
      if (!session?.deadline || session.deadline > time) return

      const elapsedAtFinish = active.mode === 'stopwatch' ? STOPWATCH_MAX_MINUTES * MINUTE : undefined
      const completion = prepareCompletion(active, session, session.deadline, elapsedAtFinish)
      if (!completion) return
      if (completion.shouldAward) award(session.id, completion.points)
      saveCompletion(completion.next)
    }
    function onReset() {
      setNotice(null)
      updateState(initialFocus())
    }
    function sync(event: StorageEvent) {
      if (event.key !== FOCUS_STORAGE_KEY && event.key !== null) return
      const next = readFocus()
      if (next) updateState(next)
      else onReset()
    }
    function onVisibilityChange() {
      if (document.hidden) {
        const session = current.current.session
        leftAt.current = session?.deadline && !session.isBreak ? Date.now() : null
        return
      }
      tick()
      const { session, reminder } = current.current
      if (reminder && leftAt.current !== null && Date.now() - leftAt.current >= AWAY_BEFORE_REMINDER && session?.deadline && !session.isBreak) {
        setNotice('returned')
      }
      leftAt.current = null
    }
    function onFullscreenChange() {
      setFullscreen(document.fullscreenElement === panel.current)
    }

    tick()
    const timer = window.setInterval(tick, 1000)
    window.addEventListener('pageshow', tick)
    window.addEventListener('storage', sync)
    window.addEventListener(FOCUS_RESET_EVENT, onReset)
    document.addEventListener('visibilitychange', onVisibilityChange)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('pageshow', tick)
      window.removeEventListener('storage', sync)
      window.removeEventListener(FOCUS_RESET_EVENT, onReset)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
    }
  }, [])

  function start(breakMinutes = 0) {
    const time = Date.now()
    const duration = (breakMinutes || modes[state.mode]) * MINUTE
    const id = globalThis.crypto?.randomUUID?.() ?? `focus-${time}-${Math.random()}`
    setNow(time)
    setNotice(null)
    store({ ...state, session: { id, deadline: time + duration, remaining: duration, isBreak: breakMinutes > 0, breakMinutes } })
  }

  function toggle() {
    const time = Date.now()
    const { session } = state
    if (phase === 'running' && session && session.deadline !== null) {
      if (session.deadline <= time) return
      setNow(time)
      store({ ...state, session: { ...session, deadline: null, remaining: getRemaining(state, time) } })
    } else if (phase === 'paused' && session) {
      setNow(time)
      store({ ...state, session: { ...session, deadline: time + session.remaining } })
    } else {
      start()
    }
  }

  function finishStopwatch() {
    const time = Date.now()
    const active = current.current
    const session = active.session
    if (!session || active.mode !== 'stopwatch' || getPhase(session) === 'complete') return
    const elapsed = getStopwatchElapsed(active, time)
    const completion = prepareCompletion(active, session, Math.min(time, session.deadline ?? time), elapsed)
    if (!completion) return
    if (completion.shouldAward) onComplete(session.id, completion.points)
    saveCompletion(completion.next)
  }

  function reset() {
    setNotice(null)
    store({ ...state, session: null })
  }

  function skipBreak() {
    setNotice(null)
    const updatedBreak = state.mode === 'rhythm' ? { rhythmBreakPending: false } : { study: clearStudyBreak(state.study) }
    store({ ...state, ...updatedBreak, session: null })
  }

  async function toggleFullscreen() {
    try {
      if (fullscreen) await document.exitFullscreen()
      else await panel.current?.requestFullscreen()
    } catch {
      setNotice('fullscreenError')
    }
  }

  const { session, study } = state
  const stopwatch = state.mode === 'stopwatch'
  const rhythm = state.mode === 'rhythm'
  const breakMinutes = session?.isBreak ? session.breakMinutes ?? STUDY_SHORT_BREAK : 0
  const scheduledBreak = rhythm && state.rhythmBreakPending ? RHYTHM_BREAK_MINUTES : state.mode === 'pomodoro' ? nextStudyBreak(study) : 0
  const offeredBreak = phase === 'ready' || phase === 'complete' ? scheduledBreak : 0
  const duration = (breakMinutes || modes[state.mode]) * MINUTE
  const workDeadline = session && !session.isBreak && phase === 'running' ? session.deadline : null
  const phaseLabel = breakMinutes && phase === 'running'
    ? (rhythm ? t.rhythmBreak : breakMinutes === STUDY_LONG_BREAK ? t.longBreak : t.shortBreak)
    : t.phases[phase]
  const remaining = getRemaining(state, now)
  const displayedTime = stopwatch ? getStopwatchElapsed(state, now) : remaining
  const progress = { '--focus-progress': `${Math.max(0, (stopwatch ? displayedTime : duration - remaining) / duration * 100)}%` } as CSSProperties
  const today = new Date(now).toDateString()
  const todaySessions = state.history.filter(entry => new Date(entry.completedAt).toDateString() === today)
  const ActionIcon = phase === 'running' ? Pause : Play
  const FullscreenIcon = fullscreen ? Minimize : Maximize
  const stopwatchPoints = Math.floor(displayedTime / MINUTE)
  const noticeText = stopwatch && phase === 'complete' && notice !== 'unsaved'
    ? (stopwatchPoints ? t.earned(stopwatchPoints) : t.underMinute)
    : notice && t.notice[notice]

  return (
    <main className="page focus-screen">
      <header className="focus-header"><h1>{t.title}</h1><p>{t.description}</p></header>
      <section ref={panel} className="focus-layout" aria-label={t.title}>
        <div className="focus-card">
          <div className="focus-toolbar">
            <span className="focus-mark"><FocusIcon size={20} aria-hidden /></span>
            {document.fullscreenEnabled && (
              <button type="button" className="focus-icon" onClick={toggleFullscreen} title={fullscreen ? t.exitFullscreen : t.fullscreen} aria-label={fullscreen ? t.exitFullscreen : t.fullscreen}>
                <FullscreenIcon size={18} aria-hidden />
              </button>
            )}
          </div>
          <div className="focus-modes" role="group" aria-label={t.duration}>
            {modeIds.map(mode => (
              <button key={mode} type="button" className="focus-mode" disabled={phase === 'running' || phase === 'paused'} aria-pressed={mode === state.mode}
                onClick={() => { setNotice(null); store({ ...state, mode, session: null }) }}>
                <strong>{t.modes[mode]}</strong><span>{mode === 'stopwatch' ? t.stopwatchSub : mode === 'rhythm' ? `${RHYTHM_WORK_MINUTES} + ${RHYTHM_BREAK_MINUTES} ${t.minute}` : `${modes[mode]} ${t.minute}`}</span>
              </button>
            ))}
          </div>
          {state.mode === 'pomodoro' && (
            <section className="focus-cycle" aria-label={t.studyTitle}>
              <div><h2>{t.studyTitle}</h2><p>{t.studySchedule}</p></div>
              <div className="focus-cycle-progress">
                <span>{t.studyProgress(study.completed)}</span>
                <div className="focus-cycle-segments" aria-hidden="true">
                  {Array.from({ length: STUDY_SESSIONS }, (_, index) => <span key={index} data-completed={index < study.completed} />)}
                </div>
              </div>
            </section>
          )}
          {rhythm && (
            <section className="focus-rhythm" aria-label={t.modes.rhythm}>
              <ol>
                <li aria-current={state.rhythmBreakPending ? undefined : 'step'}>{t.rhythmWork}</li>
                <li aria-current={state.rhythmBreakPending ? 'step' : undefined}>{t.rhythmRest}</li>
              </ol>
              <a href={RHYTHM_SOURCE_URL} target="_blank" rel="noreferrer">{t.rhythmSource}<ArrowUpRight size={14} aria-hidden /></a>
            </section>
          )}
          <div className="focus-dial" style={progress}>
            <div className="focus-dial-inner">
              <strong role="timer">{asClock(displayedTime, stopwatch)}</strong><span role="status">{phaseLabel}</span>
            </div>
          </div>
          <div className="focus-actions">
            {offeredBreak ? (
              <>
                <button type="button" className="focus-primary" onClick={() => start(offeredBreak)}><Play size={16} aria-hidden />{t.breakAction(offeredBreak)}</button>
                <button type="button" className="focus-secondary" onClick={skipBreak}>{t.skipBreak}</button>
              </>
            ) : (
              <>
                <button type="button" className="focus-primary" onClick={toggle}><ActionIcon size={16} aria-hidden />{t.actions[phase]}</button>
                {!stopwatch && <button type="button" className="focus-secondary" onClick={reset} disabled={phase === 'ready'}><RotateCcw size={15} aria-hidden />{t.reset}</button>}
                {stopwatch && (phase === 'running' || phase === 'paused') && <button type="button" className="focus-secondary" onClick={finishStopwatch}><Square size={15} aria-hidden />{t.finish}</button>}
              </>
            )}
          </div>
          <label className="focus-reminder">
            <input type="checkbox" checked={state.reminder} onChange={event => store({ ...state, reminder: event.target.checked })} />
            <span>{t.reminder}</span>
          </label>
          <p className="focus-notice" role="status">{noticeText}</p>
        </div>
        <aside className="focus-aside">
          <AppBlocker lang={lang} workDeadline={workDeadline} />
          <div className="focus-card focus-stats">
            <div className="focus-stats-title"><Clock3 size={18} aria-hidden /><h2>{t.today}</h2></div>
            <dl><div><dt>{t.minutes}</dt><dd>{todaySessions.reduce((total, entry) => total + entry.minutes, 0)}</dd></div><div><dt>{t.sessions}</dt><dd>{todaySessions.length}</dd></div></dl>
            <p><Sparkles size={17} aria-hidden />{stopwatch ? t.stopwatchHint : t.reward}</p>
          </div>
          <div className="focus-card focus-extension">
            <h2>{t.extensionTitle}</h2>
            <p>{t.extensionDescription}</p>
            <a href={EXTENSION_URL} target="_blank" rel="noreferrer">{t.extensionLink}<ArrowUpRight size={14} aria-hidden /></a>
          </div>
        </aside>
      </section>
    </main>
  )
}
