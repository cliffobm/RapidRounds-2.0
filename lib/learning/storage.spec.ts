import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  currentLearnerScope,
  hydrateLearningRecord,
  importDeviceLearningRecords,
  isLearningRecordKey,
  isCloudLearningRecordKey,
  learnerStorage,
  learningStorage,
  remediationRecordKey,
  REMEDIATION_STORAGE_EVENT_KEY,
  setLearnerScope,
} from './storage'
import { cloudRecordSchema } from './cloud-contract'
beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(null)
})
afterEach(() => setLearnerScope(null))
describe('owned learning cache', () => {
  it('bounds all pathway keys, keeps them browser-only and preserves the legacy medication key', () => {
    expect(remediationRecordKey('medication-safety')).toBe(
      'rapidrounds-remediation-v1'
    )
    expect(REMEDIATION_STORAGE_EVENT_KEY('tester')).toBe(
      'rr.learner.v2:tester:rapidrounds-remediation-v1'
    )
    for (const packId of [
      'medication-safety',
      'renal-metabolic',
      'cardiorespiratory-deterioration',
    ] as const)
      for (const archive of [false, true]) {
        const key = remediationRecordKey(packId, archive)
        expect(isLearningRecordKey(key)).toBe(true)
        expect(isCloudLearningRecordKey(key)).toBe(false)
        expect(
          cloudRecordSchema.safeParse({ key, value: {}, version: 0 }).success
        ).toBe(false)
        learnerStorage(null).setItem(key, 'unowned')
        learnerStorage('a').setItem(key, 'a')
        learnerStorage('b').setItem(key, 'b')
      }
    setLearnerScope('b')
    expect(importDeviceLearningRecords('b')).toBe(0)
    learnerStorage('a').clear()
    for (const packId of [
      'medication-safety',
      'renal-metabolic',
      'cardiorespiratory-deterioration',
    ] as const)
      for (const archive of [false, true]) {
        const key = remediationRecordKey(packId, archive)
        expect(learnerStorage('a').getItem(key)).toBeNull()
        expect(learnerStorage('b').getItem(key)).toBe('b')
      }
    expect(REMEDIATION_STORAGE_EVENT_KEY('a', 'renal-metabolic')).toBe(
      'rr.learner.v2:a:rapidrounds-remediation-v1:renal-metabolic'
    )
    for (const key of [
      'rapidrounds-remediation-v1:medication-safety',
      'rapidrounds-remediation-v1:unknown',
      'rapidrounds-remediation-archive-v1:renal-metabolic:other',
      'rapidrounds-remediation-v1:renal-metabolic/other',
    ])
      expect(isLearningRecordKey(key)).toBe(false)
  })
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
