import { describe, expect, it } from 'vitest'
import { compileQuestionV2 } from '@/lib/cjis/question-v2'
import published from './archives/practice-2026-12-21.json'
import { clinicalText } from './clinical-language'
import {
  DECEMBER_21_PRACTICE_LIBRARY_REVISION,
  PRACTICE_LIBRARY_REVISION,
  getPracticeQuestion,
} from './practice-library'
import { acuteCareQualityQuestions } from './quality-banks/acute-care'
import { contentRevision } from './sessions'

const itemId =
  'v2-ac-anaphylaxis-mods-trauma-sedation-advanced-recurrent-airway-symptoms-after-apparent-recovery'

describe('clarified recurrent anaphylaxis question', () => {
  it('makes the stopped exposure explicit and treats recurrent airway and circulation compromise promptly', () => {
    const draft = acuteCareQualityQuestions.find((item) => item.id === itemId)!
    const canonical = compileQuestionV2(draft)
    const current = getPracticeQuestion(itemId)!
    expect(canonical.revision).toBe('2026-12-22.1')
    expect(current.revision).toBe('2.0:2026-12-22.1')
    expect(current.context).toBe(canonical.scenario)
    expect(current.context).toContain('IV antibiotic infusion')
    expect(current.context).toContain('stopped and has not been restarted')
    expect(current.context).toContain('Forty minutes later')
    expect(current.context).toContain('86/54 mmHg')
    expect(current.context).not.toMatch(
      /infusion trigger|remained disconnected/
    )
    const best = current.options.find((option) =>
      current.correct.includes(option.id)
    )!
    expect(best.text).toMatch(/intramuscular epinephrine per protocol/)
    expect(best.text).toMatch(/support airway and circulation/)
    expect(best.explanation).toMatch(
      /airway edema, vasodilation and capillary leakage/
    )
    expect(best.explanation).toMatch(/does not prevent a later recurrence/)
    for (const distractor of current.options.filter(
      (option) => !current.correct.includes(option.id)
    )) {
      expect(distractor.explanation).toMatch(/epinephrine/)
    }
  })

  it('preserves the original question and answer key for published attempts', () => {
    const archived = published.find((item) => item.id === itemId)!
    const old = getPracticeQuestion(
      itemId,
      DECEMBER_21_PRACTICE_LIBRARY_REVISION
    )!
    const current = getPracticeQuestion(itemId)!
    expect(published).toHaveLength(340)
    expect('practice-1:' + contentRevision(published)).toBe(
      'practice-1:3e2b6b53'
    )
    expect(PRACTICE_LIBRARY_REVISION).not.toBe(
      DECEMBER_21_PRACTICE_LIBRARY_REVISION
    )
    expect(old).toEqual(archived)
    expect(old.revision).toBe('2.0:2026-12-06.1')
    expect(old.context).toContain(
      'the infusion trigger has remained disconnected'
    )
    expect(old.correct).toEqual(['C'])
    expect(old.options.find((option) => option.id === 'C')!.text).toBe(
      'Reactivate the anaphylaxis response and reassess airway and perfusion'
    )
    expect(current.context).not.toBe(old.context)
  })

  it('clarifies historical display wording without inventing an antibiotic or rewriting the stored edition', () => {
    const old = getPracticeQuestion(
      itemId,
      DECEMBER_21_PRACTICE_LIBRARY_REVISION
    )!
    const original = JSON.stringify(old)
    const display = clinicalText(old.context)
    expect(display).toContain(
      'the infusion suspected of causing the reaction has remained stopped'
    )
    expect(display).not.toContain('infusion trigger')
    expect(display).not.toContain('antibiotic')
    expect(clinicalText(display)).toBe(display)
    expect(JSON.stringify(old)).toBe(original)
  })
})
