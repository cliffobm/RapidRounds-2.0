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
  revision: '2026-12-08.1-bloom',
  scoringModel: 'equal-decisions-v1',
  progression: 'blooms',
  sourceCaseId: 'lithium-toxicity',
  summary: 'Connect drug exposure, kidney function and neurologic changes.',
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
            'Which part of the admission assessment most directly informs lithium clearance?',
          options: [
            option(
              'a',
              'Current liver function and evidence of hepatic impairment.',
              'Liver enzymes determine the handling of many medicines, but lithium is not principally cleared by hepatic metabolism. A normal liver panel would not establish that lithium elimination is unchanged.'
            ),
            option(
              'b',
              'The frequency and volume of the recent stool losses.',
              'Stool losses help assess volume depletion, which may affect renal lithium handling. They do not directly establish lithium elimination or show how much lithium has left the body.'
            ),
            option(
              'c',
              'Current kidney function compared with the previous baseline.',
              'Lithium is predominantly eliminated by the kidneys. Remembering this basic route explains why a new renal illness can alter exposure even when the prescribed dose has not changed.'
            ),
            option(
              'd',
              'Current respiratory function and oxygen requirement.',
              'Respiratory assessment addresses immediate safety but does not establish lithium elimination. Lithium is predominantly cleared by the kidneys.'
            ),
          ],
          correct: 'c',
          keyCues: [
            'Lithium treatment is ongoing.',
            'A new illness can change organ function.',
          ],
          reasoning:
            'Lithium is predominantly eliminated by the kidneys. A fall in filtration or a change in sodium and water handling can increase exposure even when the prescription is unchanged.',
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
            'Which collection time provides the usual maintenance comparison after the verified 20:00 dose?',
          options: [
            option(
              'a',
              'Use the sample collected at about 08:00, 12 hours after the dose.',
              'Maintenance lithium monitoring commonly uses a sample obtained about 12 hours after the last dose. The exact dose and collection times still need documentation; an acute toxicity assessment may require additional samples on a different schedule.'
            ),
            option(
              'b',
              'Use a 22:00 sample, two hours after the dose.',
              'A post-dose sample cannot be substituted for the usual maintenance comparison because absorption changes the measured concentration. Documenting that timing is useful, but it answers a different question.'
            ),
            option(
              'c',
              'Use a 02:00 sample, six hours after the dose.',
              'A six-hour concentration may inform acute assessment when requested, but it is not equivalent to the usual 12-hour maintenance comparison.'
            ),
            option(
              'd',
              'Use a 20:00 sample the next day, 24 hours after the dose.',
              'A 24-hour result cannot be substituted for a 12-hour comparison without accounting for the different interval. Acute sampling follows the clinical plan rather than waiting for a routine interval.'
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
              'Reduced intake and diarrhea make lower absorption the main medication concern.',
              'Absorption may be uncertain, but losses and sodium changes can also reduce renal elimination. Lower intake cannot be assumed to protect against accumulation.'
            ),
            option(
              'b',
              'Fluid and sodium changes can alter renal handling, increasing exposure without a dose increase.',
              'Volume depletion and sodium changes can impair lithium elimination or increase renal reabsorption. The same prescribed input can then produce a different exposure, which is why the clinical and laboratory review is appropriate.'
            ),
            option(
              'c',
              'Any higher concentration would mainly reflect concentrated blood rather than a change in elimination.',
              'Volume depletion can change renal perfusion and lithium reabsorption, not merely the concentration of an otherwise unchanged exposure. The clinical and renal trends matter.'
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
            'Volume and sodium depletion can increase renal lithium reabsorption and reduce clearance. The same prescribed input can therefore produce more exposure during a new illness; current symptoms and results determine whether this has occurred.',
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
              'The new gastrointestinal symptoms may be a naproxen adverse effect without a change in lithium handling.',
              'Naproxen may cause gastrointestinal harm, but it can also affect renal perfusion and lithium clearance. Treating the symptoms as an isolated adverse effect misses that interaction.'
            ),
            option(
              'b',
              'It causes lithium to become more protein bound, making serum measurements uniformly lower.',
              'This protein-binding explanation does not describe the important lithium–NSAID interaction. It could lead the learner to discount a real clinical or concentration change for the wrong reason.'
            ),
            option(
              'c',
              'The new exposure makes naproxen the primary explanation, with lithium reviewed after that possibility is resolved.',
              'The recent exposure matters partly because it can change lithium handling. A sequential assessment that first excludes a separate naproxen problem can delay recognition of combined risk.'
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
            'NSAID-related inhibition of renal prostaglandins can reduce renal perfusion and lithium clearance, particularly during volume depletion. The added exposure and ongoing losses can compound risk, but neither establishes the sole cause of the current symptoms.',
          debrief:
            'Ask about over-the-counter medicines by name and timing, then connect the answer to the relevant clinical mechanism.',
        }),
        adapt(
          n.items[0]!,
          'bloom-lithium-v01-apply-assessment',
          'apply',
          'Apply baseline comparison to a new neurologic and renal change.',
          {
            prompt:
              'Which TWO changes should lead the urgent medication-safety handoff?',
            reasoning:
              'Reduced filtration and volume depletion can increase lithium exposure without a dose change. New coarse tremor, slowed responses and impaired balance are clinical evidence of harm that must be assessed alongside the acute renal change.',
          }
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
          prompt:
            'What should the nurse recommend while the lithium result is pending?',
          options: [
            option(
              'a',
              'Prioritize renal-perfusion reassessment and use the response to replacement to guide the lithium review.',
              'Perfusion and replacement need review, but their response cannot be a prerequisite for assessing the new neurologic impairment. The examination and medication-safety review need attention now.'
            ),
            option(
              'b',
              'Keep Nadia assisted and monitored, obtain urgent bedside review and clarify the medication hold while the result is processed.',
              'This applies the supplied pathway to the actual current risk: new neurologic impairment during a clearance-changing illness. It combines immediate safety with medication clarification and timely clinical assessment.'
            ),
            option(
              'c',
              'Prioritize the sodium change as the main explanation and request an electrolyte-focused treatment review.',
              'The sodium change may contribute, but it does not account for the whole motor and cognitive pattern or remove the lithium concern. The review needs the combined clinical, exposure and renal picture.'
            ),
            option(
              'd',
              'Request an urgent pharmacy dose assessment based on the previous maintenance result and current medicine list.',
              'Pharmacy input is useful, but a prior maintenance result and medicine list do not replace bedside assessment of current neurologic impairment and the changed clearance context.'
            ),
          ],
          correct: 'b',
          keyCues: [
            'The pathway specifies urgent clinical review.',
            'The present examination differs from baseline.',
            'A result is pending rather than reassuring.',
          ],
          reasoning:
            'New impaired coordination and slowed responses can reflect clinically important toxicity or another acute neurologic problem. Assisted mobility, observation and urgent review protect current function while the concentration and treatment decisions are clarified.',
          debrief:
            'Know what can be implemented immediately and which decisions need a clarified order; the two processes should proceed together.',
        }),
        adapt(
          n.items[1]!,
          'bloom-lithium-v01-analyze-information',
          'analyze',
          'Separate an elimination mechanism, current harm and historical reassurance.',
          {
            prompt:
              'Determine how each finding contributes to the current lithium assessment.',
            columns: [
              {
                id: 'clearance',
                text: 'Helps explain reduced lithium clearance',
              },
              { id: 'clinical', text: 'Supports current neurologic harm' },
              { id: 'baseline', text: 'Provides historical context' },
            ],
            reasoning:
              'Losses, reduced intake and NSAID exposure can lower lithium clearance. The new motor and cognitive findings show current clinical harm, while the older correctly timed result describes stability before those changes occurred.',
          }
        ),
        adapt(
          n.items[2]!,
          'bloom-lithium-v01-analyze-working-concern',
          'analyze',
          'Integrate exposure, clearance and an evolving examination while retaining competing explanations.',
          {
            prompt:
              'Which explanation best accounts for the combined neurologic, renal and exposure changes?',
            reasoning:
              'The combination of chronic lithium exposure, reduced renal clearance and new bilateral coordination and cognitive changes supports clinically important accumulation. Volume depletion, electrolyte disturbance and a structural neurologic problem may also contribute and should remain under evaluation.',
          }
        ),
        adapt(
          n.items[3]!,
          'bloom-lithium-v01-evaluate-monitoring',
          'evaluate',
          'Judge which components make the proposed monitored approach responsive to changing risk.',
          {
            prompt:
              'Which TWO parts of the monitoring plan best detect harm or an inadequate response in Nadia?',
          }
        ),
        adapt(
          n.items[5]!,
          'bloom-lithium-v01-evaluate-discordance',
          'evaluate',
          'Judge readiness to reduce care when the concentration and neurologic recovery differ.',
          {
            prompt:
              'For each finding, decide whether the stated recovery target has improved or remains unresolved.',
            reasoning:
              'Serum lithium can fall before neurologic tissue effects and independent function recover. Improving alertness and secretion handling are favorable, but persistent tremor, unsafe gait and above-baseline creatinine still affect monitoring, mobility and disposition.',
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
            'Build the next fluid plan, including how to assess its effect and respond if it is not tolerated.',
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
                  'Use the next supported mobility assessment and nausea score as the main measures of fluid-plan success.',
                  'Mobility and nausea are useful outcomes, but they do not establish renal response, fluid tolerance or adequate safe intake. The fluid route needs those specific checks as well.'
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
            'Reduced filtration can prolong lithium exposure, while residual incoordination can make intake unsafe. IV replacement requires fluid and respiratory tolerance checks; an oral transition requires swallowing clearance and adequate measured intake. Both need neurologic reassessment.',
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
            'How should the team obtain the timed sample while maintaining Nadia’s care?',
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
                  'Ask to use the earlier downward trend and the next routine local sample rather than the agreed urgent collection.',
                  'A downward trend is useful, but residual neurologic findings and the ordered timed series still need reassessment. The available urgent collection routes meet that objective without an unagreed delay.'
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
                  'Send the latest concentration and current examination, using the receiving service’s routine sampling timetable.',
                  'The current facts are useful, but the time-critical collection and exposure timeline still need explicit ownership. A routine receiving timetable may not meet the requested interval.'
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
            'Serum concentrations and neurologic recovery may change at different rates. Residual symptoms therefore require continued examination and the directed serial sampling even when the local laboratory cannot deliver the requested timing.',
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
            'What does the extended-release formulation add to the exposure assessment?',
          options: [
            option(
              'a',
              'The first concentration should capture the full exposure once the patient has arrived.',
              'Arrival does not define completion of absorption. With uncertain timing and an extended-release product, a first sample may not describe the later peak or total course.'
            ),
            option(
              'b',
              'It releases the dose over a longer interval than an immediate-release preparation.',
              'Formulation influences when medicine may still be entering the circulation. It belongs alongside the actual dose time when serial concentrations are interpreted, particularly if recent exposure is uncertain.'
            ),
            option(
              'c',
              'A morning sample can be compared directly with a previous maintenance result before the dose time is verified.',
              'A clock time does not establish the dose-to-sample interval. Extended release does not remove the need to verify formulation, dose timing and the purpose of the sample.'
            ),
            option(
              'd',
              'The lower peak usually associated with slower delivery makes current accumulation less concerning.',
              'Slower delivery does not protect against impaired elimination or an interacting medicine. The actual concentration trajectory and clinical effects still require assessment.'
            ),
          ],
          correct: 'b',
          keyCues: [
            'The product is extended release.',
            'Actual dose timing is still being checked.',
          ],
          reasoning:
            'Extended release prolongs drug delivery, while the kidneys determine elimination. Uncertain dosing, continuing absorption and changing clearance can all affect serial concentrations; a single result cannot establish the complete course.',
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
            'How could the new thiazide change the safety of Evan’s lithium regimen?',
          options: [
            option(
              'a',
              'The main concern is thiazide-related dizziness without a change in lithium exposure.',
              'Dizziness can occur with a diuretic, but sodium and renal handling changes can also increase lithium exposure. An isolated adverse-effect explanation misses the interaction.'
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
              'The interaction becomes relevant mainly after a lithium dose increase.',
              'Changed renal sodium handling can increase exposure even if lithium input is unchanged. The new diuretic and current physiology matter without a dose increase.'
            ),
          ],
          correct: 'c',
          keyCues: [
            'A thiazide was recently added.',
            'Lithium continued without a documented follow-up result.',
          ],
          reasoning:
            'Thiazide-related sodium loss can increase proximal sodium and lithium reabsorption, reducing lithium clearance. A stable lithium prescription can therefore produce changed exposure after a new diuretic; the current examination and results establish its clinical significance.',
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
            'How should the team describe the first sample while the last dose time remains uncertain?',
          options: [
            option(
              'a',
              'It is a useful current concentration, but not a verified maintenance trough.',
              'A documented collection time does not supply the missing dose time. The result will still be useful, but calling it a maintenance trough would claim a comparison that the exposure history does not support.'
            ),
            option(
              'b',
              'It can serve as the maintenance comparison because no hospital dose preceded it.',
              'Absence of a hospital dose does not establish the interval from the actual pre-arrival dose. The measurement is useful, but its maintenance comparison remains uncertain.'
            ),
            option(
              'c',
              'It is best treated as a post-absorption value because the bottle is extended release.',
              'The product does not establish when the actual last dose was taken or whether absorption is complete. Serial interpretation needs the documented uncertainty.'
            ),
            option(
              'd',
              'It should be discounted until a later result falls within the maintenance interval.',
              'The first result remains useful current information. Later interval membership does not supply the missing dose time or remove the need to assess current symptoms.'
            ),
          ],
          correct: 'a',
          keyCues: [
            'Collection time and dose time are different facts.',
            'The last actual dose remains unverified.',
          ],
          reasoning:
            'A maintenance comparison depends on the interval between the actual dose and collection. Here that interval is unknown, so the result describes current exposure without establishing a trough or confirming an extra ingestion.',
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
          prompt:
            'What should the renal and electrolyte results add to the lithium assessment?',
          options: [
            option(
              'a',
              'They can establish whether volume depletion alone explains the symptoms before lithium is considered.',
              'Volume depletion and lithium effects can interact. Renal and electrolyte results inform the combined assessment rather than creating a sequential rule that first excludes one cause.'
            ),
            option(
              'b',
              'They can establish the amount of any extra lithium dose from the sodium change.',
              'The sodium change does not reliably reconstruct ingestion amount. Actual exposure needs reconciliation, while these results assess physiology and potential altered elimination.'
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
            'Reduced filtration and sodium depletion can lower lithium clearance. The concentration describes exposure at one time; renal and electrolyte trends help explain whether exposure may continue changing and whether other contributors to symptoms are present.',
          debrief:
            'Connect monitoring to its purpose so a normal or abnormal result is not treated as an isolated answer.',
        }),
        adapt(
          e.items[0]!,
          'bloom-lithium-v02-apply-comparison',
          'apply',
          'Apply a baseline comparison when a new motor change appears.',
          {
            prompt:
              'Which TWO changes should lead the urgent handoff about Evan’s usual lithium regimen?',
            reasoning:
              'A thiazide, sodium loss and reduced renal function can increase lithium exposure despite an unchanged prescription. New coarse tremor and impaired turning add current evidence of harm, even though the last dose and any extra ingestion remain uncertain.',
          }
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
            'What should the nurse recommend now while actual doses are still being verified?',
          options: [
            option(
              'a',
              'Make reconstruction of the last dose and formulation the main priority for the first clinical review.',
              'Exposure reconstruction is important, but the new motor findings are already established. Bedside assessment and protection from further unreviewed dosing should proceed while that history is clarified.'
            ),
            option(
              'b',
              'Lead with thiazide-related sodium depletion and use its correction to judge the need for a lithium change.',
              'Sodium depletion can contribute to symptoms and increase lithium reabsorption. It cannot be treated as a separate problem that must resolve before the lithium and neurologic assessment proceeds.'
            ),
            option(
              'c',
              'Arrange urgent bedside assessment, assisted mobility and the specified dose review while the exposure history is clarified.',
              'This applies the provided safety process to the current examination. It preserves uncertainty about extra exposure while acting on established clinical changes and preventing further unreviewed dosing.'
            ),
            option(
              'd',
              'Prioritize an accurately timed repeat concentration as the main evidence for changing the observation plan.',
              'A repeat concentration will inform care, but current impaired coordination already requires a responsive clinical observation and safety plan. The examination need not wait for a verified sampling interval.'
            ),
          ],
          correct: 'c',
          keyCues: [
            'New neurologic findings are established.',
            'An extra dose is possible but not established.',
            'The pathway specifies immediate clinical review.',
          ],
          reasoning:
            'New coarse tremor and impaired turning are established changes, even though the exposure timeline remains uncertain. Accumulation can occur during prescribed use when clearance falls, so clinical review and protection from further unreviewed exposure cannot wait for a complete pill count.',
          debrief:
            'Act on verified harm while stating the uncertainty accurately. Do not require a complete causal explanation before escalating.',
        }),
        adapt(
          e.items[1]!,
          'bloom-lithium-v02-analyze-random-result',
          'analyze',
          'Differentiate what an in-interval random sample supports from what remains unresolved.',
          {
            prompt:
              'Which interpretations of the first concentration can the team support?',
            columns: [
              { id: 'supported', text: 'Supported by the current evidence' },
              { id: 'unsupported', text: 'Needs evidence we do not yet have' },
            ],
          }
        ),
        adapt(
          e.items[2]!,
          'bloom-lithium-v02-analyze-rising-series',
          'analyze',
          'Integrate a rising concentration, formulation and worsening examination without inventing an extra dose.',
          {
            prompt:
              'Which explanation best accounts for the rising concentration and worsening examination?',
            reasoning:
              'A rising concentration without further local dosing can reflect continuing absorption, impaired elimination or both. New confusion and slurred speech make that trajectory clinically concerning; the exact contribution of an unconfirmed extra dose remains unresolved.',
          }
        ),
        adapt(
          e.items[3]!,
          'bloom-lithium-v02-evaluate-surveillance',
          'evaluate',
          'Judge the adequacy of the proposed surveillance during an uncertain exposure.',
          {
            prompt:
              'Which TWO parts of the plan are most useful for detecting a worsening course in Evan?',
            reasoning:
              'Chronic exposure and reduced clearance can produce neurologic effects that do not track a single serum result. A time-linked examination and laboratory series identifies divergence, while reconciled dose history and active holds reduce interpretation error and prevent further unreviewed exposure.',
          }
        ),
        adapt(
          e.items[5]!,
          'bloom-lithium-v02-evaluate-recovery',
          'evaluate',
          'Judge clinical recovery separately from an improving concentration and resolved nausea.',
          {
            prompt:
              'Which conclusions about recovery and readiness for the next step are supported?',
            columns: [
              { id: 'improved', text: 'Shows improvement' },
              { id: 'review', text: 'Still needs clinical reassessment' },
              { id: 'unproven', text: 'Cannot be concluded yet' },
            ],
            reasoning:
              'Orientation, nausea, coordination and renal clearance can recover at different rates. A lower concentration supports progress but does not establish safe independent mobility or authorize resumption of the regimen that preceded the renal and interaction changes.',
          }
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
            'Build the handoff plan that preserves the medication holds and ongoing assessment.',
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
            'Residual tremor and impaired turning show incomplete neurologic recovery despite a falling serum value. A conflicting administration list could reintroduce the implicated medicines before recovery and prescribing review are complete, so reconciliation and continuing observation must accompany transfer.',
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
            'How should the team revise the transfer plan when the available escort cannot provide the ordered observations?',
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
            'Improved orientation does not establish recovery of coordination or remove the possibility of renewed neurologic decline. A corrected medication list prevents new exposure, but it does not provide observation during transit; the escort or the timing must change to preserve that care.',
          debrief:
            'A plan is a connected set of responsibilities and conditions. Changing one resource requires checking how the other components still fit.',
        }),
      ],
    },
  ],
}
