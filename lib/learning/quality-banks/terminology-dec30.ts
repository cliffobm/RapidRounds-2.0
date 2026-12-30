import type {
  ChoiceDraftV2,
  DistractorErrorV2,
  QuestionDraftV2,
} from '@/lib/cjis/question-v2'

// Bounded language and rationale review of the three photographed items.
// These remain formative drafts; editorial review is not clinical approval.
const yes = (
  text: string,
  explanation: string,
  cues: number[]
): ChoiceDraftV2 => ({ text, explanation, cues })
const no = (
  text: string,
  explanation: string,
  plausible: string,
  error: DistractorErrorV2,
  cues: number[]
): ChoiceDraftV2 => ({ text, explanation, plausible, error, cues })

const references = {
  perioperativeOsa:
    'https://www.asahq.org/~/media/sites/asahq/files/public/resources/standards-guidelines/practice-guidelines-for-the-perioperative-management-of-patients-with-obstructive-sleep-apnea.pdf',
  ecg: 'https://www.heart.org/en/health-topics/heart-attack/diagnosing-a-heart-attack/electrocardiogram',
  acs: 'https://www.heartfoundation.org.au/for-professionals/acs-guideline?tab=2',
  sepsis:
    'https://sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026',
  urinaryObstruction:
    'https://uroweb.org/guidelines/urolithiasis/chapter/guidelines',
}

type Revision = Partial<
  Omit<QuestionDraftV2, 'id' | 'correct' | 'revision'>
> & {
  correct: QuestionDraftV2['correct']
}

