import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import UnifiedPractice from './UnifiedPractice'
import { getPracticeQuestion } from '@/lib/learning/practice-library'
import {
  PRACTICE_SESSIONS_KEY,
  readPracticeSessions,
  savePracticeSession,
} from '@/lib/learning/practice-session'
import { setLearnerScope } from '@/lib/learning/storage'
import { historyKey, readAttempts } from '@/lib/learning/attempt-history'
import { clinicalText } from '@/lib/learning/clinical-language'

const { replace } = vi.hoisted(() => ({ replace: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ replace }) }))
const current = () =>
  readPracticeSessions(localStorage.getItem(PRACTICE_SESSIONS_KEY))[0]!

beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(null)
  replace.mockClear()
})

describe('Rapid Rounds mixed-question surface', () => {
  it('offers a short mixed round without topic or feedback-style setup', async () => {
    render(
      <UnifiedPractice
        surface="rapid-rounds"
        initialCount={10}
        initialLevel="advanced"
        initialMode="guided"
        initialCollection="renal-metabolic"
      />
    )
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Rapid Rounds',
        exact: true,
      })
    ).toBeVisible()
    expect(
      screen.getByRole('button', { name: '10 questions', exact: true })
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.getByRole('button', { name: 'Advanced', exact: true })
    ).toHaveAttribute('aria-pressed', 'true')
    expect(
      screen.queryByRole('textbox', { name: 'Search practice topics' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Guided', exact: true })
    ).not.toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Start round', exact: true })
    )
    expect(current()).toMatchObject({
      surface: 'rapid-rounds',
      mode: 'check',
      collectionId: 'all',
      level: 'advanced',
    })
    expect(current().ids).toHaveLength(10)
    expect(replace).toHaveBeenCalledWith(
      '/rapid-rounds?session=' + current().id,
      { scroll: false }
    )
  })

  it('keeps answers and glossary support out of the independent round until its final result', async () => {
    render(
      <UnifiedPractice
        surface="rapid-rounds"
        initialCount={5}
        initialLevel="challenge"
      />
    )
    fireEvent.click(
      await screen.findByRole('button', { name: 'Start round', exact: true })
    )
    const first = current()
    const missed = getPracticeQuestion(first.ids[0]!, first.revision)!
    for (let index = 0; index < 5; index++) {
      await waitFor(() => expect(current().index).toBe(index))
      const session = current()
      const question = getPracticeQuestion(
        session.ids[index]!,
        session.revision
      )!
      expect(
        screen.queryByRole('heading', { name: 'Correct answer', exact: true })
      ).not.toBeInTheDocument()
      expect(
        screen.queryByRole('button', { name: /^Reference:/ })
      ).not.toBeInTheDocument()
      const chosen =
        index === 0
          ? question.options.find(
              (option) => !question.correct.includes(option.id)
            )!
          : question.options.find((option) =>
              question.correct.includes(option.id)
            )!
      fireEvent.click(
        screen.getByRole('radio', {
          name: clinicalText(chosen.text),
          exact: true,
        })
      )
      fireEvent.click(
        screen.getByRole('button', {
          name:
            index === 4
              ? /^(Submit (?:round|check)|Finish round)$/
              : 'Save and continue',
        })
      )
    }
    expect(
      await screen.findByRole('heading', { name: 'Your results', exact: true })
    ).toBeVisible()
    expect(current().complete).toBe(true)
    expect(readAttempts(localStorage.getItem(historyKey))).toHaveLength(1)
    expect(
      screen.getByRole('heading', { name: 'Your next focus', exact: true })
    ).toBeVisible()
    const topic = screen
      .getAllByRole('link', { name: /^Practice this topic/ })
      .map(
        (link) =>
          new URL(link.getAttribute('href')!, 'https://rapidrounds.example')
      )
      .find(
        (link) => link.searchParams.get('collection') === missed.collectionId
      )!
    expect(topic).toBeDefined()
    expect(topic.searchParams.get('skill')).toBeNull()
    const skill = screen
      .getAllByRole('link', { name: /^Practice this skill/ })
      .map(
        (link) =>
          new URL(link.getAttribute('href')!, 'https://rapidrounds.example')
      )
      .find((link) => link.searchParams.get('skill') === missed.skill)!
    expect(skill).toBeDefined()
    expect(['all', null]).toContain(skill.searchParams.get('collection'))
  })

  it('resumes a saved round at the exact decision and draft without another shuffle', async () => {
    const view = render(
      <UnifiedPractice
        surface="rapid-rounds"
        initialCount={5}
        initialLevel="foundation"
      />
    )
    fireEvent.click(
      await screen.findByRole('button', { name: 'Start round', exact: true })
    )
    const initial = current()
    const question = getPracticeQuestion(initial.ids[0]!, initial.revision)!
    fireEvent.click(
      screen.getByRole('radio', {
        name: clinicalText(question.options[0]!.text),
        exact: true,
      })
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Save and continue', exact: true })
    )
    const second = getPracticeQuestion(initial.ids[1]!, initial.revision)!
    const selected = second.options[1]!
    fireEvent.click(
      screen.getByRole('radio', {
        name: clinicalText(selected.text),
        exact: true,
      })
    )
    const saved = current()
    view.unmount()
    render(
      <UnifiedPractice surface="rapid-rounds" initialSessionId={saved.id} />
    )
    expect(
      await screen.findByRole('radio', {
        name: clinicalText(selected.text),
        exact: true,
      })
    ).toBeChecked()
    expect(current().ids).toEqual(saved.ids)
    expect(current().revision).toBe(saved.revision)
    expect(current().index).toBe(1)
    expect(current().answers).toEqual(saved.answers)
    expect(savePracticeSession(current())).toBe(true)
  })
})
