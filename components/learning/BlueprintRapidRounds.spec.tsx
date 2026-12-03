import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BlueprintRapidRounds from './BlueprintRapidRounds'
import {
  rapidRounds,
  getRapidRound,
  rapidRoundRevision,
} from '@/lib/learning/rapid-rounds'
import {
  createRoundSession,
  submitRoundChoice,
  rapidRoundAttempt,
  readRoundSessions,
} from '@/lib/learning/rapid-round-session'
import { historyKey } from '@/lib/learning/attempt-history'
import { ROUND_SESSIONS_KEY } from '@/lib/learning/round-history'
import { getRoundChallenge } from '@/lib/learning/round-challenges'
vi.mock('@/store/useAuth', () => ({
  useAuth: (selector: (s: unknown) => unknown) =>
    selector({ user: { id: 'tester-a' } }),
}))
vi.mock('./ContentReview', () => ({ ContentReviewStatus: () => null }))
beforeEach(() => localStorage.clear())
afterEach(() => vi.useRealTimers())
describe('guided Rapid Round experience', () => {
  it('continues the same saved attempt after leaving an explicitly selected presentation', () => {
    render(
      <BlueprintRapidRounds
        initialRoundId="a-change-in-breathing"
        initialVariantId="v03"
      />
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Start guided round', exact: true })
    )
    const before = readRoundSessions(
      localStorage.getItem(ROUND_SESSIONS_KEY)
    )[0]!
    fireEvent.click(
      screen.getByRole('button', { name: 'Save and leave', exact: true })
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Continue saved round', exact: true })
    )
    const after = readRoundSessions(localStorage.getItem(ROUND_SESSIONS_KEY))
    expect(after).toHaveLength(1)
    expect(after[0]!.id).toBe(before.id)
    expect(after[0]!.variantId).toBe('v03')
  })
  it('restores the exact unfinished presentation, immediately saves a partial matrix, and pauses on pagehide', () => {
    const story = getRapidRound(
      'a-change-in-breathing',
      rapidRoundRevision,
      'v03'
    )!
    const s = createRoundSession(
      story.id,
      'guided',
      null,
      rapidRoundRevision,
      'v03'
    )
    localStorage.setItem(ROUND_SESSIONS_KEY, JSON.stringify([s]))
    const view = render(<BlueprintRapidRounds />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Resume round', exact: true })
    )
    const p = story.steps[0]!
    if (p.format !== 'matrix') throw Error('Matrix fixture expected')
    const row = within(
      screen.getByRole('group', { name: p.rows[0]!.text, exact: true })
    )
    fireEvent.click(row.getByRole('radio', { name: 'Prompt follow-up' }))
    // No timer advance, next-button click, or React persistence effect is needed.
    let saved = readRoundSessions(localStorage.getItem(ROUND_SESSIONS_KEY))[0]!
    expect(saved.id).toBe(s.id)
    expect(saved.variantId).toBe('v03')
    expect(saved.selected).toEqual(['0:urgent'])
    act(() => window.dispatchEvent(new Event('pagehide')))
    expect(
      screen.getByRole('region', { name: 'Round paused' })
    ).toBeInTheDocument()
    saved = readRoundSessions(localStorage.getItem(ROUND_SESSIONS_KEY))[0]!
    expect(saved.paused).toBe(true)
    view.unmount()
    render(<BlueprintRapidRounds />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Resume round', exact: true })
    )
    expect(
      within(
        screen.getByRole('group', { name: p.rows[0]!.text, exact: true })
      ).getByRole('radio', { name: 'Prompt follow-up' })
    ).toBeChecked()
    expect(
      readRoundSessions(localStorage.getItem(ROUND_SESSIONS_KEY))[0]!.id
    ).toBe(s.id)
  })
  it('keeps optional challenge drafts and first responses when reopened without changing the completed credit', () => {
    const story = rapidRounds[0]!
    let s = createRoundSession(story.id, 'independent')
    for (const p of story.steps)
      s = submitRoundChoice({
        ...s,
        selected:
          p.format === 'choice'
            ? [p.correct]
            : p.rows.map((r) => `${r.id}:${r.urgent ? 'urgent' : 'monitor'}`),
      })
    localStorage.setItem(ROUND_SESSIONS_KEY, JSON.stringify([s]))
    const view = render(<BlueprintRapidRounds initialSessionId={s.id} />)
    fireEvent.click(
      screen.getByRole('button', { name: 'Try a challenge question' })
    )
    let saved = readRoundSessions(localStorage.getItem(ROUND_SESSIONS_KEY))[0]!
    const challenge = getRoundChallenge(saved.challengeId!)!,
      wrong = challenge.options.find((o) => o.id !== challenge.correct)!
    fireEvent.click(
      screen.getByRole('radio', { name: wrong.text, exact: true })
    )
    view.unmount()
    render(<BlueprintRapidRounds initialSessionId={s.id} />)
    expect(
      screen.getByRole('radio', { name: wrong.text, exact: true })
    ).toBeChecked()
    fireEvent.click(
      screen.getByRole('button', { name: 'Explore the challenge' })
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Revisit this challenge' })
    )
    fireEvent.click(
      screen.getByRole('radio', {
        name: challenge.options.find((o) => o.id === challenge.correct)!.text,
        exact: true,
      })
    )
    fireEvent.click(
      screen.getByRole('button', { name: 'Explore the challenge' })
    )
    saved = readRoundSessions(localStorage.getItem(ROUND_SESSIONS_KEY))[0]!
    expect(saved.challengeFirst).toBe(wrong.id)
    expect(saved.answers).toEqual(s.answers)
    expect(saved.completedAt).toBe(s.completedAt)
    expect(
      screen.getByText(/4 of 4 answered prompts fully matched/)
    ).toBeInTheDocument()
  })
  it('reopens original responses after the recent round checkpoint has expired', () => {
    const story = rapidRounds[0]!
    let s = createRoundSession(story.id, 'independent')
    for (const p of story.steps)
      s = submitRoundChoice({
        ...s,
        selected:
          p.format === 'choice'
            ? [p.correct]
            : p.rows.map((r) => `${r.id}:${r.urgent ? 'urgent' : 'monitor'}`),
      })
    localStorage.setItem(historyKey, JSON.stringify([rapidRoundAttempt(s)]))
    render(<BlueprintRapidRounds initialSessionId={s.id} />)
    expect(
      screen.getByRole('heading', {
        name: 'Take the next connection with you.',
      })
    ).toBeInTheDocument()
    expect(
      screen.getByText(/4 of 4 answered prompts fully matched/)
    ).toBeInTheDocument()
  })
  it('lets the learner continue after an incorrect response and preserves the first choice in the debrief', () => {
    const story = rapidRounds.find(
      (r) => r.id === 'comfortable-or-too-sedated'
    )!
    render(
      <BlueprintRapidRounds initialRoundId={story.id} initialVariantId="v01" />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Start guided round' }))
    for (let i = 0; i < 4; i++) {
      const p = story.steps[i]!
      if (p.format !== 'choice') throw Error('Choice fixture expected')
      fireEvent.click(
        screen.getByRole('radio', { name: p.options[i === 0 ? 1 : 0]!.text })
      )
      fireEvent.click(
        screen.getByRole('button', { name: 'Explore this decision' })
      )
      expect(screen.getByRole('status')).toHaveTextContent(
        i === 0 ? 'Let’s connect the clues.' : 'That fits the situation.'
      )
      fireEvent.click(
        screen.getByRole('button', {
          name: i === 3 ? 'Take your takeaway' : 'Next patient update',
        })
      )
    }
    expect(
      screen.getByRole('heading', {
        name: 'Take the next connection with you.',
      })
    ).toBeInTheDocument()
    expect(screen.queryByText(/failed|ground zero/i)).not.toBeInTheDocument()
    expect(
      screen.getByText(/3 of 4 answered prompts fully matched/)
    ).toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('button', { name: 'Try the clue challenge' })
    )
    const alternative = story.workshop!.alternatives[0]!
    fireEvent.click(screen.getByLabelText(alternative.label))
    fireEvent.click(screen.getByLabelText('Challenges it'))
    fireEvent.change(screen.getByRole('textbox'), {
      target: {
        value:
          'A new fall in respiratory rate after a dose change would make me reassess ventilation and alertness.',
      },
    })
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Compare with the authored reasoning',
      })
    )
    expect(screen.getByText('Compare your reasoning')).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toBeDisabled()
    expect(
      screen.getByText(/3 of 4 answered prompts fully matched/)
    ).toBeInTheDocument()
  })
  it('requires every matrix row and gives explicit partial-credit feedback', () => {
    render(
      <BlueprintRapidRounds
        initialRoundId={rapidRounds[0]!.id}
        initialVariantId="v01"
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Start guided round' }))
    expect(
      screen.getByRole('button', { name: 'Explore this decision' })
    ).toBeDisabled()
    const matrix = screen.getByRole('group', {
      name: rapidRounds[0]!.steps[0]!.prompt,
    })
    const radios = within(matrix).getAllByRole('radio', {
      name: 'No acute change',
    })
    radios.forEach((r) => fireEvent.click(r))
    fireEvent.click(
      screen.getByRole('button', { name: 'Explore this decision' })
    )
    expect(
      screen.getByText(
        '1 of 4 classifications match. Each row contributes equally to this prompt.'
      )
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Next patient update' })
    ).toBeEnabled()
  })
  it('holds explanations until an independent round is complete', () => {
    const story = rapidRounds.find(
      (r) => r.id === 'comfortable-or-too-sedated'
    )!
    render(
      <BlueprintRapidRounds initialRoundId={story.id} initialVariantId="v01" />
    )
    fireEvent.click(screen.getByRole('radio', { name: /Independent round/ }))
    fireEvent.click(
      screen.getByRole('button', { name: 'Start independent round' })
    )
    const first = story.steps[0]!
    if (first.format !== 'choice') throw Error('Choice fixture expected')
    fireEvent.click(screen.getByRole('radio', { name: first.options[0]!.text }))
    fireEvent.click(screen.getByRole('button', { name: 'Save decision' }))
    expect(screen.queryByText(first.brief)).not.toBeInTheDocument()
    expect(
      screen.getByRole('group', { name: story.steps[1]!.prompt })
    ).toBeInTheDocument()
  })
  it('pauses the active timer while a tester writes feedback', () => {
    vi.useFakeTimers({
      toFake: ['setInterval', 'clearInterval', 'Date', 'performance'],
    })
    render(
      <BlueprintRapidRounds
        initialRoundId={rapidRounds[0]!.id}
        initialVariantId="v01"
      />
    )
    fireEvent.click(screen.getByRole('button', { name: 'Start guided round' }))
    expect(screen.queryByText('Active time 0:00')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Show elapsed time' }))
    act(() => vi.advanceTimersByTime(2000))
    expect(screen.getByText('Active time 0:02')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Flag this item' }))
    act(() => vi.advanceTimersByTime(5000))
    expect(screen.getByText('Active time 0:02')).toBeInTheDocument()
    expect(
      screen.getByText('Clock paused while writing feedback')
    ).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    act(() => vi.advanceTimersByTime(1000))
    expect(screen.getByText('Active time 0:03')).toBeInTheDocument()
  })
})
