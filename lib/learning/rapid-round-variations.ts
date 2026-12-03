import type {
  RapidRound,
  RoundPrompt,
  RoundOption,
  RoundVariantId,
} from './rapid-rounds-model'
import type {
  ClinicalVariation,
  Explanation,
  Finding,
} from './round-variation-types'
import { respiratoryPresentations } from './round-variation-respiratory'
import { circulationPresentations } from './round-variation-circulation'
import { medicationRenalPresentations } from './round-variation-medication-renal'

const presentations: Record<string, ClinicalVariation[]> = {
  ...respiratoryPresentations,
  ...circulationPresentations,
  ...medicationRenalPresentations,
}
const options = (values: Explanation[]): RoundOption[] =>
  values.map(([text, explanation], i) => ({ id: String(i), text, explanation }))
const distractors = {
  interpretation: [
    [
      'The single most reassuring measurement is sufficient to explain the whole current assessment.',
      'A single favorable measurement cannot establish the meaning of the full pattern; weigh the other current findings and their reliability.',
    ],
    [
      'The admission diagnosis establishes the cause, so the new findings can be interpreted without revisiting it.',
      'An admission diagnosis is a starting explanation. A new pattern or reliable contrary evidence may require a different interpretation.',
    ],
    [
      'The previous handoff should outweigh the current reassessment until every investigation is complete.',
      'The baseline is a comparison point rather than a substitute for the current patient. Incomplete investigations do not erase reliable clinical changes.',
    ],
  ],
  plan: [
    [
      'Repeat only the most reassuring observation and let that result determine the next review.',
      'That would narrow the reassessment to one measure and leave the other current findings or a measurement discrepancy unresolved.',
    ],
    [
      'Repeat the previous intervention before comparing its actual effect with the current assessment.',
      'An earlier intervention is not automatically the right next action. The current response, prescription and unresolved concerns must guide the plan.',
    ],
    [
      'Treat the leading explanation as confirmed and defer checking information that might contradict it.',
      'A working explanation must remain open to relevant contrary evidence. Match the response to current stability while verifying the cause.',
    ],
  ],
  response: [
    [
      'A favorable change in one measure establishes complete resolution of the original concern.',
      'Improvement in one domain does not establish whole-patient recovery. The other observations and follow-up plan still matter.',
    ],
    [
      'Any abnormal result means the treatment has had no benefit in any part of the assessment.',
      'A patient can improve in one domain while another concern remains. Describe the actual response rather than forcing an all-or-nothing conclusion.',
    ],
    [
      'Treatment administration is the best evidence of recovery, regardless of the new observations.',
      'Care given and patient response are different facts. Recovery must be assessed from the actual clinical response and appropriate investigations.',
    ],
  ],
} satisfies Record<string, Explanation[]>
const prerequisiteTerms: Record<string, Explanation[]> = {
  'less-urine-more-context': [
    [
      'Creatinine',
      'A waste product whose blood concentration helps assess renal function when compared with the patient’s baseline.',
    ],
    [
      'Renal clearance',
      'Removal of a substance from the circulation by the kidneys.',
    ],
    [
      'Nephrotoxic exposure',
      'An exposure that can injure the kidneys or contribute to a decline in renal function.',
    ],
    [
      'Urinary retention',
      'Urine remains in the bladder because emptying is impaired.',
    ],
    [
      'Fluid balance',
      'The relationship between recorded fluid intake and output over a defined period.',
    ],
    [
      'Oliguria',
      'Reduced urine output; the term alone does not identify its cause.',
    ],
    [
      'Renal dose adjustment',
      'Reviewing a medicine’s dose or interval in relation to the patient’s renal function.',
    ],
    [
      'Anuria',
      'Absent or extremely low urine production, requiring assessment in its clinical context.',
    ],
    ['Hypovolemia', 'Reduced effective circulating fluid volume.'],
  ],
  'potassium-in-context': [
    [
      'Hemolysis',
      'Disruption of red blood cells that can release intracellular potassium into a blood sample.',
    ],
    [
      'Bradycardia',
      'A slower-than-expected heart rate, interpreted alongside rhythm and the patient’s condition.',
    ],
    [
      'Hyperkalemia',
      'A potassium concentration above the laboratory reference interval.',
    ],
    [
      'Cardiac conduction',
      'Propagation of the electrical signal that coordinates cardiac activation.',
    ],
    [
      'Redistribution',
      'Movement of potassium between intracellular and extracellular compartments.',
    ],
    [
      'Renal excretion',
      'Removal of a substance from the body through the kidneys.',
    ],
    ['Electrocardiogram', 'A recording of the heart’s electrical activity.'],
    [
      'Rebound',
      'A rise again after an initial reduction; it prompts review of the follow-up trend.',
    ],
    [
      'Pseudohyperkalemia',
      'A falsely elevated measured potassium that does not represent the patient’s circulating concentration.',
    ],
  ],
}
function choice(
  base: RoundPrompt,
  update: string,
  prompt: string,
  answer: Explanation,
  wrong: Explanation[]
): RoundPrompt {
  return {
    ...base,
    format: 'choice',
    update,
    prompt,
    options: options([answer, ...wrong]),
    correct: '0',
    brief: answer[1],
    mechanism: `${base.trace?.normal ?? ''} ${base.trace?.change ?? ''} ${answer[1]}`,
    hint: 'Compare the reliable current findings with the patient’s baseline. Which explanation or action accounts for the whole picture?',
    carryForward: answer[1],
  }
}
function classify(
  base: RoundPrompt,
  update: string,
  rows: Finding[]
): RoundPrompt {
  return {
    ...base,
    format: 'matrix',
    update,
    prompt:
      'Which findings or unresolved assessment gaps need prompt follow-up in the information shown?',
    rows: rows.map(([text, urgent, explanation], i) => ({
      id: String(i),
      text,
      urgent,
      explanation,
    })),
    brief:
      'Distinguish a new or unresolved concern from a stable, improving or already addressed finding. Interpret each row on its own.',
  }
}
function knowledge(
  base: RoundPrompt,
  round: RapidRound,
  story: ClinicalVariation,
  index: number
): RoundPrompt {
  const term = prerequisiteTerms[round.id]?.[index]
  if (term) {
    const pool = prerequisiteTerms[round.id]!
    const wrong: Explanation[] = [1, 3, 5].map((offset) => {
      const other = pool[(index + offset) % pool.length]!
      return [
        other[1],
        `This describes ${other[0].toLowerCase()}, rather than ${term[0].toLowerCase()}.`,
      ]
    })
    const item = choice(
      base,
      `${story.patient.split(' · ')[0]}’s review uses the term “${term[0]}”.`,
      'Which definition accurately describes that term?',
      [
        term[1],
        `“${term[0]}” means: ${term[1]} The later decisions require interpreting it in context.`,
      ],
      wrong
    )
    item.outcome = `Recall the meaning of ${term[0].toLowerCase()} before interpreting the patient’s findings.`
    return item
  }
  const correct =
    base.format === 'choice'
      ? base.options.find((o) => o.id === base.correct)!
      : null
  if (!correct) throw Error('Prerequisite choice expected')
  return choice(
    base,
    `${story.patient.split(' · ')[0]} asks you to explain the assessment plan before the next update. ${story.opening}`,
    `Which explanation accurately describes the principle behind this ${round.id.includes('target') ? 'individual oxygen target' : round.id.includes('sedated') ? 'respiratory and sedation assessment' : round.id.includes('temperature') ? 'baseline comparison' : 'infection and circulation assessment'}?`,
    [correct.text, correct.explanation],
    base.format === 'choice'
      ? base.options
          .filter((o) => o.id !== base.correct)
          .map((o) => [o.text, o.explanation])
      : []
  )
}
export function buildRoundVariation(
  base: RapidRound,
  variantId: RoundVariantId
): RapidRound {
  if (variantId === 'v01')
    return {
      ...structuredClone(base),
      variantId,
      variantLabel: 'Presentation 01',
    }
  const index = Number(variantId.slice(1)) - 2,
    story = presentations[base.id]?.[index]
  if (!story)
    throw Error(`Missing authored presentation ${base.id}/${variantId}`)
  const name = story.patient.split(' · ')[0]!,
    originalName = base.patient.split(' · ')[0]!
  const rename = (value: string) => value.split(originalName).join(name)
  const clinical = story.findings.map(([text]) => text).join(' ')
  const fullContext = `${story.opening} ${clinical}`
  const steps = base.steps.map((original, i): RoundPrompt => {
    const b = structuredClone(original)
    let item: RoundPrompt
    if (b.skill === null) item = knowledge(b, base, story, index)
    else if (b.format === 'matrix')
      item = classify(
        b,
        i === 0
          ? story.opening
          : i === 3
            ? story.followup
            : `${story.discriminator} Review the specific findings and follow-up status in each row.`,
        i === 0 ? story.findings : (story.reassessment ?? story.findings)
      )
    else if (i === 0 && base.id === 'the-new-clue-changes-the-plan') {
      const initial = [
        [
          'A lower temperature is accompanied by persistent tachypnea and pressure below baseline.',
          'Continue the assessed infection plan and observations; temperature improvement alone does not resolve the ongoing concerns.',
        ],
        [
          'Fever settles after symptom care, while the assessed pressure and breathing abnormalities remain.',
          'Keep the reviewed infection care moving and reassess the persisting physiological concerns.',
        ],
        [
          'The prescribed treatment is ready after a temperature response, but the patient still has a lower pressure than handoff.',
          'Use the continuing clinical concern, rather than symptom relief alone, to guide the reviewed infection plan.',
        ],
        [
          'The temperature falls, but pressure and breathing remain changed from baseline.',
          'Continue the urgent assessed plan while monitoring the full patient response.',
        ],
        [
          'Pressure and breathing improve together under the reviewed infection plan.',
          'Continue the individualized plan and the agreed monitoring; improvement does not establish that treatment can stop.',
        ],
        [
          'There is an initial clinical improvement during infection care and continued observation is prescribed.',
          'Follow the reviewed care and observation plan and report a renewed deterioration.',
        ],
        [
          'A negative allergy history is recorded while the prescribed infection treatment is prepared.',
          'Complete the prescribed checks and continue the assessed plan; a prior history check cannot guarantee the response to a future exposure.',
        ],
        [
          'The pressure and breathing abnormalities are documented before a new infusion is given.',
          'Continue urgent assessment of the existing physiological change while recording the exposure timeline accurately.',
        ],
        [
          'Temperature improves after symptom care, with respiratory and pressure concerns still under review.',
          'Keep the assessed care and full reassessment active rather than using the temperature response as an all-clear.',
        ],
      ][index]!
      item = choice(
        b,
        `Earlier, before the next exposure update, ${name} is receiving assessed infection care. ${initial[0]}`,
        'Which response best fits that initial infection assessment?',
        [
          initial[1]!,
          'The response should follow the actual clinical assessment and prescribed plan. A symptom change or history check does not establish resolution or guarantee a later response.',
        ],
        distractors.plan
      )
    } else if (i === 0) {
      const concerns = story.findings.filter((r) => r[1])
      const response: Explanation = [
        concerns.length
          ? concerns.map((r) => r[0]).join(' ')
          : 'The current reliable observations describe no new acute change from the documented baseline.',
        concerns.length
          ? concerns.map((r) => r[2]).join(' ')
          : 'The findings must still be interpreted together and monitored under the existing plan; no new acute change is described.',
      ]
      item = choice(
        b,
        fullContext,
        'Which current information most needs to be carried into the assessment?',
        response,
        [
          [
            'The earlier handoff, without comparing it with the current findings.',
            'The handoff provides a baseline, but the present assessment determines whether there is a new concern.',
          ],
          [
            'The most reassuring single value, without the other observations.',
            'A single value cannot replace the full current assessment, including reliability and trajectory.',
          ],
          [
            'The admission label alone, before reviewing the observations.',
            'A diagnosis label does not show whether the patient is currently improving, stable or deteriorating.',
          ],
        ]
      )
    } else if (i === 1)
      item = choice(
        b,
        `${fullContext} ${story.discriminator}`,
        'Which working interpretation best accounts for these findings?',
        story.interpretation,
        distractors.interpretation
      )
    else if (i === 2)
      item = choice(
        b,
        `${clinical} ${story.discriminator}`,
        'Which next nursing step best fits the current assessment and stated role?',
        story.plan,
        distractors.plan
      )
    else
      item = choice(
        b,
        story.followup,
        'Which conclusion is supported by the actual reassessment?',
        story.response,
        distractors.response
      )
    item.id = `${original.id}:${variantId}`
    item.update = rename(item.update)
    item.prompt = rename(item.prompt)
    item.outcome = rename(item.outcome)
    item.brief = rename(item.brief)
    item.hint = rename(item.hint)
    item.carryForward = rename(item.carryForward)
    if (item.format === 'choice')
      item.options = item.options.map((o) => ({
        ...o,
        text: rename(o.text),
        explanation: rename(o.explanation),
      }))
    item.trace = {
      normal: rename(base.steps[i]!.trace?.normal ?? base.steps[i]!.mechanism),
      // Use this presentation's actual evidence, including recovery or artifact;
      // do not carry the original deteriorating patient's explanation forward.
      change:
        b.skill === null ||
        (i === 0 && base.id === 'the-new-clue-changes-the-plan')
          ? item.brief
          : story.interpretation[1],
      findings: item.update,
      decision:
        item.format === 'choice'
          ? item.options.find((o) => o.id === item.correct)!.explanation
          : item.brief,
      reassess: story.response[1],
    }
    item.mechanism = `${item.trace.normal} ${item.trace.change} ${item.trace.decision}`
    return item
  })
  return {
    ...structuredClone(base),
    variantId,
    variantLabel: `Presentation ${variantId.slice(1)}`,
    patient: `${story.patient} · ${base.patient.split(' · ').slice(2).join(' · ')}`,
    handoff: `${rename(base.summary?.situation ?? base.handoff)} The documented baseline is unchanged from the baseline cards. ${story.opening}`,
    summary: {
      situation: `${rename(base.summary?.situation ?? base.focus)} ${story.opening}`,
      baseline: structuredClone(base.summary?.baseline ?? []),
    },
    steps,
    ...(base.workshop
      ? {
          workshop: {
            hypothesis: `For this separate counterfactual exercise, imagine a patient with this handoff: ${rename(base.handoff)} Working explanation to test: ${rename(base.workshop.hypothesis)}`,
            alternatives: base.workshop.alternatives.map((a) => ({
              ...a,
              update: rename(a.update),
              connection: rename(a.connection),
              next: rename(a.next),
            })),
          },
        }
      : {}),
  }
}
