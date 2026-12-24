import { describe, expect, it } from 'vitest'
import { brandIntroSeenKey, createBrandIntroVisits } from './brand-intro'

function device() {
  const values = new Map<string, string>([['existing-learning-work', 'keep']])
  return {
    values,
    storage: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => {
        values.set(key, value)
      },
    },
  }
}
describe('account-scoped device introduction preference', () => {
  it('checks eligibility without consuming an account first visit', () => {
    const { storage, values } = device()
    const visits = createBrandIntroVisits(() => storage)
    expect(visits.hasSeen('owner-a')).toBe(false)
    expect(visits.hasSeen('owner-a')).toBe(false)
    expect([...values]).toEqual([['existing-learning-work', 'keep']])
    expect(visits.claim('owner-a')).toBe(true)
    expect(visits.hasSeen('owner-a')).toBe(true)
    expect(createBrandIntroVisits(() => storage).hasSeen('owner-a')).toBe(true)
    expect(visits.hasSeen('owner-b')).toBe(false)
    expect(values.has(brandIntroSeenKey('owner-b'))).toBe(false)
  })
  it('claims a new account once and preserves that choice across registry instances', () => {
    const { storage, values } = device()
    const visits = createBrandIntroVisits(() => storage)
    expect(visits.claim('owner-a')).toBe(true)
    expect(visits.claim('owner-a')).toBe(false)
    expect(createBrandIntroVisits(() => storage).claim('owner-a')).toBe(false)
    expect(values.get(brandIntroSeenKey('owner-a'))).toBe('1')
    expect(values.get('existing-learning-work')).toBe('keep')
  })
  it('gives another account its own first visit without clearing previous owners', () => {
    const { storage, values } = device()
    const visits = createBrandIntroVisits(() => storage)
    visits.remember('owner-a')
    expect(visits.claim('owner-b')).toBe(true)
    expect(visits.claim('owner-a')).toBe(false)
    expect(values.get(brandIntroSeenKey('owner-a'))).toBe('1')
    expect(values.get(brandIntroSeenKey('owner-b'))).toBe('1')
  })
  it('remembers in this tab when access to local storage is blocked', () => {
    const visits = createBrandIntroVisits(() => {
      throw new Error('blocked')
    })
    expect(visits.claim('owner-a')).toBe(true)
    expect(visits.claim('owner-a')).toBe(false)
    expect(visits.claim('owner-b')).toBe(true)
  })
  it('keeps a tab receipt when writing the device preference fails', () => {
    const visits = createBrandIntroVisits(() => ({
      getItem: () => null,
      setItem: () => {
        throw new Error('quota')
      },
    }))
    expect(visits.claim('owner-a')).toBe(true)
    expect(visits.claim('owner-a')).toBe(false)
  })
})
