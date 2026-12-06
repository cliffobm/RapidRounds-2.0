// Legacy prototype route; local data only. Editorial revisions require clinical review.
export const mixedPracticeData = {
  scenarios: [
    {
      id: 'mixed-1',
      title: 'Mixed Practice Session',
      setting: 'Various Clinical Settings',
      chiefComplaint: 'Multiple clinical scenarios for comprehensive practice',
      presentingSymptoms: ['Various symptoms across different systems'],
      history:
        'This is a mixed practice session combining questions from different clinical areas.',
      patientInfo: {
        name: 'Practice Patient',
        age: 45,
        gender: 'female',
        allergies: ['None known'],
        medications: ['Various as needed'],
        medicalHistory: ['Multiple conditions for practice'],
      },
      vitalSigns: {
        heartRate: 80,
        bloodPressure: { systolic: 120, diastolic: 80 },
        temperature: 98.6,
        respiratoryRate: 16,
        oxygenSaturation: 98,
        painLevel: 3,
      },
      labResults: {
        'Various Labs': {
          value: 'Normal',
          unit: 'range',
          normal: true,
          critical: false,
        },
      },
      urgency: 'routine',
    },
  ],
  questions: [
    {
      id: 'mixed-q1',
      type: 'multiple_choice',
      question:
        'A 65-year-old arrives with new central chest pressure and diaphoresis. The initial airway, breathing and circulation assessment has been completed; the patient is alert and hemodynamically stable. The acute chest-pain pathway has been activated. Which investigation should the nurse arrange promptly to identify an acute ischemic ECG pattern?',
      options: [
        {
          id: 'a',
          text: 'Await the first troponin result before recording an ECG',
        },
        { id: 'b', text: 'Obtain a 12-lead ECG' },
        {
          id: 'c',
          text: 'Use continuous rhythm monitoring instead of a 12-lead tracing',
        },
        {
          id: 'd',
          text: 'Arrange an exercise stress test before a resting ECG',
        },
      ],
      correctAnswers: ['b'],
      explanation:
        'Obtain a prompt 12-lead ECG alongside ongoing assessment and the activated chest-pain pathway. The stem establishes that the initial ABC assessment is complete; it does not imply that an ECG takes priority over resuscitation in an unstable patient.',
      rationale: {
        hint: 'Distinguish a diagnostic 12-lead recording from a rhythm-monitor display.',
        full: 'A 12-lead ECG can identify an ischemic pattern that changes the urgent treatment pathway. Do not wait for troponin before recording it; a rhythm monitor does not replace the diagnostic tracing, and exercise testing is inappropriate during suspected ACS. A normal initial ECG does not exclude ACS, so clinical reassessment and further testing continue.',
      },
      points: 15,
    },
    {
      id: 'mixed-q2',
      type: 'multi_select',
      question:
        'Which of the following are signs of respiratory distress? (Select all that apply)',
      options: [
        { id: 'a', text: 'Tachypnea' },
        { id: 'b', text: 'Cyanosis' },
        { id: 'c', text: 'Use of accessory muscles' },
        { id: 'd', text: 'Comfortable, unlabored breathing at the usual rate' },
      ],
      correctAnswers: ['a', 'b', 'c'],
      explanation:
        'Tachypnea, cyanosis, and use of accessory muscles are all signs of respiratory distress.',
      rationale: {
        hint: 'Consider what the body does when it cannot get enough oxygen.',
        full: 'Tachypnea and accessory-muscle use indicate increased respiratory effort; central cyanosis may indicate inadequate oxygenation and requires urgent assessment. Comfortable breathing at the usual rate does not itself indicate distress. A slow pulse can occur with severe hypoxia and must be assessed in context rather than dismissed as an unrelated problem.',
      },
      points: 20,
    },
    {
      id: 'mixed-q3',
      type: 'multiple_choice',
      question:
        'An adult with diabetes is awake, cooperative and able to swallow safely. Capillary glucose is 45 mg/dL, and no initial treatment has been given. Which immediate action best follows the hypoglycemia pathway?',
      options: [
        {
          id: 'a',
          text: 'Offer a high-fat snack and recheck at the next meal',
        },
        {
          id: 'b',
          text: 'Give 15 g of fast-acting carbohydrate and recheck glucose in 15 minutes',
        },
        {
          id: 'c',
          text: 'Repeat the glucose in 15 minutes before starting treatment',
        },
        {
          id: 'd',
          text: 'Give a usual meal and rely on symptom relief without rechecking glucose',
        },
      ],
      correctAnswers: ['b'],
      explanation:
        'Because the adult is awake and can swallow safely, give fast-acting carbohydrate promptly and recheck glucose in 15 minutes using the local hypoglycemia pathway. Do not delay treatment for another measurement or rely on symptom relief alone.',
      rationale: {
        hint: 'Remember the "Rule of 15" for hypoglycemia treatment.',
        full: 'Rapid carbohydrate absorption is needed; a high-fat snack or an ordinary meal is less suitable for initial correction. Recheck glucose after 15 minutes and repeat treatment if still low according to the local pathway. Reduced alertness, inability to swallow or failure to recover requires urgent help and the appropriate non-oral treatment pathway; do not give oral carbohydrate when swallowing is unsafe.',
      },
      points: 18,
    },
  ],
}
