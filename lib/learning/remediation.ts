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
        text: 'Pain remains 5/10 when Morgan coughs.',
        explanation:
          'Pain needs a plan, but this report does not carry the same immediate breathing risk.',
      },
      {
        id: 'B',
        text: 'Morgan drifts back to sleep during conversation and is breathing 8/min.',
        explanation:
          'New reduced arousal with slow breathing after an opioid raises concern for ventilatory impairment.',
      },
      {
        id: 'C',
        text: 'Morgan feels mildly nauseated but has not vomited.',
        explanation:
          'Nausea merits assessment and treatment; the reported breathing change takes priority.',
      },
      {
        id: 'D',
        text: 'Morgan has not yet passed flatus this morning.',
        explanation:
          'Bowel recovery matters after abdominal surgery, but it does not explain the immediate change in breathing.',
      },
    ],
    correct: 'B',
    takeaway:
      'Check arousal and breathing together after an opioid. Reduced responsiveness can accompany a clinically important fall in ventilation.',
    sources: ['fda-morphine-2026'],
  },
  {
    id: 'med-review-kidney-change',
    phase: 'diagnostic',
    topicId: 'medication-safety',
    skill: 'analyze_cues',
    level: 'foundation',
    context:
      'Morgan has received the same prescribed morphine regimen since yesterday. Today, creatinine has risen from 0.9 to 2.2 mg/dL and urine output has fallen. Morgan is more drowsy after each dose. The team asks what has changed even though the prescription has not.',
    prompt: 'Which explanation best connects the new findings?',
    options: [
      {
        id: 'A',
        text: 'The unchanged prescription makes a new medication effect less likely.',
        explanation:
          'An unchanged dose can produce greater exposure when clearance changes.',
      },
      {
        id: 'B',
        text: 'Reduced pain is allowing normal postoperative sleep to become more apparent.',
        explanation:
          'Rest may increase as pain improves, but it does not adequately explain new drowsiness alongside declining renal function.',
      },
      {
        id: 'C',
        text: 'Poor urine output is reducing morphine absorption from the IV dose.',
        explanation:
          'IV administration bypasses absorption; reduced renal elimination can increase exposure.',
      },
      {
        id: 'D',
        text: 'Reduced renal clearance can increase exposure to morphine and its metabolites.',
        explanation:
          'Renal impairment can prolong effects and increase sedation and breathing risk.',
      },
    ],
    correct: 'D',
    takeaway:
      'Reassess medication risk when organ function changes, even when the dose and schedule stay the same.',
    sources: ['fda-morphine-2026'],
  },
  {
    id: 'med-review-oxygen-ventilation',
    phase: 'focused',
    topicId: 'medication-safety',
    skill: 'analyze_cues',
    level: 'challenge',
    context:
      'Morgan is receiving oxygen at 2 L/min. SpO₂ remains 98%, but breathing is shallow at 7/min and Morgan is difficult to keep awake. The capnography waveform is present and end-tidal CO₂ is rising. A colleague suggests the oxygen saturation shows that breathing is adequate.',
    prompt: 'How would you respond during rounds?',
    options: [
      {
        id: 'A',
        text: 'The saturation reflects oxygenation; the breathing pattern and rising CO₂ still suggest inadequate ventilation.',
        explanation:
          'Supplemental oxygen can preserve saturation while reduced alveolar ventilation allows CO₂ to accumulate.',
      },
      {
        id: 'B',
        text: 'The rising CO₂ is less useful than saturation because oxygen is already being delivered.',
        explanation:
          'Oxygen delivery does not establish that the patient is moving enough air to remove CO₂.',
      },
      {
        id: 'C',
        text: 'The shallow breathing is most consistent with pain because saturation has remained near baseline.',
        explanation:
          'Pain can affect breathing, but reduced arousal and rising CO₂ after morphine require evaluation for drug-related impairment.',
      },
      {
        id: 'D',
        text: 'The capnography trend mainly suggests that the oxygen flow needs to be increased.',
        explanation:
          'Increasing oxygen alone does not correct inadequate ventilation or address reduced arousal.',
      },
    ],
    correct: 'A',
    takeaway:
      'Oxygenation and ventilation answer different questions. A reassuring SpO₂ on oxygen cannot replace assessment of breathing and arousal.',
    sources: ['apsf-monitoring'],
  },
  {
    id: 'med-review-regimen-reassessment',
    phase: 'focused',
    topicId: 'medication-safety',
    skill: 'generate_solutions',
    level: 'challenge',
    context:
      'The team has responded to Morgan’s breathing change. Morgan is now awake with adequate breathing, but renal function remains below baseline. Another morphine dose is due under the existing order. Pain is returning with movement.',
    prompt:
      'What should the nurse bring to the prescriber and pharmacist before the next opioid dose?',
    options: [
      {
        id: 'A',
        text: 'A request to continue the same regimen because Morgan is awake again.',
        explanation:
          'Recovery at this moment does not remove the change in clearance or the preceding adverse response.',
      },
      {
        id: 'B',
        text: 'A request to replace clinical reassessment with a lower pain-score target.',
        explanation:
          'A pain-score target does not address drug exposure or recurrent sedation risk.',
      },
      {
        id: 'C',
        text: 'The renal trend and sedation history, with a request to reassess the analgesic regimen and monitoring plan.',
        explanation:
          'The medication plan needs to reflect changed elimination, prior response, and the continuing need for pain relief.',
      },
      {
        id: 'D',
        text: 'The latest pain score, with a request to change the administration route while keeping the regimen otherwise unchanged.',
        explanation:
          'Changing route alone does not resolve impaired elimination or explain how recurrent breathing risk will be managed.',
      },
    ],
    correct: 'C',
    takeaway:
      'Treat pain and medication risk together. New organ dysfunction calls for an individualized regimen review, not a nurse-selected dose change.',
    sources: ['fda-morphine-2026'],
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
        text: 'Give naloxone under protocol, then wait for its effect before supporting breathing.',
        explanation:
          'An antidote must not delay ventilation support when breathing is inadequate.',
      },
      {
        id: 'B',
        text: 'Activate emergency help, support airway and ventilation, and give naloxone under the emergency protocol.',
        explanation:
          'With a pulse and inadequate breathing, prompt ventilation support and opioid reversal address the immediate threat.',
      },
      {
        id: 'C',
        text: 'Apply more oxygen and obtain a blood gas before deciding whether assisted ventilation is needed.',
        explanation:
          'Testing must not delay support of breathing in this presentation.',
      },
      {
        id: 'D',
        text: 'Arrange urgent monitored transport and defer airway support to the receiving team.',
        explanation:
          'The bedside team must address inadequate breathing immediately while arranging further care.',
      },
    ],
    correct: 'B',
    takeaway:
      'Respond to the patient’s breathing now. Emergency activation, ventilation support, and reversal can proceed together within training and protocol.',
    sources: ['aha-opioid-2025'],
  },
  {
    id: 'med-review-recurrent-sedation',
    phase: 'priority',
    topicId: 'medication-safety',
    skill: 'evaluate_outcomes',
    level: 'challenge',
    context:
      'Morgan became alert and breathed 14/min after naloxone and supportive care. Forty minutes later, Morgan again drifts off and is breathing 7/min. No additional opioid has been administered. The nurse confirms the respiratory change at the bedside.',
    prompt: 'Which interpretation should guide the next response?',
    options: [
      {
        id: 'A',
        text: 'The recurrent sedation is most consistent with naloxone-related withdrawal and needs symptom relief first.',
        explanation:
          'Withdrawal can occur, but recurrent depressed breathing calls for renewed respiratory support and assessment.',
      },
      {
        id: 'B',
        text: 'The earlier improvement makes an opioid contribution less likely, so the team should focus on another cause first.',
        explanation:
          'An initial reversal does not exclude recurrence; other causes can be evaluated alongside urgent support.',
      },
      {
        id: 'C',
        text: 'The lack of another opioid dose makes postoperative sleep the leading explanation for the slower breathing.',
        explanation:
          'Drug effects can outlast reversal, so another administered dose is not required for recurrence.',
      },
      {
        id: 'D',
        text: 'Opioid effects may have outlasted naloxone; support breathing and reassess urgently under the emergency protocol.',
        explanation:
          'Naloxone may wear off before the opioid effect does, requiring continued observation and further treatment.',
      },
    ],
    correct: 'D',
    takeaway:
      'A brief response is not sustained recovery. Follow arousal and ventilation over time after reversal.',
    sources: ['naloxone-label', 'aha-opioid-2025'],
  },
  {
    id: 'med-review-transfer-sedatives',
    phase: 'transfer',
    topicId: 'medication-safety',
    skill: 'prioritize_hypotheses',
    level: 'advanced',
    context:
      'A different patient, Avery, is recovering from a fracture repair and has obstructive sleep apnea. Avery received an opioid and later lorazepam for anxiety. The counted respiratory rate is 12/min, but the nurse observes repeated pauses and shallow breaths during sleep. SpO₂ is 96% on supplemental oxygen, and Avery is much harder to awaken than at handoff. Blood pressure is near baseline and no new focal neurologic deficit is found.',
    prompt: 'Which explanation should lead the team’s immediate assessment?',
    options: [
      {
        id: 'A',
        text: 'Combined sedative effects with sleep-disordered breathing are impairing ventilation despite the spot-check rate.',
        explanation:
          'The medication combination, reduced arousal, pauses, and sleep apnea create a coherent high-risk pattern.',
      },
      {
        id: 'B',
        text: 'Postoperative pulmonary embolism best explains the oxygen requirement and reduced responsiveness.',
        explanation:
          'Pulmonary embolism remains possible, but the observed pauses and medication-linked sedation more directly support ventilatory impairment.',
      },
      {
        id: 'C',
        text: 'Expected recovery from sleep loss best explains the difficult arousal while the respiratory rate remains near normal.',
        explanation:
          'A single counted rate can miss pauses and shallow breathing; new difficult arousal requires assessment.',
      },
      {
        id: 'D',
        text: 'Pain-related splinting best explains the shallow breathing, so another analgesic dose should lead the response.',
        explanation:
          'Pain may contribute, but adding opioid before evaluating the sedation and pauses could worsen the immediate breathing problem.',
      },
    ],
    correct: 'A',
    takeaway:
      'Transfer the reasoning to a new patient: medication combinations and breathing quality can matter more than one reassuring number.',
    sources: ['fda-benzodiazepines', 'apsf-monitoring'],
  },
  {
    id: 'med-review-transfer-plan',
    phase: 'transfer',
    topicId: 'medication-safety',
    skill: 'generate_solutions',
    level: 'advanced',
    context:
      'Following urgent assessment and care, Avery is awake and breathing adequately. Pain with movement is 7/10. The next handoff must address ongoing pain, the earlier breathing pauses, the opioid–lorazepam exposure, and the patient’s sleep apnea. The team is deciding what needs to be settled before routine care resumes.',
    prompt: 'Which handoff plan best addresses both continuing needs?',
    options: [
      {
        id: 'A',
        text: 'Resume the previous PRN regimen and ask the next nurse to report another fall in oxygen saturation.',
        explanation:
          'The prior regimen and saturation-only trigger do not adequately address the earlier sedation and pauses.',
      },
      {
        id: 'B',
        text: 'Withhold further analgesia until morning and prioritize uninterrupted sleep with the existing anxiolytic order.',
        explanation:
          'This leaves pain untreated and does not reassess the sedative combination that may have contributed.',
      },
      {
        id: 'C',
        text: 'Agree on a revised analgesia and sedative plan with the prescriber, plus explicit breathing, arousal, and escalation checks.',
        explanation:
          'The handoff needs an agreed risk-aware medication plan and observable reassessment criteria while pain is still treated.',
      },
      {
        id: 'D',
        text: 'Change to oral medication at the same planned intervals and return to routine observations once pain improves.',
        explanation:
          'A route change and pain improvement do not establish that the previous breathing risk has been addressed.',
      },
    ],
    correct: 'C',
    takeaway:
      'A safe plan carries the explanation forward: what changed, what the team revised, and what findings trigger reassessment.',
    sources: ['fda-benzodiazepines', 'aha-opioid-2025'],
  },
  {
    id: 'med-review-delayed-new-patient',
    phase: 'recheck',
    topicId: 'medication-safety',
    skill: 'analyze_cues',
    level: 'challenge',
    context:
      'At a later practice session, consider a new patient, Ellis, who is receiving morphine for severe pain. Creatinine has doubled over two days. Ellis was conversational at 08:00, but at 10:00 repeatedly falls asleep mid-sentence and breathes shallowly at 8/min. SpO₂ is 97% on oxygen. The latest morphine dose was given under an unchanged order.',
    prompt:
      'Which statement best supports the nurse’s escalation during rounds?',
    options: [
      {
        id: 'A',
        text: 'The unchanged order and maintained saturation favor routine postoperative fatigue; the kidney trend can be reviewed separately.',
        explanation:
          'The medication, kidney, and breathing findings need to be interpreted together rather than separating the renal change.',
      },
      {
        id: 'B',
        text: 'Declining renal function may be increasing morphine exposure; the new arousal and breathing changes need urgent assessment despite the saturation.',
        explanation:
          'The linked trends support concern for medication-associated ventilatory impairment and justify timely bedside escalation.',
      },
      {
        id: 'C',
        text: 'The oxygen requirement is the main evidence of impaired gas exchange; increasing oxygen should precede review of the morphine response.',
        explanation:
          'Oxygen alone does not address slow shallow breathing or reduced arousal.',
      },
      {
        id: 'D',
        text: 'The renal change most directly explains reduced alertness; reviewing fluid balance should take priority over the respiratory findings.',
        explanation:
          'Renal dysfunction is important, but the immediate breathing change must not be deferred while its cause is investigated.',
      },
    ],
    correct: 'B',
    takeaway:
      'Use an unfamiliar patient to recheck the reasoning: changed clearance, changed arousal, and changed breathing can outweigh a stable saturation.',
    sources: ['fda-morphine-2026', 'apsf-monitoring'],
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
