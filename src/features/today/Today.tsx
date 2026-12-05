import { Bell, ChevronRight, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { weekKeys, weekdayOf } from '../../lib/dates'
import { fmtDay, fmtTime, weekdayLabel } from '../../lib/format'
import { useLang, useT } from '../../lib/i18n'
import { navigate } from '../../lib/router'
import { doneOn } from '../../lib/schedule'
import { habitsOn, overdueTasks, remindersOn, sortTasks, tasksOn } from '../../lib/select'
import { useStore, useToday } from '../../store/store'
import { useUi } from '../../store/ui'
import { Avatar, IconButton, ProgressBar, SectionHead, cx } from '../../ui/kit'
import { HabitRow } from '../day/HabitRow'
import { TaskRow } from '../day/TaskRow'
import './today.css'

const TASK_PREVIEW_LIMIT = 3

export function Today() {
  const t = useT()
  const lang = useLang()
  const today = useToday(s => s.today)
  const habits = useStore(s => s.habits)
  const logs = useStore(s => s.logs)
  const tasks = useStore(s => s.tasks)
  const reminders = useStore(s => s.reminders)
  const settings = useStore(s => s.settings)
  const openSheet = useUi(s => s.openSheet)
  const [picked, setPicked] = useState<{ day: string; selected: string }>()
  const date = picked?.day === today ? picked.selected : today
  const isToday = date === today
  const dayHabits = habitsOn({ habits, logs, settings }, date)
  const dayTasks = sortTasks(tasksOn(tasks, date), settings.taskView.sort)
  const dayReminders = remindersOn(reminders, date).filter(reminder => reminder.enabled)
  const habitsDone = dayHabits.filter(habit => doneOn(habit, logs, date)).length
  const tasksDone = dayTasks.filter(task => task.done).length
  const remainingHabits = dayHabits.length - habitsDone
  const remainingTasks = dayTasks.length - tasksDone
  const total = dayHabits.length + dayTasks.length
  const preview = (remainingTasks ? dayTasks.filter(task => !task.done) : dayTasks).slice(0, TASK_PREVIEW_LIMIT)
  const overdue = isToday ? overdueTasks(tasks, today).length : 0
  const status = !total ? t.today.nothingPlanned : remainingHabits || remainingTasks ? t.today.left(remainingHabits, remainingTasks) : t.today.allDone

  return (
    <main className="page today-page">
      <header className="today-header">
        <div>
          <p className="today-header__date">{fmtDay(date, lang, 'full')}</p>
          <h1 className="page-header__title">{isToday ? t.nav.today : t.today.plan}</h1>
        </div>
        <div className="today-header__actions">
          <IconButton label={t.search.title} icon={Search} onClick={() => navigate('search')} />
          <button type="button" className="avatar-btn" aria-label={t.nav.profile} onClick={() => navigate('profile')}>
            <Avatar size={32} />
          </button>
        </div>
      </header>

      <nav className="today-week" aria-label={t.today.week}>
        {weekKeys(today, settings.weekStart).map(day => (
          <button type="button" key={day} className={cx('today-week__day', day === today && 'is-today')}
            aria-pressed={day === date} aria-label={fmtDay(day, lang, 'full')}
            onClick={() => setPicked({ day: today, selected: day })}>
            <span>{weekdayLabel(weekdayOf(day), lang, 'short')}</span>
            <strong className="num">{Number(day.slice(8))}</strong>
          </button>
        ))}
      </nav>

      <section className="today-progress" aria-label={t.today.overview}>
        <p>{status}</p>
        {total > 0 && (
          <div className="today-progress__metric" role="progressbar" aria-label={t.today.overview}
            aria-valuenow={habitsDone + tasksDone} aria-valuemax={total} aria-valuetext={t.today.progress(habitsDone + tasksDone, total)}>
            <ProgressBar value={(habitsDone + tasksDone) / total} />
            <strong className="num">{habitsDone + tasksDone}/{total}</strong>
          </div>
        )}
      </section>

      <section className="section today-section">
        <SectionHead title={t.day.habits} count={dayHabits.length ? `${habitsDone}/${dayHabits.length}` : undefined}>
          <IconButton label={t.day.addHabit} icon={Plus} size={18} onClick={() => openSheet({ type: 'create', kind: 'habit' })} />
        </SectionHead>
        {dayHabits.length ? (
          <div className="group">{dayHabits.map(habit => <HabitRow key={habit.id} habit={habit} date={date} />)}</div>
        ) : <p className="today-section__empty">{t.day.noHabitsToday}</p>}
      </section>

      <section className="section today-section">
        <SectionHead title={t.day.tasks} count={dayTasks.length ? `${tasksDone}/${dayTasks.length}` : undefined}>
          <IconButton label={t.task.create} icon={Plus} size={18} onClick={() => openSheet({ type: 'create', kind: 'task', date })} />
        </SectionHead>
        {preview.length ? <div className="group">{preview.map(task => <TaskRow key={task.id} task={task} />)}</div>
          : <p className="today-section__empty">{t.today.noTasks}</p>}
        <a className="today-tasks-link" href="#/tasks">
          <span>{t.today.allTasks}</span>
          {overdue > 0 && <span className="today-tasks-link__overdue">{t.day.overdue(overdue)}</span>}
          <ChevronRight size={16} aria-hidden />
        </a>
      </section>

      {dayReminders.length > 0 && (
        <section className="section today-section">
          <SectionHead title={t.day.reminders} />
          <div className="group">{dayReminders.map(reminder => (
            <button type="button" className="item item--reminder" key={reminder.id}
              onClick={() => openSheet({ type: 'reminder', id: reminder.id })}>
              <span className="item__time num">{fmtTime(reminder.time, settings.timeFormat)}</span>
              <span className="item__text"><span className="item__title">{reminder.title}</span></span>
              <Bell size={15} strokeWidth={1.75} className="item__trail" aria-hidden />
            </button>
          ))}</div>
        </section>
      )}
    </main>
  )
}
