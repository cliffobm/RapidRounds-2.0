import { act, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import FocusedReviewOverview from './FocusedReviewOverview'
import { getRemediationPack } from '@/lib/learning/remediation-packs'
import {
  answerRemediationStep,
  newRemediationSession,
  saveRemediationSession,
  RECHECK_DELAY_MS,
} from '@/lib/learning/remediation-pathway'
import { currentLearnerScope, setLearnerScope } from '@/lib/learning/storage'
vi.mock('@/store/useAuth', () => ({
  useAuth: (selector: (state: { user: { id: string } | null }) => unknown) =>
    selector({
      user: currentLearnerScope() ? { id: currentLearnerScope()! } : null,
    }),
}))
beforeEach(() => {
  localStorage.clear()
  setLearnerScope('a')
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'))
})
afterEach(() => {
  setLearnerScope(null)
  vi.useRealTimers()
})
describe('focused review next steps', () => {
  it('lets a new learner choose all three topics without a new navigation mode', () => {
    render(<FocusedReviewOverview attempts={[]} />)
    expect(
      screen.getByRole('link', { name: 'Review renal and metabolic trends →' })
    ).toHaveAttribute('href', '/review/renal-metabolic')
    expect(
      screen.getByRole('link', {
        name: 'Review cardiorespiratory deterioration →',
      })
    ).toHaveAttribute('href', '/review/cardiorespiratory-deterioration')
    expect(
      screen.getByRole('link', {
        name: 'Review opioids, sedation and breathing →',
      })
    ).toBeVisible()
    expect(
      screen.queryByText('Recommended', { exact: true })
    ).not.toBeInTheDocument()
  })
  it('puts due rechecks first and preserves the independent in-progress pathway', () => {
    let renal = newRemediationSession('renal-metabolic')
    const pack = getRemediationPack('renal-metabolic')
    for (const step of pack.steps.slice(0, 8))
      renal = answerRemediationStep('renal-metabolic', renal, step.correct)!
    // One committed state is enough for this isolated status fixture; save only
    // the complete valid checkpoint into its empty, account-scoped record.
    expect(saveRemediationSession('renal-metabolic', renal)).toBe(true)
    expect(
      saveRemediationSession(
        'cardiorespiratory-deterioration',
        newRemediationSession('cardiorespiratory-deterioration')
      )
    ).toBe(true)
    render(<FocusedReviewOverview attempts={[]} />)
    expect(
      screen.getByRole('link', { name: 'View saved review →' })
    ).toBeInTheDocument()
    act(() => vi.advanceTimersByTime(RECHECK_DELAY_MS))
    const ready = screen.getByRole('region', { name: pack.title, exact: true })
    expect(
      within(ready).getByRole('link', { name: 'Take the recheck →' })
    ).toBeInTheDocument()
    const headings = screen.getAllByRole('heading', { level: 3 })
    expect(headings[0]).toHaveTextContent(pack.title)
    expect(
      screen.getByRole('link', { name: 'Continue review →' })
    ).toHaveAttribute('href', '/review/cardiorespiratory-deterioration')
  })
  it('removes another account’s review status immediately on account change', () => {
    saveRemediationSession(
      'renal-metabolic',
      newRemediationSession('renal-metabolic')
    )
    const view = render(<FocusedReviewOverview attempts={[]} />)
    expect(
      screen.getByRole('link', { name: 'Continue review →' })
    ).toBeInTheDocument()
    setLearnerScope('b')
    view.rerender(<FocusedReviewOverview attempts={[]} />)
    expect(
      screen.queryByRole('link', { name: 'Continue review →' })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Review renal and metabolic trends →' })
    ).toBeVisible()
  })
})
