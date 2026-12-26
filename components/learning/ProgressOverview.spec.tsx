import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, render, screen, within } from '@testing-library/react'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import type { ResumeActivity } from '@/lib/learning/progress'
import { topicForCollection } from '@/lib/learning/learning-evidence'
import {
  PRACTICE_LIBRARY_REVISION,
  practiceLibrary,
  type UnifiedPracticeQuestion,
} from '@/lib/learning/practice-library'
import { setLearnerScope } from '@/lib/learning/storage'
import { useAuth } from '@/store/useAuth'
import { getRemediationPack } from '@/lib/learning/remediation-packs'
import {
  answerRemediationStep,
  loadRemediationSession,
  newRemediationSession,
  saveRemediationSession,
} from '@/lib/learning/remediation-pathway'
import ProgressOverview from './ProgressOverview'

function topicQuestions() {
  const selected = new Map<string, UnifiedPracticeQuestion>()
  for (const question of practiceLibrary) {
    const { topicId } = topicForCollection(
      question.collectionId,
      question.collectionTitle
    )
    if (!selected.has(topicId)) selected.set(topicId, question)
    if (selected.size === 4) break
  }
  expect(selected.size).toBe(4)
  return [...selected.values()]
}

function result(
  question: UnifiedPracticeQuestion,
  index: number
): AttemptRecord {
  const topic = topicForCollection(
    question.collectionId,
    question.collectionTitle
  )
  return {
    id: `result-${index}`,
    kind: 'practice',
    contentId: question.collectionId,
    title: `Completed activity ${index}`,
    revision: PRACTICE_LIBRARY_REVISION,
    level: question.level,
    mode: 'check',
    variant: '',
    correct: 1,
    answered: 1,
    skipped: 0,
    assisted: 0,
    completedAt: `2026-12-${String(index + 1).padStart(2, '0')}T12:00:00.000Z`,
    source: 'tracked',
    href: `/practice?session=result-${index}`,
    skills: [],
    itemOutcomes: [
      {
        itemId: question.id,
        revision: PRACTICE_LIBRARY_REVISION,
        topicId: topic.topicId,
        topicTitle: topic.topicTitle,
        ...(question.skill ? { skill: question.skill } : {}),
        level: question.level,
        earned: 1,
        possible: 1,
        assisted: false,
        skipped: false,
      },
    ],
  }
}

beforeEach(() => {
  window.localStorage.clear()
  useAuth.setState({ user: null, loading: false })
  setLearnerScope(null)
})
afterEach(() => {
  vi.useRealTimers()
})

describe('the compact Progress overview', () => {
  it('limits topic and recent-result previews to three without inventing a trend', () => {
    const attempts = topicQuestions().map(result)
    const { container } = render(
      <ProgressOverview attempts={attempts} unfinished={[]} />
    )
    const topics = screen.getByRole('region', {
      name: 'Your learning',
      exact: true,
    })
    const recent = screen.getByRole('region', {
      name: 'Recent results',
      exact: true,
    })
    expect(within(topics).getAllByRole('listitem')).toHaveLength(3)
    expect(within(recent).getAllByRole('listitem')).toHaveLength(3)
    expect(
      within(topics).getAllByText('Not enough evidence', { exact: true })
    ).toHaveLength(3)
    expect(
      within(topics).queryByText('Improving', { exact: true })
    ).not.toBeInTheDocument()
    expect(
      within(recent).getByRole('link', { name: /Completed activity 3/ })
    ).toHaveAttribute('href', '/practice?session=result-3')
    expect(
      within(recent).queryByText('Completed activity 0', { exact: true })
    ).not.toBeInTheDocument()
    expect(container.querySelectorAll('a.rr-button')).toHaveLength(1)
    expect(
      screen.getByRole('link', { name: /^Start 5 questions:/ })
    ).toHaveAttribute('href', '/rapid-rounds?count=5')
  })

  it('shows one resumable activity and directs the rest to History', () => {
    const unfinished: ResumeActivity[] = [0, 1, 2, 3].map((index) => ({
      id: `draft-${index}`,
      title: `Paused activity ${index}`,
      href: `/practice?session=draft-${index}`,
      kind: 'practice',
      detail: `Long saved checkpoint detail ${index}`,
      updatedAt: `2026-12-${String(index + 1).padStart(2, '0')}T12:00:00.000Z`,
    }))
    const { container } = render(
      <ProgressOverview attempts={[]} unfinished={unfinished} />
    )
    expect(
      screen.getByRole('heading', { name: 'Paused activity 3', exact: true })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: 'Continue: Paused activity 3',
        exact: true,
      })
    ).toHaveAttribute('href', '/practice?session=draft-3')
    expect(
      screen.queryByText('Paused activity 0', { exact: true })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText(/Long saved checkpoint detail/)
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', {
        name: 'View all unfinished (4) →',
        exact: true,
      })
    ).toHaveAttribute('href', '/progress/history#unfinished')
    expect(container.querySelectorAll('a.rr-button')).toHaveLength(1)
  })

  it('keeps destinations easy to find while leaving full controls on their own pages', () => {
    render(<ProgressOverview attempts={[]} unfinished={[]} />)
    expect(
      screen.getByRole('link', { name: 'View all topics →', exact: true })
    ).toHaveAttribute('href', '/progress/topics')
    expect(
      screen.getByRole('link', { name: 'View history →', exact: true })
    ).toHaveAttribute('href', '/progress/history')
    expect(
      screen.getByRole('link', { name: 'Your review plan →', exact: true })
    ).toHaveAttribute('href', '/practice/review')
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Export progress', exact: true })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Focused review', exact: true })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('Full-credit decisions', { exact: true })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText('Evidence and decision skills', { exact: true })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', {
        name: /Review opioids, sedation and breathing/,
      })
    ).not.toBeInTheDocument()
  })

  it('promotes a scheduled recheck when it becomes due without changing the saved review', () => {
    const pack = getRemediationPack('renal-metabolic')
    const start = Date.parse('2026-12-10T12:00:00.000Z')
    let session = newRemediationSession(pack.id, new Date(start).toISOString())
    for (let index = 0; index < pack.steps.length - 1; index++) {
      session = answerRemediationStep(
        pack.id,
        session,
        pack.steps[index]!.correct,
        new Date(start + (index + 1) * 60_000).toISOString()
      )!
    }
    expect(saveRemediationSession(pack.id, session)).toBe(true)
    const preserved = JSON.stringify(loadRemediationSession(pack.id))
    vi.useFakeTimers()
    vi.setSystemTime(new Date(Date.parse(session.dueAt!) - 1000))
    render(<ProgressOverview attempts={[]} unfinished={[]} />)
    expect(
      screen.getByRole('link', { name: /^Start 5 questions:/ })
    ).toBeInTheDocument()
    act(() => {
      vi.advanceTimersByTime(1000)
    })
    expect(
      screen.getByRole('link', {
        name: `Take the recheck: ${pack.title} recheck`,
        exact: true,
      })
    ).toHaveAttribute('href', '/review/renal-metabolic')
    expect(JSON.stringify(loadRemediationSession(pack.id))).toBe(preserved)
  })
})
