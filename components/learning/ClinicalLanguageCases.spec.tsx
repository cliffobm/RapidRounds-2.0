import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import ClinicalCaseExperience from './ClinicalCaseExperience'
import { CasePlanBuilder, CasePlanReview } from './CasePlanBuilder'
import type {
  ClinicalCase,
  PlanCaseItem,
} from '@/lib/learning/clinical-case-types'
import { clinicalCaseSessionId } from '@/lib/learning/clinical-case-session'
import { historyKey, readAttempts } from '@/lib/learning/attempt-history'
import { learningStoragePrefix } from '@/lib/learning/sessions'
import { learningStorage, setLearnerScope } from '@/lib/learning/storage'

const story: ClinicalCase = {
  id: 'sepsis-reassessment',
  revision: 'published-language-fixture',
  title: 'Patient handover',
  topic: 'Client communication',
  summary: 'Review the patient report.',
  practiceCollectionId: 'sepsis_septic_shock',
  studyTopicId: 'sepsis-reassessment',
  reviewStatus: 'draft',
  references: [
    {
      title: 'Patient Safety Reference',
      url: 'https://example.org/patient-safety',
    },
  ],
  variants: [
    {
      id: 'v01',
      label: 'Patient report',
      patient: 'Patient Avery',
      handoff: 'The patient is ready for handover.',
      items: [
        {
          id: 'patient-item',
          skill: 'take_action',
          update: 'The patient asks who will receive the report.',
          observations: ['The patient has asked a question.'],
          prompt: 'Which patient handover should we use?',
          keyCues: ['The patient has asked a question.'],
          reasoning: 'Use the patient report to confirm the receiving team.',
          debrief: 'A patient handover includes a receiving team.',
          format: 'single',
          correct: 'patient-a',
          options: [
            {
              id: 'patient-a',
              text: 'Confirm the patient handover.',
              rationale: 'This confirms the patient report.',
            },
            {
              id: 'patient-b',
              text: 'Repeat the patient report.',
              rationale: 'Repetition alone does not confirm a receiving team.',
            },
          ],
        },
      ],
    },
  ],
}

const plan: PlanCaseItem = {
  id: 'patient-plan',
  skill: 'generate_solutions',
  update: 'Prepare the patient handover.',
  observations: [],
  prompt: 'Build the patient handover.',
  keyCues: [],
  reasoning: 'Confirm the patient report.',
  debrief: 'Review the patient handover.',
  format: 'plan',
  slots: [
    {
      id: 'patient-action',
      label: 'Patient handover',
      accepted: ['patient-a'],
      rationale: 'Confirm the patient report.',
      options: [
        {
          id: 'patient-a',
          text: 'Confirm the patient handover.',
          rationale: 'The patient report has a receiving team.',
        },
        {
          id: 'patient-b',
          text: 'Repeat the patient report.',
          rationale: 'The receiving team is not confirmed.',
        },
      ],
    },
  ],
  links: [],
  examples: [['patient-action:patient-a']],
}

beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(null)
})

describe('case terminology at the display boundary', () => {
  it('uses client and handoff in the case, answer and debrief while keeping saved IDs, scores and source citations exact', () => {
    const original = JSON.stringify(story)
    const sessionId = clinicalCaseSessionId(story)
    const key = learningStoragePrefix + sessionId
    let view = render(<ClinicalCaseExperience story={story} />)
    expect(
      screen.getByRole('heading', { name: 'Client handoff' })
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Start case' }))
    expect(
      screen.getByText('The client is ready for handoff.')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'Current client update' })
    ).toHaveTextContent('The client asks who will receive the report.')
    fireEvent.click(
      screen.getByRole('radio', { name: 'Confirm the client handoff.' })
    )
    const paused = learningStorage.getItem(key)!
    expect(JSON.parse(paused).state.selected).toEqual(['patient-a'])
    view.unmount()

    view = render(<ClinicalCaseExperience story={story} />)
    expect(
      screen.getByRole('radio', { name: 'Confirm the client handoff.' })
    ).toBeChecked()
    expect(learningStorage.getItem(key)).toBe(paused)
    fireEvent.click(screen.getByRole('button', { name: 'Finish case' }))
    expect(
      screen.getByRole('heading', { name: '100% · Case score' })
    ).toBeInTheDocument()
    expect(
      screen.getByText('Use the client report to confirm the receiving team.')
    ).toBeInTheDocument()
    expect(
      screen.getByText('A client handoff includes a receiving team.')
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Patient Safety Reference' })
    ).toHaveAttribute('href', 'https://example.org/patient-safety')
    const record = readAttempts(learningStorage.getItem(historyKey))[0]!
    expect(record.responses).toEqual([
      {
        itemId: 'patient-item',
        selected: ['patient-a'],
        assisted: false,
        skipped: false,
      },
    ])
    expect(record.credit).toEqual({ earned: 1, possible: 1 })
    expect(record.title).toBe('Patient handover')
    expect(JSON.stringify(story)).toBe(original)
    expect(clinicalCaseSessionId(story)).toBe(sessionId)
    view.unmount()
  })

  it('uses the same terminology in plan controls, assembled output and feedback without changing answer keys', () => {
    const original = JSON.stringify(plan)
    const selected = plan.examples[0]!
    const onChange = vi.fn()
    render(
      <>
        <CasePlanBuilder
          item={plan}
          answer={selected}
          disabled={false}
          onChange={onChange}
        />
        <CasePlanReview item={plan} answer={selected} />
      </>
    )
    expect(
      screen.getByRole('button', { name: '1 Client handoff' })
    ).toBeInTheDocument()
    const controls = screen.getByRole('group', { name: 'Client handoff' })
    fireEvent.click(
      within(controls).getByRole('radio', { name: 'Repeat the client report.' })
    )
    expect(onChange).toHaveBeenCalledWith(['patient-action:patient-b'])
    expect(
      screen.getByRole('region', { name: 'Your assembled plan' })
    ).toHaveTextContent('Confirm the client handoff.')
    expect(
      screen.getByRole('heading', { name: 'How your plan fits this client' })
    ).toBeInTheDocument()
    expect(screen.getByText('Confirm the client report.')).toBeInTheDocument()
    expect(
      screen.getByText('The client report has a receiving team.')
    ).toBeInTheDocument()
    expect(JSON.stringify(plan)).toBe(original)
    expect(selected).toEqual(['patient-action:patient-a'])
  })
})
