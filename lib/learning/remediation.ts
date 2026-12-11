import { z } from 'zod'
import type { PillarId } from './pillars'
import { contentRevision } from './sessions'
import { currentLearnerScope, learnerStorage, learningStorage } from './storage'

export const REMEDIATION_KEY = 'rapidrounds-remediation-v1'
export const REMEDIATION_ARCHIVE_KEY = 'rapidrounds-remediation-archive-v1'
export const RECHECK_DELAY_MS = 24 * 60 * 60 * 1000

export type RemediationStep = {
  id: string
  phase: 'diagnostic' | 'focused' | 'priority' | 'transfer' | 'recheck'
  topicId: 'medication-safety'
  skill: PillarId
  level: 'foundation' | 'challenge' | 'advanced'
  context: string
  prompt: string
  options: { id: string; text: string; explanation: string }[]
  correct: string
  takeaway: string
  sources: string[]
}

// Original educational drafts. Source mapping and qualified-review status are
// recorded in cjis/MEDICATION-REMEDIATION-SOURCES.md. No medication doses are taught.
const steps: RemediationStep[] = [
  {
    id: 'med-review-breathing-change',
    phase: 'diagnostic',
    topicId: 'medication-safety',
    skill: 'recognize_cues',
    level: 'foundation',
    context:
      'Morgan is recovering from abdominal surgery and received IV morphine 30 minutes ago. Earlier, Morgan was alert with a respiratory rate of 16/min. During rounds, the nurse reports four updates.',
    prompt: 'Which update needs the most immediate bedside reassessment?',
    options: [
      {
        id: 'A',
        text: 'Pain remains 6/10 when Morgan coughs, although Morgan is comfortable at rest and speaking normally.',
        explanation:
          'Pain with coughing can limit deep breathing and needs an analgesia plan. It does not carry the same immediate risk as a new reduction in arousal together with markedly slow breathing.',
      },
      {
        id: 'B',
        text: 'Morgan repeatedly falls asleep mid-sentence, needs repeated stimulation, and is breathing slowly at 8/min.',
        explanation:
          'Opioids can suppress brainstem responsiveness to carbon dioxide and reduce ventilation. New difficult arousal plus slow breathing after morphine warrants prompt bedside assessment; do not assume the patient is simply resting after pain relief.',
      },
      {
        id: 'C',
        text: 'Morgan becomes briefly lightheaded on standing, then is alert again when lying down with blood pressure near baseline.',
        explanation:
          'Postural symptoms merit a perfusion and medication assessment, fall precautions and assistance. The new slow breathing and reduced responsiveness are the more immediate priority among these updates.',
      },
      {
        id: 'D',
        text: 'Morgan has new nausea after the dose and has stopped drinking, but remains awake with the usual breathing pattern.',
        explanation:
          'Nausea and reduced intake may be opioid-related and can affect recovery. They need review, but the currently preserved arousal and breathing make the respiratory change the more urgent finding.',
      },
    ],
    correct: 'B',
    takeaway:
      'Assess arousal and breathing together. Opioid-related suppression of the drive to ventilate can emerge as unusual sleepiness and slower, shallower breathing before a reassuring monitor number changes.',
    sources: ['fda-morphine-2026'],
  },
  {
    id: 'med-review-kidney-change',
    phase: 'diagnostic',
    topicId: 'medication-safety',
    skill: 'analyze_cues',
    level: 'foundation',
    context:
      'Morgan has received the same prescribed IV morphine regimen since yesterday. Creatinine has risen from 0.9 to 2.2 mg/dL and urine output has fallen. The nurse now notices greater and more prolonged drowsiness after each dose. The team asks how the same prescription could be producing a different response.',
    prompt: 'Which explanation best connects the new findings?',
    options: [
      {
        id: 'A',
        text: 'Postoperative sleep debt is becoming more apparent as pain relief allows Morgan to rest longer after each dose.',
        explanation:
          'Rest may increase as pain improves, but it does not adequately account for the new prolonged dose-related drowsiness alongside worsening kidney function. Reassess altered drug exposure as well as other causes.',
      },
      {
        id: 'B',
        text: 'Morphine is mainly metabolized in the liver, making the kidney change a less likely explanation for its prolonged effects.',
        explanation:
          'Hepatic metabolism is relevant, but it does not make the kidney change unimportant. Morphine produces renally eliminated metabolites, including active morphine-6-glucuronide; their accumulation can prolong opioid effects.',
      },
      {
        id: 'C',
        text: 'Reduced renal elimination can prolong exposure to morphine’s active metabolite, increasing effects despite the unchanged morphine regimen.',
        explanation:
          'Renal impairment changes morphine pharmacokinetics and can allow active morphine-6-glucuronide to accumulate. Morphine-3-glucuronide is not equivalent to that active opioid metabolite. An unchanged prescription therefore does not guarantee unchanged effect.',
      },
      {
        id: 'D',
        text: 'Renal clearance changes would affect exposure gradually, making the current drowsiness more consistent with the usual peak response to each dose.',
        explanation:
          'The usual timing of a peak does not establish usual exposure. Kidney function can change during acute illness, and repeated doses may have a longer effect; the new duration and severity should guide reassessment.',
      },
    ],
    correct: 'C',
    takeaway:
      'Hepatic metabolism and renal excretion are different processes. Morphine is largely metabolized in the liver, but renal accumulation of its active metabolite can change the response to an unchanged regimen.',
    sources: ['fda-morphine-2026', 'fda-m6g-pharmacology'],
  },
  {
    id: 'med-review-oxygen-ventilation',
    phase: 'focused',
    topicId: 'medication-safety',
    skill: 'analyze_cues',
    level: 'challenge',
    context:
      'Morgan is receiving oxygen at 2 L/min. SpO₂ remains 98%, but breathing is shallow at 7/min and Morgan is difficult to keep awake. Capnography shows a usable waveform with a rising end-tidal CO₂ trend. A colleague suggests that the saturation shows breathing is adequate.',
    prompt:
      'Which interpretation best connects the bedside findings with the monitor readings?',
    options: [
      {
        id: 'A',
        text: 'Oxygenation is maintained, but the slow shallow breathing, reduced arousal and CO₂ trend raise concern for inadequate ventilation.',
        explanation:
          'Supplemental oxygen can preserve saturation while reduced effective alveolar ventilation impairs carbon dioxide removal. The capnography trend supports the bedside concern; it does not directly establish the arterial CO₂ value or replace clinical assessment.',
      },
      {
        id: 'B',
        text: 'A capnography sampling problem is the leading explanation for the CO₂ rise, with saturation the more dependable guide to the opioid response.',
        explanation:
          'Checking the device and sampling signal is appropriate. Here, the trend agrees with slow shallow breathing and reduced arousal, so a possible technical problem should not displace urgent patient assessment.',
      },
      {
        id: 'C',
        text: 'Pain-related splinting is the leading explanation for shallow breathing, with maintained saturation supporting an analgesia-focused reassessment.',
        explanation:
          'Pain can limit breath depth, but the combination of slow rate and difficult arousal after morphine makes ventilatory impairment a more immediate concern. Reassess analgesia after addressing the breathing risk.',
      },
      {
        id: 'D',
        text: 'A pulmonary gas-exchange problem is the leading concern, with the oxygen-delivery response more useful initially than the slow breathing pattern.',
        explanation:
          'Pulmonary complications remain possible, but oxygenation and ventilation provide different information. Increasing oxygen or relying on saturation cannot resolve the concern about inadequate air movement and carbon dioxide clearance.',
      },
    ],
    correct: 'A',
    takeaway:
      'SpO₂ describes oxygenation, not carbon dioxide clearance. Interpret capnography with the actual breathing pattern, arousal and signal quality; a good saturation on oxygen cannot establish adequate ventilation.',
    sources: ['apsf-monitoring', 'aha-opioid-2025'],
  },
  {
    id: 'med-review-regimen-reassessment',
    phase: 'focused',
    topicId: 'medication-safety',
    skill: 'generate_solutions',
    level: 'challenge',
    context:
      'The team has responded to Morgan’s breathing change. Morgan is now awake with adequate breathing, but kidney function remains below baseline. Another morphine dose is due under the existing order. Pain is returning with movement, and the nurse is discussing the next dose with the prescriber and pharmacist.',
    prompt:
      'Which request best addresses the new risk while maintaining a plan for pain relief?',
    options: [
      {
        id: 'A',
        text: 'Request a longer morphine interval with the same dose, using pain recurrence and the current awake assessment to guide the next administration.',
        explanation:
          'Changing an interval may be part of a revised prescription, but a brief awake assessment and recurring pain do not establish safe exposure. The preceding breathing event and changing elimination require a broader medication and monitoring review.',
      },
      {
        id: 'B',
        text: 'Request a smaller morphine dose while preserving the interval, using the pain score and routine respiratory observations to balance ongoing analgesia and risk.',
        explanation:
          'A lower dose may ultimately be appropriate, but selecting one change in isolation does not address accumulating effects, other sedatives or the intensity of monitoring after a ventilatory event. Agree on the full plan with the prescribing team.',
      },
      {
        id: 'C',
        text: 'Request oral analgesia to reduce rapid peaks, using improved pain and a spot respiratory rate to decide when routine monitoring can resume.',
        explanation:
          'Route and peak concentration matter, but changing route does not by itself resolve metabolite accumulation or prove respiratory recovery. Pain relief and a single rate are insufficient criteria for returning to routine observation.',
      },
      {
        id: 'D',
        text: 'Request an individualized analgesic and monitoring plan using cumulative exposure, kidney function, prior breathing response and other sedatives before the next opioid.',
        explanation:
          'The team should review recent exposure and current clearance, then agree an analgesic strategy that treats pain with explicit arousal and ventilation checks. This may include adjusted opioid use and other appropriate pain measures; it is not a nurse-selected dose change.',
      },
    ],
    correct: 'D',
    takeaway:
      'Treat the pain and the changed medication risk together. A dose, interval or route change needs an agreed rationale and monitoring plan; current wakefulness alone does not erase a preceding breathing event.',
    sources: ['fda-morphine-2026', 'apsf-monitoring'],
  },
  {
    id: 'med-review-rescue-priority',
    phase: 'priority',
    topicId: 'medication-safety',
    skill: 'take_action',
    level: 'challenge',
    context:
      'During a later assessment, Morgan cannot be awakened and has a definite pulse. Respirations are shallow at 4/min after an opioid dose. A second nurse is at the bedside and emergency equipment is available.',
    prompt: 'Which response should the team initiate now?',
    options: [
      {
        id: 'A',
        text: 'Prioritize obtaining and giving naloxone while the second nurse provides oxygen and watches for a respiratory response before assisted ventilation.',
        explanation:
          'Naloxone is important, but inadequate breathing already requires support. Oxygen delivery and waiting for reversal cannot substitute for ventilation; the available team can support breathing while obtaining and administering the antagonist.',
      },
      {
        id: 'B',
        text: 'Activate emergency help and support airway and ventilation now, while the second nurse prepares and gives naloxone under the emergency protocol.',
        explanation:
          'With a definite pulse and ineffective breathing, trained ventilation support and emergency activation should proceed immediately. Naloxone can address the opioid component in parallel; do not interrupt or postpone support to obtain it.',
      },
      {
        id: 'C',
        text: 'Position the airway, provide oxygen and obtain an urgent blood gas, using the measured gas impairment to decide whether assisted ventilation is required.',
        explanation:
          'A blood gas can guide subsequent care, but clinical evidence of ineffective breathing and unresponsiveness is sufficient to act now. Testing must not become a prerequisite for airway and breathing support.',
      },
      {
        id: 'D',
        text: 'Begin chest compressions with ventilations for suspected arrest while the second nurse activates emergency help and prepares naloxone under the protocol.',
        explanation:
          'The case explicitly establishes a definite pulse, so the immediate problem is ineffective breathing rather than confirmed cardiac arrest. Support ventilation and reassess circulation; if the pulse is lost, follow the cardiac-arrest pathway.',
      },
    ],
    correct: 'B',
    takeaway:
      'A pulse-present respiratory emergency needs immediate breathing support. Coordinate trained airway/ventilation care, emergency activation and naloxone without waiting for a test or antidote response.',
    sources: ['aha-opioid-2025', 'aha-adult-bls-2025'],
  },
  {
    id: 'med-review-recurrent-sedation',
    phase: 'priority',
    topicId: 'medication-safety',
    skill: 'evaluate_outcomes',
    level: 'challenge',
    context:
      'Morgan became alert and breathed 14/min after naloxone and supportive care. Forty minutes later, Morgan again drifts off and is breathing shallowly at 7/min. No additional opioid has been administered, and SpO₂ is 97% on oxygen. The team is reassessing and supporting breathing at the bedside.',
    prompt:
      'Which working explanation best fits the recurrence and should remain central to the reassessment?',
    options: [
      {
        id: 'A',
        text: 'A new pulmonary complication such as aspiration is now the leading explanation, since the earlier naloxone response addressed the opioid contribution.',
        explanation:
          'Aspiration or another pulmonary problem may need assessment, but initial reversal does not establish that the opioid effect has ended. Recurrence of a similar low-arousal, slow-breathing pattern remains consistent with ongoing opioid exposure.',
      },
      {
        id: 'B',
        text: 'The kidney-related acute illness is now the main cause of reduced arousal, with the slow breathing more likely secondary to a metabolic change.',
        explanation:
          'Metabolic contributors should be considered, especially with kidney dysfunction. They do not explain away the response-and-recurrence pattern or establish that opioid effects are no longer contributing; continue a differential assessment alongside respiratory support.',
      },
      {
        id: 'C',
        text: 'Postoperative upper-airway obstruction is now the main explanation, because normal breathing after reversal and no further opioid dose favor a separate airway problem.',
        explanation:
          'Airway obstruction can coexist and must be assessed. However, another administered dose is not required for opioid-related depression to recur, and the initial improvement does not prove complete or sustained reversal.',
      },
      {
        id: 'D',
        text: 'The opioid effect may be lasting longer than the antagonist effect, allowing ventilatory impairment to recur even without another opioid dose.',
        explanation:
          'Naloxone can wear off while clinically important opioid effects remain. Continue breathing support and urgent reassessment; the emergency team should base further treatment and observation on sustained breathing recovery, exposure history and ongoing risk.',
      },
    ],
    correct: 'D',
    takeaway:
      'An initial reversal is evidence of response, not proof of sustained recovery. Reassess recurrent sedation and ventilation, consider coexisting causes, and individualize further treatment and observation.',
    sources: ['naloxone-injection-label', 'aha-opioid-2025'],
  },
  {
    id: 'med-review-transfer-sedatives',
    phase: 'transfer',
    topicId: 'medication-safety',
    skill: 'prioritize_hypotheses',
    level: 'advanced',
    context:
      'Avery, a different patient recovering from fracture repair, has obstructive sleep apnea and received an opioid followed by lorazepam for anxiety. New drowsiness and shallow breathing developed while SpO₂ remained 96% on oxygen. The team provided airway/breathing support and naloxone under protocol. Arousal and breath depth improved partly, but Avery still breathes shallowly when awake and has recurrent snoring pauses when asleep. Repositioning the airway briefly improves airflow, and blood pressure is near baseline. The team continues respiratory support and diagnostic assessment.',
    prompt:
      'Which working explanation best accounts for the partial response and the remaining findings?',
    options: [
      {
        id: 'A',
        text: 'A mixed opioid, nonopioid-sedation and upper-airway problem remains likely; partial reversal supports an opioid contribution without establishing a complete or single-cause explanation.',
        explanation:
          'The naloxone response supports an opioid component, while lorazepam exposure and position-responsive sleep pauses support continuing nonopioid and obstructive concerns. Persistent opioid effects may also remain; naloxone does not ordinarily reverse benzodiazepine sedation or replace assessment and support for sleep-related obstruction.',
      },
      {
        id: 'B',
        text: 'Persistent opioid-driven central depression is the leading process, with the remaining pauses best explained by incomplete reversal rather than a separate airway contribution.',
        explanation:
          'Incomplete opioid reversal is possible, but treating it as the sole explanation discounts the position-responsive snoring pauses, sleep apnea and nonopioid sedative exposure. Keep those mechanisms in the working assessment while supporting breathing.',
      },
      {
        id: 'C',
        text: 'Sleep-apnea-related obstruction is now the main process, since the improved arousal after naloxone suggests that the medication-related component has been adequately addressed.',
        explanation:
          'Obstruction is supported by the sleep-related, position-responsive pauses. Partial improvement does not establish that opioid depression has ended, and benzodiazepine sedation may remain; airway improvement alone cannot demonstrate adequate sustained ventilation.',
      },
      {
        id: 'D',
        text: 'Postoperative pulmonary gas-exchange impairment is now the main process, with supplemental oxygen concealing its severity and the reduced arousal accounting for the pauses.',
        explanation:
          'A pulmonary complication remains possible, but it does not as directly explain the medication timing, partial naloxone response and position-responsive sleep pauses. Oxygen saturation alone cannot separate these mechanisms or establish adequate ventilation.',
      },
    ],
    correct: 'A',
    takeaway:
      'Use response to treatment as one piece of evidence. Partial opioid reversal can coexist with persistent opioid effects, nonopioid sedation and upper-airway obstruction; continue support while testing the working explanation.',
    sources: ['fda-benzodiazepines', 'apsf-monitoring', 'aha-opioid-2025'],
  },
  {
    id: 'med-review-transfer-plan',
    phase: 'transfer',
    topicId: 'medication-safety',
    skill: 'generate_solutions',
    level: 'advanced',
    context:
      'Following further team assessment and care, Avery is awake and breathing adequately. Pain is 2/10 at rest but 7/10 with movement and is limiting mobilization. The earlier episode involved opioid–lorazepam exposure and sleep-related breathing pauses. Avery’s usual prescribed sleep-apnea support is available, but the next analgesia, sleep and observation plans have not been agreed. The prescriber and bedside team are preparing the handoff.',
    prompt:
      'Which proposed handoff plan best balances functional pain relief with the unresolved respiratory risks?',
    options: [
      {
        id: 'A',
        text: 'Hold lorazepam, request a lower opioid dose, and use continuous oxygen saturation with pain scores to guide subsequent doses and readiness for mobilization.',
        explanation:
          'Reducing sedative exposure and reviewing opioid use are relevant. However, saturation on oxygen and pain scores do not adequately assess ventilation or arousal; the previous episode requires explicit respiratory reassessment and escalation criteria.',
      },
      {
        id: 'B',
        text: 'Use nonopioid analgesia with the usual sleep-apnea support, reserving additional breathing reassessment for new drowsiness or a fall in oxygen saturation.',
        explanation:
          'Nonopioid measures and the prescribed sleep plan can help, but waiting for a new warning sign does not provide a proactive monitoring plan. Pain-limited movement also needs reassessment rather than an assumption that one approach will be sufficient.',
      },
      {
        id: 'C',
        text: 'Agree a multimodal pain and sedative plan, a sleep-related airway strategy, and explicit arousal/ventilation monitoring and escalation criteria before further opioid use.',
        explanation:
          'The plan must address functional pain relief, medication interaction and sleep-related obstruction together. An agreed team strategy should specify reassessment and escalation rather than relying on oxygen saturation, a lower dose or sleep-apnea support alone.',
      },
      {
        id: 'D',
        text: 'Use the usual sleep-apnea support with a lower opioid dose, returning to routine observations when the pain score and spot respiratory rate improve.',
        explanation:
          'Sleep-apnea support may address obstruction, but it does not establish that central drug-related ventilatory depression has resolved. A pain score and single respiratory rate are insufficient criteria for ending enhanced assessment after this episode.',
      },
    ],
    correct: 'C',
    takeaway:
      'A complete handoff connects the risks to the plan: pain during activity, interacting sedatives, breathing during sleep, how ventilation and arousal will be assessed, and which changes trigger escalation.',
    sources: ['fda-benzodiazepines', 'apsf-monitoring', 'aha-opioid-2025'],
  },
  {
    id: 'med-review-delayed-new-patient',
    phase: 'recheck',
    topicId: 'medication-safety',
    skill: 'analyze_cues',
    level: 'challenge',
    context:
      'At a later practice session, consider Ellis, a new patient receiving morphine for severe pain. Creatinine has doubled over two days. Ellis was conversational at 08:00, but at 10:00 repeatedly falls asleep mid-sentence and breathes shallowly at 8/min. SpO₂ is 97% on oxygen, and the latest morphine dose was given under an unchanged order. The nurse has requested urgent bedside assessment.',
    prompt:
      'Which interpretation best connects the changes during that assessment?',
    options: [
      {
        id: 'A',
        text: 'The timing favors a usual peak-dose effect alongside reduced intake, with the stable saturation making a major change in opioid effect less likely.',
        explanation:
          'Timing after a dose can fit an opioid effect, but the new severity and kidney trend make it unsafe to assume usual exposure. Supplemental oxygen may maintain saturation while ventilation deteriorates.',
      },
      {
        id: 'B',
        text: 'Changed morphine and active-metabolite exposure may be contributing to ventilatory impairment; the kidney, arousal and breathing trends matter despite the maintained saturation.',
        explanation:
          'Kidney dysfunction can alter morphine pharmacokinetics and allow active metabolite accumulation. The linked changes support concern for opioid-associated ventilatory impairment, not a proven sole cause; assess airway, ventilation and other contributors promptly.',
      },
      {
        id: 'C',
        text: 'An acute pulmonary gas-exchange problem is the leading explanation, with the oxygen response more informative initially than the medication and arousal pattern.',
        explanation:
          'Pulmonary complications remain possible, but slow shallow breathing and difficult arousal after morphine more directly raise a ventilation concern. Oxygen response alone cannot assess carbon dioxide clearance or medication effect.',
      },
      {
        id: 'D',
        text: 'The kidney change favors a metabolic explanation for reduced alertness, with the respiratory pattern best interpreted after current fluid and laboratory findings are clarified.',
        explanation:
          'Kidney-related metabolic abnormalities belong in the differential, but they do not justify separating or postponing assessment of the current breathing problem. Interpret medication exposure, airway and metabolic findings together while supporting the patient.',
      },
    ],
    correct: 'B',
    takeaway:
      'Connect clearance, arousal and ventilation in the unfamiliar patient. The pattern supports an urgent working concern; it does not prove that medication is the only cause or that a good SpO₂ means adequate breathing.',
    sources: ['fda-morphine-2026', 'fda-m6g-pharmacology', 'apsf-monitoring'],
  },
]

