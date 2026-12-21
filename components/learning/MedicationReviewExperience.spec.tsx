import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import MedicationReviewExperience from './MedicationReviewExperience'
import {
  medicationRemediationPack as pack,
  loadRemediationSession,
  RECHECK_DELAY_MS,
} from '@/lib/learning/remediation'
import { currentLearnerScope, setLearnerScope } from '@/lib/learning/storage'
import { clinicalText } from '@/lib/learning/clinical-language'

vi.mock('@/store/useAuth', () => ({
  useAuth: Object.assign(
    (selector: (state: { user: { id: string } | null }) => unknown) =>
      selector({
        user: currentLearnerScope() ? { id: currentLearnerScope()! } : null,
      }),
    {
      getState: () => ({
        user: currentLearnerScope() ? { id: currentLearnerScope()! } : null,
      }),
    }
  ),
}))

beforeEach(() => {
  localStorage.clear()
  setLearnerScope('learner-a')
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-11T10:00:00.000Z'))
})
afterEach(() => {
  setLearnerScope(null)
  vi.useRealTimers()
})

describe('medication review workflow', () => {
  it('hides the prior account immediately on same-page account changes and ignores unrelated cross-tab saves', () => {
    const view = render(<MedicationReviewExperience />)
    fireEvent.click(screen.getByRole('button', { name: 'Start review →' }))
    const question = pack.steps[0]!
    const option = screen.getByRole('radio', {
      name: clinicalText(question.options[0]!.text),
    })
    fireEvent.click(option)
    fireEvent(
      window,
      new StorageEvent('storage', {
        key: 'rr.learner.v2:learner-a:rapidrounds-practice-sessions-v1',
      })
    )
    expect(option).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))
    expect(
      screen.getAllByText(clinicalText(question.takeaway)).length
    ).toBeGreaterThan(0)
    setLearnerScope('learner-b')
    view.rerender(<MedicationReviewExperience />)
    expect(
      screen.queryByText(clinicalText(question.takeaway))
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Start review →' })
    ).toBeInTheDocument()
    setLearnerScope(null)
    view.rerender(<MedicationReviewExperience />)
    expect(
      screen.queryByText(clinicalText(question.takeaway))
    ).not.toBeInTheDocument()
  })
  it('saves the first response, resumes, and keeps a different account separate', () => {
    const view = render(<MedicationReviewExperience />)
    fireEvent.click(screen.getByRole('button', { name: 'Start review →' }))
    const question = pack.steps[0]!
    fireEvent.click(
      screen.getByRole('radio', {
        name: clinicalText(question.options[0]!.text),
      })
    )
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))
    expect(loadRemediationSession()!.answers[0]!.selected).toBe(
      question.options[0]!.id
    )
    expect(
      screen.getAllByText(clinicalText(question.takeaway)).length
    ).toBeGreaterThan(0)
    view.unmount()
    setLearnerScope('learner-b')
    const other = render(<MedicationReviewExperience />)
    expect(
      screen.getByRole('button', { name: 'Start review →' })
    ).toBeInTheDocument()
    expect(
      screen.queryByText(clinicalText(question.takeaway))
    ).not.toBeInTheDocument()
    other.unmount()
    setLearnerScope('learner-a')
    render(<MedicationReviewExperience />)
    expect(
      screen.getByRole('heading', { name: clinicalText(pack.steps[1]!.prompt) })
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Start review →' })
    ).not.toBeInTheDocument()
  })
  it('offers the different-item recheck only after the delay and reports it separately', () => {
    render(<MedicationReviewExperience />)
    fireEvent.click(screen.getByRole('button', { name: 'Start review →' }))
    for (let i = 0; i < 8; i++) {
      const question = pack.steps[i]!
      fireEvent.click(
        screen.getByRole('radio', {
          name: clinicalText(
            question.options.find((option) => option.id === question.correct)!
              .text
          ),
        })
      )
      fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))
      fireEvent.click(
        screen.getByRole('button', {
          name: i === 7 ? 'View next step' : 'Next decision →',
        })
      )
    }
    expect(
      screen.getByRole('heading', { name: 'Come back for a fresh check' })
    ).toBeInTheDocument()
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(loadRemediationSession()!.answers).toHaveLength(8)
    act(() => vi.advanceTimersByTime(RECHECK_DELAY_MS))
    const recheck = pack.steps[8]!
    expect(
      screen.getByRole('heading', { name: clinicalText(recheck.prompt) })
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('radio', {
        name: clinicalText(
          recheck.options.find((option) => option.id === recheck.correct)!.text
        ),
      })
    )
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))
    fireEvent.click(screen.getByRole('button', { name: 'View review results' }))
    expect(
      screen.getByRole('heading', { name: 'Your review results' })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/You answered the later recheck correctly/)
    ).toBeInTheDocument()
    expect(screen.getByText(/does not establish mastery/)).toBeInTheDocument()
  })
})
