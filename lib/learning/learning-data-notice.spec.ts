import { describe, expect, it } from 'vitest'
import {
  learningSavingExplanation,
  type LearningSavingState,
} from './learning-data-notice'

describe('saving explanations follow the actual delivery state', () => {
  it('does not describe a device-only session as account saving', () => {
    expect(
      learningSavingExplanation({ state: 'device', reviewState: 'device' })
    ).toContain('will not automatically appear in another browser')
  })

  it('distinguishes ordinary account saving from device-only focused reviews', () => {
    const partial = learningSavingExplanation({
      state: 'saved',
      reviewState: 'device',
    })
    const complete = learningSavingExplanation({
      state: 'saved',
      reviewState: 'saved',
    })
    expect(partial).toContain('Focused reviews currently remain on this device')
    expect(complete).toContain(
      'checkpoints and focused reviews are saved to your account'
    )
  })

  it.each([
    'loading',
    'saving',
    'offline',
    'conflict',
  ] as LearningSavingState[])(
    'never declares pending or divergent %s work delivered',
    (state) => {
      const explanation = learningSavingExplanation({
        state,
        reviewState: state,
      })
      expect(explanation).not.toContain('are saved to your account')
      expect(explanation).not.toContain('saved on this device only')
    }
  )

  it('does not hide a record-level failure behind an otherwise saved state', () => {
    expect(
      learningSavingExplanation({
        state: 'saved',
        reviewState: 'saved',
        needsAttention: true,
      })
    ).toContain('some records need attention')
  })

  it.each([
    'loading',
    'saving',
    'offline',
    'conflict',
  ] as LearningSavingState[])(
    'does not declare focused review %s work saved when ordinary work has synced',
    (reviewState) => {
      const explanation = learningSavingExplanation({
        state: 'saved',
        reviewState,
      })
      expect(explanation).toContain('focused reviews have not finished syncing')
      expect(explanation).not.toContain(
        'checkpoints and focused reviews are saved'
      )
    }
  )
})