export const medicationRemediationPack = {
  id: 'medication-safety',
  title: 'Medication safety: breathing and sedation',
  revision: `med-review-1:${contentRevision(steps)}`,
  reviewStatus: 'educational-draft' as const,
  steps,
}

const sessionSchema = z
  .object({
    formatVersion: z.literal(1),
    id: z.string().min(6).max(150),
    ownerId: z.string().min(1).max(150).nullable(),
    packId: z.literal(medicationRemediationPack.id),
    revision: z.literal(medicationRemediationPack.revision),
    startedAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    answers: z
      .array(
        z
          .object({
            itemId: z.string().max(100),
            selected: z.string().max(20),
            answeredAt: z.string().datetime(),
          })
          .strict()
      )
      .max(steps.length),
    dueAt: z.string().datetime().nullable(),
  })
  .strict()
export type RemediationSession = z.infer<typeof sessionSchema>

function validSession(value: unknown): RemediationSession | null {
  const parsed = sessionSchema.safeParse(value)
  if (!parsed.success) return null
  const session = parsed.data
  const started = Date.parse(session.startedAt)
  let previous = started
  for (let index = 0; index < session.answers.length; index++) {
    const answer = session.answers[index]!
    const step = steps[index]!
    const answered = Date.parse(answer.answeredAt)
    if (
      answer.itemId !== step.id ||
      !step.options.some((option) => option.id === answer.selected) ||
      answered < previous
    )
      return null
    previous = answered
  }
  if (Date.parse(session.updatedAt) !== previous) return null
  const transferAnswer =
    session.answers[steps.findIndex((step) => step.phase === 'recheck') - 1]
  const due = transferAnswer
    ? new Date(
        Date.parse(transferAnswer.answeredAt) + RECHECK_DELAY_MS
      ).toISOString()
    : null
  if (session.dueAt !== due) return null
  const recheck = session.answers.find(
    (answer) => answer.itemId === steps.at(-1)!.id
  )
  if (recheck && (!due || Date.parse(recheck.answeredAt) < Date.parse(due)))
    return null
  return session
}

