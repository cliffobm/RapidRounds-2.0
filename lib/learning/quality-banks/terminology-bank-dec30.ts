import type { ChoiceDraftV2, QuestionDraftV2 } from '@/lib/cjis/question-v2'

// Bounded terminology edits after the December 30 learner screenshots.
// Standard clinical terms remain available; the edits name the treatment,
// observation or recipient when generic shorthand obscured the decision.
// This is editorial review, not independent clinical approval or calibration.
type WordingPatch = Partial<
  Pick<
    QuestionDraftV2,
    | 'scenario'
    | 'question'
    | 'cues'
    | 'reasoning'
    | 'debrief'
    | 'conflict'
    | 'referenceUrls'
  >
> & {
  choices?: Partial<
    Record<0 | 1 | 2 | 3, Partial<Pick<ChoiceDraftV2, 'text' | 'explanation'>>>
  >
}

const revisions: Record<string, WordingPatch> = {
  'v2-cv-ami-c1': {
    choices: {
      0: {
        explanation:
          'A repeat troponin contributes to assessment, but blood sampling should not delay a repeat 12-lead ECG during recurrent chest pressure. New ECG changes may identify evolving ischemia while symptoms are present.',
      },
    },
  },
  'v2-cv-ami-a4': {
    question:
      "Which reassessment takes priority as Riley's perfusion worsens despite less chest discomfort and improved ST elevation?",
  },
  'v2-cv-sepsis-c4': {
    scenario:
      'A client with sepsis remains tachycardic after initial resuscitation and antimicrobials. Imaging now identifies an obstructed, infected urinary collecting system. Treatment is still needed to maintain blood pressure. The fever has fallen slightly. The nurse is preparing an urgent handoff.',
    cues: [
      'Persistent illness after initial antimicrobial treatment',
      'Obstructed, infected urinary collecting system on imaging',
      'Treatment is still needed to maintain blood pressure',
      'Slightly improved fever',
    ],
    choices: {
      0: {
        text: 'Urgent urology assessment for drainage of the infected urinary obstruction.',
        explanation:
          'An infected urinary collecting system that cannot drain can sustain sepsis despite antimicrobials. The obstruction and continuing need for blood-pressure treatment make urgent urology assessment for drainage a priority. A lower temperature does not show that the obstruction has been relieved.',
      },
    },
    reasoning: [
      'Connect the continuing need for blood-pressure treatment with the newly identified infected obstruction.',
      'Prioritize assessment for drainage rather than waiting for fever to improve further.',
    ],
    referenceUrls: [
      'https://uroweb.org/guidelines/urolithiasis/chapter/guidelines',
    ],
  },
  'v2-cv-sepsis-a1': {
    question:
      'How should the nurse interpret falling lactate and a target blood pressure when urine output, alertness and breathing are worsening?',
    choices: {
      2: {
        text: 'Reassess organ perfusion, fluid tolerance and the infection source while reviewing the vasopressor and oxygen needs.',
        explanation:
          'The blood-pressure target is being reached with a vasopressor, while new confusion, mottling and low urine output raise concern for inadequate organ perfusion. Rising oxygen needs after a positive fluid balance also require assessment for fluid intolerance. Review these changes together before reducing treatment or giving more fluid; the lower lactate alone does not establish recovery.',
      },
    },
    cues: [
      'Septic shock under active treatment',
      'Falling lactate',
      'Blood-pressure target reached while receiving a vasopressor',
      'Falling urine output',
      'Increasing confusion and mottling',
      'Rising oxygen requirement',
      'Positive fluid balance',
    ],
  },
  'v2-cv-sepsis-a2': {
    cues: [
      'Increasing vasopressor requirement after surgery',
      'Prompt antimicrobial administration',
      'Falling temperature',
      'New drainable infected collection',
      'Persistent lactate elevation',
      'Low urine output',
      'Earlier note of adequate source control',
    ],
    choices: {
      3: {
        explanation:
          'A lower temperature does not establish control of the infection when the vasopressor dose is rising and urine output remains low. The new collection needs urgent reassessment even though one symptom has improved.',
      },
    },
  },
  'v2-cr-pancreas-f4': {
    debrief:
      'Reaching the oxygen-saturation target after oxygen is added does not explain the new breathlessness. Report that the client now needs supplemental oxygen, how much is being delivered and how breathing has changed from baseline.',
    reasoning: [
      'Recognize new breathlessness and a new need for supplemental oxygen.',
    ],
  },
  'v2-cr-fever-a3': {
    choices: {
      0: {
        text: 'Support ventilation and urgently report the new unilateral weakness while following the local protocol for suspected opioid-induced respiratory depression.',
      },
    },
  },
  'v2-cr-fever-a4': {
    scenario:
      'A client with suspected meningococcal illness is awaiting a lumbar puncture. A purpuric rash is spreading rapidly and systolic blood pressure has fallen from 112 to 84 mmHg. The client is increasingly confused with cool limbs. Platelet and coagulation results are pending. Blood samples have already been obtained. The clinician preparing to perform the lumbar puncture asks whether preparation can continue.',
  },
  'v2-cr-pancreas-f1': {
    scenario:
      'A client with acute pancreatitis has vomited repeatedly. Their mouth is dry and they feel thirsty. The nurse begins a fluid-balance assessment. They ask about the amount lost through vomiting.',
  },
  'v2-cr-pancreas-a2': {
    choices: {
      1: {
        text: 'Request urgent assessment of the new abdominal findings and organ dysfunction, including possible complications from increased pressure inside the abdomen.',
      },
    },
  },
  'v2-cr-pancreas-a5': {
    choices: {
      2: {
        text: 'Compare breathing and oxygen needs, kidney-function trends, dizziness during activity and oral intake with baseline before changing the level of care.',
      },
    },
  },
  'v2-cr-skin-c2': {
    choices: {
      2: {
        text: 'Activate the emergency response for suspected anaphylaxis and stop the antibiotic infusion.',
      },
    },
  },
  'v2-cr-skin-a2': {
    choices: {
      2: {
        text: 'The absence of gas on imaging supports completing the uncomplicated cellulitis pathway before requesting further review.',
        explanation:
          'The absence of gas on imaging does not rule out a deeper, rapidly progressing infection. It does not explain the increasing pain, spreading tenderness and tachypnea.',
      },
    },
  },
  'v2-cr-skin-a5': {
    choices: {
      2: {
        text: 'Arrange urgent assessment for possible acute compartment syndrome, including review of the cast and neurovascular findings.',
      },
    },
  },
  'v2-cr-abdomen-a4': {
    choices: {
      3: {
        text: 'Support airway and ventilation, call for help and follow the opioid-induced respiratory depression protocol; reassess the abdomen after stabilizing breathing.',
      },
    },
  },
  'v2-cr-nutrition-a4': {
    scenario:
      'An adult with capacity to make decisions about nutrition support has inadequate oral intake during a prolonged illness. The team proposes temporary tube feeding, but the client wants to discuss burdens and alternatives first. Their family asks the nurse to proceed today because they fear further weakness. The client accurately explains the likely benefits and risks and is not in an immediate emergency. There are several clinically reasonable options for nutrition support. The nurse is planning the next conversation.',
    choices: {
      0: {
        explanation:
          'Family concern does not authorize proceeding with an intervention when the adult has capacity to make this decision and requests further discussion. Informed consent must be obtained before the intervention.',
      },
    },
  },
  'v2-med-a1': {
    scenario:
      'A postoperative adult receives an opioid after another sedating medicine. The client is on supplemental oxygen and saturation remains within the prescribed range. Over thirty minutes the client becomes harder to arouse, with shallow, slow breaths and pauses. The pulse oximeter shows a clear, consistent waveform. The last pain score was improved. The nurse is deciding whether the saturation supports the current plan.',
    choices: {
      3: {
        explanation:
          'The pulse-oximeter signal is reliable, and the worsening breathing and responsiveness already indicate risk. Checking saturation at another site cannot exclude hypoventilation and should not postpone airway and breathing support.',
      },
    },
  },
  'v2-assess-a-fast': {
    scenario:
      'A client is reassessed after a road collision. The initial focused assessment with sonography for trauma (FAST) showed no free intraperitoneal fluid. Over 30 minutes heart rate rises and blood pressure falls despite initial resuscitation. The client develops pelvic and lower-back pain, while external bleeding is controlled. An early hemoglobin result is near baseline. The trauma team is returning to the bedside.',
  },
  'v2-genetics-a-negative': {
    scenario:
      'A 42-year-old has a negative hereditary cancer panel without an established familial variant. Their sibling developed colorectal cancer at 38. Over six weeks the client has developed intermittent rectal bleeding, changed bowel habits and unintentional weight loss. Hemoglobin has fallen from 13.1 to 10.2 g/dL, although blood pressure is stable and there is no brisk current bleeding. A fecal immunochemical test (FIT) obtained last month was below the local referral threshold. A genetics appointment is six weeks away, and the client asks to postpone further assessment until that visit.',
  },
  'v2-genetics-f-consent': {
    scenario:
      'An adult with capacity to decide about genetic testing attends an appointment. The client says a relative booked the test and expects it to be completed today. The client says they do not understand what the result could mean. A sample kit is ready on the desk.',
    choices: {
      3: {
        explanation:
          "Family input may be helpful with permission, but consent must reflect the adult's own understanding and voluntary choice. A relative cannot provide that consent on behalf of an adult who has capacity to make the testing decision.",
      },
    },
  },
  'v2-genetics-c-privacy': {
    choices: {
      3: {
        explanation:
          "A family discussion can be useful, but the parent's confirmation does not establish the adult's voluntary consent and may reinforce the pressure already described. The adult has capacity to make this testing decision.",
      },
    },
  },
  'v2-medtox-lithium-illness-plan': {
    choices: {
      3: {
        text: 'Agree on fluids, consistent salt intake and when to contact the clinical team during illness.',
      },
    },
  },
  'v2-medtox-opioid-benzodiazepine-exposure': {
    scenario:
      'An adult is scheduled to receive an opioid for a painful bedside procedure. The admission record lists no sedatives, but the client now reports taking a usual home clonazepam dose two hours earlier. The client is alert with respirations of 16 breaths/min and has no current hypoxemia. The team performing the bedside procedure is reviewing medication exposure before administration.',
  },
  'v2-ncjmm-neuro-advanced-perfusion-after-osmotherapy': {
    scenario:
      'A ventilated client with severe traumatic brain injury has an ordered intracranial pressure and perfusion management plan. Before prescribed osmotherapy, mean arterial pressure was 86 mmHg and intracranial pressure was 24 mmHg. Afterwards intracranial pressure falls to 21 mmHg, but mean arterial pressure falls to 65 mmHg and urine output rises sharply. Oxygenation and ventilator settings are unchanged, and no new sedative was given. Another osmotherapy dose is listed as available if intracranial pressure rises again.',
    choices: {
      1: {
        text: 'Reassess the fall in estimated cerebral perfusion pressure before giving further osmotherapy.',
      },
    },
  },
  'v2-ncjmm-sepsis-challenge-source-control': {
    scenario:
      'Jordan has received antimicrobials for an intra-abdominal infection. CT now identifies a drainable abscess and the medical team requests a consultation to assess drainage of the abscess. Over the next hour abdominal tenderness persists, urine output falls and heart rate increases. Blood pressure remains 108/66 mmHg and the next antimicrobial dose is due later in the shift.',
    choices: {
      0: {
        text: 'Report the falling urine output and rising heart rate and expedite the consultation to assess drainage.',
      },
      2: {
        text: 'Expedite analgesia and fluid-balance review while keeping the planned consultation timing.',
      },
    },
  },
  'v2-ncjmm-sepsis-challenge-screening-limit': {
    scenario:
      'Alex is admitted with a probable kidney infection and normally manages independently. Alex is now confused, with a respiratory rate of 20 breaths/min and systolic blood pressure of 108 mmHg. The documented quick Sequential Organ Failure Assessment (qSOFA) score is one. During the same hour, urine output falls to 10 mL and lactate is 3.6 mmol/L.',
  },
  'v2-cr-leg-f5': {
    scenario:
      'A client develops sudden chest pain that worsens with breathing and new breathlessness. The pulse oximeter reads 97% while the client is breathing room air, without supplemental oxygen. The client asks whether that reading rules out a blood clot in the lung. The nurse is explaining the ongoing assessment.',
    cues: [
      'Sudden pain with breathing and new breathlessness',
      'Oxygen saturation 97% without supplemental oxygen',
    ],
    question:
      'What should the nurse explain about this oxygen-saturation reading?',
    choices: {
      0: {
        explanation:
          'A pulse oximeter estimates how much hemoglobin in the blood is carrying oxygen. A normal reading can occur with pulmonary embolism, so it does not rule out a clot. The sudden symptoms still need assessment using the clinical findings, risk factors and appropriate diagnostic pathway.',
      },
    },
    debrief:
      'Oxygen saturation describes one part of the current assessment. It does not show whether blood flow through the lungs is blocked, so a normal value cannot rule out pulmonary embolism.',
  },
  'v2-cr-leg-a3': {
    choices: {
      0: {
        text: 'Escalate the worsening perfusion and rising oxygen requirement without waiting for hypotension.',
      },
      3: {
        text: 'Increase supplemental oxygen and use the next saturation value as the principal measure of recovery.',
        explanation:
          'A better saturation after more oxygen does not establish improved circulation. Increasing tachycardia, confusion, cool skin and low urine output still need urgent reassessment for worsening cardiopulmonary compromise.',
      },
    },
  },
  'v2-assess-f-heel': {
    scenario:
      'An adult with dark skin has limited mobility and has remained in bed. They report a newly sore heel. The heel feels warmer and firmer than the opposite side. The skin is intact and there is no obvious bright redness. The nurse is performing the scheduled skin assessment.',
  },
  'v2-assess-c-skin': {
    cues: [
      'Diffuse irritation follows moisture exposure.',
      'A distinct painful area lies over the sacrum.',
      'The sacral change persists after pressure relief.',
      'The client has spent most of the day in bed despite receiving barrier skin care.',
    ],
  },
  'v2-ac-pulm-template-advanced-new-pleuritic-pain-during-pneumonia-treatment':
    {
      scenario:
        'A client being treated for pneumonia had gradually improving fever and cough. Today the client develops abrupt chest pain that worsens with breathing and a new oxygen requirement. Heart rate rises to 126 beats/min and the client nearly faints while transferring. The chest radiograph has not substantially changed. The client has limited mobility and has remained in bed; one calf is newly swollen.',
    },
  'v2-ac-pulm-template-challenge-improved-saturation-at-greater-oxygen-support':
    {
      scenario:
        'A client with pneumonia had an oxygen saturation of 91% on low-flow oxygen. Two hours later saturation is 95%, but oxygen delivery has been increased substantially. Respiratory rate has risen and the client cannot finish a sentence. A handoff describes the breathing as improved.',
      question: 'Which correction should the nurse make to the handoff?',
      cues: [
        'Higher oxygen-saturation reading',
        'Substantially increased oxygen delivery',
        'Rising respiratory rate',
        'Cannot finish a sentence',
      ],
      choices: {
        2: {
          explanation:
            'The higher saturation was achieved by giving more oxygen while respiratory rate and speech worsened. That combination indicates worsening respiratory function, rather than recovery, and warrants prompt clinical reassessment.',
        },
      },
      debrief:
        'Report the saturation together with the oxygen device, setting and change in breathing. A better reading on substantially more oxygen can conceal deterioration.',
    },
  'v2-assess-c-transfusion': {
    choices: {
      3: {
        text: 'Stop the transfusion, assess and support breathing, and call for urgent clinical review under the suspected transfusion reaction protocol.',
        explanation:
          "New breathlessness and falling oxygen saturation during transfusion may signal a serious reaction. Stop the transfusion and assess and support airway, breathing and circulation within scope of practice. Obtain urgent clinical assistance, activating the rapid response team according to the client's condition and local criteria, and follow the suspected transfusion reaction protocol. Heart failure may suggest fluid overload, but absent rash or fever does not exclude other serious reactions.",
      },
    },
  },
  'v2-progress-cr-high-flow-hidden-work': {
    scenario:
      'A client with pneumonia is receiving high-flow nasal oxygen. Over an hour, the fraction of inspired oxygen (FiO2) is increased from 0.40 (40%) to 0.70 (70%) to maintain the prescribed oxygen-saturation target. Saturation is now 94%, but respiratory rate increases from 26 to 38 breaths/min. The client uses neck muscles to breathe, appears exhausted and can speak only a few words at a time. Blood pressure remains near baseline while the critical care team reviews the response.',
    choices: {
      1: {
        text: 'The client needs more oxygen and is working harder to breathe, so the maintained saturation does not demonstrate recovery.',
      },
    },
  },
  'v2-progress-cr-aspiration-evolving-support': {
    conflict:
      'Oxygen saturation initially improves after airway clearance, but oxygen requirements and breathing effort subsequently rise without another aspiration event.',
  },
  'v2-med-a5': {
    debrief:
      'Evaluate medication education by how the plan will work at home. The client or support person must be able to follow the schedule, the home organizer must reflect the current medicines, and the community pharmacy must have the same start-and-stop instructions.',
  },
  'v2-progress-med-amiodarone-withdrawal-persistence': {
    debrief:
      'When a medicine leaves the body slowly, symptoms may persist after it is stopped. Lack of rapid improvement neither rules out a medication effect nor proves it is the cause; follow the respiratory findings and assess other possible causes.',
  },
}

export const DECEMBER_30_BANK_TERMINOLOGY_REVISION = '2026-12-30.1'
export const december30BankTerminologyIds = Object.keys(revisions)

export function applyDecember30BankTerminologyReview(
  draft: QuestionDraftV2
): QuestionDraftV2 {
  const patch = revisions[draft.id]
  if (!patch) return draft
  const { choices, referenceUrls, ...wording } = patch
  const options = choices
    ? (draft.options.map((option, index) => ({
        ...option,
        ...choices[index as 0 | 1 | 2 | 3],
      })) as QuestionDraftV2['options'])
    : draft.options
  return {
    ...draft,
    ...wording,
    options,
    ...(referenceUrls
      ? {
          referenceUrls: [
            ...new Set([...(draft.referenceUrls ?? []), ...referenceUrls]),
          ],
        }
      : {}),
    revision: DECEMBER_30_BANK_TERMINOLOGY_REVISION,
  }
}
