import type {
  CaseItem,
  CaseOption,
  ClinicalCase,
  PlanCaseItem,
  PlanSlot,
} from '../clinical-case-types'
import { lithiumToxicityCase } from './lithium-toxicity'

const option = (id: string, text: string, rationale: string): CaseOption => ({
  id,
  text,
  rationale,
})
const adapt = (
  item: CaseItem,
  id: string,
  bloomLevel: 'apply' | 'analyze' | 'evaluate',
  objective: string,
  changes: Partial<CaseItem> = {}
): CaseItem => ({ ...item, ...changes, id, bloomLevel, objective }) as CaseItem
const single = (
  item: Omit<Extract<CaseItem, { format: 'single' }>, 'format'>
): CaseItem => ({ ...item, format: 'single' })
type PlanDraft = Omit<
  PlanCaseItem,
  'format' | 'bloomLevel' | 'links' | 'examples'
> & { compatibility?: string; contingency?: string }
/** Permute and rekey stable presentations; no repeated all-first/all-second answer pattern. */
const plan = ({
  compatibility,
  contingency,
  ...item
}: PlanDraft): PlanCaseItem => {
  const seed = [...item.id].reduce(
    (sum, character) => sum + character.charCodeAt(0),
    0
  )
  const maps: Record<string, Record<string, string>> = {}
  const slots = item.slots.map((part, index) => {
    const offset = (seed + index * 3) % part.options.length
    const ordered = [
      ...part.options.slice(offset),
      ...part.options.slice(0, offset),
    ]
    const ids = Object.fromEntries(
      ordered.map((choice, position) => [
        choice.id,
        String.fromCharCode(97 + position),
      ])
    )
    maps[part.id] = ids
    return {
      ...part,
      options: ordered.map((choice) => ({ ...choice, id: ids[choice.id]! })),
      accepted: part.accepted.map((id) => ids[id]!),
    }
  })
  const pair = (left: string, right: string): [string, string][] =>
    ['a', 'b'].map((id): [string, string] => [
      maps[left]![id]!,
      maps[right]![id]!,
    ])
  return {
    ...item,
    format: 'plan',
    bloomLevel: 'create',
    slots,
    links: [
      {
        id: 'care-surveillance',
        label: 'Surveillance covers the selected clinical pathway',
        leftSlot: 'action',
        rightSlot: 'monitor',
        pairs: pair('action', 'monitor'),
        rationale:
          compatibility ??
          'Residual ataxia and recent confusion require uninterrupted neurologic observation, and the timed lithium series needs an actual collection and result owner. A pathway that describes only receiving observations while the patient waits locally, or only local observations during transit, leaves clinically important deterioration or sampling unobserved.',
      },
      {
        id: 'care-contingency',
        label: 'The contingency addresses the selected pathway’s clinical risk',
        leftSlot: 'action',
        rightSlot: 'escalation',
        pairs: pair('action', 'escalation'),
        rationale:
          contingency ??
          'New drowsiness, weaker secretion handling or worsening coordination needs prompt assessment even if a previous lithium result fell. The contingency must be executable during the actual local, sampling or transport interval; a response assigned only to the other setting cannot cover those changes.',
      },
    ],
    examples: ['a', 'b'].map((id) =>
      slots.map((part) => `${part.id}:${maps[part.id]![id]}`)
    ),
  }
}
const slot = (
  id: string,
  label: string,
  options: CaseOption[],
  rationale: string
): PlanSlot => ({ id, label, options, accepted: ['a', 'b'], rationale })
const n = lithiumToxicityCase.variants[0]!
const e = lithiumToxicityCase.variants[1]!

