import { describe, expect, it } from 'vitest'
import { clinicalText } from './clinical-language'

describe('clinical language at the presentation boundary', () => {
  it('uses client consistently while retaining capitalization and possessives', () => {
    expect(
      clinicalText(
        'Patient handover: the patient’s plan and patients’ needs. PATIENTS.'
      )
    ).toBe('Client handoff: the client’s plan and clients’ needs. CLIENTS.')
    expect(
      clinicalText("A patient's outpatient plan includes inpatient follow-up.")
    ).toBe("A client's outpatient plan includes inpatient follow-up.")
  })

  it('corrects the inpatient respiratory emergency option without changing the source', () => {
    const original = Object.freeze({
      id: 'cardiorespiratory-review-urgent-breathing-response',
      correct: 'B',
      text: 'Activate the emergency response and assess and support airway and breathing within training and protocol.',
    })
    expect(clinicalText(original.text)).toBe(
      'Activate the rapid response team and assess and support the client’s airway and breathing within your scope of practice.'
    )
    expect(original.text).toContain('within training and protocol')
    expect(original.correct).toBe('B')
    expect(original.id).toBe(
      'cardiorespiratory-review-urgent-breathing-response'
    )
  })

  it('does not substitute a rapid response team for cardiac arrest or community emergency activation', () => {
    for (const text of [
      'Activate the emergency response system and begin CPR.',
      'Call 911 and obtain an AED.',
      'Activate the cardiac arrest team for this pulseless patient.',
    ]) {
      expect(clinicalText(text)).not.toContain('rapid response')
    }
    expect(
      clinicalText(
        'Activate the cardiac arrest team for this pulseless patient.'
      )
    ).toBe('Activate the cardiac arrest team for this pulseless client.')
  })

  it('preserves established PCA and patient–ventilator terms and embedded URLs', () => {
    const link = 'https://example.org/patient-resources/handovers?patient=1'
    const source = `The patient uses patient-controlled analgesia (PCA); assess patient–ventilator synchrony. ${link}`
    expect(clinicalText(source)).toBe(
      `The client uses patient-controlled analgesia (PCA); assess patient–ventilator synchrony. ${link}`
    )
    expect(
      clinicalText('PATIENT-CONTROLLED ANALGESIA; Patient controlled analgesia')
    ).toBe('PATIENT-CONTROLLED ANALGESIA; Patient controlled analgesia')
    expect(clinicalText(link)).toBe(link)
  })

  it('clarifies narrow blood-gas wording without changing expired-gas or alveolar-gas terminology', () => {
    expect(
      clinicalText('Review the arterial gas and repeat gas assessment.')
    ).toBe('Review the arterial blood gas and repeat blood gas measurement.')
    expect(
      clinicalText(
        'Compare arterial and expired gas trends and the alveolar gas equation.'
      )
    ).toBe(
      'Compare arterial and expired gas trends and the alveolar gas equation.'
    )
    expect(
      clinicalText(
        'The gas and clinical change are concordant and answer a problem oximetry cannot measure.'
      )
    ).toBe(
      'The blood gas results and change in alertness indicate worsening ventilation, which pulse oximetry does not measure.'
    )
  })

  it('uses clear alertness language without treating stimulation as a sustained recovery', () => {
    expect(
      clinicalText(
        'A brief arousal response and reduced arousal require reassessment.'
      )
    ).toBe(
      'A brief return of alertness and reduced alertness require reassessment.'
    )
    expect(clinicalText('Arousal can transiently improve breathing.')).toBe(
      'Increased alertness can temporarily improve breathing.'
    )
    expect(
      clinicalText(
        'Transfer with continuous oximetry and oxygen after the initial arousal response'
      )
    ).toBe(
      'Transfer with continuous oximetry and oxygen after the initial return of alertness'
    )
    expect(clinicalText('New poor arousal with slow, shallow breathing')).toBe(
      'New difficulty waking with slow, shallow breathing'
    )
  })

  it('is idempotent and leaves clinical findings, units and scoring tokens intact', () => {
    const examples = [
      'Activate the emergency response and assess and support airway and breathing within training and protocol.',
      'Patients’ handovers include arterial gas results and repeat gas assessment.',
      'Partial arousal after opioid reversal; the patient uses patient-controlled analgesia.',
      'A brief arousal response and difficult arousal coexist with shallow respirations at 10/min.',
      'PaCO₂ 58 mmHg, pH 7.28; a pulse is present. A, B, C, D.',
      '',
    ]
    for (const source of examples) {
      const result = clinicalText(source)
      expect(clinicalText(result)).toBe(result)
    }
    expect(clinicalText(examples[4]!)).toBe(examples[4])
  })

  it('describes each neurologic cue by its clinical role rather than an abstract category label', () => {
    const labels = [
      'New focal neurologic evidence',
      'Check for a reversible alternative',
      'Historical information that predates the change',
    ]
    expect(labels.map(clinicalText)).toEqual([
      'Supports current neurologic deterioration',
      'Helps exclude an alternative cause',
      'Provides historical context',
    ])
    expect(labels[0]).toBe('New focal neurologic evidence')
  })

  it('clarifies the reviewed case phrases without changing gas exchange or other gas results', () => {
    const changes = [
      [
        'Activate the urgent deterioration response, reassess airway and breathing, and report the GCS trend.',
        'Activate the rapid response team, assess and support the client’s airway and breathing within your scope of practice, and report the GCS trend.',
      ],
      [
        'The gas results favor chronic carbon dioxide retention.',
        'The blood gas results favor chronic carbon dioxide retention.',
      ],
      [
        'Confirm repeat-gas timing and review gas exchange.',
        'Confirm repeat blood gas timing and review gas exchange.',
      ],
      [
        'Improvement is multidomain but incomplete.',
        'Several findings have improved, but recovery is incomplete.',
      ],
      [
        'Consider the multidomain evidence.',
        'Consider the combined clinical findings.',
      ],
      [
        'Output remains part of multidomain assessment.',
        'Output remains part of assessment of circulation and organ function.',
      ],
      [
        'Maintain multidomain perfusion assessment.',
        'Maintain assessment of circulation and organ function.',
      ],
      [
        'This closes the multidomain perfusion loop.',
        'This checks perfusion across mental status, skin findings and urine output.',
      ],
    ]
    for (const [source, result] of changes) {
      expect(clinicalText(source!)).toBe(result)
      expect(clinicalText(result!)).toBe(result)
    }
    expect(clinicalText('Review the expired gas results.')).toBe(
      'Review the expired gas results.'
    )
  })
})
