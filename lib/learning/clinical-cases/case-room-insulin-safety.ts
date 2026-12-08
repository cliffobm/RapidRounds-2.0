import type {
  CaseItem,
  CaseOption,
  ClinicalCase,
  PlanCaseItem,
  PlanSlot,
} from '../clinical-case-types'
import { insulinSafetyCase } from './insulin-safety'

const option = (id: string, text: string, rationale: string): CaseOption => ({
  id,
  text,
  rationale,
})
const single = (
  item: Omit<Extract<CaseItem, { format: 'single' }>, 'format'>
): CaseItem => ({ ...item, format: 'single' })
const adapt = (
  item: CaseItem,
  id: string,
  bloomLevel: 'analyze' | 'evaluate',
  objective: string,
  changes: Partial<CaseItem> = {}
): CaseItem => ({ ...item, ...changes, id, bloomLevel, objective }) as CaseItem
const slot = (
  id: string,
  label: string,
  options: CaseOption[],
  rationale: string
): PlanSlot => ({ id, label, options, accepted: ['a', 'b'], rationale })
type PlanDraft = Omit<
  PlanCaseItem,
  'format' | 'bloomLevel' | 'links' | 'examples'
> & { compatibility: string }
/** Stable presentation permutations prevent repeated correct-position patterns. */
const plan = ({ compatibility, ...item }: PlanDraft): PlanCaseItem => {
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
        id: 'action-observation',
        label: 'Surveillance fits the actual carbohydrate and insulin pathway',
        leftSlot: 'action',
        rightSlot: 'monitor',
        pairs: pair('action', 'monitor'),
        rationale: compatibility,
      },
      {
        id: 'action-contingency',
        label: 'The contingency addresses the selected pathway’s failure mode',
        leftSlot: 'action',
        rightSlot: 'escalation',
        pairs: pair('action', 'escalation'),
        rationale:
          'A plan must respond to the way its actual support can fail. A feed/meal transition needs an intake and dose-timing contingency; continuing an IV bridge needs a delivery and fasting-coverage contingency. Naming a reasonable trigger from the other pathway leaves the selected one incomplete.',
      },
    ],
    examples: ['a', 'b'].map((id) =>
      slots.map((part) => `${part.id}:${maps[part.id]![id]}`)
    ),
  }
}
const s = insulinSafetyCase.variants[0]!
const n = insulinSafetyCase.variants[1]!

