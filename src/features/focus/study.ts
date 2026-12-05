export const STUDY_WORK_MINUTES = 25
export const STUDY_SHORT_BREAK = 5
export const STUDY_LONG_BREAK = 15
export const STUDY_SESSIONS = 4

export type StudyCycle = { completed: number; needsBreak: boolean }

export const emptyStudyCycle = (): StudyCycle => ({ completed: 0, needsBreak: false })

export function readStudyCycle(value: Partial<StudyCycle> | undefined): StudyCycle {
  const completed = value?.completed
  if (typeof completed !== 'number' || !Number.isInteger(completed) || completed < 1 || completed > STUDY_SESSIONS) {
    return emptyStudyCycle()
  }
  return { completed, needsBreak: completed === STUDY_SESSIONS || value?.needsBreak === true }
}

export function nextStudyBreak(cycle: StudyCycle): 0 | 5 | 15 {
  if (!cycle.needsBreak) return 0
  return cycle.completed === STUDY_SESSIONS ? STUDY_LONG_BREAK : STUDY_SHORT_BREAK
}

export function completeStudyWork(cycle: StudyCycle): StudyCycle {
  return { completed: Math.min(cycle.completed + 1, STUDY_SESSIONS), needsBreak: true }
}

export function clearStudyBreak(cycle: StudyCycle): StudyCycle {
  return cycle.completed === STUDY_SESSIONS ? emptyStudyCycle() : { ...cycle, needsBreak: false }
}
