import { act, fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import RemediationExperience from './RemediationExperience'
import { getRemediationPack } from '@/lib/learning/remediation-packs'
import {
  loadRemediationSession,
  answerRemediationStep,
  RECHECK_DELAY_MS,
} from '@/lib/learning/remediation-pathway'
import {
  newRemediationSession as newMedication,
  saveRemediationSession as saveMedication,
  loadRemediationSession as loadMedication,
} from '@/lib/learning/remediation'
import {
  currentLearnerScope,
  setLearnerScope,
  REMEDIATION_STORAGE_EVENT_KEY,
  hydrateLearningRecord,
  learnerStorage,
  remediationRecordKey,
  learningDataEvent,
} from '@/lib/learning/storage'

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
  setLearnerScope('a')
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-12-11T12:00:00.000Z'))
})
afterEach(() => {
  setLearnerScope(null)
  vi.useRealTimers()
})
describe('expanded focused review workflow', () => {
  it('hydrates a changed account review on the same page while preserving unrelated radio work', () => {
    const pack = getRemediationPack('renal-metabolic')
    render(<RemediationExperience packId="renal-metabolic" />)
    fireEvent.click(screen.getByRole('button', { name: 'Start review →' }))
    const selected = screen.getByRole('radio', {
      name: pack.steps[0]!.options[0]!.text,
    })
    fireEvent.click(selected)
    act(() => {
      hydrateLearningRecord('a', remediationRecordKey(pack.id, true), '[]', {
        source: 'cloud',
      })
      hydrateLearningRecord(
        'b',
        remediationRecordKey(pack.id),
        '{"private":"other-owner"}',
        { source: 'cloud' }
      )
      window.dispatchEvent(
        new CustomEvent(learningDataEvent, {
          detail: {
            owner: 'a',
            key: remediationRecordKey('cardiorespiratory-deterioration'),
            source: 'cloud',
          },
        })
      )
      hydrateLearningRecord(
        'a',
        remediationRecordKey(pack.id),
        learnerStorage('a').getItem(remediationRecordKey(pack.id)),
        { source: 'cloud' }
      )
    })
    expect(selected).toBeChecked()
    const session = loadRemediationSession(pack.id)!
    const advanced = answerRemediationStep(
      pack.id,
      session,
      pack.steps[0]!.correct
    )!
    act(() =>
      hydrateLearningRecord(
        'a',
        remediationRecordKey(pack.id),
        JSON.stringify(advanced),
        { source: 'cloud' }
      )
    )
    expect(
      screen.getByRole('heading', { name: pack.steps[1]!.prompt })
    ).toBeInTheDocument()
    expect(
      screen
        .getAllByRole('radio')
        .every((radio) => !(radio as HTMLInputElement).checked)
    ).toBe(true)
  })

  it('keeps three review checkpoints independent across pack changes and ignores another review’s storage event', () => {
    const medication = newMedication()
    expect(saveMedication(medication)).toBe(true)
    const renal = getRemediationPack('renal-metabolic')
    const view = render(<RemediationExperience packId="renal-metabolic" />)
    fireEvent.click(screen.getByRole('button', { name: 'Start review →' }))
    fireEvent.click(
      screen.getByRole('radio', { name: renal.steps[0]!.options[0]!.text })
    )
    fireEvent(
      window,
      new StorageEvent('storage', {
        key: REMEDIATION_STORAGE_EVENT_KEY(
          'a',
          'cardiorespiratory-deterioration'
        ),
      })
    )
    expect(
      screen.getByRole('radio', { name: renal.steps[0]!.options[0]!.text })
    ).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))
    view.rerender(
      <RemediationExperience packId="cardiorespiratory-deterioration" />
    )
    expect(
      screen.getByRole('button', { name: 'Start review →' })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start review →' }))
    expect(
      loadRemediationSession('cardiorespiratory-deterioration')!.answers
    ).toHaveLength(0)
    view.rerender(<RemediationExperience packId="renal-metabolic" />)
    expect(
      screen.getByRole('heading', { name: renal.steps[1]!.prompt })
    ).toBeInTheDocument()
    expect(loadRemediationSession('renal-metabolic')!.answers).toHaveLength(1)
    expect(loadMedication()).toEqual(medication)
  })
  it.each(['renal-metabolic', 'cardiorespiratory-deterioration'] as const)(
    'preserves the delayed recheck and gives a clear follow-up skill for %s',
    (packId) => {
      const pack = getRemediationPack(packId)
      render(<RemediationExperience packId={packId} />)
      fireEvent.click(screen.getByRole('button', { name: 'Start review →' }))
      for (let index = 0; index < 8; index++) {
        const step = pack.steps[index]!
        const option = step.options.find((option) =>
          index === 0 ? option.id !== step.correct : option.id === step.correct
        )!
        fireEvent.click(screen.getByRole('radio', { name: option.text }))
        fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))
        fireEvent.click(
          screen.getByRole('button', {
            name: index === 7 ? 'View next step' : 'Next decision →',
          })
        )
      }
      expect(
        screen.getByRole('heading', { name: 'Come back for a fresh check' })
      ).toBeInTheDocument()
      expect(screen.queryByRole('radio')).not.toBeInTheDocument()
      act(() => vi.advanceTimersByTime(RECHECK_DELAY_MS))
      const recheck = pack.steps[8]!
      expect(
        screen.getByRole('heading', { name: recheck.prompt })
      ).toBeInTheDocument()
      fireEvent.click(
        screen.getByRole('radio', {
          name: recheck.options.find((option) => option.id === recheck.correct)!
            .text,
        })
      )
      fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))
      fireEvent.click(
        screen.getByRole('button', { name: 'View review results' })
      )
      expect(
        screen.getByRole('heading', { name: 'One skill to revisit' })
      ).toBeInTheDocument()
      expect(screen.getByText(/does not establish mastery/)).toBeInTheDocument()
      expect(
        screen.getByRole('link', { name: 'Apply this reasoning in a case →' })
      ).toHaveAttribute(
        'href',
        packId === 'renal-metabolic'
          ? '/evolving/case-room-kidney-trend?afterReview=renal-metabolic'
          : '/evolving/case-room-respiratory-change?afterReview=cardiorespiratory-deterioration'
      )
      expect(loadRemediationSession(packId)!.answers).toHaveLength(9)
    }
  )
  it('hides the active renal review when an account changes without showing the previous answers', () => {
    const pack = getRemediationPack('renal-metabolic')
    const view = render(<RemediationExperience packId="renal-metabolic" />)
    fireEvent.click(screen.getByRole('button', { name: 'Start review →' }))
    fireEvent.click(
      screen.getByRole('radio', { name: pack.steps[0]!.options[0]!.text })
    )
    fireEvent.click(screen.getByRole('button', { name: 'Submit answer' }))
    setLearnerScope('b')
    view.rerender(<RemediationExperience packId="renal-metabolic" />)
    expect(screen.queryByText(pack.steps[0]!.takeaway)).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Start review →' })
    ).toBeInTheDocument()
  })
})
