import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import LearningEvidenceOverview from './LearningEvidenceOverview'
import {
  newRemediationSession,
  saveRemediationSession,
} from '@/lib/learning/remediation'
import { setLearnerScope } from '@/lib/learning/storage'
beforeEach(() => {
  localStorage.clear()
  setLearnerScope(null)
})
describe('recorded practice patterns', () => {
  it('keeps old summaries useful without inventing trends or competency grades', () => {
    render(<LearningEvidenceOverview attempts={[]} />)
    expect(
      screen.getByRole('heading', { name: 'Recorded practice patterns' })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Older summary scores stay in your history/)
    ).toBeInTheDocument()
    expect(
      screen.queryByText('Improving', { exact: true })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: 'Review opioids, sedation and breathing →',
      })
    ).toHaveAttribute('href', '/review/medication-safety')
  })
  it('offers a saved-review continuation instead of repeatedly recommending the pack', () => {
    expect(saveRemediationSession(newRemediationSession())).toBe(true)
    render(<LearningEvidenceOverview attempts={[]} />)
    expect(
      screen.getByRole('link', { name: 'Continue review →' })
    ).toHaveAttribute('href', '/review/medication-safety')
    expect(screen.queryByText('RECOMMENDED REVIEW')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Want a focused refresher?')
    ).not.toBeInTheDocument()
    expect(
      screen.getByText(/Check the saving status above before leaving/)
    ).toBeInTheDocument()
    expect(
      screen.getByText(/Guided results and later rechecks stay separate from first-recorded independent practice patterns/)
    ).toBeInTheDocument()
  })
})
