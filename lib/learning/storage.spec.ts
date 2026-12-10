import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  currentLearnerScope,
  hydrateLearningRecord,
  importDeviceLearningRecords,
  isLearningRecordKey,
  isCloudLearningRecordKey,
  learnerStorage,
  learningStorage,
  setLearnerScope,
} from './storage'
import { cloudRecordSchema } from './cloud-contract'
beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(null)
})
afterEach(() => setLearnerScope(null))
describe('owned learning cache', () => {
  it('isolates browser-only reviews, rejects cloud uploads and clears only the current owner', () => {
    const key = 'rapidrounds-remediation-v1'
    setLearnerScope('a')
    learningStorage.setItem(key, '{"owner":"a"}')
    setLearnerScope('b')
    expect(learningStorage.getItem(key)).toBeNull()
    learningStorage.setItem(key, '{"owner":"b"}')
    expect(isLearningRecordKey(key)).toBe(true)
    expect(isCloudLearningRecordKey(key)).toBe(false)
    expect(
      cloudRecordSchema.safeParse({ key, value: {}, version: 0 }).success
    ).toBe(false)
    learnerStorage('a').clear()
    expect(learnerStorage('a').getItem(key)).toBeNull()
    expect(learningStorage.getItem(key)).toBe('{"owner":"b"}')
    learnerStorage(null).setItem(key, '{"owner":null}')
    learnerStorage('b').removeItem(key)
    expect(importDeviceLearningRecords('b')).toBe(0)
    expect(learningStorage.getItem(key)).toBeNull()
  })
  it('keeps authenticated history and checkpoints separate between learners and from device history', () => {
    window.localStorage.setItem(
      'rapidrounds-attempt-history-v1',
      '["unclaimed"]'
    )
    setLearnerScope('a')
    expect(learningStorage.getItem('rapidrounds-attempt-history-v1')).toBeNull()
    learningStorage.setItem('rapidrounds-attempt-history-v1', '["a"]')
    setLearnerScope('b')
    expect(learningStorage.getItem('rapidrounds-attempt-history-v1')).toBeNull()
    learningStorage.setItem('rapidrounds-attempt-history-v1', '["b"]')
    expect(learnerStorage('a').getItem('rapidrounds-attempt-history-v1')).toBe(
      '["a"]'
    )
    expect(learnerStorage(null).getItem('rapidrounds-attempt-history-v1')).toBe(
      '["unclaimed"]'
    )
  })
  it('migrates only the signed-in learner’s already tagged pilot rounds', () => {
    window.localStorage.setItem('rr.blueprint.rounds.v1:a', '["own"]')
    window.localStorage.setItem('rr.blueprint.rounds.v1:b', '["other"]')
    expect(learnerStorage('a').getItem('rr.blueprint.rounds.v1')).toBe(
      '["own"]'
    )
    expect(learnerStorage('c').getItem('rr.blueprint.rounds.v1')).toBeNull()
    expect(learnerStorage('a').length).toBe(1)
  })
  it('requires an explicit import into the current account and preserves its existing checkpoint', () => {
    window.localStorage.setItem('rapidrounds-study-v1', '["device"]')
    setLearnerScope('a')
    hydrateLearningRecord('a', 'rapidrounds-study-v1', '["account"]')
    expect(importDeviceLearningRecords('a')).toBe(0)
    expect(learningStorage.getItem('rapidrounds-study-v1')).toBe('["account"]')
    expect(() => importDeviceLearningRecords('b')).toThrow()
    expect(currentLearnerScope()).toBe('a')
  })
  it('never includes Auth, preferences or unsent feedback in cloud learning records', () => {
    for (const key of [
      'auth-storage',
      'sb-auth-token',
      'rr.feedback.draft.v1:a',
      'rapidrounds-preferences-v1',
    ])
      expect(isLearningRecordKey(key)).toBe(false)
    expect(() => learningStorage.setItem('auth-storage', 'secret')).toThrow()
    expect(isLearningRecordKey('rapidrounds-session-v1:case:tavr')).toBe(true)
  })
})