export function newRemediationSession(
  now = new Date().toISOString()
): RemediationSession {
  const session = validSession({
    formatVersion: 1,
    id: `med-review:${crypto.randomUUID()}`,
    ownerId: currentLearnerScope(),
    packId: medicationRemediationPack.id,
    revision: medicationRemediationPack.revision,
    startedAt: now,
    updatedAt: now,
    answers: [],
    dueAt: null,
  })
  if (!session) throw new Error('A valid start time is required.')
  return session
}

export function readRemediationSession(
  raw: string | null
): RemediationSession | null {
  try {
    if (!raw || raw.length > 20_000) return null
    return validSession(JSON.parse(raw))
  } catch {
    return null
  }
}

export function loadRemediationSession(): RemediationSession | null {
  try {
    const session = readRemediationSession(
      learningStorage.getItem(REMEDIATION_KEY)
    )
    return session?.ownerId === currentLearnerScope() ? session : null
  } catch {
    return null
  }
}

const archiveSchema = z
  .array(
    z
      .object({
        archivedAt: z.string().datetime(),
        raw: z.string(),
      })
      .strict()
  )
  .max(10)
export type RemediationArchiveEntry = z.infer<typeof archiveSchema>[number]

export function readRemediationArchive(
  raw: string | null
): RemediationArchiveEntry[] | null {
  if (raw === null) return []
  try {
    const parsed = archiveSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export function loadRemediationArchive(): RemediationArchiveEntry[] {
  try {
    return (
      readRemediationArchive(
        learningStorage.getItem(REMEDIATION_ARCHIVE_KEY)
      ) ?? []
    )
  } catch {
    return []
  }
}

export function remediationStorageNeedsRecovery(): boolean {
  try {
    const raw = learningStorage.getItem(REMEDIATION_KEY)
    return raw !== null && readRemediationSession(raw) === null
  } catch {
    return false
  }
}

// Called only after an explicit recovery action. Never reinterpret older
// answers against new content, discard old snapshots, or reset valid work.
export function recoverRemediationSession(
  now = new Date().toISOString()
): RemediationSession | null {
  try {
    const owner = currentLearnerScope()
    const storage = learnerStorage(owner)
    const raw = storage.getItem(REMEDIATION_KEY)
    if (raw === null || readRemediationSession(raw)) return null
    const archive = readRemediationArchive(
      storage.getItem(REMEDIATION_ARCHIVE_KEY)
    )
    if (!archive || archive.length >= 10) return null
    const next = newRemediationSession(now)
    storage.setItem(
      REMEDIATION_ARCHIVE_KEY,
      JSON.stringify([...archive, { archivedAt: now, raw }])
    )
    // A storage subscriber or another tab may have changed account/work while
    // the archive was written. Keep that active work; the snapshot is harmless.
    if (
      currentLearnerScope() !== owner ||
      storage.getItem(REMEDIATION_KEY) !== raw
    )
      return null
    storage.removeItem(REMEDIATION_KEY)
    if (
      currentLearnerScope() !== owner ||
      storage.getItem(REMEDIATION_KEY) !== null
    )
      return null
    return saveRemediationSession(next) ? next : null
  } catch {
    // An archive written before a later failure remains available for export.
    // In particular, never remove active data if the archive write failed.
    return null
  }
}

export function saveRemediationSession(session: RemediationSession): boolean {
  try {
    const valid = validSession(session)
    if (!valid || valid.ownerId !== currentLearnerScope()) return false
    const raw = learningStorage.getItem(REMEDIATION_KEY)
    const existing = readRemediationSession(raw)
    // Preserve committed answers. A stale tab cannot overwrite later progress,
    // and a new attempt cannot silently replace this account's retained review.
    if (raw !== null && !existing) return false
    if (
      existing &&
      (existing.id !== valid.id ||
        existing.startedAt !== valid.startedAt ||
        existing.ownerId !== valid.ownerId ||
        valid.answers.length < existing.answers.length ||
        valid.answers.length > existing.answers.length + 1 ||
        JSON.stringify(valid.answers.slice(0, existing.answers.length)) !==
          JSON.stringify(existing.answers))
    )
      return false
    learningStorage.setItem(REMEDIATION_KEY, JSON.stringify(valid))
    return true
  } catch {
    return false
  }
}

export function nextRemediationStep(
  session: RemediationSession,
  now = new Date().toISOString()
): RemediationStep | null {
  const valid = validSession(session)
  const time = Date.parse(now)
  if (!valid || !Number.isFinite(time)) return null
  const step = steps[valid.answers.length]
  if (
    !step ||
    (step.phase === 'recheck' &&
      (!valid.dueAt || time < Date.parse(valid.dueAt)))
  )
    return null
  return step
}

export function answerRemediationStep(
  session: RemediationSession,
  optionId: string,
  now = new Date().toISOString()
): RemediationSession | null {
  const valid = validSession(session)
  const step = valid ? nextRemediationStep(valid, now) : null
  if (
    !valid ||
    !step ||
    Date.parse(now) < Date.parse(valid.updatedAt) ||
    !step.options.some((option) => option.id === optionId)
  )
    return null
  const answers = [
    ...valid.answers,
    { itemId: step.id, selected: optionId, answeredAt: now },
  ]
  const dueAt =
    answers.length === steps.findIndex((item) => item.phase === 'recheck')
      ? new Date(Date.parse(now) + RECHECK_DELAY_MS).toISOString()
      : valid.dueAt
  return validSession({ ...valid, answers, updatedAt: now, dueAt })
}

export function remediationSummary(
  session: RemediationSession,
  now = new Date().toISOString()
) {
  const valid = validSession(session)
  if (!valid)
    throw new Error('This review record is not valid for the current pack.')
  const earned = valid.answers.filter(
    (answer, index) => answer.selected === steps[index]!.correct
  ).length
  const possible = valid.answers.length
  const final = valid.answers[steps.length - 1]
  const waiting =
    possible === steps.length - 1 &&
    !!valid.dueAt &&
    Date.parse(now) < Date.parse(valid.dueAt)
  const recheck: 'pending' | 'due' | 'correct' | 'incorrect' = final
    ? final.selected === steps.at(-1)!.correct
      ? 'correct'
      : 'incorrect'
    : possible === steps.length - 1 && !waiting
      ? 'due'
      : 'pending'
  return {
    earned,
    possible,
    answered: possible,
    total: steps.length,
    percentage: possible ? Math.round((earned / possible) * 100) : null,
    dueAt: valid.dueAt,
    waiting,
    complete: possible === steps.length,
    recheck,
  }
}
