import { Plus, SlidersHorizontal } from 'lucide-react'
import { fmtDay } from '../../lib/format'
import { useLang, useT } from '../../lib/i18n'
import { filterTasks, groupTasks, isFiltered } from '../../lib/select'
import { useStore, useToday } from '../../store/store'
import type { Task, TaskStatusFilter } from '../../store/types'
import { toast, useUi } from '../../store/ui'
import { Button, IconButton, SectionHead, Segmented, cx } from '../../ui/kit'
import { TaskRow } from '../day/TaskRow'

const statuses = ['all', 'active', 'done'] as const

export function Tasks() {
  const t = useT()
  const lang = useLang()
  const today = useToday(s => s.today)
  const tasks = useStore(s => s.tasks)
  const view = useStore(s => s.settings.taskView)
  const updateSettings = useStore(s => s.updateSettings)
  const updateTask = useStore(s => s.updateTask)
  const openSheet = useUi(s => s.openSheet)
  const current = tasks.filter(task => !task.archivedAt)
  const visible = filterTasks(current, view)
  const sections: { key: string; title: string; tasks: Task[]; showDate?: boolean }[] = []
  const overdue = visible.filter(task => task.date && task.date < today && !task.done)
  if (overdue.length) sections.push({ key: 'overdue', title: t.tasksPage.overdue, tasks: overdue, showDate: true })
  const dated = new Map<string, Task[]>()
  for (const task of visible) {
    if (!task.date || (task.date < today && !task.done)) continue
    const list = dated.get(task.date) ?? []
    list.push(task)
    dated.set(task.date, list)
  }
  const dates = [...dated.keys()].sort((a, b) => {
    const pastA = a < today
    const pastB = b < today
    return pastA === pastB ? (pastA ? b.localeCompare(a) : a.localeCompare(b)) : Number(pastA) - Number(pastB)
  })
  for (const date of dates) {
    sections.push({ key: date, title: date === today ? t.common.today : fmtDay(date, lang, 'full'), tasks: dated.get(date) ?? [] })
  }
  const undated = visible.filter(task => task.date === null)
  if (undated.length) sections.push({ key: 'undated', title: t.task.noDate, tasks: undated })

  return (
    <main className="page today-page tasks-page">
      <header className="today-header">
        <h1 className="page-header__title">{t.nav.tasks}</h1>
        <div className="today-header__actions">
          <IconButton label={t.day.viewOptions} icon={SlidersHorizontal} size={20}
            className={cx(isFiltered(view) && 'is-active')} onClick={() => openSheet({ type: 'taskView' })} />
          <Button variant="primary" icon={Plus} size="sm" onClick={() => openSheet({ type: 'create', kind: 'task', date: today })}>{t.task.create}</Button>
        </div>
      </header>
      <Segmented<TaskStatusFilter> label={t.view.status} value={view.status}
        options={statuses.map(value => ({ value, label: t.view.statuses[value] }))}
        onChange={status => updateSettings({ taskView: { ...view, status } })} />
      {sections.length === 0 && <p className="today-section__empty tasks-page__empty">{current.length ? t.day.filteredOut : t.tasksPage.empty}</p>}
      {sections.map(section => (
        <section className="section today-section" key={section.key}>
          <SectionHead title={section.title} count={String(section.tasks.length)}>
            {section.key === 'overdue' && <button type="button" className="link" onClick={() => {
              section.tasks.forEach(task => updateTask(task.id, { date: today }))
              toast(t.day.movedToday(section.tasks.length))
            }}>{t.day.moveAllToday}</button>}
          </SectionHead>
          {groupTasks(section.tasks, section.key === 'overdue' || section.key === 'undated' ? { ...view, group: 'none' } : view)
            .map(group => (
              <div className="task-group" key={group.part ?? 'all'}>
                {group.part && <p className="subhead">{t.day.parts[group.part]}</p>}
                <div className="group">{group.tasks.map(task => <TaskRow key={task.id} task={task} showDate={section.showDate} />)}</div>
              </div>
            ))}
        </section>
      ))}
    </main>
  )
}
