import { describe, expect, it } from 'vitest'
import {
  clearStudyBreak, completeStudyWork, emptyStudyCycle, nextStudyBreak, readStudyCycle,
  STUDY_LONG_BREAK, STUDY_SESSIONS, STUDY_SHORT_BREAK,
} from './study'

describe('Pomodoro study cycle', () => {
  it('offers short breaks after the first three sessions and a long break after the fourth', () => {
    let cycle = emptyStudyCycle()
    for (let count = 1; count <= STUDY_SESSIONS; count += 1) {
      cycle = completeStudyWork(cycle)
      expect(cycle.completed).toBe(count)
      expect(nextStudyBreak(cycle)).toBe(count === STUDY_SESSIONS ? STUDY_LONG_BREAK : STUDY_SHORT_BREAK)
      cycle = clearStudyBreak(cycle)
      expect(nextStudyBreak(cycle)).toBe(0)
    }
    expect(cycle).toEqual(emptyStudyCycle())
  })

  it('restores a pending long break without losing cycle progress', () => {
    const stored = JSON.parse(JSON.stringify({ completed: STUDY_SESSIONS, needsBreak: true }))
    const cycle = readStudyCycle(stored)
    expect(cycle.completed).toBe(STUDY_SESSIONS)
    expect(nextStudyBreak(cycle)).toBe(STUDY_LONG_BREAK)
    expect(clearStudyBreak(cycle)).toEqual(emptyStudyCycle())
  })
})
