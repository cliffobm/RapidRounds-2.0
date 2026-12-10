import { describe, expect, it } from 'vitest'
import type { AttemptRecord } from './attempt-history'
import { learningAttemptBatch } from './cloud-contract'

describe('item-evidence upload bounds', () => {
  it('preserves order and leaves larger catch-up records for the next bounded upload', () => {
    const pending = Array.from(
      { length: 60 },
      (_, i) => ({ id: String(i), title: 'x'.repeat(25_000) }) as AttemptRecord
    )
    const first = learningAttemptBatch(pending)
    expect(first.length).toBeGreaterThan(0)
    expect(first.length).toBeLessThan(50)
    expect(JSON.stringify(first).length).toBeLessThanOrEqual(600_000)
    const second = learningAttemptBatch(pending.slice(first.length))
    expect([...first, ...second]).toEqual(
      pending.slice(0, first.length + second.length)
    )
    expect(pending).toHaveLength(60)
  })
  it('caps small requests at fifty attempts', () => {
    expect(
      learningAttemptBatch(
        Array.from(
          { length: 60 },
          (_, i) => ({ id: String(i) }) as AttemptRecord
        )
      )
    ).toHaveLength(50)
  })
})