export const bloomInsulinCase: ClinicalCase = {
  ...insulinSafetyCase,
  id: 'case-room-insulin-safety',
  revision: '2026-12-07.1-bloom',
  progression: 'blooms',
  sourceCaseId: 'insulin-safety',
  summary:
    'Build from insulin and glucose fundamentals to recurrent-low reasoning and an adaptable nutrition-support plan.',
  variants: [
    {
      ...s,
      handoff:
        '07:30: Samira is alert and converses normally while continuous nasogastric feeding runs at the prescribed 60 mL/hour through a verified tube. POC glucose is 164 mg/dL. The fictional MAR schedules regular insulin 4 units subcutaneously at 08:00 for this feeding; glargine 10 units was administered at 21:00 yesterday. The active hospital hypoglycemia order uses IV dextrose when oral intake is unsafe, POC reassessment every 15 minutes and repeat treatment below 70 mg/dL. Her established post-stroke dysphagia makes oral carbohydrate unsafe. Prescribers review recurrent lows and any change to nutrition or scheduled insulin.',
      items: [
        single({
          id: 'bloom-insulin-v01-remember-measurement',
          bloomLevel: 'remember',
          objective:
            'Recall the threshold used by the supplied hypoglycemia order.',
          skill: 'recognize_cues',
          update:
            '07:30: Samira remains alert and her feeding is running. The nurse reviews the active hypoglycemia order before administering the scheduled nutrition-related insulin.',
          observations: [
            'Current POC glucose is 164 mg/dL.',
            'The stated order defines treatment and 15-minute reassessment for glucose below 70 mg/dL.',
          ],
          prompt:
            'Which POC result meets the glucose threshold in this supplied order?',
          options: [
            option(
              'a',
              'A POC glucose of 92 mg/dL.',
              'This value does not meet the supplied below-70 threshold. A downward trend may still warrant review in context, but it should not be confused with the explicit treatment threshold in this question.'
            ),
            option(
              'b',
              'A POC glucose of 118 mg/dL.',
              'This value is above the stated threshold. Its meaning depends on the current clinical situation, but the task here is to recall the boundary in the actual order rather than invent a different one.'
            ),
            option(
              'c',
              'A POC glucose of 76 mg/dL.',
              'This result may deserve attention to trend and ongoing exposure, but it is not below the supplied treatment threshold. Monitoring and treatment thresholds serve different purposes.'
            ),
            option(
              'd',
              'A POC glucose of 48 mg/dL.',
              'This result is below 70 mg/dL and meets the threshold specified in the case’s active order. Later decisions must also consider symptoms, the safe route and ongoing insulin exposure.'
            ),
          ],
          correct: 'd',
          keyCues: [
            'The threshold is supplied in the order.',
            'The task asks which value crosses it.',
          ],
          reasoning:
            'Recall the stated threshold without converting it into a complete care plan. Recognizing a low result is one prerequisite for applying the clinical pathway safely.',
          debrief:
            'Know the active order’s threshold, then use the patient’s condition and safe route when applying it.',
        }),
        single({
          id: 'bloom-insulin-v01-remember-components',
          bloomLevel: 'remember',
          objective:
            'Recall the purpose of the scheduled nutrition-related insulin component.',
          skill: 'recognize_cues',
          update:
            '07:35: The MAR distinguishes regular insulin for continuous feeding from the basal glargine already administered the previous evening.',
          observations: [
            'The feed-related regular insulin dose is scheduled at 08:00.',
            'No new symptoms or interruption of feeding is present.',
          ],
          prompt:
            'Which function describes the scheduled regular insulin in this MAR?',
          options: [
            option(
              'a',
              'Coverage of carbohydrate supplied by the continuous feeding.',
              'The case explicitly assigns this regular insulin to nutritional coverage. Recognizing that purpose helps explain why its safety must be reconsidered if carbohydrate delivery changes.'
            ),
            option(
              'b',
              'Background insulin coverage during periods without nutrition.',
              'The MAR assigns background coverage to a separate basal component. The scheduled regular insulin here is linked to actual continuous feeding, so the two components cannot be assumed to have interchangeable purposes.'
            ),
            option(
              'c',
              'Correction of a high glucose measurement before each scheduled dose.',
              'Regular insulin may be prescribed as correctional insulin in other orders, but this MAR assigns the scheduled dose to nutritional coverage. Its purpose cannot be inferred from the product name alone.'
            ),
            option(
              'd',
              'Coverage of oral meals after continuous feeding is completed.',
              'This scheduled dose covers carbohydrate delivered during the current continuous feeding. A later oral-meal plan would require its own intake and insulin orders rather than changing the stated purpose of this dose.'
            ),
          ],
          correct: 'a',
          keyCues: [
            'The MAR states the component’s nutritional purpose.',
            'Basal glargine is recorded separately.',
          ],
          reasoning:
            'Recall what each insulin component is intended to cover before judging whether the present delivery still matches that purpose. This question does not ask the learner to select a new dose.',
          debrief:
            'Name the insulin component and its purpose rather than using the undifferentiated phrase “the insulin.”',
        }),
        single({
          id: 'bloom-insulin-v01-understand-mismatch',
          bloomLevel: 'understand',
          objective:
            'Explain why interruption of feeding matters after nutritional insulin has been given.',
          skill: 'analyze_cues',
          update:
            '08:20: Regular insulin was administered at 08:00 while feeding was running. During a routine safety discussion, Samira asks why the nurse checks whether the pump is actually delivering the feed.',
          observations: [
            'The feed is still running and Samira remains at baseline.',
            'The administered dose cannot be removed if the pump later stops.',
          ],
          prompt:
            'Which explanation best connects feeding delivery with this insulin dose?',
          options: [
            option(
              'a',
              'Stopping the pump stops absorption of the injected insulin at the same time.',
              'Injected insulin does not stop acting because enteral delivery stops. This explanation would conceal rather than explain the potential mismatch between continuing insulin effect and absent carbohydrate.'
            ),
            option(
              'b',
              'The feed controls how quickly insulin is cleared from the injection site.',
              'Feed delivery does not directly switch off absorption from the injection site. The central relationship is ongoing glucose-lowering effect compared with the carbohydrate that is actually available.'
            ),
            option(
              'c',
              'An interruption can remove expected carbohydrate while the administered insulin continues to act.',
              'This explains the continuing exposure–intake mismatch. The nurse must establish actual delivery and obtain the appropriate authorized bridge or regimen review when nutrition changes.'
            ),
            option(
              'd',
              'A normal glucose result before the dose predicts that a later feeding interruption will be tolerated.',
              'An earlier result describes the conditions at that time. It cannot establish the future response after insulin has been given and the carbohydrate supply changes.'
            ),
          ],
          correct: 'c',
          keyCues: [
            'The insulin dose has already been given.',
            'The carbohydrate supply can change independently.',
          ],
          reasoning:
            'Explain two processes that do not stop together. Understanding the relationship is more useful than memorizing that every pump interruption has exactly the same clinical consequence.',
          debrief:
            'Compare actual exposure with actual nutrition; a scheduled feed is not evidence that carbohydrate reached the patient.',
        }),
        single({
          id: 'bloom-insulin-v01-understand-renal',
          bloomLevel: 'understand',
          objective:
            'Explain why new kidney dysfunction changes hypoglycemia surveillance.',
          skill: 'analyze_cues',
          update:
            '08:25: The team is reviewing a possible new renal illness. Samira remains alert with feeding running while the current renal sample is processed.',
          observations: [
            'Yesterday’s creatinine was 1.2 mg/dL.',
            'The administered insulin and actual glucose trend must remain part of the assessment.',
          ],
          prompt:
            'Why could worsening kidney function increase concern about a subsequent low glucose result?',
          options: [
            option(
              'a',
              'Kidney dysfunction means a POC result will consistently read falsely low.',
              'Renal illness does not justify routinely dismissing POC lows as measurement error. Unexpected values can be checked through the hospital process, but current symptoms and measured glucose still require assessment.'
            ),
            option(
              'b',
              'Insulin effect and glucose regulation can change, increasing the risk of prolonged or recurrent hypoglycemia.',
              'Renal impairment can increase hypoglycemia risk and require closer monitoring and individualized insulin review. The result does not specify a replacement dose; it changes the interpretation of continuing exposure.'
            ),
            option(
              'c',
              'A creatinine increase establishes that another insulin dose was administered.',
              'Creatinine describes renal physiology, not a verified medication administration. A dosing error needs a separate exposure reconstruction rather than inference from this laboratory result.'
            ),
            option(
              'd',
              'A renal change removes the need to consider the feeding prescription.',
              'Kidney function and nutrition are complementary parts of the risk assessment. Neither makes the other irrelevant when deciding why glucose is falling or what ongoing support is required.'
            ),
          ],
          correct: 'b',
          keyCues: [
            'Renal function may have changed.',
            'Nutrition and administered insulin remain relevant.',
          ],
          reasoning:
            'Explain how altered physiology can prolong risk without making the drug chart or intake record disappear from the analysis. More than one contributor can operate together.',
          debrief:
            'A new renal result should prompt closer exposure and trend review, not a fixed dose rule or dismissal of a measured low.',
        }),
        single({
          id: 'bloom-insulin-v01-apply-rescue',
          bloomLevel: 'apply',
          objective:
            'Apply the supplied hypoglycemia order to a symptomatic low with unsafe oral intake.',
          skill: 'take_action',
          update:
            '10:00: Feeding stopped at 09:00 after tube displacement. Samira is clammy and slow to answer. POC glucose is 48 mg/dL; the IV is patent. The 08:00 regular insulin dose was administered and no carbohydrate has replaced the interrupted feed.',
          observations: [
            'She is NPO with established unsafe swallowing.',
            'The active order provides IV dextrose rescue and a POC check 15 minutes after treatment.',
            'Creatinine is now 2.4 mg/dL, up from 1.2 yesterday.',
          ],
          prompt: 'Which action best applies the active order now?',
          options: [
            option(
              'a',
              'Restart feeding through the displaced tube and recheck glucose at the next regular feeding assessment.',
              'The displaced tube is not a safe route and restarting it is not the supplied hypoglycemia rescue. The confirmed symptomatic low needs prompt treatment through the available authorized route.'
            ),
            option(
              'b',
              'Obtain the next renal result before deciding whether the POC value needs treatment.',
              'Renal information helps explain recurrence risk but does not justify postponing rescue for this current symptomatic low. The supplied threshold and safe route are already clear.'
            ),
            option(
              'c',
              'Use the prescribed IV rescue, stay with Samira and arrange the specified 15-minute POC reassessment.',
              'This applies the active order to a confirmed low when oral carbohydrate is unsafe. It treats the immediate problem while the team simultaneously reviews feeding access and continuing insulin effect.'
            ),
            option(
              'd',
              'Offer oral glucose gel and review the feed-related insulin after swallowing improves.',
              'An oral route is unsafe in the supplied scenario. Rescue should use the authorized available IV route rather than depend on improvement in a pre-existing swallowing limitation.'
            ),
          ],
          correct: 'c',
          keyCues: [
            'POC glucose is 48 mg/dL with symptoms.',
            'Oral intake and the displaced tube are unsafe.',
            'An IV rescue order and patent IV are available.',
          ],
          reasoning:
            'Use the supplied pathway in the new situation rather than merely identify the abnormal number. The safe rescue route and scheduled reassessment are part of the same action.',
          debrief:
            'Treat the current low through the authorized safe route while another team member helps address the continuing cause.',
        }),
        single({
          id: 'bloom-insulin-v01-apply-recheck',
          bloomLevel: 'apply',
          objective:
            'Carry out the reassessment attached to a rescue treatment.',
          skill: 'take_action',
          update:
            '10:15: Following the prescribed IV rescue, POC glucose is 104 mg/dL and Samira’s attention returns to baseline. Feeding remains off. The hypoglycemia protocol has not yet met its stated stabilization criteria.',
          observations: [
            'The repeat result documents a response to rescue.',
            'Regular insulin from 08:00 and last night’s basal dose were actually administered.',
            'The nurse has notified the prescriber of the interrupted feeding and renal change.',
          ],
          prompt:
            'Which next step best implements the active reassessment process?',
          options: [
            option(
              'a',
              'Continue protocol-directed POC checks and obtain an authorized prevention plan while nutrition is unavailable.',
              'A response to rescue does not establish that ongoing risk has ended. Continue the active reassessment and address the known carbohydrate gap through the authorized team.'
            ),
            option(
              'b',
              'Return immediately to usual premeal glucose checks because mentation has normalized.',
              'The patient receives continuous feeding rather than ordinary meals, and active insulin exposure continues. A single post-rescue result is insufficient to replace the active protocol with usual timing.'
            ),
            option(
              'c',
              'Repeat a full rescue dose now because insulin was given earlier.',
              'Further rescue is guided by current measurements, symptoms and the protocol, not simply the existence of an earlier insulin dose. Ongoing prevention requires its own reviewed plan.'
            ),
            option(
              'd',
              'Use the normal POC result to release the next scheduled nutritional dose unchanged.',
              'The feeding situation and renal physiology differ from those for which the schedule was written. A normal supported result does not authorize continuing nutritional insulin without review.'
            ),
          ],
          correct: 'a',
          keyCues: [
            'Initial rescue worked.',
            'Nutrition remains unavailable.',
            'The active protocol has not established stabilization.',
          ],
          reasoning:
            'Apply reassessment as part of treatment rather than stop at initial symptom relief. The next scheduled treatment and the prevention plan need to reflect the actual ongoing conditions.',
          debrief:
            'A correct first action includes its follow-up. Ask what could make the problem recur after the initial response.',
        }),
        adapt(
          s.items[1]!,
          'bloom-insulin-v01-analyze-response',
          'analyze',
          'Separate evidence of rescue response from contributors to continuing recurrence risk.',
          {
            update:
              '10:20: You review the response already documented at 10:15 after the 10:00 prescribed IV rescue: POC glucose was 104 mg/dL and Samira’s attention returned to baseline. The displaced tube remains out of use. No additional rescue has been given.',
          }
        ),
        adapt(
          s.items[2]!,
          'bloom-insulin-v01-analyze-recurrence',
          'analyze',
          'Integrate repeated lows with ongoing insulin effect and unavailable feeding.'
        ),
        adapt(
          s.items[3]!,
          'bloom-insulin-v01-evaluate-bridge',
          'evaluate',
          'Judge proposed prevention components against the recurrence mechanism.',
          {
            prompt:
              'Which TWO proposals best withstand review against the documented recurrence risk while feeding remains unavailable?',
          }
        ),
        adapt(
          s.items[5]!,
          'bloom-insulin-v01-evaluate-supported-stability',
          'evaluate',
          'Judge what stable values during IV carbohydrate support do and do not establish.',
          {
            update:
              'At 11:05 the prescriber ordered D10W at 40 mL/hour during feeding interruption, ongoing protocol POC surveillance and review before the 14:00 nutritional dose. By 12:30 POC values are 112, 118 and 121 mg/dL at the ordered intervals, and Samira converses normally. The ordered infusion is running. A replacement tube has been cleared for use, but feeding has not yet restarted.',
          }
        ),
        plan({
          id: 'bloom-insulin-v01-create-feed-transition',
          objective:
            'Construct a plan matching nutrition delivery, surveillance and a route-specific contingency.',
          skill: 'generate_solutions',
          update:
            '13:00: The replacement tube is cleared, POC glucose is 118 mg/dL and Samira is alert on the ordered D10W bridge. She has mild nausea. The prescriber permits either starting the written cautious feed-restart plan now, or continuing the IV bridge during a short bedside review of nausea before starting. The bridge must not be reduced without a separate order; the 14:00 nutritional insulin remains deferred.',
          observations: [
            'Actual feeding has not restarted yet.',
            'Renal function remains worse than baseline.',
            'The prescribed POC surveillance continues through either pathway.',
          ],
          prompt:
            'Build one complete plan for a permitted feeding decision, including the observations and response that decision requires.',
          compatibility:
            'Starting feeding changes actual carbohydrate delivery and requires tracking feed delivery, tolerance and glucose during that transition. Continuing only the IV bridge requires explicit glucose surveillance and a time-bound review while the feed is still absent. A plan for one state cannot substitute for monitoring the other.',
          slots: [
            slot(
              'action',
              'Choose the authorized nutrition step',
              [
                option(
                  'a',
                  'Begin the cautious feed restart as written while maintaining the current IV bridge pending a reviewed transition order.',
                  'This uses the cleared route and the authorized restart plan without independently stopping glucose support or releasing the deferred insulin dose.'
                ),
                option(
                  'b',
                  'Continue the prescribed IV bridge and obtain the permitted short bedside nausea review before initiating feeding.',
                  'This is an authorized alternative while the route is available but tolerance needs assessment. It needs a time-bound review rather than an indefinite unmonitored delay.'
                ),
                option(
                  'c',
                  'Stop IV carbohydrate as soon as the feed pump is programmed to avoid overlapping support.',
                  'A programmed rate is not proof of delivery or tolerance, and no bridge-reduction order has been given. The transition must be prescribed and followed.'
                ),
                option(
                  'd',
                  'Administer the deferred nutritional dose because the replacement tube has been cleared.',
                  'Route clearance does not establish actual carbohydrate delivery or reinstate an explicitly deferred dose. The insulin order still requires review of the current intake and glucose plan.'
                ),
              ],
              'Select a permitted nutrition pathway without independently changing the bridge or insulin orders.'
            ),
            slot(
              'monitor',
              'Specify the observations this nutrition step requires',
              [
                option(
                  'a',
                  'Verify delivered feed volume and tolerance, and document POC measurements around the actual restart under the continuing protocol.',
                  'Restarting feeding introduces a new carbohydrate source. Monitoring must establish actual delivery and response, not just the pump setting or the pre-restart value.'
                ),
                option(
                  'b',
                  'Maintain protocol POC checks during the IV-only interval and document the agreed time for reassessing nausea and the delayed restart.',
                  'While feeding remains absent, the IV bridge and active insulin exposure still determine risk. A specific reassessment time keeps the temporary delay from becoming a care gap.'
                ),
                option(
                  'c',
                  'Record the tube-clearance result as evidence that the prescribed feed volume has been delivered.',
                  'A cleared route permits use but does not establish how much nutrition reached the patient. Clearance and actual delivery answer different questions.'
                ),
                option(
                  'd',
                  'Use stable vital signs instead of further POC checks while IV dextrose is running.',
                  'Stable vital signs do not establish glucose stability. The support is part of the conditions under which the patient is doing well and does not remove the need for ordered measurements.'
                ),
              ],
              'Monitor the actual carbohydrate state rather than a planned or presumed one.'
            ),
            slot(
              'escalation',
              'Add the pathway-specific contingency',
              [
                option(
                  'a',
                  'For vomiting, new tube concerns or another low during restart, assess promptly and activate the supplied feeding/hypoglycemia pathways with prescriber review.',
                  'The restarting-feed pathway needs a response to loss of safe delivery or recurrent hypoglycemia. It cannot depend only on the later planned nausea discussion.'
                ),
                option(
                  'b',
                  'If the agreed review time is reached without safe feeding or if IV delivery fails or glucose falls, obtain prompt bedside review and an updated bridge plan.',
                  'The continued-IV pathway needs a response to prolonged missing nutrition and failure of its temporary support. The patient should not wait for a feed-transition event that has not occurred.'
                ),
                option(
                  'c',
                  'Use the next scheduled nutritional dose as the trigger for reviewing another symptomatic low.',
                  'A symptomatic low needs prompt treatment and review through the active pathway. The next routine dose time is not an appropriate delay for recurrent harm.'
                ),
                option(
                  'd',
                  'If feeding is interrupted after restart, retain the transition’s original check timing until the next scheduled medication review.',
                  'A new interruption changes the carbohydrate state while insulin effect and renal risk persist. It requires timely glucose assessment and bridge-plan review rather than assuming that surveillance selected for an uninterrupted transition still fits.'
                ),
              ],
              'The contingency must address how the selected source of carbohydrate might fail.'
            ),
          ],
          keyCues: [
            'The route is cleared but feeding is not yet established.',
            'IV support and deferred insulin remain under explicit orders.',
            'Nausea permits two time-bound authorized pathways.',
          ],
          reasoning:
            'Construct a connected plan rather than choose several isolated safe-sounding actions. The nutrition decision determines which delivery checks and failure triggers are needed next.',
          debrief:
            'A safe nutrition transition connects actual delivery, medication timing, glucose surveillance and a response if delivery or tolerance changes.',
        }),
        plan({
          id: 'bloom-insulin-v01-create-renal-constraint',
          objective:
            'Adapt carbohydrate-support planning when renal risk persists despite established feeding.',
          skill: 'generate_solutions',
          update:
            '16:00: Feeding has reached and tolerated the written goal. POC values are 126, 132 and 128 mg/dL while the prescribed IV bridge continues; creatinine remains 2.5 mg/dL. The prescriber offers two reviewed options: a written stepwise bridge taper with transition checks, or continued current bridge support until a bedside renal/insulin review in 30 minutes. No nutritional insulin is to be released from its hold without that review.',
          observations: [
            'The current glucose stability occurred during combined support.',
            'The continued renal abnormality may affect the duration of insulin effect.',
            'Only the written taper may change the infusion rate.',
          ],
          prompt:
            'Adapt the plan to the persistent renal risk, building a coherent taper or time-bound continuation proposal.',
          compatibility:
            'A taper changes support and requires measurements tied to each actual change, because stable values on combined feeding and dextrose do not predict the unsupported response. A short continuation requires its own ongoing checks and review deadline. Describing checks for a taper that never starts leaves the continuing interval unassigned.',
          slots: [
            slot(
              'action',
              'Choose one reviewed support pathway',
              [
                option(
                  'a',
                  'Implement the written stepwise dextrose taper with feeding delivery verified and the nutritional dose still held for review.',
                  'A prescribed taper can test transition while preserving monitoring and the explicit insulin hold. The nurse is not choosing a new rate or restarting a dose independently.'
                ),
                option(
                  'b',
                  'Continue the existing dextrose order for the agreed 30-minute interval while the bedside team reviews renal risk and subsequent insulin.',
                  'This is the alternative explicitly offered by the prescriber. It remains time-bound and monitored rather than treating the infusion as permanent or the current result as a guarantee.'
                ),
                option(
                  'c',
                  'Stop dextrose immediately because feeding has reached its prescribed rate.',
                  'Established feeding is important but the team has not authorized an abrupt stop. Current stability reflects combined support and does not establish the response to a sudden change.'
                ),
                option(
                  'd',
                  'Use the pump reaching the goal rate and one stable POC result to recommend releasing the nutritional dose before the joint renal/insulin review.',
                  'A programmed rate and one supported result do not establish actual sustained intake or the glucose response after support changes. They are useful review data, but do not replace the explicit review attached to the medication hold.'
                ),
              ],
              'Either reviewed pathway can be proposed; abrupt unsupported changes cannot.'
            ),
            slot(
              'monitor',
              'Build the matching glucose and delivery surveillance',
              [
                option(
                  'a',
                  'Record each actual taper step, confirm continuing feed delivery, and obtain the transition POC checks specified in the written taper.',
                  'The taper creates changes whose timing must be paired with glucose results. A general later review cannot establish the response to each step.'
                ),
                option(
                  'b',
                  'Continue the ordered POC checks on the unchanged bridge and document the 30-minute bedside review before any rate change.',
                  'The continuation pathway has no taper steps yet. It still needs ongoing checks, verified infusion delivery and a reliable time for the new decision.'
                ),
                option(
                  'c',
                  'Use the last three supported values to predict the result after dextrose has stopped.',
                  'The last values describe a different support state. Predicting an unsupported response from them would replace observation with an unjustified assumption.'
                ),
                option(
                  'd',
                  'Repeat creatinine before the next glucose check to determine whether the insulin effect has ended.',
                  'Creatinine contributes to risk assessment but does not directly establish that insulin effect has ended. It cannot replace the glucose surveillance required during a support change.'
                ),
              ],
              'Attach glucose results to the support state in which they were actually obtained.'
            ),
            slot(
              'escalation',
              'Specify what requires review before proceeding',
              [
                option(
                  'a',
                  'If glucose falls or feed delivery fails during a taper step, follow the rescue pathway and seek immediate review before the next planned reduction.',
                  'This is a taper-specific stop-and-review condition. It prevents a prescribed sequence from being followed mechanically despite evidence that its assumptions have changed.'
                ),
                option(
                  'b',
                  'If the review deadline is missed, IV delivery changes or glucose falls on the unchanged bridge, obtain bedside review rather than extending the delay by default.',
                  'The continuation plan requires both clinical triggers and a response to failure of its agreed review time. It must not silently become indefinite.'
                ),
                option(
                  'c',
                  'Reserve notification for a creatinine value back at baseline, since the current problem is renal.',
                  'Renal recovery is useful but not the only trigger. Recurrent hypoglycemia, failed nutrition or support delivery and unmet review conditions may require action well before renal normalization.'
                ),
                option(
                  'd',
                  'Continue reducing support after another low to establish whether the feed alone will eventually be sufficient.',
                  'Another low is evidence that the current transition needs reassessment, not a reason to continue exposing the patient to the same mismatch. Rescue and plan review take priority.'
                ),
              ],
              'Build a stop-and-review condition that fits the pathway being implemented.'
            ),
          ],
          keyCues: [
            'Feeding is established but stability is still supported.',
            'Renal dysfunction persists.',
            'Two specific prescriber-reviewed pathways are available.',
          ],
          reasoning:
            'Adapt to uncertainty by specifying what will be measured and what would make the plan change. Renal risk does not prescribe one universal dose or force one unmonitored nutrition strategy.',
          debrief:
            'Evaluate transitions under their actual support conditions. A coherent plan names both the intended change and the evidence that would stop or revise it.',
        }),
      ],
    },
    {
      ...n,
      handoff:
        '07:30: Noel is alert, comfortable and awaiting transfer for an infected ankle wound. The home regimen and CGM have been reconciled; hospital insulin is administered by staff rather than self-dosed. Glargine 18 units was given at 21:00 yesterday. Breakfast is currently planned; POC glucose at 08:00 will guide the written correction order, which begins at 180 mg/dL. The breakfast lispro order is 6 units. Active orders provide IV rescue for hypoglycemia when NPO and 15-minute POC reassessment; personal CGM alarms require hospital POC confirmation for treatment decisions. A procedure decision has not yet changed oral intake.',
      items: [
        single({
          id: 'bloom-insulin-v02-remember-basal',
          bloomLevel: 'remember',
          objective: 'Recall the purpose of basal insulin in type 1 diabetes.',
          skill: 'recognize_cues',
          update:
            '07:30: Noel is clinically at baseline. The nurse reviews which parts of the insulin plan relate to background needs and which relate to meals.',
          observations: [
            'Last night’s glargine was administered.',
            'No current low glucose result or fasting order is present.',
          ],
          prompt:
            'Which statement describes the basal component in type 1 diabetes?',
          options: [
            option(
              'a',
              'It mainly provides coverage for the carbohydrate in the next meal.',
              'Meal-related coverage has a different purpose. Treating basal insulin as merely a breakfast dose can lead to omission of necessary background coverage during fasting.'
            ),
            option(
              'b',
              'It provides background insulin needs between meals and during fasting.',
              'People with type 1 diabetes need basal insulin even when not eating, with an individualized plan when illness or hypoglycemia changes risk. This fact does not authorize an unchanged home dose in every situation.'
            ),
            option(
              'c',
              'It is the rescue medicine for a symptomatic low glucose result.',
              'Insulin does not provide rescue carbohydrate. The hypoglycemia pathway uses different treatment and reassessment to address a low glucose result.'
            ),
            option(
              'd',
              'It replaces confirmation of a correction-dose indication.',
              'Basal coverage and correctional insulin answer different needs. A correction dose still requires the actual result and the active order rather than being inferred from basal administration.'
            ),
          ],
          correct: 'b',
          keyCues: [
            'The patient has type 1 diabetes.',
            'Basal and meal-related components are distinct.',
          ],
          reasoning:
            'Retrieve the function of basal insulin before considering how an altered intake plan should be revised. The principle supports review rather than a blanket give-or-hold rule.',
          debrief:
            'Separate background, nutritional and correctional insulin so a change to one component does not erase the others.',
        }),
        single({
          id: 'bloom-insulin-v02-remember-correction',
          bloomLevel: 'remember',
          objective:
            'Read the threshold in the actual correction order without inferring an extra dose.',
          skill: 'recognize_cues',
          update:
            '08:00: Hospital POC glucose is 168 mg/dL. Breakfast remains planned and the written correction order begins at 180 mg/dL.',
          observations: [
            'The separate breakfast order is lispro 6 units.',
            'No correction dose is otherwise specified for this result.',
          ],
          prompt:
            'What does the supplied correction order indicate for this 168 mg/dL result?',
          options: [
            option(
              'a',
              'An additional correction dose is indicated because the value is above the fasting normal range.',
              'The case supplies an order-specific threshold, not an instruction to correct every value above a general reference range. Additional insulin requires the actual written indication.'
            ),
            option(
              'b',
              'The scheduled meal dose should be doubled to include correction coverage.',
              'The record does not supply such a doubling rule. Meal coverage and correction must be checked separately against the current order and result.'
            ),
            option(
              'c',
              'The basal dose should be repeated before breakfast to provide the missing correction.',
              'Basal insulin is not a substitute for an unindicated correction dose. Repeating a previously administered dose would introduce a different exposure without authorization.'
            ),
            option(
              'd',
              'No correction dose is indicated by this order and result.',
              'The POC result is below the stated 180 mg/dL threshold. The separate meal order still requires its own intake and last-administration checks; absence of correction does not cancel or repeat that component.'
            ),
          ],
          correct: 'd',
          keyCues: [
            'POC is 168 mg/dL.',
            'The correction threshold is 180 mg/dL.',
          ],
          reasoning:
            'Read the supplied boundary rather than infer a dose from a general impression that glucose is high. This is foundational order comprehension, not independent insulin prescribing.',
          debrief:
            'Verify which order component a dose belongs to before treating any number as an instruction to give more insulin.',
        }),
        single({
          id: 'bloom-insulin-v02-understand-cgm',
          bloomLevel: 'understand',
          objective:
            'Explain why CGM and hospital POC values may differ during rapid change.',
          skill: 'analyze_cues',
          update:
            '08:05: Before any symptoms develop, Noel asks why the hospital uses POC checks even though the personal CGM is visible.',
          observations: [
            'The hospital policy requires POC confirmation for inpatient treatment decisions.',
            'CGM provides interstitial trends rather than an identical measurement at every moment.',
          ],
          prompt:
            'Which explanation best describes the complementary roles of these measurements?',
          options: [
            option(
              'a',
              'CGM trends can alert the team, while hospital confirmation helps direct treatment when glucose is changing rapidly.',
              'Interstitial readings and blood measurements can differ during a rapid change. The CGM remains useful for alerts and patterns, while the stated hospital process identifies the measurement used for immediate treatment.'
            ),
            option(
              'b',
              'CGM trends should be set aside after a single POC measurement differs from the sensor.',
              'Exact agreement at every moment is not required for a sensor to provide useful trends. Disagreement needs context and the hospital confirmation process rather than immediate dismissal of all sensor information.'
            ),
            option(
              'c',
              'Whichever device displays the lower result should direct the next treatment.',
              'Automatically treating whichever display is lower can lead to unnecessary repeated rescue. Use the specified inpatient process, current symptoms and confirmed measurements.'
            ),
            option(
              'd',
              'A normal POC result means the CGM trend can be ignored for the rest of the admission.',
              'One normal measurement does not remove the value of future alerts or trends. The two sources should be interpreted with timing and clinical context rather than treated as permanently interchangeable or irrelevant.'
            ),
          ],
          correct: 'a',
          keyCues: [
            'CGM and POC have different measurement contexts.',
            'A hospital confirmation policy is explicit.',
          ],
          reasoning:
            'Explain why an apparent disagreement can occur without deciding that one device must be entirely wrong. Later decisions still use the active hospital pathway.',
          debrief:
            'Understand what a measurement represents, how quickly it can change and which result directs the specific decision.',
        }),
        single({
          id: 'bloom-insulin-v02-understand-meal',
          bloomLevel: 'understand',
          objective:
            'Explain why a change to NPO status matters after meal coverage was administered.',
          skill: 'analyze_cues',
          update:
            '08:15: Lispro 6 units was given at 08:05 for breakfast. At 08:10 Noel was made NPO for a procedure before eating. The team is notified promptly, and a current POC check and prevention-plan review are underway. Noel is still alert without symptoms.',
          observations: [
            'Breakfast intake is zero.',
            'The dose has been administered, not merely scheduled.',
            'The morning result did not indicate correction insulin.',
          ],
          prompt:
            'Why does the new NPO order require review of the plan rather than only cancellation of the tray?',
          options: [
            option(
              'a',
              'Cancelling the tray removes the administered lispro from the exposure record.',
              'Changing the intake order does not reverse a medicine already administered. The exposure timeline must remain visible when the team reviews ongoing risk.'
            ),
            option(
              'b',
              'The new NPO order points to the previous basal dose as the principal current concern.',
              'The known new mismatch is meal coverage without its planned meal. Basal needs still require review, but NPO status does not identify basal insulin as the cause or remove the prandial exposure.'
            ),
            option(
              'c',
              'The injected meal coverage continues to act while its expected carbohydrate is now absent.',
              'The administered dose and the changed intake plan no longer match. The team needs to prevent and monitor for hypoglycemia while preserving a separate individualized plan for background needs.'
            ),
            option(
              'd',
              'The earlier POC result indicates that carbohydrate replacement will not be needed during fasting.',
              'The earlier result was obtained before the dose and intake change took effect. It cannot predict the subsequent course or replace the current measurement and prevention review.'
            ),
          ],
          correct: 'c',
          keyCues: [
            'A prandial dose was actually given.',
            'The intended meal was not eaten.',
            'The intake order changed after administration.',
          ],
          reasoning:
            'Explain a time-dependent mismatch rather than simply attach risk to the word NPO. Actual intake, administration and the next measurement are different facts that must be connected.',
          debrief:
            'An order change can create a new medication risk even when every earlier step followed the previous plan.',
        }),
        single({
          id: 'bloom-insulin-v02-apply-confirmed-low',
          bloomLevel: 'apply',
          objective:
            'Use the supplied hospital measurement and rescue pathway in a new symptomatic event.',
          skill: 'take_action',
          update:
            '08:40: Noel reports trembling and difficulty concentrating. CGM is 79 mg/dL with a downward arrow; hospital POC is 61 mg/dL. Breakfast remains uneaten, Noel is NPO and the IV is patent.',
          observations: [
            'The active order provides IV hypoglycemia rescue for NPO patients.',
            'The protocol requires POC reassessment 15 minutes after rescue.',
            'The full transfer administration record has not yet arrived.',
          ],
          prompt: 'Which response best applies the active inpatient pathway?',
          options: [
            option(
              'a',
              'Repeat the CGM reading before treatment because it is still above 70 mg/dL.',
              'The supplied pathway already has a confirmed symptomatic POC low. A sensor value above the threshold does not justify delaying the authorized rescue.'
            ),
            option(
              'b',
              'Use the prescribed IV rescue and arrange the specified POC reassessment while a colleague obtains the transfer record.',
              'This acts on current verified harm through the authorized route. Exposure reconciliation continues in parallel and does not become a prerequisite for treating the low.'
            ),
            option(
              'c',
              'Provide oral breakfast carbohydrate despite the NPO order, then ask whether the procedure can be delayed.',
              'The case supplies an active IV route and an NPO rescue order. It does not authorize changing the procedure or oral-intake instructions independently.'
            ),
            option(
              'd',
              'Wait for the complete MAR to distinguish a dosing error from fasting before beginning treatment.',
              'The cause affects prevention and later orders, but the confirmed symptomatic low already requires rescue. The treatment decision does not depend on proving an error first.'
            ),
          ],
          correct: 'b',
          keyCues: [
            'Hospital POC confirms the low.',
            'The patient is symptomatic and NPO.',
            'A prescribed IV route is available.',
          ],
          reasoning:
            'Apply the active pathway to established current harm while investigating how it occurred. Treating the low and reconstructing exposure are complementary tasks.',
          debrief:
            'Use the measurement designated for the immediate decision and do not make causal certainty a barrier to rescue.',
        }),
        single({
          id: 'bloom-insulin-v02-apply-post-rescue',
          bloomLevel: 'apply',
          objective:
            'Apply the stated confirmation process to a discordant sensor result after rescue.',
          skill: 'take_action',
          update:
            '08:55: Fifteen minutes after the prescribed IV rescue, Noel feels better and hospital POC is 108 mg/dL. CGM still displays 55 mg/dL. There is no new deterioration, and the next protocol POC check is due in 15 minutes.',
          observations: [
            'The hospital order directs treatment from confirmed measurements and clinical assessment.',
            'No food or background carbohydrate bridge has begun.',
            'The team is reviewing prevention during continued NPO status.',
          ],
          prompt:
            'Which immediate action best follows the supplied confirmation and reassessment process?',
          options: [
            option(
              'a',
              'Give repeated rescue until the sensor also rises above 70 mg/dL.',
              'Repeated rescue solely to chase an interstitial display can overtreat a patient whose blood measurement and symptoms show response. Continue the hospital process and reassess promptly if symptoms recur.'
            ),
            option(
              'b',
              'Turn off glucose surveillance because the current blood result is normal.',
              'The result shows response at one time, not absence of future risk. Administered insulin and absent intake remain relevant during continued fasting.'
            ),
            option(
              'c',
              'Ask Noel to manage further inpatient dosing from the CGM while staff reconcile the transfer.',
              'The case states that hospital staff administer insulin and use the hospital confirmation process. Delegating treatment decisions to the patient’s sensor would bypass the supplied care plan.'
            ),
            option(
              'd',
              'Continue the due POC reassessment and clinical observation; obtain an earlier confirmation if symptoms change.',
              'This follows the actual protocol without treating a discordant sensor number as a stand-alone order. It also retains a timely response to new symptoms before the scheduled check.'
            ),
          ],
          correct: 'd',
          keyCues: [
            'Symptoms and POC improved after rescue.',
            'The sensor remains lower during a rapid change.',
            'Ongoing exposure and absent intake remain.',
          ],
          reasoning:
            'Apply the confirmation rule to the actual post-treatment state. A response does not remove surveillance, and a lagging display does not automatically require another rescue.',
          debrief:
            'Reassess both the patient and the designated measurement; do not chase one display or stop monitoring after one successful treatment.',
        }),
        adapt(
          n.items[1]!,
          'bloom-insulin-v02-analyze-verified-exposure',
          'analyze',
          'Differentiate verified duplicate administration, treatment response and measurement limitations.',
          {
            update:
              '09:00: The transfer packet arrives. The 08:55 POC was 108 mg/dL after the prescribed rescue, while CGM displayed 55 mg/dL; Noel remains improved. Signed records show lispro 6 units at 08:05 and another 6 units at 08:20, both labeled as the one breakfast dose. The sending nurse confirms both injections occurred.',
          }
        ),
        adapt(
          n.items[2]!,
          'bloom-insulin-v02-analyze-components',
          'analyze',
          'Separate the immediate prandial-exposure problem from later type 1 basal requirements.'
        ),
        adapt(
          n.items[3]!,
          'bloom-insulin-v02-evaluate-transition',
          'evaluate',
          'Judge proposed patient and workflow safeguards against a verified medication error.',
          {
            prompt:
              'Which TWO proposals best address the continuing fasting risk and withstand review of the confirmed transfer error?',
          }
        ),
        adapt(
          n.items[5]!,
          'bloom-insulin-v02-evaluate-overnight',
          'evaluate',
          'Judge which overnight outcomes are supported while prescribed basal and carbohydrate support continue.',
          {
            update:
              'After reviewed treatment of the duplicate breakfast exposure, no further low has occurred since 11:00. At 21:00 the prescriber replaced the home basal order with glargine 12 units, D10W at 30 mL/hour while NPO and two-hour POC checks with notification below 100 mg/dL; the verified basal order was administered. At 01:00 Noel remains comfortable and alert, with POC results of 151 and 148 mg/dL on that supported plan.',
          }
        ),
        plan({
          id: 'bloom-insulin-v02-create-fasting-or-meal',
          objective:
            'Construct a coherent conditional plan for continued fasting or a clinically cleared meal transition.',
          skill: 'generate_solutions',
          update:
            '06:00: Noel is alert and POC glucose is 146 mg/dL on the individualized overnight basal and D10W orders. The procedure may be cancelled. The diabetes and surgical teams request a conditional plan: if NPO continues, retain the reviewed fasting pathway; if the surgeon clears eating and a meal is actually available, use the newly prescribed meal-transition pathway. Neither branch permits independent insulin-dose or dextrose-rate changes.',
          observations: [
            'The revised basal dose was administered at 21:00 and must not be duplicated.',
            'The reconciled MAR contains one verified administration timeline.',
            'The two pathways have different carbohydrate and monitoring conditions.',
          ],
          prompt:
            'Build one complete conditional pathway for Noel, keeping nutrition, observation and the contingency consistent.',
          compatibility:
            'A meal transition requires confirmation of oral-intake clearance, actual food delivery and dose-to-meal timing. Continued fasting instead depends on verified IV carbohydrate delivery and the prescribed fasting glucose checks. Monitoring a meal that has not occurred does not cover a fasting patient’s IV-support risk.',
          slots: [
            slot(
              'action',
              'Choose the condition your plan addresses',
              [
                option(
                  'a',
                  'If cleared to eat and food is present, implement the prescribed meal-transition plan using the reconciled actual-dose record.',
                  'This branch uses confirmed intake clearance and actual food rather than an anticipated tray. It does not repeat last night’s basal or restore the erroneous pretransfer breakfast schedule.'
                ),
                option(
                  'b',
                  'If NPO continues, maintain the reviewed basal/IV-carbohydrate pathway and seek review before any nutritional dose.',
                  'This retains background coverage and glucose support under the individualized fasting plan. It avoids treating “no meal” as either permission for a meal dose or a reason to omit all basal needs.'
                ),
                option(
                  'c',
                  'If the procedure is cancelled, give the former home breakfast regimen before confirming food delivery.',
                  'Cancellation alone does not establish actual intake or authorize restoration of a superseded regimen. The earlier error makes verified dose and nutrition timing especially important.'
                ),
                option(
                  'd',
                  'If fasting continues, replace basal coverage with correctional doses only.',
                  'Correctional insulin does not replace background insulin needs in type 1 diabetes. The case already has a reviewed fasting plan and does not authorize that substitution.'
                ),
              ],
              'Choose a conditional clinical pathway and retain its order and actual-delivery prerequisites.'
            ),
            slot(
              'monitor',
              'Specify the matching nutrition and exposure checks',
              [
                option(
                  'a',
                  'Confirm clearance and the food actually available, check the prescribed meal-time POC result and verify each dose against the single MAR.',
                  'These observations address the meal-transition pathway’s immediate risks: an unavailable meal, a superseded order or a repeated dose. Subsequent glucose checks follow the written transition.'
                ),
                option(
                  'b',
                  'Verify D10W delivery and the fasting POC schedule, track actual administered basal, and reassess continued NPO status with the team.',
                  'These are the active fasting supports and checks. An expected meal or cancelled procedure cannot substitute for verifying that the current IV carbohydrate is reaching the patient.'
                ),
                option(
                  'c',
                  'Use a corrected order list as evidence that the last dose was not actually repeated.',
                  'Order reconciliation and actual administrations are related but different records. The next dose still requires verification of what was administered and when.'
                ),
                option(
                  'd',
                  'Use the CGM alone to decide when the IV bridge and meal-related checks can end.',
                  'The supplied inpatient confirmation policy remains active. A personal sensor cannot independently cancel prescribed support or the associated hospital measurements.'
                ),
              ],
              'The monitoring must establish the actual support state and actual medication exposure.'
            ),
            slot(
              'escalation',
              'Build the failure and deterioration response',
              [
                option(
                  'a',
                  'If the meal is delayed, intake is inadequate or a dose discrepancy appears, stop the unverified administration step and obtain an updated nutrition/insulin plan; treat a new low through the active pathway.',
                  'A planned meal is not a guarantee of intake. This contingency prevents a repeat prandial–food mismatch and addresses the known transfer-related exposure risk.'
                ),
                option(
                  'b',
                  'If IV support is interrupted, glucose falls or fasting is prolonged beyond the agreed review, obtain prompt bedside review while preserving the reviewed type 1 basal plan.',
                  'The fasting branch needs a response to failure of its carbohydrate delivery or review conditions. A later tray check would not address an IV-supported fasting interval.'
                ),
                option(
                  'c',
                  'Refer uncertain breakfast administration to pharmacy reconciliation and proceed with the next nutritional dose while the record review continues.',
                  'Pharmacy review is helpful, but an unresolved actual-dose history must be clarified before another administration can safely proceed. Parallel review should not become permission to act on an unverified exposure timeline.'
                ),
                option(
                  'd',
                  'Treat stable supported glucose as evidence that further nutrition or insulin changes can proceed without review.',
                  'Stability on the current plan does not establish the response after support or intake changes. The transition remains a new clinical decision requiring the prescribed safeguards.'
                ),
              ],
              'The contingency must address the selected branch’s likely failure before it causes another exposure mismatch.'
            ),
          ],
          keyCues: [
            'Type 1 background coverage remains necessary.',
            'Actual intake and actual administration must be verified.',
            'Fasting and a cleared meal transition need different safeguards.',
          ],
          reasoning:
            'Construct a conditional plan whose components fit one clinical state. A mixture of meal checks and fasting actions can sound reasonable while leaving the active source of carbohydrate or an imminent dose unprotected.',
          debrief:
            'Use conditional planning to prepare for change without treating a possible future state as if it already exists.',
        }),
        plan({
          id: 'bloom-insulin-v02-create-tray-delay',
          objective:
            'Adapt the transition plan when oral clearance and actual meal availability diverge.',
          skill: 'generate_solutions',
          update:
            '07:30: The procedure is cancelled and oral intake is cleared, but breakfast will not arrive for 45 minutes. POC glucose is 142 mg/dL and D10W still runs as prescribed. The prescriber permits either continuing the fasting bridge until the tray arrives or using an immediately available, verified replacement meal under a clarified meal-dose order. The former duplicated breakfast order is discontinued.',
          observations: [
            'No breakfast insulin has been given today.',
            'The actual meal and dose must be linked in the single MAR.',
            'NPO clearance alone did not deliver carbohydrate.',
          ],
          prompt:
            'Revise the plan for the delayed tray, creating one complete bridge or verified-replacement-meal pathway.',
          compatibility:
            'Continuing the bridge requires monitoring its actual delivery until food is present. Using a verified replacement meal requires recording the carbohydrate actually consumed and matching the clarified dose to that meal. A tray-arrival plan is not adequate monitoring for an earlier substituted meal, and meal-intake checks cannot replace surveillance during an IV-only wait.',
          slots: [
            slot(
              'action',
              'Choose the authorized way through the meal delay',
              [
                option(
                  'a',
                  'Keep the prescribed bridge while awaiting the tray and defer nutritional insulin until the written meal conditions are met.',
                  'This avoids repeating the earlier dose-before-food mismatch. It preserves a monitored temporary source of carbohydrate rather than treating oral clearance as proof of intake.'
                ),
                option(
                  'b',
                  'Use the verified replacement meal with the clarified meal-dose order and an explicit prescriber-directed bridge transition.',
                  'The replacement is an authorized alternative when its actual intake and dose are reconciled. A replacement meal is not permission to invent a correction dose or stop the infusion without its transition order.'
                ),
                option(
                  'c',
                  'Implement the clarified meal-dose order when the kitchen confirms tray dispatch, using the expected arrival as evidence that carbohydrate will be available.',
                  'Tray dispatch is a useful logistics update but does not establish bedside availability or actual intake. The earlier error makes that distinction important before the meal-dose step; the active written meal conditions still apply.'
                ),
                option(
                  'd',
                  'Stop the bridge now because oral intake is permitted even though no carbohydrate is available.',
                  'Oral clearance establishes a permitted route, not actual delivery. Stopping the current support before its replacement is available creates an avoidable gap.'
                ),
              ],
              'Choose a plan that supplies carbohydrate under an active order throughout the transition.'
            ),
            slot(
              'monitor',
              'Track the actual source of carbohydrate and dose timing',
              [
                option(
                  'a',
                  'Verify infusion delivery and prescribed POC checks during the wait, then document the tray’s actual arrival before releasing the meal step.',
                  'These checks cover the IV-supported waiting interval and establish when its expected replacement becomes real. An estimated delivery time is not enough.'
                ),
                option(
                  'b',
                  'Document the replacement meal actually consumed, its clarified dose and transition POC checks, including the actual bridge-change time.',
                  'The replacement pathway needs intake, dosing and support-transition data tied to actual events. Waiting for the delayed tray would miss the earlier meal change.'
                ),
                option(
                  'c',
                  'Use the planned tray delivery time as the administration time even if a replacement meal is used.',
                  'Documentation must describe actual administration and intake. Substituting a scheduled time conceals the exposure timeline and makes the next handoff less reliable.'
                ),
                option(
                  'd',
                  'Use the overnight normal ketone result to determine whether further glucose measurements are necessary.',
                  'The overnight result describes the earlier supported state. It does not replace glucose assessment during a new meal and infusion transition.'
                ),
              ],
              'Observe the pathway being used now rather than the pathway that was originally expected.'
            ),
            slot(
              'escalation',
              'Specify the response to a failed transition',
              [
                option(
                  'a',
                  'If the tray delay extends, infusion delivery fails or glucose falls, obtain prompt bedside review before the waiting plan continues by default.',
                  'This protects the bridge-dependent interval and provides a time-bound response if the promised meal remains unavailable or the temporary support fails.'
                ),
                option(
                  'b',
                  'If the replacement meal is not consumed, a duplicate dose is suspected or glucose falls after the transition, activate the appropriate rescue and immediate order-reconciliation review.',
                  'This addresses the substituted meal’s specific risk: the dose and actual intake may no longer match. The clinician needs the actual intake, dose and support-change timeline.'
                ),
                option(
                  'c',
                  'Treat agreement between the two units’ current order lists as confirmation that the suspected extra dose was not administered.',
                  'Order lists describe intended prescriptions, not necessarily what reached the patient. A possible extra administration needs verification against actual records and staff confirmation; matching current lists cannot settle that exposure question.'
                ),
                option(
                  'd',
                  'Delay review of poor intake until the next routine meal to avoid another change to the plan.',
                  'Poor intake after a meal-related dose can recreate the known mismatch. The case requires a timely response rather than waiting for the next scheduled meal.'
                ),
              ],
              'Use a contingency that can detect and correct the selected transition’s actual failure mode.'
            ),
          ],
          keyCues: [
            'Oral intake is cleared but the planned meal is absent.',
            'Two specific replacement pathways are authorized.',
            'The old duplicated-dose order is discontinued.',
          ],
          reasoning:
            'Adapt the plan to the difference between permission, scheduling and actual delivery. The revised artifact must preserve support and a trustworthy dose–intake timeline throughout the change.',
          debrief:
            'A successful transition is demonstrated by what reached the patient, what medicine was administered and how the response was reassessed—not by the presence of a future order.',
        }),
      ],
    },
  ],
}