export const bloomLithiumCase: ClinicalCase = {
  ...lithiumToxicityCase,
  id: 'case-room-lithium-toxicity',
  revision: '2026-12-07.1-bloom',
  progression: 'blooms',
  sourceCaseId: 'lithium-toxicity',
  summary:
    'Move from lithium fundamentals to interpreting discordant trends and constructing a safe ongoing-care plan.',
  variants: [
    {
      ...n,
      handoff:
        '08:00: Nadia has been assessed for three days of diarrhea and reduced intake. She is alert, speaks clearly, and has her usual slight hand tremor; her partner confirms independent walking at baseline. A clinician has requested renal, electrolyte and lithium samples and is reviewing the due medicine before any further lithium is given. Her prescription has been unchanged for two years; a correctly timed concentration six weeks ago was 0.8 mmol/L and creatinine was 0.9 mg/dL. She took lithium at 20:00 yesterday and recently used naproxen for back pain. No additional dose or sedative has been administered in care.',
      items: [
        single({
          id: 'bloom-lithium-v01-remember-clearance',
          bloomLevel: 'remember',
          objective: 'Recall the principal route of lithium elimination.',
          skill: 'recognize_cues',
          update:
            '08:00: While the requested samples are being collected, the admission review identifies lithium as a medicine requiring attention during a new illness.',
          observations: [
            'Nadia is alert and her examination remains at the documented baseline.',
            'No further lithium will be given before the clinician completes the medication review.',
          ],
          prompt:
            'Which organ function is most directly relevant to lithium elimination?',
          options: [
            option(
              'a',
              'Hepatic drug-metabolizing enzyme activity.',
              'Liver enzymes determine the handling of many medicines, but lithium is not principally cleared by hepatic metabolism. A normal liver panel would not establish that lithium elimination is unchanged.'
            ),
            option(
              'b',
              'Biliary secretion into the gastrointestinal tract.',
              'Biliary secretion matters for selected medicines, but it is not the main route used to assess lithium clearance. Diarrhea matters here through fluid and electrolyte changes rather than predictable removal of lithium in stool.'
            ),
            option(
              'c',
              'Kidney function and renal handling of lithium.',
              'Lithium is predominantly eliminated by the kidneys. Remembering this basic route explains why a new renal illness can alter exposure even when the prescribed dose has not changed.'
            ),
            option(
              'd',
              'Pulmonary excretion through ventilation.',
              'Ventilation is essential to assess in an ill patient, but lithium is not principally eliminated through the lungs. A normal respiratory rate does not establish that its clearance is adequate.'
            ),
          ],
          correct: 'c',
          keyCues: [
            'Lithium treatment is ongoing.',
            'A new illness can change organ function.',
          ],
          reasoning:
            'Begin with the elimination route before interpreting a new concentration. Renal handling is a relevant knowledge prerequisite, not a diagnosis of the present illness.',
          debrief:
            'Recall which organ handles the medicine so later laboratory and clinical changes can be connected meaningfully.',
        }),
        single({
          id: 'bloom-lithium-v01-remember-sampling',
          bloomLevel: 'remember',
          objective:
            'Recall the usual timing convention for a maintenance lithium concentration.',
          skill: 'recognize_cues',
          update:
            '08:05: The medication record verifies the last lithium dose at 20:00 yesterday. The sample requested at about 08:00 is intended for a maintenance comparison.',
          observations: [
            'No morning dose has been given.',
            'The laboratory result must retain its collection time.',
          ],
          prompt:
            'Which timing description best identifies the usual maintenance comparison sample?',
          options: [
            option(
              'a',
              'A sample approximately 12 hours after the last dose.',
              'Maintenance lithium monitoring commonly uses a sample obtained about 12 hours after the last dose. The exact dose and collection times still need documentation; an acute toxicity assessment may require additional samples on a different schedule.'
            ),
            option(
              'b',
              'A sample immediately after the next dose is swallowed.',
              'A post-dose sample cannot be substituted for the usual maintenance comparison because absorption changes the measured concentration. Documenting that timing is useful, but it answers a different question.'
            ),
            option(
              'c',
              'A sample whenever the patient next passes urine.',
              'Urine passage does not define the standard serum sampling interval. It contributes to renal assessment but does not anchor a maintenance serum concentration to the preceding dose.'
            ),
            option(
              'd',
              'A sample after the next meal has been completed.',
              'Meal timing can influence tolerability and some drug absorption, but completion of a meal does not define the usual maintenance lithium comparison. Dose-to-sample timing is the relevant convention.'
            ),
          ],
          correct: 'a',
          keyCues: [
            'The preceding dose time is known.',
            'The purpose is a maintenance comparison.',
          ],
          reasoning:
            'A maintenance concentration is interpreted against a documented timing convention. Recalling that convention prevents a random result from being treated as an equivalent trough.',
          debrief:
            'Keep dose time, formulation and sample time attached to the number. This convention does not postpone assessment when toxicity is suspected.',
        }),
        single({
          id: 'bloom-lithium-v01-understand-fluid',
          bloomLevel: 'understand',
          objective:
            'Explain why an unchanged prescription can become less safe during fluid loss.',
          skill: 'analyze_cues',
          update:
            '08:10: Nadia asks why the team is reviewing lithium when she has taken the same prescription for two years.',
          observations: [
            'She reports reduced intake during three days of diarrhea.',
            'No extra dose has been reported; the new laboratory results are not yet available.',
          ],
          prompt:
            'Which explanation best connects this illness with the medication review?',
          options: [
            option(
              'a',
              'The illness is expected to increase hepatic conversion into an active lithium metabolite.',
              'Lithium is not cleared through a major hepatic activation pathway. That explanation borrows a familiar drug-interaction mechanism but does not explain the fluid-loss risk for this medicine.'
            ),
            option(
              'b',
              'Fluid and sodium changes can alter renal handling, increasing exposure without a dose increase.',
              'Volume depletion and sodium changes can impair lithium elimination or increase renal reabsorption. The same prescribed input can then produce a different exposure, which is why the clinical and laboratory review is appropriate.'
            ),
            option(
              'c',
              'Diarrhea establishes that the current lithium dose has already been removed from the body.',
              'Diarrhea is not evidence that a prescribed dose has been safely eliminated. It may instead change hydration and renal handling, so this interpretation can falsely reassure the patient and clinician.'
            ),
            option(
              'd',
              'A stable long-term prescription makes new symptoms more likely to be unrelated to lithium.',
              'Prior tolerance is useful baseline information but does not guarantee current tolerance during a new illness. Changes in elimination can connect a longstanding prescription to a new adverse effect.'
            ),
          ],
          correct: 'b',
          keyCues: [
            'The prescribed input is unchanged.',
            'Fluid losses and intake have changed.',
          ],
          reasoning:
            'Explain the relationship between drug input and elimination rather than simply naming dehydration as a risk. The explanation remains conditional until current findings establish the course.',
          debrief:
            'A medication review should account for changed physiology as well as changed prescriptions.',
        }),
        single({
          id: 'bloom-lithium-v01-understand-nsaid',
          bloomLevel: 'understand',
          objective:
            'Explain why a newly added over-the-counter medicine belongs in the exposure history.',
          skill: 'analyze_cues',
          update:
            '08:15: Nadia produces a naproxen container and says she did not consider an over-the-counter medicine part of her regular medication list.',
          observations: [
            'Naproxen was started during the gastrointestinal illness.',
            'The clinician is already reviewing all administered and self-taken medicines.',
          ],
          prompt:
            'Why is the naproxen timeline relevant to interpreting lithium safety?',
          options: [
            option(
              'a',
              'It changes the reliability of the lithium assay without changing actual exposure.',
              'An assay problem would require specific laboratory evidence. The clinically relevant interaction here is the potential change in renal function and lithium clearance, not a routine false lithium result.'
            ),
            option(
              'b',
              'It causes lithium to become more protein bound, making serum measurements uniformly lower.',
              'This protein-binding explanation does not describe the important lithium–NSAID interaction. It could lead the learner to discount a real clinical or concentration change for the wrong reason.'
            ),
            option(
              'c',
              'It indicates that the symptoms must be an allergic response to naproxen.',
              'A new medicine belongs in the differential, but timing alone does not establish an allergy or exclude lithium involvement. The assessment must connect the clinical findings to the relevant mechanism.'
            ),
            option(
              'd',
              'It can affect renal function and reduce lithium clearance during an already vulnerable period.',
              'NSAIDs can increase lithium concentrations through effects on renal handling. The timing during reduced intake and fluid loss makes the added exposure especially relevant, without proving that it is the only cause.'
            ),
          ],
          correct: 'd',
          keyCues: [
            'An NSAID was newly introduced.',
            'Fluid losses were already present.',
          ],
          reasoning:
            'Explain why the sequence matters: an interacting exposure appears during a physiologic change that can also reduce clearance. The history informs interpretation rather than supplying a diagnosis by itself.',
          debrief:
            'Ask about over-the-counter medicines by name and timing, then connect the answer to the relevant clinical mechanism.',
        }),
        adapt(
          n.items[0]!,
          'bloom-lithium-v01-apply-assessment',
          'apply',
          'Apply baseline comparison to a new neurologic and renal change.'
        ),
        single({
          id: 'bloom-lithium-v01-apply-safety',
          bloomLevel: 'apply',
          objective:
            'Use the medication-safety pathway while the concentration is pending.',
          skill: 'take_action',
          update:
            '09:35: Nadia remains unsteady with slowed responses. A local medication-safety pathway requires immediate clinical review for a new neurologic change during lithium treatment; the next due dose remains under review.',
          observations: [
            'The lithium result is pending.',
            'She is awake and managing secretions, but needs help with mobility.',
            'A bedside clinician and the hospital toxicology service can be contacted now.',
          ],
          prompt: 'Which action best applies this pathway to Nadia now?',
          options: [
            option(
              'a',
              'Use the previous stable concentration to complete the due-dose check, then repeat the examination after the result.',
              'The previous concentration predates the illness and the new examination. It cannot authorize routine dose administration or make clinical review wait for a laboratory result.'
            ),
            option(
              'b',
              'Keep Nadia assisted and monitored, obtain urgent bedside review and clarify the medication hold while the result is processed.',
              'This applies the supplied pathway to the actual current risk: new neurologic impairment during a clearance-changing illness. It combines immediate safety with medication clarification and timely clinical assessment.'
            ),
            option(
              'c',
              'Begin an oral-fluid challenge and reassess walking after intake before contacting the team.',
              'Oral intake and mobility need individualized safety assessment. A trial response should not become a prerequisite for urgent review of new neurologic findings and possible toxicity.'
            ),
            option(
              'd',
              'Request a later routine pharmacy review while continuing the prior observation schedule.',
              'Pharmacy input is valuable, but the change is current and clinically significant. A routine later review and an unchanged observation schedule do not implement the stated urgent pathway.'
            ),
          ],
          correct: 'b',
          keyCues: [
            'The pathway specifies urgent clinical review.',
            'The present examination differs from baseline.',
            'A result is pending rather than reassuring.',
          ],
          reasoning:
            'Apply the safety process to the patient before a number arrives. The nursing action protects mobility and observation while the authorized team determines medication and treatment decisions.',
          debrief:
            'Know what can be implemented immediately and which decisions need a clarified order; the two processes should proceed together.',
        }),
        adapt(
          n.items[1]!,
          'bloom-lithium-v01-analyze-information',
          'analyze',
          'Separate an elimination mechanism, current harm and historical reassurance.'
        ),
        adapt(
          n.items[2]!,
          'bloom-lithium-v01-analyze-working-concern',
          'analyze',
          'Integrate exposure, clearance and an evolving examination while retaining competing explanations.'
        ),
        adapt(
          n.items[3]!,
          'bloom-lithium-v01-evaluate-monitoring',
          'evaluate',
          'Judge which components make the proposed monitored approach responsive to changing risk.',
          {
            prompt:
              'Which TWO features are most important when judging whether this monitored approach remains adequate as Nadia changes?',
          }
        ),
        adapt(
          n.items[5]!,
          'bloom-lithium-v01-evaluate-discordance',
          'evaluate',
          'Judge readiness to reduce care when the concentration and neurologic recovery differ.',
          {
            rows:
              n.items[5]!.format === 'matrix'
                ? n.items[5]!.rows.map((row, index) =>
                    index === 0
                      ? {
                          ...row,
                          text: 'Greater alertness with continued ability to manage secretions supports improvement in the observed clinical course.',
                          rationale:
                            'The current examination is more alert than during the first day and secretion handling remains intact. These are useful favorable findings, but persistent tremor, impaired walking and occasional loss of the conversation show that recovery is incomplete.',
                        }
                      : row
                  )
                : [],
          }
        ),
        plan({
          id: 'bloom-lithium-v01-create-continuity',
          objective:
            'Construct a coherent setting-specific monitoring and deterioration plan.',
          skill: 'generate_solutions',
          update:
            '06:30 the next day: Nadia is more alert but still needs help to walk. The treating team requests a conditional replacement plan: continue the prescribed IV fluid pathway while oral intake is unreliable, or propose an ordered oral transition only after a formal swallow assessment clears it and adequate intake is demonstrated. Either pathway retains medication holds, neurologic observations and assisted mobility. No nurse-directed fluid target or lithium restart is authorized.',
          observations: [
            'Lithium is 1.0 mmol/L and creatinine 1.4 mg/dL, both improving but not a complete recovery of function.',
            'Formal swallowing clearance and adequate oral intake have not yet been demonstrated.',
            'Both proposals require clinician review; current IV orders continue until a replacement is explicitly ordered.',
          ],
          prompt:
            'Construct one conditional replacement plan, matching the fluid route, its surveillance and its deterioration contingency.',
          compatibility:
            'The IV pathway needs prescribed delivery, renal/fluid-balance assessment and monitoring for intolerance. An oral-transition proposal needs documented swallow clearance, actual intake and reassessment of renal and neurologic response. Swallow clearance alone cannot establish IV-fluid tolerance, and an IV input/output record cannot establish that oral intake is safe or adequate.',
          contingency:
            'An IV-support plan needs review for new respiratory intolerance, inadequate urine output or neurologic decline. An oral-transition plan also needs a specific response to coughing, reduced alertness or inadequate intake. A plan that omits its own route’s failure mode is incomplete even if its other components are reasonable.',
          slots: [
            slot(
              'action',
              'Choose the conditional fluid proposal',
              [
                option(
                  'a',
                  'Retain the prescribed IV replacement while intake is unreliable, with continuing medication holds and assisted mobility.',
                  'This uses the current authorized route while recovery and intake remain incomplete. The plan must include assessment of its renal, fluid and neurologic effects rather than simply continue a bag.'
                ),
                option(
                  'b',
                  'Propose a clinician-ordered oral transition only after formal swallow clearance and demonstrated adequate intake.',
                  'An oral proposal is reasonable only with its stated safety and adequacy prerequisites. It is not an instruction to offer unrestricted oral fluid or independently stop the current IV order.'
                ),
                option(
                  'c',
                  'Propose an early oral transition after one tolerated bedside sip, supported by the improving lithium result.',
                  'A brief sip and a lower concentration do not meet the stated swallowing-clearance and intake-adequacy prerequisites. The plan needs evidence that the route is safe and sufficient, not only that one attempt was tolerated.'
                ),
                option(
                  'd',
                  'Propose reducing IV replacement from the creatinine improvement and use oral encouragement as evidence that intake will be adequate.',
                  'Renal improvement is useful but does not establish actual intake, swallowing safety or the response after IV support is reduced. Encouraging intake cannot replace measuring delivery and tolerance before an authorized transition.'
                ),
              ],
              'Either conditional route can be proposed, but its clinical prerequisites must remain explicit.'
            ),
            slot(
              'monitor',
              'Match surveillance to the replacement route',
              [
                option(
                  'a',
                  'Pair prescribed IV delivery with urine output, fluid-balance and respiratory assessment, renal results and serial neurologic checks.',
                  'IV support needs evidence of both perfusion response and tolerance, particularly during renal injury. A normal concentration does not replace these observations or the examination.'
                ),
                option(
                  'b',
                  'Confirm swallowing clearance, measure actual oral intake and tolerance, and pair the transition with renal and neurologic reassessment.',
                  'The oral-transition proposal depends on a safe route and sufficient actual intake. An order permitting oral fluid is not proof that either condition has been met.'
                ),
                option(
                  'c',
                  'Trend lithium results and leave the examination frequency to the next routine shift assessment.',
                  'The current examination remains abnormal, so laboratory surveillance alone is not an adequate plan. The agreed neurologic observations should remain explicit.'
                ),
                option(
                  'd',
                  'Use independent walking as the next reassessment task to establish discharge readiness quickly.',
                  'Nadia is currently unsafe without help. An unassisted mobility trial creates avoidable harm and does not replace the ordered neurologic and renal follow-up.'
                ),
              ],
              'The selected route determines which delivery, safety and adequacy evidence must accompany the common clinical observations.'
            ),
            slot(
              'escalation',
              'Build the route-specific deterioration contingency',
              [
                option(
                  'a',
                  'Seek prompt review for new dyspnea, poor urine output or neurologic decline during IV replacement, without independently increasing the infusion.',
                  'This addresses fluid intolerance, inadequate response and the ongoing neurologic risk while preserving clinician-directed adjustment of the fluid prescription.'
                ),
                option(
                  'b',
                  'For coughing, reduced alertness or inadequate intake after an approved oral transition, stop the unsafe oral step and seek immediate reassessment and replacement-plan review.',
                  'The oral proposal needs an aspiration and adequacy contingency. It does not assume that swallowing safety or intake will remain unchanged after one successful assessment.'
                ),
                option(
                  'c',
                  'Collect the next concentration before escalating a recurrence of drowsiness so the handoff is complete.',
                  'A complete laboratory handoff is useful, but it must not delay response to airway or neurologic deterioration. Clinical harm can progress while a sample is processed.'
                ),
                option(
                  'd',
                  'Use the current creatinine improvement as the condition for restarting home medicines if tremor persists.',
                  'Creatinine improvement is not authorization to restart lithium or naproxen. Persistent function changes and the individualized specialist plan remain relevant.'
                ),
              ],
              'The contingency must address the selected replacement route’s clinical failure mode.'
            ),
          ],
          keyCues: [
            'Neurologic recovery is incomplete despite improving results.',
            'Oral safety and adequacy are prerequisites rather than established facts.',
            'The replacement route determines its monitoring and contingency.',
          ],
          reasoning:
            'Construct the action, surveillance and contingency as one clinically usable proposal. Individually reasonable statements are insufficient if the chosen route’s delivery, tolerance or safety requirements are left untested.',
          debrief:
            'A patient-specific plan connects its intervention to evidence of benefit, tolerance and a response when its assumptions fail. More than one coherent conditional proposal can satisfy those requirements.',
        }),
        plan({
          id: 'bloom-lithium-v01-create-lab-constraint',
          objective:
            'Adapt the care plan when the required laboratory capability changes.',
          skill: 'generate_solutions',
          update:
            '08:00: The local laboratory cannot process the next ordered lithium sample within the time requested by toxicology. Nadia is awake with unchanged residual tremor and impaired balance. The team offers two authorized solutions: keep her here with a time-critical courier collection accepted by the referral laboratory, or transfer with an equipped escort to the monitored receiving unit that can process the sample onsite.',
          observations: [
            'A new neurologic change still requires immediate bedside reassessment.',
            'Medication holds and assisted mobility remain active.',
            'A laboratory delay has not changed the prescribed observation plan.',
          ],
          prompt:
            'Adapt the plan to the laboratory constraint, constructing one complete collection-and-care pathway.',
          slots: [
            slot(
              'action',
              'Choose the authorized response to the delay',
              [
                option(
                  'a',
                  'Keep Nadia in local monitored care and activate the agreed time-critical courier collection.',
                  'This preserves observation while using the referral service already accepted by the treating team. It requires a real collection, tracking and results callback arrangement.'
                ),
                option(
                  'b',
                  'Use the approved monitored transfer so the receiving unit can perform the time-critical sampling onsite.',
                  'The alternative is workable with an equipped escort and a confirmed receiving service. A laboratory problem alone does not justify removing monitoring during the move.'
                ),
                option(
                  'c',
                  'Cancel the next sample because the earlier value was improving.',
                  'The timed series was requested to follow the actual course. A prior downward trend does not authorize cancelling a specialist-directed reassessment.'
                ),
                option(
                  'd',
                  'Convert the next sample to an outpatient test while maintaining the planned medication hold.',
                  'A medication hold does not make unsupported outpatient monitoring appropriate when function remains abnormal and the team has specified inpatient reassessment.'
                ),
              ],
              'Select one of the two team-authorized solutions rather than alter the monitoring objective independently.'
            ),
            slot(
              'monitor',
              'Make the sampling pathway operational',
              [
                option(
                  'a',
                  'Record collection time, confirm courier pickup and referral-lab receipt, and assign a local clinician to receive the result.',
                  'A courier pathway is incomplete without collection, transit tracking and an identified callback owner. The local nurse also continues the prescribed examination checks.'
                ),
                option(
                  'b',
                  'Send the previous samples and dose history; confirm transport observations, receiving collection time and a named receiving result owner.',
                  'A monitored transfer must carry the exposure timeline and identify who will collect and interpret the next result. This is a different operational plan from a local courier.'
                ),
                option(
                  'c',
                  'Send the previous concentration without its dose and collection times to reduce handoff complexity.',
                  'The timing context matters to interpretation, especially with chronic exposure and changing clearance. Removing it weakens rather than streamlines the clinical handoff.'
                ),
                option(
                  'd',
                  'Request a creatinine result in place of lithium and continue the existing sample schedule afterward.',
                  'Renal results contribute to assessment but do not replace the ordered lithium series. Changing the requested test needs clinical agreement rather than substitution for convenience.'
                ),
              ],
              'Tie the next sample and its callback to the selected local or receiving service.'
            ),
            slot(
              'escalation',
              'Assign the contingency while waiting',
              [
                option(
                  'a',
                  'Keep urgent local clinical review available; notify toxicology if courier timing fails or the examination worsens.',
                  'The local pathway must respond to both clinical deterioration and failure of the agreed sampling process. Neither should be hidden until a later routine handoff.'
                ),
                option(
                  'b',
                  'Agree escort and receiving-team escalation for deterioration or inability to meet the receiving sample time.',
                  'The transfer pathway needs a usable response during transport and on arrival. Naming the receiving service is appropriate only when the move is actually selected.'
                ),
                option(
                  'c',
                  'Base escalation on entry above the laboratory interval rather than persistent neurologic findings.',
                  'A laboratory boundary does not replace the examination or the clinical context. Worsening protective ability or cognition requires review even if a previous concentration fell.'
                ),
                option(
                  'd',
                  'Make further sampling dependent on whether the next lithium dose will be restarted.',
                  'The need to follow an evolving toxicity course exists independently of any decision to restart treatment. Monitoring cannot be deferred by an unresolved future prescription decision.'
                ),
              ],
              'A revised plan retains clinical triggers and adds a response to failure of its new resource arrangement.'
            ),
          ],
          keyCues: [
            'The ordered sample is time-critical.',
            'Two equivalent authorized collection pathways exist.',
            'Clinical abnormalities and medication holds persist.',
          ],
          reasoning:
            'Changing a resource changes how a plan is delivered, not the underlying clinical objective. Build collection ownership, continuing observation and an actionable failure contingency into the selected pathway.',
          debrief:
            'Adapt the logistics without silently reducing surveillance. A plan remains coherent only if its monitoring and escalation can occur where the patient actually is.',
        }),
      ],
    },
    {
      ...e,
      handoff:
        '08:00: Evan arrives for assessment of nausea and reduced intake after hydrochlorothiazide was added eight days ago. At the initial clinician assessment he is oriented, speaks clearly and can turn without assistance; his daughter describes independent baseline function. Extended-release lithium is a long-term prescription, and no further dose will be given before review. The last dose time is being reconciled. Two weeks ago creatinine was 1.0 mg/dL and sodium 139 mmol/L. Current samples and repeat observations have been requested; there is no documented post-thiazide lithium result.',
      items: [
        single({
          id: 'bloom-lithium-v02-remember-formulation',
          bloomLevel: 'remember',
          objective:
            'Recall how extended-release formulation affects the exposure timeline.',
          skill: 'recognize_cues',
          update:
            '08:00: The medication bottle is labeled extended-release lithium. Evan is initially oriented while staff verify what he actually took.',
          observations: [
            'The time of the last dose is not yet established.',
            'No lithium has been administered in urgent care.',
          ],
          prompt:
            'Which basic property of this formulation belongs in the sampling history?',
          options: [
            option(
              'a',
              'It makes the dose independent of kidney function once swallowed.',
              'Extended release changes delivery from the dosage form, not the kidney’s role in elimination. Renal assessment remains necessary even when the product releases medicine over a longer interval.'
            ),
            option(
              'b',
              'It releases the dose over a longer interval than an immediate-release preparation.',
              'Formulation influences when medicine may still be entering the circulation. It belongs alongside the actual dose time when serial concentrations are interpreted, particularly if recent exposure is uncertain.'
            ),
            option(
              'c',
              'It turns every morning concentration into a valid maintenance trough.',
              'A clock time does not establish the dose-to-sample interval. Extended release does not remove the need to verify formulation, dose timing and the purpose of the sample.'
            ),
            option(
              'd',
              'It prevents a prescription-level dose from accumulating during a new illness.',
              'The release mechanism does not protect against impaired elimination or an interacting medicine. A prescribed dose can accumulate when renal handling changes.'
            ),
          ],
          correct: 'b',
          keyCues: [
            'The product is extended release.',
            'Actual dose timing is still being checked.',
          ],
          reasoning:
            'Recall the formulation property before assigning meaning to the first result. Release and elimination are separate processes that can both affect the exposure timeline.',
          debrief:
            'Document formulation as well as drug name. Do not infer a known absorption or elimination course from a single result.',
        }),
        single({
          id: 'bloom-lithium-v02-remember-interaction',
          bloomLevel: 'remember',
          objective:
            'Recall an established interaction relevant to the newly reconciled medicine.',
          skill: 'recognize_cues',
          update:
            '08:05: Reconciliation confirms that hydrochlorothiazide was added eight days earlier and lithium was continued.',
          observations: [
            'The new diuretic was prescribed for hypertension.',
            'There is no post-change lithium concentration yet.',
          ],
          prompt:
            'Which established interaction should the medication review include?',
          options: [
            option(
              'a',
              'Thiazides accelerate lithium removal by stimulating hepatic metabolism.',
              'Lithium is not mainly eliminated through hepatic metabolism. That mechanism would falsely reassure the team about a medicine interaction involving renal and sodium handling.'
            ),
            option(
              'b',
              'Thiazides protect against lithium accumulation by increasing urine production.',
              'A higher urine volume does not establish greater lithium elimination. Diuretic effects on sodium and renal handling can increase lithium concentrations rather than guarantee protection.'
            ),
            option(
              'c',
              'Thiazides can increase lithium exposure through changes in renal handling.',
              'This interaction is an established reason for close lithium and clinical monitoring after a new diuretic is introduced. It identifies a relevant risk without proving the cause of Evan’s current symptoms.'
            ),
            option(
              'd',
              'Thiazides affect the laboratory display but not the amount of lithium in the body.',
              'This is not simply a reference-interval or display interaction. The actual exposure may change, so the clinical examination and accurately timed measurements remain important.'
            ),
          ],
          correct: 'c',
          keyCues: [
            'A thiazide was recently added.',
            'Lithium continued without a documented follow-up result.',
          ],
          reasoning:
            'Retrieve the relevant interaction before interpreting current evidence. A known risk is a reason to investigate; it is not proof of an overdose or of the only possible diagnosis.',
          debrief:
            'Changes to one prescription can alter the safety of another long-standing medicine.',
        }),
        single({
          id: 'bloom-lithium-v02-understand-trough',
          bloomLevel: 'understand',
          objective:
            'Explain why an unverified dose time limits a maintenance comparison.',
          skill: 'analyze_cues',
          update:
            '08:10: Evan and his daughter give different accounts of whether the last dose was last evening. No new neurologic abnormality is present at this assessment.',
          observations: [
            'The collection time will be documented exactly.',
            'The dose history is incomplete rather than a confirmed extra ingestion.',
          ],
          prompt:
            'Why should the first sample not automatically be described as a maintenance trough?',
          options: [
            option(
              'a',
              'The interval from the actual last dose is unknown, so the sample’s timing context is unresolved.',
              'A documented collection time does not supply the missing dose time. The result will still be useful, but calling it a maintenance trough would claim a comparison that the exposure history does not support.'
            ),
            option(
              'b',
              'The laboratory cannot measure lithium accurately until the dose history is complete.',
              'The assay can provide a concentration despite incomplete history. The uncertainty limits interpretation of that concentration, not whether the laboratory can perform the measurement.'
            ),
            option(
              'c',
              'Any sample collected before a new hospital dose will be lower than the true serum concentration.',
              'Sampling before a new dose does not itself create a predictable measurement bias. The relevant issue is the unresolved time and formulation of the preceding actual exposure.'
            ),
            option(
              'd',
              'The presence of a second medicine makes all lithium concentrations unsuitable for comparison.',
              'An interaction changes exposure and the clinical questions being asked; it does not make every measurement uninterpretable. Serial results with timing, kidney findings and examination remain valuable.'
            ),
          ],
          correct: 'a',
          keyCues: [
            'Collection time and dose time are different facts.',
            'The last actual dose remains unverified.',
          ],
          reasoning:
            'Explain the missing relationship needed for a trough comparison. Preserve uncertainty without discarding useful current information or converting a possible extra dose into a confirmed event.',
          debrief:
            'State what a result can support and what additional history is needed before it is compared with maintenance monitoring.',
        }),
        single({
          id: 'bloom-lithium-v02-understand-kidney',
          bloomLevel: 'understand',
          objective:
            'Explain how renal and sodium changes may connect a new diuretic to lithium exposure.',
          skill: 'analyze_cues',
          update:
            '08:15: Evan asks why the team requested kidney and electrolyte tests as well as a lithium concentration. He reports that food and fluid intake have decreased over two days.',
          observations: [
            'A thiazide was added recently.',
            'The previous creatinine and sodium provide a baseline comparison.',
          ],
          prompt: 'Which explanation best connects these requested tests?',
          options: [
            option(
              'a',
              'Kidney tests determine whether the lithium assay needs a different reference interval for this hospital.',
              'Reference intervals and clinical targets need interpretation, but that does not explain the central purpose of measuring renal function during this illness. The tests assess a potential change in elimination and vulnerability.'
            ),
            option(
              'b',
              'Electrolyte abnormalities distinguish intentional from accidental lithium exposure.',
              'Electrolytes cannot determine intent or establish whether an extra dose occurred. They help assess physiology and risk, while the actual administration history requires separate reconciliation.'
            ),
            option(
              'c',
              'Normal kidney results would establish that nausea cannot be medication related.',
              'Normal renal findings would not rule out every lithium adverse effect or another medication problem. They inform the exposure assessment rather than settling the cause of symptoms by themselves.'
            ),
            option(
              'd',
              'Changes in renal function and sodium balance can alter lithium handling and help explain a changed concentration.',
              'This connects the tests to a plausible mechanism. The clinician still needs the examination, formulation and serial timing information to judge current harm and the appropriate response.'
            ),
          ],
          correct: 'd',
          keyCues: [
            'Kidney clearance matters for lithium.',
            'A new diuretic and reduced intake may change physiology.',
          ],
          reasoning:
            'Explain why several measurements answer complementary questions. A serum drug result describes exposure at a time; renal and electrolyte data help interpret how that exposure may be changing.',
          debrief:
            'Connect monitoring to its purpose so a normal or abnormal result is not treated as an isolated answer.',
        }),
        adapt(
          e.items[0]!,
          'bloom-lithium-v02-apply-comparison',
          'apply',
          'Apply a baseline comparison when a new motor change appears.'
        ),
        single({
          id: 'bloom-lithium-v02-apply-review',
          bloomLevel: 'apply',
          objective:
            'Apply an urgent medication-safety pathway despite incomplete dose history.',
          skill: 'take_action',
          update:
            '08:45: Evan now needs support when turning and has a coarse tremor. The first sample is pending. The local pathway calls for urgent clinical review of new neurologic findings during lithium treatment and withholding a due dose pending an explicit medication review.',
          observations: [
            'No further lithium has been administered.',
            'The daughter is helping verify actual doses.',
            'A clinician is available while reconciliation continues.',
          ],
          prompt:
            'Which action best applies the pathway without making the uncertain history a barrier?',
          options: [
            option(
              'a',
              'Finish the pill-organizer count before arranging clinical review of the new motor findings.',
              'An accurate count is useful, but it should proceed alongside rather than before assessment of current harm. The pathway is triggered by the examination, not by proof of an extra ingestion.'
            ),
            option(
              'b',
              'Treat the absence of a witnessed extra dose as reassurance and keep the usual next dose scheduled.',
              'Accumulation can occur with prescribed use when clearance changes. Lack of a witnessed extra dose does not establish safety or satisfy the stated requirement for medication review.'
            ),
            option(
              'c',
              'Arrange urgent bedside assessment, assisted mobility and the specified dose review while the exposure history is clarified.',
              'This applies the provided safety process to the current examination. It preserves uncertainty about extra exposure while acting on established clinical changes and preventing further unreviewed dosing.'
            ),
            option(
              'd',
              'Repeat the first sample after the dose history is complete and defer interpretation of the current assessment.',
              'Serial samples may be required, but repeating a laboratory test is not a substitute for clinical review of new impaired coordination. The assessment is actionable even while the history remains incomplete.'
            ),
          ],
          correct: 'c',
          keyCues: [
            'New neurologic findings are established.',
            'An extra dose is possible but not established.',
            'The pathway specifies immediate clinical review.',
          ],
          reasoning:
            'Apply the pathway to evidence that is already available, while continuing the missing-information work. Neither uncertainty nor lack of a reported overdose cancels a current safety concern.',
          debrief:
            'Act on verified harm while stating the uncertainty accurately. Do not require a complete causal explanation before escalating.',
        }),
        adapt(
          e.items[1]!,
          'bloom-lithium-v02-analyze-random-result',
          'analyze',
          'Differentiate what an in-interval random sample supports from what remains unresolved.'
        ),
        adapt(
          e.items[2]!,
          'bloom-lithium-v02-analyze-rising-series',
          'analyze',
          'Integrate a rising concentration, formulation and worsening examination without inventing an extra dose.'
        ),
        adapt(
          e.items[3]!,
          'bloom-lithium-v02-evaluate-surveillance',
          'evaluate',
          'Judge the adequacy of the proposed surveillance during an uncertain exposure.',
          {
            prompt:
              'Which TWO features are most important in judging whether the proposed monitored approach can detect a worsening course?',
          }
        ),
        adapt(
          e.items[5]!,
          'bloom-lithium-v02-evaluate-recovery',
          'evaluate',
          'Judge clinical recovery separately from an improving concentration and resolved nausea.'
        ),
        plan({
          id: 'bloom-lithium-v02-create-transfer-hold',
          objective:
            'Construct a transfer or hold-and-reconcile plan that preserves medication holds.',
          skill: 'generate_solutions',
          update:
            '21:00 on the second day: Evan remains oriented with residual tremor and assisted turning. A monitored receiving bed is available, but its draft medication list copied home lithium and hydrochlorothiazide as scheduled doses. The treating team permits either correcting and explicitly accepting the holds before a monitored transfer, or keeping Evan here while the prescriber and pharmacist resolve the discrepancy. No restart is authorized.',
          observations: [
            'Lithium is 0.9 mmol/L and creatinine 1.2 mg/dL; functional recovery is incomplete.',
            'The corrected inpatient hold orders are active.',
            'A copied home list conflicts with the current orders.',
          ],
          prompt:
            'Construct a coherent medication-safety and surveillance plan for one permitted transfer decision.',
          slots: [
            slot(
              'action',
              'Choose the reconciliation pathway',
              [
                option(
                  'a',
                  'Keep Evan locally monitored and defer departure while the discrepancy is resolved by the prescribing team and pharmacist.',
                  'Deferring departure is permitted and prevents an unresolved list from becoming a new administered exposure. The local observation and hold orders remain active.'
                ),
                option(
                  'b',
                  'Transfer only after the receiving team accepts a corrected list with both holds and the equipped escort is ready.',
                  'This is also permitted when reconciliation precedes departure and acceptance is explicit. The home list cannot be treated as an order to restart the implicated medicines.'
                ),
                option(
                  'c',
                  'Send the home list and ask the family to remind the next nurse about the medication holds.',
                  'Family involvement is valuable but cannot substitute for a reconciled medication order and direct professional handoff. The current discrepancy could otherwise lead to an unreviewed restart.'
                ),
                option(
                  'd',
                  'Transfer with the holds highlighted in the narrative handoff and leave the copied scheduled entries for receiving-prescriber reconciliation.',
                  'A narrative warning does not resolve a conflicting actionable administration list. The permitted transfer pathway requires a corrected accepted list before departure, not competing instructions that the next team must discover before a due dose.'
                ),
              ],
              'Both a local reconciliation hold and an accepted corrected transfer can be coherent; an uncorrected administration pathway cannot.'
            ),
            slot(
              'monitor',
              'Assign the verified next observations and results',
              [
                option(
                  'a',
                  'Retain the current nurse’s neurologic checks and sampling responsibilities while local reconciliation remains open.',
                  'This covers the interval while Evan remains on the current unit. A destination plan alone would not assign the ongoing local observations.'
                ),
                option(
                  'b',
                  'Send exact dose and sample times, escort observations and the next collection due time to the named receiving nurse.',
                  'A corrected drug list alone is not a full toxicity handoff. Clinical trajectory and collection ownership must continue across transport and reception.'
                ),
                option(
                  'c',
                  'Use the 0.9 mmol/L result to remove further examination checks from the handoff.',
                  'The examination is not yet at baseline and the improving number does not prove independent function. Removing those checks would discard clinically important unresolved risk.'
                ),
                option(
                  'd',
                  'Ask the receiving team to estimate the last pre-arrival dose time from the current concentration.',
                  'A serum concentration does not reconstruct an uncertain dose time reliably. Send the documented uncertainty and actual serial collection times rather than create a precise history from the number.'
                ),
              ],
              'The selected pathway needs an identified observation owner and an honest exposure timeline.'
            ),
            slot(
              'escalation',
              'Specify the failure or deterioration response',
              [
                option(
                  'a',
                  'Contact the local prescriber urgently for worsening cognition or if an unreviewed dose remains due in the local MAR.',
                  'The local pathway must address both neurologic deterioration and an actionable administration error. Escalation should occur before an incorrect dose is given.'
                ),
                option(
                  'b',
                  'Agree the escort’s deterioration response and receiving prescriber contact for any unresolved hold or proposed restart after transfer.',
                  'This assigns the relevant clinical and medication decisions to the professionals available during the chosen move and on arrival.'
                ),
                option(
                  'c',
                  'Allow the next scheduled sample to determine whether an unresolved copied order can be administered.',
                  'A laboratory result is not a replacement for an explicit prescribing decision. The order conflict requires reconciliation rather than a nurse-created concentration-based restart rule.'
                ),
                option(
                  'd',
                  'Treat any remaining tremor as baseline now that orientation has recovered.',
                  'Orientation and motor recovery can differ. The documented current tremor remains greater than baseline, so it cannot be dismissed because another outcome has improved.'
                ),
              ],
              'The contingency addresses current function and the medication-order conflict in the setting actually selected.'
            ),
          ],
          keyCues: [
            'The current holds and copied home list conflict.',
            'Two safe resolution pathways are permitted.',
            'The examination is improved but not at baseline.',
          ],
          reasoning:
            'Create continuity by connecting the transfer decision, monitoring ownership and an actionable medication-error contingency. A correct hold statement is insufficient if the next administration system still says to give the dose.',
          debrief:
            'Construct a plan that survives a handoff: one reconciled order set, an honest exposure timeline and an identified clinician for the next change.',
        }),
        plan({
          id: 'bloom-lithium-v02-create-escort-constraint',
          objective:
            'Adapt the transfer plan when escort capability changes without reducing surveillance.',
          skill: 'generate_solutions',
          update:
            '21:20: The receiving medication list has been corrected, but the planned escort cannot perform the ordered neurologic observations. The treating team authorizes either remaining here until a suitable escort is available or arranging a different equipped transport team with confirmed receiving acceptance. Evan remains unchanged, and no medicine restart has been ordered.',
          observations: [
            'Medication reconciliation is complete but the transport capability is not.',
            'Ongoing neurologic observation remains ordered.',
            'The next lithium and renal collection times are documented.',
          ],
          prompt:
            'Revise the plan for the transport constraint while preserving the clinical and medication safeguards.',
          slots: [
            slot(
              'action',
              'Choose a feasible observation-preserving pathway',
              [
                option(
                  'a',
                  'Delay departure on the current monitored unit until an appropriate escort is available.',
                  'This addresses the newly identified capability gap without changing the clinical observation requirement or the medication holds.'
                ),
                option(
                  'b',
                  'Use an alternative equipped team after confirming escort capability and receiving acceptance.',
                  'An alternative is permitted if it can actually deliver the required observation and deterioration response. A label such as transport available is not enough.'
                ),
                option(
                  'c',
                  'Send Evan with the available escort because the receiving unit is monitored.',
                  'Monitoring at the destination does not cover the interval in transit. The identified escort gap remains clinically important even after the medication list is corrected.'
                ),
                option(
                  'd',
                  'Accept the available escort after an unchanged predeparture GCS and ask the receiving unit to repeat the full examination on arrival.',
                  'A predeparture total and an arrival examination do not cover the identified transit observation gap. Residual coordination changes and the active order still require an escort capable of the specified surveillance during the journey.'
                ),
              ],
              'Adapt the resources to the required care rather than reducing the required care to fit the available transport.'
            ),
            slot(
              'monitor',
              'Preserve the next observation and sample ownership',
              [
                option(
                  'a',
                  'Continue local checks and document who will collect the next sample if departure is delayed beyond its due time.',
                  'A delay changes which unit is responsible for the next collection. The plan must explicitly retain that local duty until an accepted transfer occurs.'
                ),
                option(
                  'b',
                  'Verify the alternative escort’s observation process and receiving ownership of the next timed sample before departure.',
                  'This makes the substitute transfer pathway operational and preserves the timing context across the move.'
                ),
                option(
                  'c',
                  'Leave the sample marked as a receiving-unit task even if Evan remains locally after its due time.',
                  'A task assigned to a destination that has not received the patient creates a foreseeable gap. Ownership must follow the actual location and timing.'
                ),
                option(
                  'd',
                  'Rely on the family to identify any new confusion while the assigned staff attend to transport arrangements.',
                  'Family reports can add information, but they do not replace the ordered professional observations or an identified bedside owner.'
                ),
              ],
              'The next collection and examination must have an owner throughout the selected pathway.'
            ),
            slot(
              'escalation',
              'Define the response if the revised pathway fails',
              [
                option(
                  'a',
                  'Seek immediate local review for a new examination change and notify the team if the delay prevents the next ordered sample.',
                  'This is actionable while Evan remains here and accounts for both clinical deterioration and failure of the sampling schedule.'
                ),
                option(
                  'b',
                  'Use the agreed transport deterioration response and contact the receiving clinician if the alternate journey cannot meet observation or sampling requirements.',
                  'The alternative transfer must include a usable response if the intended clinical capability or timing is lost during the move.'
                ),
                option(
                  'c',
                  'Postpone clinical escalation until the transport problem is resolved so one team can receive a complete handoff.',
                  'New neurologic changes require timely review independent of logistical completion. A complete handoff is not a reason to delay action on current deterioration.'
                ),
                option(
                  'd',
                  'Leave decisions about a missed collection to the receiving service once the delayed transfer and handoff are completed.',
                  'The patient remains under the current service until transfer is accepted and occurs. A missed clinically directed collection needs timely local review; future receiving responsibility cannot cover an unassigned interval now.'
                ),
              ],
              'A revised logistics plan still needs setting-specific clinical triggers and a response to operational failure.'
            ),
          ],
          keyCues: [
            'The medication problem is resolved but a monitoring gap has appeared.',
            'The examination and active orders are unchanged.',
            'Two resource-compatible solutions are authorized.',
          ],
          reasoning:
            'Revise the plan around the new constraint without discarding the original safety objective. Correct reconciliation and adequate transport capability are separate requirements and both must hold.',
          debrief:
            'A plan is a connected set of responsibilities and conditions. Changing one resource requires checking how the other components still fit.',
        }),
      ],
    },
  ],
}