const revisions: Record<string, Revision> = {
  'v2-progress-med-opioid-osa-wake-sleep-response': {
    correct: 0,
    topic: 'Respiratory safety after opioid analgesia',
    scenario:
      "A postoperative client with obstructive sleep apnea became unusually sedated after opioid analgesia. Opioid exposure is reduced and a regional analgesic technique now provides acceptable pain relief. While awake, the client converses normally, breathes 16 times/min and has an oxygen saturation (SpO2) of 96% without supplemental oxygen. During sleep, loud snoring alternates with pauses in airflow despite continued chest and abdominal effort, and SpO2 briefly falls until the client awakens. The client's prescribed home continuous positive airway pressure (CPAP) device is not yet in use. The client remains in a monitored area while the anesthesia team reviews the breathing pattern and pain-management plan.",
    cues: [
      'Obstructive sleep apnea with recent opioid-related sedation',
      'Reduced opioid exposure and regional analgesia with acceptable pain relief',
      'Normal conversation, respiratory rate 16/min and SpO2 96% while awake without supplemental oxygen',
      'Snoring, pauses in airflow despite breathing effort and falling SpO2 during sleep',
      'Prescribed home CPAP not yet in use',
    ],
    question:
      "How should the nurse interpret the client's response to the revised pain-management plan?",
    options: [
      yes(
        'Pain control and awake breathing improved, but recurring obstruction during sleep still requires close monitoring and review of prescribed CPAP.',
        "Normal awake breathing does not establish respiratory safety because airway obstruction and falling oxygen saturation continue during sleep. Sleep reduces upper-airway muscle tone, while residual opioid effects may impair breathing and arousal. CPAP uses continuous pressure to help keep the upper airway open. Continue close respiratory assessment and prescribed monitoring, report the sleep-related events, and clarify the anesthesia team's CPAP and analgesic plan before reducing observation.",
        [0, 1, 2, 3, 4]
      ),
      no(
        'Pain control and awake breathing improved, so normal awake observations can determine when routine postoperative monitoring is appropriate.',
        'The awake assessment shows improvement, but it does not capture the recurring airway obstruction during sleep. Normal SpO2 during conversation cannot establish that less intensive observation is appropriate when the client falls asleep again.',
        'The client is alert, comfortable and breathing at a normal rate during the awake assessment.',
        'premature_closure',
        [1, 2, 3]
      ),
      no(
        'Breathing resumes with arousal, so the ease of awakening is more useful than sleep-related SpO2 drops when deciding respiratory monitoring needs.',
        'Awakening can reopen the airway without resolving the tendency to obstruct during the next period of sleep. Ease of arousal is useful, but the repeated pauses in airflow and oxygen drops remain important evidence of unresolved risk.',
        'Each observed episode improves when the client awakens.',
        'cue_misinterpretation',
        [0, 2, 3]
      ),
      no(
        'Regional analgesia reduced opioid exposure, so focus on the CPAP plan and assess sleep-related events separately from the revised analgesic plan.',
        'Regional analgesia can reduce systemic opioid requirements, but it does not show that effects of earlier opioid doses have ended. Review the sleep-related events alongside both the CPAP plan and continuing analgesic needs rather than separating the airway and medication assessments.',
        'Regional analgesia has improved pain control while reducing systemic opioid exposure.',
        'outdated_data',
        [0, 1, 3, 4]
      ),
    ],
    reasoning: [
      'Compare the response to the pain-management changes while awake and during sleep',
      'Integrate continuing airway obstruction with recent opioid exposure and untreated sleep apnea',
      'Anticipate recurrence during sleep before reducing respiratory observation',
    ],
    conflict:
      'Pain relief and awake observations improve while airway obstruction and oxygen drops recur during sleep.',
    anticipation:
      'Continue prescribed monitoring and obtain anesthesia review of the observed events, CPAP use and analgesic plan before reducing observation.',
    uncertainty:
      'These observations do not determine how much residual opioid effect remains or whether sleep apnea explains every respiratory event.',
    debrief:
      'Evaluate breathing in the state where the problem occurs. Better pain control and a reassuring awake assessment do not establish safe sleep when airflow pauses and oxygen drops continue; connect those observations to the monitoring, CPAP and medication plans.',
    referenceUrls: [references.perioperativeOsa],
  },
  'v2-cv-ami-f1': {
    correct: 0,
    topic: 'Possible myocardial ischemia without chest pain',
    setting: 'Adult emergency department',
    scenario:
      "Morgan presents to the emergency department after nausea and jaw pressure began while climbing stairs. The discomfort persists at rest. Morgan's skin is cool and sweaty. Morgan describes the sensation as indigestion and reports no chest pain.",
    cues: [
      'Jaw pressure began with exertion and persists at rest',
      'Nausea and cool, sweaty skin despite no chest pain',
    ],
    question:
      'Which initial assessment should the nurse prioritize for possible myocardial ischemia?',
    options: [
      yes(
        'Obtain a prompt 12-lead electrocardiogram (ECG).',
        "Exertional jaw pressure with nausea and sweating can signal myocardial ischemia without chest pain, so obtain a 12-lead ECG promptly. An ECG records the heart's electrical activity from 12 leads; ST-segment and T-wave changes can help identify ischemia and guide urgent treatment. In emergency assessment for suspected acute coronary syndrome (ACS), obtain and arrange qualified interpretation of the ECG within 10 minutes of presentation. A normal first ECG does not exclude ACS: persistent symptoms require continued assessment, serial ECGs and high-sensitivity cardiac troponin testing through the clinical pathway.",
        [0, 1]
      ),
      no(
        'Perform a focused abdominal assessment for indigestion.',
        'Nausea and a description of indigestion can suggest gastrointestinal disease, but the exertional onset, ongoing jaw pressure and sweating also fit myocardial ischemia. An abdominal assessment may contribute to the evaluation; it should not delay the ECG.',
        'The client describes nausea and indigestion rather than chest pain.',
        'misprioritization',
        [0, 1]
      ),
      no(
        'Assess jaw movement and check for dental tenderness.',
        'A jaw or dental disorder may cause localized discomfort, but it does not adequately explain the exertional onset with nausea and sweating. Prioritize an ECG before pursuing a localized jaw explanation for the full symptom pattern.',
        'Jaw pressure can arise from a dental or temporomandibular disorder.',
        'cue_misinterpretation',
        [0, 1]
      ),
      no(
        'Obtain lying and standing blood pressure measurements.',
        'Orthostatic measurements investigate symptoms linked to standing, such as postural dizziness or syncope; neither is described here. A routine blood pressure is part of the initial assessment, but standing measurements do not address the time-sensitive ischemic concern.',
        'Cool, sweaty skin can prompt an assessment for reduced circulating volume.',
        'misprioritization',
        [0, 1]
      ),
    ],
    reasoning: [
      'Recognize an ischemic symptom pattern and prioritize a prompt 12-lead ECG',
    ],
    debrief:
      "Assess the whole symptom pattern rather than the client's label of indigestion. Myocardial ischemia can occur without chest pain; the ECG looks for electrical changes, while serial assessment and troponin testing help evaluate ACS when the first tracing is nondiagnostic.",
    referenceUrls: [references.ecg, references.acs],
  },
  'v2-ncjmm-sepsis-advanced-source-after-pressure': {
    correct: 1,
    topic: 'Septic shock with increasing norepinephrine requirements',
    scenario:
      'Pat has septic shock from infection behind a urinary obstruction and is awaiting urgent drainage of the affected kidney. Mean arterial pressure (MAP) is now 67 mmHg, compared with 55 mmHg earlier, but the norepinephrine infusion dose has doubled over the last hour to maintain it. Lactate falls from 4.9 to 4.2 mmol/L and the temperature is lower. Flank pain persists, urine output remains low and Pat is less attentive. The urology and critical-care teams have not yet been told about the increased norepinephrine dose or the change in attention.',
    cues: [
      'Infected urinary obstruction awaiting urgent kidney drainage',
      'MAP 67 mmHg now requires twice the earlier norepinephrine infusion dose',
      'Lactate decreases from 4.9 to 4.2 mmol/L but remains elevated',
      'Temperature is lower',
      'Persistent flank pain and low urine output',
      'Reduced attention and no update to the urology or critical-care team',
    ],
    question:
      'Which update and request should the nurse prioritize when contacting the urology and critical-care teams?',
    options: [
      no(
        'Report persistent flank pain and the lower temperature; request a revised comfort plan while continuing the scheduled preparation for drainage.',
        'Pain relief matters, but it does not address the increasing norepinephrine requirement or reduced attention. Ongoing infection behind an obstruction needs urgent team reassessment and drainage planning while comfort measures continue.',
        'Persistent pain can increase distress while the team prepares for drainage.',
        'misprioritization',
        [0, 1, 3, 4, 5]
      ),
      yes(
        'Report the doubled norepinephrine dose, low urine output and reduced attention; request immediate reassessment and coordinated urgent drainage of the infected kidney.',
        'A MAP of 67 mmHg achieved with twice the norepinephrine dose does not establish recovery when urine output remains low and attention worsens. Norepinephrine raises vascular tone and can improve the measured pressure while the underlying infection and organ dysfunction persist. Here, source control means urgently draining urine trapped behind the obstruction, in addition to antimicrobial treatment. Communicate the infusion-dose trend, MAP, urine output and mental status to both teams now, continue prescribed resuscitation and monitoring, and prepare for their coordinated drainage plan within nursing scope.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Report that MAP reached 67 mmHg; request review of the blood pressure target and infusion orders before reconsidering the scheduled timing of drainage.',
        'Checking the prescribed pressure target and infusion orders is appropriate, but the current MAP conceals the increase in medication needed to maintain it. Low urine output and reduced attention already justify urgent reassessment of the whole trajectory and drainage plan; that communication should not wait for a separate target review.',
        'The latest MAP is near the commonly used initial target for septic shock.',
        'cue_misinterpretation',
        [0, 1, 4, 5]
      ),
      no(
        'Report the falling lactate and temperature; request another lactate measurement before reconsidering the scheduled timing of drainage of the infected kidney.',
        'A repeat lactate can help follow the response, but a modest fall does not outweigh the higher norepinephrine dose, low urine output and reduced attention. Antimicrobials do not relieve the obstruction; waiting for another isolated laboratory result would delay communication needed for urgent drainage planning.',
        'Lactate and temperature are improving after treatment began.',
        'misprioritization',
        [0, 1, 2, 3, 4, 5]
      ),
    ],
    reasoning: [
      'Interpret MAP alongside the norepinephrine dose needed to maintain it',
      'Integrate persistent low urine output and worsening attention with the unresolved infected obstruction',
      'Communicate deterioration and coordinate urgent team reassessment without waiting for another isolated marker',
    ],
    conflict:
      'MAP, lactate and temperature improve while the norepinephrine requirement rises and organ-function findings worsen.',
    anticipation:
      'Report the full trend now and continue prescribed monitoring and resuscitation while urology and critical care coordinate urgent drainage and safe transfer.',
    uncertainty:
      'These findings do not prove that obstruction is the sole cause of worsening shock or determine which drainage technique is appropriate.',
    debrief:
      'Report the blood pressure together with the norepinephrine dose required to maintain it. A better pressure does not by itself mean better perfusion; integrate urine output, attention and the infected obstruction, then seek timely reassessment and coordinated drainage.',
    referenceUrls: [references.sepsis, references.urinaryObstruction],
  },
}

export const DECEMBER_30_LANGUAGE_REVISION = '2026-12-30.1'
export const december30LanguageQuestionIds = Object.keys(revisions)

export function applyDecember30LanguageReview(
  draft: QuestionDraftV2
): QuestionDraftV2 {
  const patch = revisions[draft.id]
  if (!patch) return draft
  if (patch.correct !== draft.correct)
    throw new Error(
      `${draft.id}: the bounded language review must preserve its keyed position`
    )
  const { correct: _unchangedKey, ...changes } = patch
  return { ...draft, ...changes, revision: DECEMBER_30_LANGUAGE_REVISION }
}
