import type { ClinicalCase } from '../clinical-case-types'

/** Reviewed rounds discussion; published December 7 definitions remain archived. */
export const bloomInsulinCase: ClinicalCase = {
  id: 'case-room-insulin-safety',
  revision: '2026-12-08.1-bloom',
  title: 'Insulin safety',
  topic: 'Insulin exposure, nutrition and changing clearance',
  summary: 'Follow glucose changes and prevent recurrence.',
  practiceCollectionId: 'medications-safety',
  studyTopicId: 'medication-toxicity',
  reviewStatus: 'draft',
  references: [
    {
      title: 'ADA: Diabetes Care in the Hospital, Standards of Care 2026',
      url: 'https://doi.org/10.2337/dc26-s016',
    },
    {
      title: 'FDA: Humalog prescribing information, 2025',
      url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2025/020563s214,205747s038lbl.pdf',
    },
    {
      title: 'DailyMed: Humulin R prescribing information',
      url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b519bd83-038c-4ec5-a231-a51ec5cc291f',
    },
    {
      title: 'NIDDK: Low blood glucose and recurrence prevention',
      url: 'https://www.niddk.nih.gov/health-information/diabetes/overview/preventing-problems/low-blood-glucose-hypoglycemia',
    },
  ],
  variants: [
    {
      id: 'v01',
      label: 'Interrupted feeding with acute kidney injury',
      patient:
        'Samira Tran, 66, has type 2 diabetes and receives continuous nasogastric feeding because of established post-stroke dysphagia.',
      handoff:
        '07:30: Samira is alert and converses normally while continuous nasogastric feeding runs at the prescribed 60 mL/hour through a verified tube. POC glucose is 164 mg/dL. The fictional MAR schedules regular insulin 4 units subcutaneously at 08:00 for this feeding; glargine 10 units was administered at 21:00 yesterday. The active hospital hypoglycemia order uses IV dextrose when oral intake is unsafe, POC reassessment every 15 minutes and repeat treatment below 70 mg/dL. Her established post-stroke dysphagia makes oral carbohydrate unsafe. Prescribers review recurrent lows and any change to nutrition or scheduled insulin.',
      items: [
        {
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
            'Which bedside glucose would trigger treatment under her current order?',
          options: [
            {
              id: 'a',
              text: 'A POC glucose of 92 mg/dL.',
              rationale:
                'This value does not meet the supplied below-70 threshold. A downward trend may still warrant review in context, but it should not be confused with the explicit treatment threshold in this question.',
            },
            {
              id: 'b',
              text: 'A POC glucose of 118 mg/dL.',
              rationale:
                'This value is above the stated threshold. Its meaning depends on the current clinical situation, but the task here is to recall the boundary in the actual order rather than invent a different one.',
            },
            {
              id: 'c',
              text: 'A POC glucose of 76 mg/dL.',
              rationale:
                'This result may deserve attention to trend and ongoing exposure, but it is not below the supplied treatment threshold. Monitoring and treatment thresholds serve different purposes.',
            },
            {
              id: 'd',
              text: 'A POC glucose of 48 mg/dL.',
              rationale:
                'This result is below 70 mg/dL and meets the threshold specified in the case’s active order. Later decisions must also consider symptoms, the safe route and ongoing insulin exposure.',
            },
          ],
          correct: 'd',
          keyCues: [
            'The threshold is supplied in the order.',
            'The task asks which value crosses it.',
          ],
          reasoning:
            'The order treats glucose below 70 mg/dL. A value of 48 mg/dL is also below the level associated with clinically significant hypoglycemia: reduced glucose availability can impair brain function before the patient can reliably report symptoms.',
          debrief:
            'Know the active order’s threshold, then use the patient’s condition and safe route when applying it.',
          format: 'single',
        },
        {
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
            'What is the scheduled regular insulin intended to cover in her current regimen?',
          options: [
            {
              id: 'a',
              text: 'It covers carbohydrate delivered by the continuous feeding.',
              rationale:
                'The case explicitly assigns this regular insulin to nutritional coverage. Recognizing that purpose helps explain why its safety must be reconsidered if carbohydrate delivery changes.',
            },
            {
              id: 'b',
              text: 'It supplies background insulin needs while nutrition is withheld.',
              rationale:
                'The MAR assigns background coverage to a separate basal component. The scheduled regular insulin here is linked to actual continuous feeding, so the two components cannot be assumed to have interchangeable purposes.',
            },
            {
              id: 'c',
              text: 'It corrects the measured glucose before each scheduled dose.',
              rationale:
                'Regular insulin may be prescribed as correctional insulin in other orders, but this MAR assigns the scheduled dose to nutritional coverage. Its purpose cannot be inferred from the product name alone.',
            },
            {
              id: 'd',
              text: 'It covers oral meals once the continuous feed ends.',
              rationale:
                'This scheduled dose covers carbohydrate delivered during the current continuous feeding. A later oral-meal plan would require its own intake and insulin orders rather than changing the stated purpose of this dose.',
            },
          ],
          correct: 'a',
          keyCues: [
            'The MAR states the component’s nutritional purpose.',
            'Basal glargine is recorded separately.',
          ],
          reasoning:
            'This regular insulin dose covers carbohydrate delivered by continuous feeding. Basal insulin supplies background requirements, while correction insulin addresses a measured elevation. Keeping these functions separate helps the team match the next order to actual intake.',
          debrief:
            'Name the insulin component and its purpose rather than using the undifferentiated phrase “the insulin.”',
          format: 'single',
        },
        {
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
            'If the feeding stops after this dose, why does her glucose plan need review?',
          options: [
            {
              id: 'a',
              text: 'The feeding interruption should reduce the effect of the dose already given.',
              rationale:
                'Injected insulin does not stop acting because enteral delivery stops. This explanation would conceal rather than explain the potential mismatch between continuing insulin effect and absent carbohydrate.',
            },
            {
              id: 'b',
              text: 'Slower carbohydrate delivery should slow absorption of the injected insulin.',
              rationale:
                'Feed delivery does not directly switch off absorption from the injection site. The central relationship is ongoing glucose-lowering effect compared with the carbohydrate that is actually available.',
            },
            {
              id: 'c',
              text: 'The expected carbohydrate may stop arriving while the administered insulin is still acting.',
              rationale:
                'This explains the continuing exposure–intake mismatch. The nurse must establish actual delivery and obtain the appropriate authorized bridge or regimen review when nutrition changes.',
            },
            {
              id: 'd',
              text: 'The pre-dose glucose suggests she should tolerate a short feeding interruption.',
              rationale:
                'An earlier result describes the conditions at that time. It cannot establish the future response after insulin has been given and the carbohydrate supply changes.',
            },
          ],
          correct: 'c',
          keyCues: [
            'The insulin dose has already been given.',
            'The carbohydrate supply can change independently.',
          ],
          reasoning:
            'Injected insulin continues to move glucose into cells and suppress glucose release even when enteral carbohydrate stops arriving. The mismatch can lower blood glucose; the risk depends on actual insulin exposure, feed delivery and the time since administration.',
          debrief:
            'Compare actual exposure with actual nutrition; a scheduled feed is not evidence that carbohydrate reached the patient.',
          format: 'single',
        },
        {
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
            'How would worsening kidney function change our concern about another low glucose?',
          options: [
            {
              id: 'a',
              text: 'The lower bedside glucose may reflect a renal-related measurement problem.',
              rationale:
                'Renal illness does not justify routinely dismissing POC lows as measurement error. Unexpected values can be checked through the hospital process, but current symptoms and measured glucose still require assessment.',
            },
            {
              id: 'b',
              text: 'Altered insulin handling and glucose regulation can prolong the risk of another low.',
              rationale:
                'Renal impairment can increase hypoglycemia risk and require closer monitoring and individualized insulin review. The result does not specify a replacement dose; it changes the interpretation of continuing exposure.',
            },
            {
              id: 'c',
              text: 'The creatinine rise makes an additional insulin dose the leading explanation for the low.',
              rationale:
                'Creatinine describes renal physiology, not a verified medication administration. A dosing error needs a separate exposure reconstruction rather than inference from this laboratory result.',
            },
            {
              id: 'd',
              text: 'The renal change makes the feeding prescription less relevant to the next decision.',
              rationale:
                'Kidney function and nutrition are complementary parts of the risk assessment. Neither makes the other irrelevant when deciding why glucose is falling or what ongoing support is required.',
            },
          ],
          correct: 'b',
          keyCues: [
            'Renal function may have changed.',
            'Nutrition and administered insulin remain relevant.',
          ],
          reasoning:
            'The kidneys help clear insulin and contribute to glucose production during fasting. Acute kidney dysfunction can prolong insulin effect and weaken glucose defenses, increasing hypoglycemia risk if carbohydrate delivery falls or insulin needs change.',
          debrief:
            'A new renal result should prompt closer exposure and trend review, not a fixed dose rule or dismissal of a measured low.',
          format: 'single',
        },
        {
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
          prompt:
            'Her glucose is low and swallowing is unsafe. What should we do now under the active order?',
          options: [
            {
              id: 'a',
              text: 'Resume feeding through the current tube and recheck glucose with the next feed assessment.',
              rationale:
                'The displaced tube is not a safe route and restarting it is not the supplied hypoglycemia rescue. The confirmed symptomatic low needs prompt treatment through the available authorized route.',
            },
            {
              id: 'b',
              text: 'Use the pending renal result to clarify the cause before choosing glucose treatment.',
              rationale:
                'Renal information helps explain recurrence risk but does not justify postponing rescue for this current symptomatic low. The supplied threshold and safe route are already clear.',
            },
            {
              id: 'c',
              text: 'Give the prescribed IV rescue, stay with Samira and recheck bedside glucose in 15 minutes.',
              rationale:
                'This applies the active order to a confirmed low when oral carbohydrate is unsafe. It treats the immediate problem while the team simultaneously reviews feeding access and continuing insulin effect.',
            },
            {
              id: 'd',
              text: 'Use oral glucose gel for rapid rescue, then review the feed-related insulin.',
              rationale:
                'An oral route is unsafe in the supplied scenario. Rescue should use the authorized available IV route rather than depend on improvement in a pre-existing swallowing limitation.',
            },
          ],
          correct: 'c',
          keyCues: [
            'POC glucose is 48 mg/dL with symptoms.',
            'Oral intake and the displaced tube are unsafe.',
            'An IV rescue order and patent IV are available.',
          ],
          reasoning:
            'Low glucose limits the fuel available to the brain, explaining the change in alertness. Prescribed IV glucose supplies carbohydrate without an unsafe swallow or displaced tube; a 15-minute bedside recheck tests whether the rescue has worked.',
          debrief:
            'Treat the current low through the authorized safe route while another team member helps address the continuing cause.',
          format: 'single',
        },
        {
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
            'The first rescue has worked, but feeding is still unavailable. What should happen next?',
          options: [
            {
              id: 'a',
              text: 'Continue the ordered bedside checks and request a prevention plan while feeding is unavailable.',
              rationale:
                'A response to rescue does not establish that ongoing risk has ended. Continue the active reassessment and address the known carbohydrate gap through the authorized team.',
            },
            {
              id: 'b',
              text: 'Return to the usual premeal checks now that mentation has normalized.',
              rationale:
                'The patient receives continuous feeding rather than ordinary meals, and active insulin exposure continues. A single post-rescue result is insufficient to replace the active protocol with usual timing.',
            },
            {
              id: 'c',
              text: 'Repeat rescue now to cover the insulin that remains active.',
              rationale:
                'Further rescue is guided by current measurements, symptoms and the protocol, not simply the existence of an earlier insulin dose. Ongoing prevention requires its own reviewed plan.',
            },
            {
              id: 'd',
              text: 'Keep the next nutritional dose on schedule because the current glucose is normal.',
              rationale:
                'The feeding situation and renal physiology differ from those for which the schedule was written. A normal supported result does not authorize continuing nutritional insulin without review.',
            },
          ],
          correct: 'a',
          keyCues: [
            'Initial rescue worked.',
            'Nutrition remains unavailable.',
            'The active protocol has not established stabilization.',
          ],
          reasoning:
            'IV rescue can restore glucose before the injected insulin has finished acting. Continue the ordered checks and obtain an authorized prevention plan because symptom relief and one normal result do not show that the exposure–nutrition mismatch has ended.',
          debrief:
            'A correct first action includes its follow-up. Ask what could make the problem recur after the initial response.',
          format: 'single',
        },
        {
          id: 'bloom-insulin-v01-analyze-response',
          skill: 'analyze_cues',
          format: 'matrix',
          update:
            '10:20: You review the response already documented at 10:15 after the 10:00 prescribed IV rescue: POC glucose was 104 mg/dL and Samira’s attention returned to baseline. The displaced tube remains out of use. No additional rescue has been given.',
          observations: [
            'No nutrition or background dextrose infusion has restarted.',
            'The 08:00 regular insulin dose and last night’s glargine were actually administered.',
            'The prescriber is reviewing the acute creatinine rise; no repeat renal result is available yet.',
          ],
          prompt:
            'How does each finding affect our interpretation of the rescue response and the risk of another low?',
          columns: [
            {
              id: 'response',
              text: 'Evidence of response to rescue',
            },
            {
              id: 'risk',
              text: 'Ongoing reason to anticipate recurrence',
            },
            {
              id: 'unknown',
              text: 'Information needed before judging renal recovery',
            },
          ],
          rows: [
            {
              id: 'r1',
              text: 'Insulin exposure continues while the carbohydrate source remains interrupted.',
              correct: 'risk',
              rationale:
                'An administered subcutaneous dose does not switch off when feeding stops. The current mismatch persists even though the rescue treatment raised the measured glucose.',
            },
            {
              id: 'r2',
              text: 'POC glucose rose to 104 mg/dL and attention returned to baseline.',
              correct: 'response',
              rationale:
                'The biochemical and clinical response supports effective immediate rescue. It was measured after IV glucose, so it does not establish that Samira can maintain that level without further support.',
            },
            {
              id: 'r3',
              text: 'The renal trend after the earlier creatinine rise has not been measured.',
              correct: 'unknown',
              rationale:
                'Improved cognition cannot establish recovery of renal drug handling. Current renal function, output and the medication plan need reassessment independently of the response to rescue.',
            },
          ],
          keyCues: [
            'The normal glucose was obtained after IV treatment.',
            'Feeding is still interrupted.',
            'No current evidence establishes renal recovery.',
          ],
          reasoning:
            'A treatment response is conditional on what support produced it. The nurse must connect exposure, substrate availability and clearance rather than treating one improved number as resolution of all three.',
          debrief:
            'Ask what changed because of rescue, what driver remains, and what information is still missing. That distinction prevents premature closure after a reassuring recheck.',
          bloomLevel: 'analyze',
          objective:
            'Separate evidence of rescue response from contributors to continuing recurrence risk.',
        },
        {
          id: 'bloom-insulin-v01-analyze-recurrence',
          skill: 'prioritize_hypotheses',
          format: 'single',
          update:
            'At 10:45 Samira becomes inattentive again. POC glucose is 62 mg/dL. Repeat rescue begins under the existing order; replacement-tube confirmation is not expected for another two hours.',
          observations: [
            'No additional insulin has been given since 08:00.',
            'Feeding has now been interrupted for 1 hour 45 minutes.',
            'The IV is patent; BP and oxygenation remain close to baseline.',
            'Kidney injury and the duration of administered insulin remain relevant.',
          ],
          prompt:
            'After starting repeat rescue, which problem should lead our request for a revised plan?',
          options: [
            {
              id: 'a',
              text: 'Make a shorter feeding interruption the main way to avoid another rescue dose.',
              rationale:
                'Restoring feeding is desirable, but safe tube use will remain unavailable for two hours. A plan that depends on an unavailable route leaves the active insulin–carbohydrate mismatch insufficiently addressed.',
            },
            {
              id: 'b',
              text: 'Restore the usual insulin schedule once the next glucose is in range.',
              rationale:
                'A result obtained after a second rescue still reflects treatment support. The original schedule was written for a different intake situation and needs reassessment in the context of kidney injury.',
            },
            {
              id: 'c',
              text: 'Prevent another low while the administered insulin is active and nutrition remains unavailable.',
              rationale:
                'Recurrence despite an initial response identifies a continuing mismatch. The team needs an authorized interim carbohydrate/monitoring plan and review of subsequent insulin, rather than relying on repeated rescue as the complete strategy.',
            },
            {
              id: 'd',
              text: 'Limit further dextrose exposure to reduce rebound hyperglycemia over the next two hours.',
              rationale:
                'Avoiding overtreatment matters, but recurrent symptomatic lows have already occurred without a replacement carbohydrate source. Support should be prescribed and monitored to the glucose trend, rather than minimized at the expense of preventing another episode.',
            },
          ],
          correct: 'c',
          keyCues: [
            'Hypoglycemia has recurred after a documented initial response.',
            'Feeding cannot restart promptly.',
            'The administered insulin exposure continues and renal function has changed.',
          ],
          reasoning:
            'The immediate problem is recurring substrate insufficiency relative to continuing insulin effect. Anticipating the next low requires a bridging plan during the period in which safe feeding is unavailable, with insulin reassessed by the authorized team.',
          debrief:
            'Prioritize the driver of repeated harm. A corrective treatment can be successful once and still be an inadequate ongoing plan.',
          bloomLevel: 'analyze',
          objective:
            'Integrate repeated lows with ongoing insulin effect and unavailable feeding.',
        },
        {
          id: 'bloom-insulin-v01-evaluate-bridge',
          skill: 'generate_solutions',
          format: 'select-n',
          select: 2,
          update:
            'The prescriber asks for a prevention plan while a replacement tube is arranged. Samira has recurrent hypoglycemia, interrupted carbohydrate delivery and acute kidney injury. The next nutritional insulin dose would otherwise be due at 14:00.',
          observations: [
            'The nurse can implement the existing rescue order, but a continuous dextrose infusion and changes to scheduled insulin require a clarified order.',
            'The team confirms that feeding must not resume through the displaced tube.',
            'Samira is now alert after repeat rescue; current POC glucose is 102 mg/dL.',
          ],
          prompt:
            'Which TWO proposals best address her risk of another low while feeding remains unavailable?',
          options: [
            {
              id: 'a',
              text: 'Arrange bedside POC testing at the usual premeal times while the tube is replaced.',
              rationale:
                'Usual premeal monitoring is less frequent than the active hypoglycemia order and does not fit recurrent lows during continuous-feeding interruption. Monitoring needs to follow the current risk and treatment response.',
            },
            {
              id: 'b',
              text: 'Request an interim IV carbohydrate order with a glucose-based reassessment and adjustment plan.',
              rationale:
                'An authorized bridge supplies substrate while feeding is unavailable. The order must specify delivery and reassessment so that treatment is adjusted to the actual response, not continued indefinitely without review.',
            },
            {
              id: 'c',
              text: 'Reserve further carbohydrate for the next POC value below 70 mg/dL to minimize transient highs.',
              rationale:
                'Rescue remains necessary for another low, but waiting for repeated lows does not address the known continuing mismatch. The prevention plan should complement rescue, not replace it with surveillance alone.',
            },
            {
              id: 'd',
              text: 'Request review of the 14:00 nutritional dose against the feeding interruption and new renal function.',
              rationale:
                'The next dose must match the current nutrition and clearance context. This asks the authorized team to revise the plan; it does not instruct the nurse to invent a dose or make an independent regimen change.',
            },
            {
              id: 'e',
              text: 'Begin the carbohydrate bridge when the next nutritional insulin dose is due, using rescue and checks until then.',
              rationale:
                'The bridge is needed during the action of insulin already administered, not just after another dose. Its timing should address the current repeated mismatch; waiting for 14:00 leaves the next several hours dependent on recurrent rescue.',
            },
          ],
          correct: ['b', 'd'],
          keyCues: [
            'Feeding cannot safely resume yet.',
            'The next nutritional dose was prescribed for continuous feeding.',
            'Both interim substrate support and the subsequent insulin plan need authorization.',
          ],
          reasoning:
            'Preventing recurrence requires matching future insulin to actual intake and maintaining glucose availability during existing insulin action. The nurse contributes the exposure timeline and current response so the team can authorize a workable bridge.',
          debrief:
            'Build a plan that names the missing support, the next medication decision and the reassessment endpoint. “Continue to monitor” is incomplete when the cause of recurrence remains active.',
          bloomLevel: 'evaluate',
          objective:
            'Judge proposed prevention components against the recurrence mechanism.',
        },
        {
          id: 'bloom-insulin-v01-evaluate-supported-stability',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          update:
            'At 11:05 the prescriber ordered D10W at 40 mL/hour during feeding interruption, ongoing protocol POC surveillance and review before the 14:00 nutritional dose. By 12:30 POC values are 112, 118 and 121 mg/dL at the ordered intervals, and Samira converses normally. The ordered infusion is running. A replacement tube has been cleared for use, but feeding has not yet restarted.',
          observations: [
            'Creatinine is now 2.5 mg/dL; output remains below the earlier baseline.',
            'The prescriber has deferred the 14:00 nutritional dose pending a documented feeding and glucose plan.',
            'No independent evidence shows how glucose will behave after the IV carbohydrate support is reduced.',
          ],
          prompt:
            'Which conclusions can we support while IV carbohydrate is maintaining her glucose?',
          columns: [
            {
              id: 'supported',
              text: 'Supported by the present record',
            },
            {
              id: 'not-established',
              text: 'Not established by the present record',
            },
          ],
          rows: [
            {
              id: 'r1',
              text: 'The recurrence-prevention plan is maintaining glucose and cognition while current support continues.',
              correct: 'supported',
              rationale:
                'The serial biochemical trend and return to baseline cognition support benefit under the current infusion and revised medication plan. This is a conditional treatment response, not proof of independence from support.',
            },
            {
              id: 'r2',
              text: 'Clearing the tube for use makes the former nutritional insulin schedule appropriate again.',
              correct: 'not-established',
              rationale:
                'Tube clearance permits a route; it does not establish that feeding is running at its former carbohydrate delivery or that renal handling has recovered. Orders need to match the actual restarted regimen and glucose trend.',
            },
            {
              id: 'r3',
              text: 'The normal glucose trend is sufficient evidence to end the carbohydrate bridge before a feeding plan is implemented.',
              correct: 'not-established',
              rationale:
                'Those values were achieved while the bridge was running. A change in support needs an authorized transition plan and follow-up observations, especially while feeding remains off and kidney injury persists.',
            },
          ],
          keyCues: [
            'Serial glucose and cognition improved on active IV carbohydrate.',
            'Enteral feeding is still not delivering carbohydrate.',
            'Kidney injury persists and future insulin has been deferred for review.',
          ],
          reasoning:
            'Evaluate an outcome together with the support producing it. Readiness to change support is a new decision that requires an actual nutrition transition and monitoring plan, not extrapolation from supported measurements.',
          debrief:
            'Report both the improvement and its conditions: “Glucose is stable on this infusion, feeds are still off, and the insulin transition needs review.” That handoff prevents an avoidable gap in protection.',
          bloomLevel: 'evaluate',
          objective:
            'Judge what stable values during IV carbohydrate support do and do not establish.',
        },
        {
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
            'Put together one feeding-transition plan: the action, the checks it needs and the reason to call for review.',
          slots: [
            {
              id: 'action',
              label: 'Choose the authorized nutrition step',
              options: [
                {
                  id: 'a',
                  text: 'Stop IV carbohydrate as soon as the feed pump is programmed to avoid overlapping support.',
                  rationale:
                    'A programmed rate is not proof of delivery or tolerance, and no bridge-reduction order has been given. The transition must be prescribed and followed.',
                },
                {
                  id: 'b',
                  text: 'Administer the deferred nutritional dose because the replacement tube has been cleared.',
                  rationale:
                    'Route clearance does not establish actual carbohydrate delivery or reinstate an explicitly deferred dose. The insulin order still requires review of the current intake and glucose plan.',
                },
                {
                  id: 'c',
                  text: 'Begin the cautious feed restart as written while maintaining the current IV bridge pending a reviewed transition order.',
                  rationale:
                    'This uses the cleared route and the authorized restart plan without independently stopping glucose support or releasing the deferred insulin dose.',
                },
                {
                  id: 'd',
                  text: 'Continue the prescribed IV bridge and obtain the permitted short bedside nausea review before initiating feeding.',
                  rationale:
                    'This is an authorized alternative while the route is available but tolerance needs assessment. It needs a time-bound review rather than an indefinite unmonitored delay.',
                },
              ],
              accepted: ['c', 'd'],
              rationale:
                'Select a permitted nutrition pathway without independently changing the bridge or insulin orders.',
            },
            {
              id: 'monitor',
              label: 'Specify the observations this nutrition step requires',
              options: [
                {
                  id: 'a',
                  text: 'Maintain protocol POC checks during the IV-only interval and document the agreed time for reassessing nausea and the delayed restart.',
                  rationale:
                    'While feeding remains absent, the IV bridge and active insulin exposure still determine risk. A specific reassessment time keeps the temporary delay from becoming a care gap.',
                },
                {
                  id: 'b',
                  text: 'Record the tube-clearance result as evidence that the prescribed feed volume has been delivered.',
                  rationale:
                    'A cleared route permits use but does not establish how much nutrition reached the patient. Clearance and actual delivery answer different questions.',
                },
                {
                  id: 'c',
                  text: 'Use stable vital signs instead of further POC checks while IV dextrose is running.',
                  rationale:
                    'Stable vital signs do not establish glucose stability. The support is part of the conditions under which the patient is doing well and does not remove the need for ordered measurements.',
                },
                {
                  id: 'd',
                  text: 'Verify delivered feed volume and tolerance, and document POC measurements around the actual restart under the continuing protocol.',
                  rationale:
                    'Restarting feeding introduces a new carbohydrate source. Monitoring must establish actual delivery and response, not just the pump setting or the pre-restart value.',
                },
              ],
              accepted: ['d', 'a'],
              rationale:
                'Monitor the actual carbohydrate state rather than a planned or presumed one.',
            },
            {
              id: 'escalation',
              label: 'Add the pathway-specific contingency',
              options: [
                {
                  id: 'a',
                  text: 'For vomiting, new tube concerns or another low during restart, assess promptly and activate the supplied feeding/hypoglycemia pathways with prescriber review.',
                  rationale:
                    'The restarting-feed pathway needs a response to loss of safe delivery or recurrent hypoglycemia. It cannot depend only on the later planned nausea discussion.',
                },
                {
                  id: 'b',
                  text: 'If the agreed review time is reached without safe feeding or if IV delivery fails or glucose falls, obtain prompt bedside review and an updated bridge plan.',
                  rationale:
                    'The continued-IV pathway needs a response to prolonged missing nutrition and failure of its temporary support. The patient should not wait for a feed-transition event that has not occurred.',
                },
                {
                  id: 'c',
                  text: 'Use the next scheduled nutritional dose as the trigger for reviewing another symptomatic low.',
                  rationale:
                    'A symptomatic low needs prompt treatment and review through the active pathway. The next routine dose time is not an appropriate delay for recurrent harm.',
                },
                {
                  id: 'd',
                  text: 'If feeding is interrupted after restart, retain the transition’s original check timing until the next scheduled medication review.',
                  rationale:
                    'A new interruption changes the carbohydrate state while insulin effect and renal risk persist. It requires timely glucose assessment and bridge-plan review rather than assuming that surveillance selected for an uninterrupted transition still fits.',
                },
              ],
              accepted: ['a', 'b'],
              rationale:
                'The contingency must address how the selected source of carbohydrate might fail.',
            },
          ],
          keyCues: [
            'The route is cleared but feeding is not yet established.',
            'IV support and deferred insulin remain under explicit orders.',
            'Nausea permits two time-bound authorized pathways.',
          ],
          reasoning:
            'IV glucose and enteral feeding are sources of carbohydrate, while prior insulin can remain active. A safe transition verifies delivery and tolerance, follows glucose during the change and names what to do if intake fails; programming a pump does not prove that nutrition reached the patient.',
          debrief:
            'A safe nutrition transition connects actual delivery, medication timing, glucose surveillance and a response if delivery or tolerance changes.',
          format: 'plan',
          bloomLevel: 'create',
          links: [
            {
              id: 'action-observation',
              label:
                'Surveillance fits the actual carbohydrate and insulin pathway',
              leftSlot: 'action',
              rightSlot: 'monitor',
              pairs: [
                ['c', 'd'],
                ['d', 'a'],
              ],
              rationale:
                'Starting feeding changes actual carbohydrate delivery and requires tracking feed delivery, tolerance and glucose during that transition. Continuing only the IV bridge requires explicit glucose surveillance and a time-bound review while the feed is still absent. A plan for one state cannot substitute for monitoring the other.',
            },
            {
              id: 'action-contingency',
              label:
                'The contingency addresses the selected pathway’s failure mode',
              leftSlot: 'action',
              rightSlot: 'escalation',
              pairs: [
                ['c', 'a'],
                ['d', 'b'],
              ],
              rationale:
                'A plan must respond to the way its actual support can fail. A feed/meal transition needs an intake and dose-timing contingency; continuing an IV bridge needs a delivery and fasting-coverage contingency. Naming a reasonable trigger from the other pathway leaves the selected one incomplete.',
            },
          ],
          examples: [
            ['action:c', 'monitor:d', 'escalation:a'],
            ['action:d', 'monitor:a', 'escalation:b'],
          ],
        },
        {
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
            'Kidney function is still impaired. Build one plan for a monitored taper or a time-limited continuation of IV support.',
          slots: [
            {
              id: 'action',
              label: 'Choose one reviewed support pathway',
              options: [
                {
                  id: 'a',
                  text: 'Stop dextrose immediately because feeding has reached its prescribed rate.',
                  rationale:
                    'Established feeding is important but the team has not authorized an abrupt stop. Current stability reflects combined support and does not establish the response to a sudden change.',
                },
                {
                  id: 'b',
                  text: 'Use the pump reaching the goal rate and one stable POC result to recommend releasing the nutritional dose before the joint renal/insulin review.',
                  rationale:
                    'A programmed rate and one supported result do not establish actual sustained intake or the glucose response after support changes. They are useful review data, but do not replace the explicit review attached to the medication hold.',
                },
                {
                  id: 'c',
                  text: 'Implement the written stepwise dextrose taper with feeding delivery verified and the nutritional dose still held for review.',
                  rationale:
                    'A prescribed taper can test transition while preserving monitoring and the explicit insulin hold. The nurse is not choosing a new rate or restarting a dose independently.',
                },
                {
                  id: 'd',
                  text: 'Continue the existing dextrose order for the agreed 30-minute interval while the bedside team reviews renal risk and subsequent insulin.',
                  rationale:
                    'This is the alternative explicitly offered by the prescriber. It remains time-bound and monitored rather than treating the infusion as permanent or the current result as a guarantee.',
                },
              ],
              accepted: ['c', 'd'],
              rationale:
                'Either reviewed pathway can be proposed; abrupt unsupported changes cannot.',
            },
            {
              id: 'monitor',
              label: 'Build the matching glucose and delivery surveillance',
              options: [
                {
                  id: 'a',
                  text: 'Continue the ordered POC checks on the unchanged bridge and document the 30-minute bedside review before any rate change.',
                  rationale:
                    'The continuation pathway has no taper steps yet. It still needs ongoing checks, verified infusion delivery and a reliable time for the new decision.',
                },
                {
                  id: 'b',
                  text: 'Use the last three supported values to predict the result after dextrose has stopped.',
                  rationale:
                    'The last values describe a different support state. Predicting an unsupported response from them would replace observation with an unjustified assumption.',
                },
                {
                  id: 'c',
                  text: 'Repeat creatinine before the next glucose check to determine whether the insulin effect has ended.',
                  rationale:
                    'Creatinine contributes to risk assessment but does not directly establish that insulin effect has ended. It cannot replace the glucose surveillance required during a support change.',
                },
                {
                  id: 'd',
                  text: 'Record each actual taper step, confirm continuing feed delivery, and obtain the transition POC checks specified in the written taper.',
                  rationale:
                    'The taper creates changes whose timing must be paired with glucose results. A general later review cannot establish the response to each step.',
                },
              ],
              accepted: ['d', 'a'],
              rationale:
                'Attach glucose results to the support state in which they were actually obtained.',
            },
            {
              id: 'escalation',
              label: 'Specify what requires review before proceeding',
              options: [
                {
                  id: 'a',
                  text: 'If glucose falls or feed delivery fails during a taper step, follow the rescue pathway and seek immediate review before the next planned reduction.',
                  rationale:
                    'This is a taper-specific stop-and-review condition. It prevents a prescribed sequence from being followed mechanically despite evidence that its assumptions have changed.',
                },
                {
                  id: 'b',
                  text: 'If the review deadline is missed, IV delivery changes or glucose falls on the unchanged bridge, obtain bedside review rather than extending the delay by default.',
                  rationale:
                    'The continuation plan requires both clinical triggers and a response to failure of its agreed review time. It must not silently become indefinite.',
                },
                {
                  id: 'c',
                  text: 'Reserve notification for a creatinine value back at baseline, since the current problem is renal.',
                  rationale:
                    'Renal recovery is useful but not the only trigger. Recurrent hypoglycemia, failed nutrition or support delivery and unmet review conditions may require action well before renal normalization.',
                },
                {
                  id: 'd',
                  text: 'Continue reducing support after another low to establish whether the feed alone will eventually be sufficient.',
                  rationale:
                    'Another low is evidence that the current transition needs reassessment, not a reason to continue exposing the patient to the same mismatch. Rescue and plan review take priority.',
                },
              ],
              accepted: ['a', 'b'],
              rationale:
                'Build a stop-and-review condition that fits the pathway being implemented.',
            },
          ],
          keyCues: [
            'Feeding is established but stability is still supported.',
            'Renal dysfunction persists.',
            'Two specific prescriber-reviewed pathways are available.',
          ],
          reasoning:
            'Reduced insulin clearance can outlast the first normal glucose readings. A taper tests whether delivered feeding can maintain glucose with less IV support; a time-limited continuation needs a definite review point so that support is neither withdrawn nor extended without reassessment.',
          debrief:
            'Evaluate transitions under their actual support conditions. A coherent plan names both the intended change and the evidence that would stop or revise it.',
          format: 'plan',
          bloomLevel: 'create',
          links: [
            {
              id: 'action-observation',
              label:
                'Surveillance fits the actual carbohydrate and insulin pathway',
              leftSlot: 'action',
              rightSlot: 'monitor',
              pairs: [
                ['c', 'd'],
                ['d', 'a'],
              ],
              rationale:
                'A taper changes support and requires measurements tied to each actual change, because stable values on combined feeding and dextrose do not predict the unsupported response. A short continuation requires its own ongoing checks and review deadline. Describing checks for a taper that never starts leaves the continuing interval unassigned.',
            },
            {
              id: 'action-contingency',
              label:
                'The contingency addresses the selected pathway’s failure mode',
              leftSlot: 'action',
              rightSlot: 'escalation',
              pairs: [
                ['c', 'a'],
                ['d', 'b'],
              ],
              rationale:
                'A plan must respond to the way its actual support can fail. A feed/meal transition needs an intake and dose-timing contingency; continuing an IV bridge needs a delivery and fasting-coverage contingency. Naming a reasonable trigger from the other pathway leaves the selected one incomplete.',
            },
          ],
          examples: [
            ['action:c', 'monitor:d', 'escalation:a'],
            ['action:d', 'monitor:a', 'escalation:b'],
          ],
        },
      ],
    },
    {
      id: 'v02',
      label: 'A type 1 diabetes transfer and duplicated meal coverage',
      patient:
        'Noel Ortiz, 29, has type 1 diabetes and transfers from the emergency unit to a surgical ward for an infected ankle wound.',
      handoff:
        '07:30: Noel is alert, comfortable and awaiting transfer for an infected ankle wound. The home regimen and CGM have been reconciled; hospital insulin is administered by staff rather than self-dosed. Glargine 18 units was given at 21:00 yesterday. Breakfast is currently planned; POC glucose at 08:00 will guide the written correction order, which begins at 180 mg/dL. The breakfast lispro order is 6 units. Active orders provide IV rescue for hypoglycemia when NPO and 15-minute POC reassessment; personal CGM alarms require hospital POC confirmation for treatment decisions. A procedure decision has not yet changed oral intake.',
      items: [
        {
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
            'What does basal insulin provide for Noel when he is not eating?',
          options: [
            {
              id: 'a',
              text: 'It covers the carbohydrate expected in his next meal.',
              rationale:
                'Meal-related coverage has a different purpose. Treating basal insulin as merely a breakfast dose can lead to omission of necessary background coverage during fasting.',
            },
            {
              id: 'b',
              text: 'It supplies background insulin needs between meals and during fasting.',
              rationale:
                'People with type 1 diabetes need basal insulin even when not eating, with an individualized plan when illness or hypoglycemia changes risk. This fact does not authorize an unchanged home dose in every situation.',
            },
            {
              id: 'c',
              text: 'It provides the immediate response to a symptomatic low.',
              rationale:
                'Insulin does not provide rescue carbohydrate. The hypoglycemia pathway uses different treatment and reassessment to address a low glucose result.',
            },
            {
              id: 'd',
              text: 'It covers the measured elevation that would otherwise require correction.',
              rationale:
                'Basal coverage and correctional insulin answer different needs. A correction dose still requires the actual result and the active order rather than being inferred from basal administration.',
            },
          ],
          correct: 'b',
          keyCues: [
            'The patient has type 1 diabetes.',
            'Basal and meal-related components are distinct.',
          ],
          reasoning:
            'People with type 1 diabetes need background insulin to limit hepatic glucose production and ketone formation between meals and during fasting. A low glucose requires treatment and reviewed doses, but does not make all insulin components interchangeable.',
          debrief:
            'Separate background, nutritional and correctional insulin so a change to one component does not erase the others.',
          format: 'single',
        },
        {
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
            'His bedside glucose is 168 mg/dL. What does the written correction order call for?',
          options: [
            {
              id: 'a',
              text: 'Give a correction dose because 168 mg/dL is above the fasting reference range.',
              rationale:
                'The case supplies an order-specific threshold, not an instruction to correct every value above a general reference range. Additional insulin requires the actual written indication.',
            },
            {
              id: 'b',
              text: 'Include correction by doubling the scheduled meal dose.',
              rationale:
                'The record does not supply such a doubling rule. Meal coverage and correction must be checked separately against the current order and result.',
            },
            {
              id: 'c',
              text: 'Repeat basal insulin before breakfast to cover the current elevation.',
              rationale:
                'Basal insulin is not a substitute for an unindicated correction dose. Repeating a previously administered dose would introduce a different exposure without authorization.',
            },
            {
              id: 'd',
              text: 'Give no correction dose under this order at 168 mg/dL.',
              rationale:
                'The POC result is below the stated 180 mg/dL threshold. The separate meal order still requires its own intake and last-administration checks; absence of correction does not cancel or repeat that component.',
            },
          ],
          correct: 'd',
          keyCues: [
            'POC is 168 mg/dL.',
            'The correction threshold is 180 mg/dL.',
          ],
          reasoning:
            'The current result does not meet the correction threshold supplied in this order. Correction insulin treats a defined measured elevation; it does not replace meal or basal coverage, and a value above the fasting reference range alone does not authorize an extra dose.',
          debrief:
            'Verify which order component a dose belongs to before treating any number as an instruction to give more insulin.',
          format: 'single',
        },
        {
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
            'How should we use the CGM trend and hospital bedside checks together during a rapid glucose change?',
          options: [
            {
              id: 'a',
              text: 'Use the CGM trend as an alert and hospital confirmation to direct treatment during rapid change.',
              rationale:
                'Interstitial readings and blood measurements can differ during a rapid change. The CGM remains useful for alerts and patterns, while the stated hospital process identifies the measurement used for immediate treatment.',
            },
            {
              id: 'b',
              text: 'Set the CGM trend aside after this difference and follow bedside results alone.',
              rationale:
                'Exact agreement at every moment is not required for a sensor to provide useful trends. Disagreement needs context and the hospital confirmation process rather than immediate dismissal of all sensor information.',
            },
            {
              id: 'c',
              text: 'Use whichever device gives the lower value for the next treatment decision.',
              rationale:
                'Automatically treating whichever display is lower can lead to unnecessary repeated rescue. Use the specified inpatient process, current symptoms and confirmed measurements.',
            },
            {
              id: 'd',
              text: 'Treat the normal bedside result as sufficient to stop reviewing the sensor trend.',
              rationale:
                'One normal measurement does not remove the value of future alerts or trends. The two sources should be interpreted with timing and clinical context rather than treated as permanently interchangeable or irrelevant.',
            },
          ],
          correct: 'a',
          keyCues: [
            'CGM and POC have different measurement contexts.',
            'A hospital confirmation policy is explicit.',
          ],
          reasoning:
            'CGM estimates glucose in interstitial fluid, which can lag behind blood glucose during rapid change. Its trend can alert the team, while the hospital confirmation pathway directs treatment; neither one discordant value nor a lagging display settles the ongoing risk.',
          debrief:
            'Understand what a measurement represents, how quickly it can change and which result directs the specific decision.',
          format: 'single',
        },
        {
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
            'The meal is cancelled after lispro was given. Why does the insulin and nutrition plan need review?',
          options: [
            {
              id: 'a',
              text: 'The cancelled meal removes the nutritional indication, so the earlier meal dose no longer contributes.',
              rationale:
                'Changing the intake order does not reverse a medicine already administered. The exposure timeline must remain visible when the team reviews ongoing risk.',
            },
            {
              id: 'b',
              text: 'The main new issue is basal coverage during fasting rather than the breakfast dose.',
              rationale:
                'The known new mismatch is meal coverage without its planned meal. Basal needs still require review, but NPO status does not identify basal insulin as the cause or remove the prandial exposure.',
            },
            {
              id: 'c',
              text: 'The injected meal insulin is still acting, but the expected carbohydrate is now absent.',
              rationale:
                'The administered dose and the changed intake plan no longer match. The team needs to prevent and monitor for hypoglycemia while preserving a separate individualized plan for background needs.',
            },
            {
              id: 'd',
              text: 'The earlier normal glucose suggests the meal dose is unlikely to create a carbohydrate gap.',
              rationale:
                'The earlier result was obtained before the dose and intake change took effect. It cannot predict the subsequent course or replace the current measurement and prevention review.',
            },
          ],
          correct: 'c',
          keyCues: [
            'A prandial dose was actually given.',
            'The intended meal was not eaten.',
            'The intake order changed after administration.',
          ],
          reasoning:
            'Lispro continues increasing glucose uptake after the meal is cancelled. The carbohydrate it was intended to cover is now missing, creating a time-dependent risk of hypoglycemia; cancelling a tray does not reverse an administered dose.',
          debrief:
            'An order change can create a new medication risk even when every earlier step followed the previous plan.',
          format: 'single',
        },
        {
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
          prompt:
            'The hospital glucose confirms a low. What should we do while the transfer record is being checked?',
          options: [
            {
              id: 'a',
              text: 'Confirm another sensor reading before treatment because the sensor remains above 70 mg/dL.',
              rationale:
                'The supplied pathway already has a confirmed symptomatic POC low. A sensor value above the threshold does not justify delaying the authorized rescue.',
            },
            {
              id: 'b',
              text: 'Give the prescribed IV rescue and arrange bedside reassessment while a colleague checks the transfer record.',
              rationale:
                'This acts on current verified harm through the authorized route. Exposure reconciliation continues in parallel and does not become a prerequisite for treating the low.',
            },
            {
              id: 'c',
              text: 'Use oral breakfast carbohydrate for rescue and ask the team to delay the procedure.',
              rationale:
                'The case supplies an active IV route and an NPO rescue order. It does not authorize changing the procedure or oral-intake instructions independently.',
            },
            {
              id: 'd',
              text: 'Clarify the complete MAR first so treatment addresses either a duplicate dose or fasting.',
              rationale:
                'The cause affects prevention and later orders, but the confirmed symptomatic low already requires rescue. The treatment decision does not depend on proving an error first.',
            },
          ],
          correct: 'b',
          keyCues: [
            'Hospital POC confirms the low.',
            'The patient is symptomatic and NPO.',
            'A prescribed IV route is available.',
          ],
          reasoning:
            'Confirmed hypoglycemia needs prompt treatment because neuroglycopenia can worsen while records are reconciled. IV rescue fits the active fasting pathway; a colleague can reconstruct the administration timeline while the bedside nurse treats and reassesses Noel.',
          debrief:
            'Use the measurement designated for the immediate decision and do not make causal certainty a barrier to rescue.',
          format: 'single',
        },
        {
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
            'His blood glucose has improved, but the sensor still reads low. What should we do next?',
          options: [
            {
              id: 'a',
              text: 'Repeat rescue until the sensor reading is also above 70 mg/dL.',
              rationale:
                'Repeated rescue solely to chase an interstitial display can overtreat a patient whose blood measurement and symptoms show response. Continue the hospital process and reassess promptly if symptoms recur.',
            },
            {
              id: 'b',
              text: 'Return to routine observation because the current blood glucose is normal.',
              rationale:
                'The result shows response at one time, not absence of future risk. Administered insulin and absent intake remain relevant during continued fasting.',
            },
            {
              id: 'c',
              text: 'Have Noel use his CGM to guide the next inpatient dose while staff reconcile the transfer.',
              rationale:
                'The case states that hospital staff administer insulin and use the hospital confirmation process. Delegating treatment decisions to the patient’s sensor would bypass the supplied care plan.',
            },
            {
              id: 'd',
              text: 'Continue the scheduled bedside checks and clinical observation; confirm sooner if symptoms change.',
              rationale:
                'This follows the actual protocol without treating a discordant sensor number as a stand-alone order. It also retains a timely response to new symptoms before the scheduled check.',
            },
          ],
          correct: 'd',
          keyCues: [
            'Symptoms and POC improved after rescue.',
            'The sensor remains lower during a rapid change.',
            'Ongoing exposure and absent intake remain.',
          ],
          reasoning:
            'Interstitial glucose may remain lower than blood glucose briefly after rescue. Continue protocol-directed bedside checks and symptom assessment rather than repeatedly treating a lagging sensor or assuming that one improved result ends the risk from active insulin.',
          debrief:
            'Reassess both the patient and the designated measurement; do not chase one display or stop monitoring after one successful treatment.',
          format: 'single',
        },
        {
          id: 'bloom-insulin-v02-analyze-verified-exposure',
          skill: 'analyze_cues',
          format: 'matrix',
          update:
            '09:00: The transfer packet arrives. The 08:55 POC was 108 mg/dL after the prescribed rescue, while CGM displayed 55 mg/dL; Noel remains improved. Signed records show lispro 6 units at 08:05 and another 6 units at 08:20, both labeled as the one breakfast dose. The sending nurse confirms both injections occurred.',
          observations: [
            'No breakfast or replacement carbohydrate has been given.',
            'No correction dose was indicated by the available 08:00 order and result.',
            'The team is notified of the duplicate exposure and is reviewing the intake/insulin plan.',
          ],
          prompt:
            'What does each part of the transfer record tell us about drug exposure, treatment response or measurement uncertainty?',
          columns: [
            {
              id: 'exposure',
              text: 'Verified exposure increasing recurrence risk',
            },
            {
              id: 'response',
              text: 'Clinical response directing the next POC reassessment',
            },
            {
              id: 'sensor',
              text: 'Sensor information requiring comparison with hospital glucose',
            },
          ],
          rows: [
            {
              id: 'r1',
              text: 'A CGM value of 55 mg/dL after rescue while the POC value is 108 mg/dL.',
              correct: 'sensor',
              rationale:
                'Interstitial readings can differ from blood glucose during a rapid change. Compare the sensor with the hospital measurement and clinical response through the protocol; do not give repeated rescue solely to chase the sensor number.',
            },
            {
              id: 'r2',
              text: 'Two administered 6-unit lispro injections were confirmed for a single uneaten breakfast.',
              correct: 'exposure',
              rationale:
                'This is verified duplicate exposure, not an assumption from duplicate order entries. It changes recurrence risk and the monitoring/insulin plan even though the initial symptoms improved.',
            },
            {
              id: 'r3',
              text: 'Noel’s symptoms improved as POC glucose rose after IV treatment.',
              correct: 'response',
              rationale:
                'Both symptoms and a current hospital measurement support response to the initial rescue. The response must be followed because carbohydrate remains unavailable and the duplicate rapid-acting exposure continues.',
            },
          ],
          keyCues: [
            'The duplicate administrations were independently confirmed.',
            'A normal POC measurement was obtained after rescue.',
            'CGM and POC measurements differ during a rapid glucose change.',
          ],
          reasoning:
            'Separate actual exposure, response to rescue and measurement limitations. Correcting the chart alone cannot reverse drug already administered, and the higher POC value does not mean the remaining insulin effect has disappeared.',
          debrief:
            'A transition-of-care discrepancy becomes a clinical problem when actual administration is confirmed. Respond to the patient and the exposure timeline while correcting the record.',
          bloomLevel: 'analyze',
          objective:
            'Differentiate verified duplicate administration, treatment response and measurement limitations.',
        },
        {
          id: 'bloom-insulin-v02-analyze-components',
          skill: 'prioritize_hypotheses',
          format: 'single',
          update:
            'At 09:30 Noel again has difficulty concentrating; POC glucose is 64 mg/dL and repeat rescue begins. CGM is now 82 mg/dL. The procedure is delayed and NPO status will continue through the afternoon.',
          observations: [
            'There were two breakfast lispro injections and no food intake.',
            'Last night’s basal dose was given; today’s dose is not due until 21:00.',
            'The planned transition must address both the present low and later fasting requirements in type 1 diabetes.',
          ],
          prompt:
            'Which problem needs addressing now, separately from the later basal-insulin decision?',
          options: [
            {
              id: 'a',
              text: 'The immediate recurrence follows excess meal coverage without food; the later basal requirement needs a separate reviewed plan.',
              rationale:
                'The documented timing directly supports the current mismatch. Basal insulin has a different purpose in type 1 diabetes; preventing another low now does not justify abandoning the later fasting-insulin requirement.',
            },
            {
              id: 'b',
              text: 'The recurrence chiefly indicates that the usual basal dose was excessive; correcting the next basal dose resolves the daytime exposure.',
              rationale:
                'Basal insulin may need review, but the next dose is not due for hours and changing it cannot undo the two meal injections already given. The current exposure and carbohydrate gap still require active management.',
            },
            {
              id: 'c',
              text: 'The discordant sensor trend is the main issue; repeat POC measurements should establish whether the lispro duplication is clinically important.',
              rationale:
                'The duplicate injections are already confirmed and recurrent symptomatic POC lows establish their clinical relevance in this setting. Sensor comparison is useful, but should not displace treatment and prevention.',
            },
            {
              id: 'd',
              text: 'The missed breakfast can be managed as a short delay; preserve the pretransfer regimen until the surgical schedule is settled.',
              rationale:
                'The delay is now prolonged and recurrent lows have occurred. Preserving a regimen written for an uneaten meal ignores the changed exposure and intake conditions rather than providing continuity.',
            },
          ],
          correct: 'a',
          keyCues: [
            'Duplicated lispro and absent intake explain the current recurring problem.',
            'The next basal dose is due much later.',
            'Type 1 diabetes still requires an individualized basal-insulin plan while fasting.',
          ],
          reasoning:
            'Meal coverage, correction insulin and basal insulin have distinct functions. The next decision must address the administered prandial excess and missing substrate without treating every insulin component as interchangeable.',
          debrief:
            'Name which insulin component created the current mismatch, when it was administered, and which later insulin needs still exist. This produces a safer request than “hold insulin.”',
          bloomLevel: 'analyze',
          objective:
            'Separate the immediate prandial-exposure problem from later type 1 basal requirements.',
        },
        {
          id: 'bloom-insulin-v02-evaluate-transition',
          skill: 'generate_solutions',
          format: 'select-n',
          select: 2,
          update:
            'The prescribing team asks for the information and safeguards needed for a revised afternoon and overnight plan. Noel remains NPO, has had two treated lows and is concerned about another transfer-related duplication.',
          observations: [
            'Both rapid-acting injections and the overnight basal administration are confirmed.',
            'The currently written meal doses do not match the prolonged NPO situation.',
            'Hospital policy requires one active administration record and verification of the most recent administered dose at handoff.',
          ],
          prompt:
            'Which TWO proposals best address the fasting risk and the confirmed duplicate dose?',
          options: [
            {
              id: 'a',
              text: 'Preserve the sending unit’s insulin schedule and add a note that the receiving unit is responsible after transfer.',
              rationale:
                'A responsibility note does not reconcile administrations or adapt meal coverage to NPO status. The receiving team needs a single reconciled record and an authorized plan reflecting actual exposure and intake.',
            },
            {
              id: 'b',
              text: 'Use the personal CGM trend to restart the meal schedule when it rises, with POC testing before the next meal.',
              rationale:
                'A rising sensor value may reflect rescue or a carbohydrate infusion. It does not establish meal intake or authorize a previous meal schedule, and the stated inpatient protocol requires POC confirmation for dosing decisions.',
            },
            {
              id: 'c',
              text: 'Reconcile the two units’ administration records and document a single verified last-dose timeline for the next handoff.',
              rationale:
                'A shared record of doses actually administered prevents a repeat duplication and gives the team an accurate exposure timeline. It complements clinical treatment rather than substituting an incident report for care.',
            },
            {
              id: 'd',
              text: 'Plan further rescue as needed and postpone insulin-component review until the procedure is completed.',
              rationale:
                'Rescue is necessary for another low, but the procedure is delayed and the existing meal orders already conflict with current intake. Review is needed now to prevent recurrence and preserve essential fasting coverage.',
            },
            {
              id: 'e',
              text: 'Obtain an authorized carbohydrate/monitoring bridge and separate review of nutritional, correctional and basal orders while NPO.',
              rationale:
                'The plan must prevent further lows during active insulin exposure and provide appropriate type 1 fasting coverage later. Separating the components supports a prescriber-directed regimen instead of an undifferentiated stop to insulin.',
            },
          ],
          correct: ['c', 'e'],
          keyCues: [
            'The medication error is verified across two units.',
            'NPO status continues beyond the next scheduled meal.',
            'Both a current bridge and a safe future administration process are needed.',
          ],
          reasoning:
            'Prevent recurrence at the patient and workflow levels: supply an authorized bridge while insulin acts, revise the component orders, and create a reliable administration handoff. The error is not fixed simply because the duplicate entry is removed.',
          debrief:
            'Combine an immediate exposure plan with a reliable next-dose process. Both are needed to prevent the same reasoning and communication error from recurring.',
          bloomLevel: 'evaluate',
          objective:
            'Judge proposed patient and workflow safeguards against a verified medication error.',
        },
        {
          id: 'bloom-insulin-v02-evaluate-overnight',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          update:
            'After reviewed treatment of the duplicate breakfast exposure, no further low has occurred since 11:00. At 21:00 the prescriber replaced the home basal order with glargine 12 units, D10W at 30 mL/hour while NPO and two-hour POC checks with notification below 100 mg/dL; the verified basal order was administered. At 01:00 Noel remains comfortable and alert, with POC results of 151 and 148 mg/dL on that supported plan.',
          observations: [
            'Serum bicarbonate is 24 mmol/L, anion gap 10 mmol/L and blood ketones 0.3 mmol/L.',
            'The transfer MAR now contains one verified administration timeline.',
            'A decision about discontinuing the glucose bridge has not yet been ordered.',
          ],
          prompt:
            'Which conclusions can we support from the overnight glucose results and administration record?',
          columns: [
            {
              id: 'supported',
              text: 'Supported by the present record',
            },
            {
              id: 'not-established',
              text: 'Not established by the present record',
            },
          ],
          rows: [
            {
              id: 'r1',
              text: 'The absence of another low demonstrates that glucose support can now stop while fasting continues.',
              correct: 'not-established',
              rationale:
                'The observations describe control while the infusion is running. Stopping that support is a new transition requiring review and follow-up; the supported trend does not predict the unsupported response.',
            },
            {
              id: 'r2',
              text: 'The current plan is meeting the observed glucose and clinical endpoints without evidence of ketoacidosis in the supplied results.',
              correct: 'supported',
              rationale:
                'Stable POC measurements, normal mentation and the supplied acid-base/ketone findings support benefit under the current plan. Continue the ordered surveillance rather than infer that future risk has ended.',
            },
            {
              id: 'r3',
              text: 'The reconciled MAR provides evidence that the duplicate-dose communication problem has been addressed for the next handoff.',
              correct: 'supported',
              rationale:
                'One verified timeline makes the exposure history clearer and reduces ambiguity about the next due dose. It is a process improvement; the next team must still use that record and confirm any subsequent administrations.',
            },
          ],
          keyCues: [
            'Stable values were obtained during the prescribed carbohydrate bridge.',
            'Basal coverage and the monitoring plan remain active.',
            'The administration timeline is now reconciled.',
          ],
          reasoning:
            'Evaluate the patient’s response and the reliability of the care process separately. The current findings support control and a clearer handoff, while readiness to remove support remains a separate question.',
          debrief:
            'Close the loop with a conditional summary: which outcomes improved, which support remains necessary, and what the next nurse must verify before changing the plan.',
          bloomLevel: 'evaluate',
          objective:
            'Judge which overnight outcomes are supported while prescribed basal and carbohydrate support continue.',
        },
        {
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
            'Build one plan for the next phase: continued fasting or a cleared meal, with matching checks and a contingency.',
          slots: [
            {
              id: 'action',
              label: 'Choose the condition your plan addresses',
              options: [
                {
                  id: 'a',
                  text: 'If NPO continues, maintain the reviewed basal/IV-carbohydrate pathway and seek review before any nutritional dose.',
                  rationale:
                    'This retains background coverage and glucose support under the individualized fasting plan. It avoids treating “no meal” as either permission for a meal dose or a reason to omit all basal needs.',
                },
                {
                  id: 'b',
                  text: 'If the procedure is cancelled, give the former home breakfast regimen before confirming food delivery.',
                  rationale:
                    'Cancellation alone does not establish actual intake or authorize restoration of a superseded regimen. The earlier error makes verified dose and nutrition timing especially important.',
                },
                {
                  id: 'c',
                  text: 'If fasting continues, withhold basal insulin and use glucose-triggered correction doses.',
                  rationale:
                    'Correctional insulin does not replace background insulin needs in type 1 diabetes. The case already has a reviewed fasting plan and does not authorize that substitution.',
                },
                {
                  id: 'd',
                  text: 'If cleared to eat and food is present, implement the prescribed meal-transition plan using the reconciled actual-dose record.',
                  rationale:
                    'This branch uses confirmed intake clearance and actual food rather than an anticipated tray. It does not repeat last night’s basal or restore the erroneous pretransfer breakfast schedule.',
                },
              ],
              accepted: ['d', 'a'],
              rationale:
                'Choose a conditional clinical pathway and retain its order and actual-delivery prerequisites.',
            },
            {
              id: 'monitor',
              label: 'Specify the matching nutrition and exposure checks',
              options: [
                {
                  id: 'a',
                  text: 'Confirm clearance and the food actually available, check the prescribed meal-time POC result and verify each dose against the single MAR.',
                  rationale:
                    'These observations address the meal-transition pathway’s immediate risks: an unavailable meal, a superseded order or a repeated dose. Subsequent glucose checks follow the written transition.',
                },
                {
                  id: 'b',
                  text: 'Verify D10W delivery and the fasting POC schedule, track actual administered basal, and reassess continued NPO status with the team.',
                  rationale:
                    'These are the active fasting supports and checks. An expected meal or cancelled procedure cannot substitute for verifying that the current IV carbohydrate is reaching the patient.',
                },
                {
                  id: 'c',
                  text: 'Use a corrected order list as evidence that the last dose was not actually repeated.',
                  rationale:
                    'Order reconciliation and actual administrations are related but different records. The next dose still requires verification of what was administered and when.',
                },
                {
                  id: 'd',
                  text: 'Use the CGM alone to decide when the IV bridge and meal-related checks can end.',
                  rationale:
                    'The supplied inpatient confirmation policy remains active. A personal sensor cannot independently cancel prescribed support or the associated hospital measurements.',
                },
              ],
              accepted: ['a', 'b'],
              rationale:
                'The monitoring must establish the actual support state and actual medication exposure.',
            },
            {
              id: 'escalation',
              label: 'Build the failure and deterioration response',
              options: [
                {
                  id: 'a',
                  text: 'Treat stable supported glucose as evidence that further nutrition or insulin changes can proceed without review.',
                  rationale:
                    'Stability on the current plan does not establish the response after support or intake changes. The transition remains a new clinical decision requiring the prescribed safeguards.',
                },
                {
                  id: 'b',
                  text: 'If the meal is delayed, intake is inadequate or a dose discrepancy appears, stop the unverified administration step and obtain an updated nutrition/insulin plan; treat a new low through the active pathway.',
                  rationale:
                    'A planned meal is not a guarantee of intake. This contingency prevents a repeat prandial–food mismatch and addresses the known transfer-related exposure risk.',
                },
                {
                  id: 'c',
                  text: 'If IV support is interrupted, glucose falls or fasting is prolonged beyond the agreed review, obtain prompt bedside review while preserving the reviewed type 1 basal plan.',
                  rationale:
                    'The fasting branch needs a response to failure of its carbohydrate delivery or review conditions. A later tray check would not address an IV-supported fasting interval.',
                },
                {
                  id: 'd',
                  text: 'Refer uncertain breakfast administration to pharmacy reconciliation and proceed with the next nutritional dose while the record review continues.',
                  rationale:
                    'Pharmacy review is helpful, but an unresolved actual-dose history must be clarified before another administration can safely proceed. Parallel review should not become permission to act on an unverified exposure timeline.',
                },
              ],
              accepted: ['b', 'c'],
              rationale:
                'The contingency must address the selected branch’s likely failure before it causes another exposure mismatch.',
            },
          ],
          keyCues: [
            'Type 1 background coverage remains necessary.',
            'Actual intake and actual administration must be verified.',
            'Fasting and a cleared meal transition need different safeguards.',
          ],
          reasoning:
            'Fasting and eating require different carbohydrate and prandial-insulin arrangements, while type 1 basal needs continue under a reviewed order. Matching actual intake, delivered IV support and verified doses prevents a gap or duplication as Noel moves between those states.',
          debrief:
            'Use conditional planning to prepare for change without treating a possible future state as if it already exists.',
          format: 'plan',
          bloomLevel: 'create',
          links: [
            {
              id: 'action-observation',
              label:
                'Surveillance fits the actual carbohydrate and insulin pathway',
              leftSlot: 'action',
              rightSlot: 'monitor',
              pairs: [
                ['d', 'a'],
                ['a', 'b'],
              ],
              rationale:
                'A meal transition requires confirmation of oral-intake clearance, actual food delivery and dose-to-meal timing. Continued fasting instead depends on verified IV carbohydrate delivery and the prescribed fasting glucose checks. Monitoring a meal that has not occurred does not cover a fasting patient’s IV-support risk.',
            },
            {
              id: 'action-contingency',
              label:
                'The contingency addresses the selected pathway’s failure mode',
              leftSlot: 'action',
              rightSlot: 'escalation',
              pairs: [
                ['d', 'b'],
                ['a', 'c'],
              ],
              rationale:
                'A plan must respond to the way its actual support can fail. A feed/meal transition needs an intake and dose-timing contingency; continuing an IV bridge needs a delivery and fasting-coverage contingency. Naming a reasonable trigger from the other pathway leaves the selected one incomplete.',
            },
          ],
          examples: [
            ['action:d', 'monitor:a', 'escalation:b'],
            ['action:a', 'monitor:b', 'escalation:c'],
          ],
        },
        {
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
            'The tray is delayed. Build one plan for continued IV support or a verified replacement meal, including checks and a failure response.',
          slots: [
            {
              id: 'action',
              label: 'Choose the authorized way through the meal delay',
              options: [
                {
                  id: 'a',
                  text: 'Stop the bridge now because oral intake is permitted even though no carbohydrate is available.',
                  rationale:
                    'Oral clearance establishes a permitted route, not actual delivery. Stopping the current support before its replacement is available creates an avoidable gap.',
                },
                {
                  id: 'b',
                  text: 'Keep the prescribed bridge while awaiting the tray and defer nutritional insulin until the written meal conditions are met.',
                  rationale:
                    'This avoids repeating the earlier dose-before-food mismatch. It preserves a monitored temporary source of carbohydrate rather than treating oral clearance as proof of intake.',
                },
                {
                  id: 'c',
                  text: 'Use the verified replacement meal with the clarified meal-dose order and an explicit prescriber-directed bridge transition.',
                  rationale:
                    'The replacement is an authorized alternative when its actual intake and dose are reconciled. A replacement meal is not permission to invent a correction dose or stop the infusion without its transition order.',
                },
                {
                  id: 'd',
                  text: 'Implement the clarified meal-dose order when the kitchen confirms tray dispatch, using the expected arrival as evidence that carbohydrate will be available.',
                  rationale:
                    'Tray dispatch is a useful logistics update but does not establish bedside availability or actual intake. The earlier error makes that distinction important before the meal-dose step; the active written meal conditions still apply.',
                },
              ],
              accepted: ['b', 'c'],
              rationale:
                'Choose a plan that supplies carbohydrate under an active order throughout the transition.',
            },
            {
              id: 'monitor',
              label: 'Track the actual source of carbohydrate and dose timing',
              options: [
                {
                  id: 'a',
                  text: 'Use the planned tray delivery time as the administration time even if a replacement meal is used.',
                  rationale:
                    'Documentation must describe actual administration and intake. Substituting a scheduled time conceals the exposure timeline and makes the next handoff less reliable.',
                },
                {
                  id: 'b',
                  text: 'Use the overnight normal ketone result to determine whether further glucose measurements are necessary.',
                  rationale:
                    'The overnight result describes the earlier supported state. It does not replace glucose assessment during a new meal and infusion transition.',
                },
                {
                  id: 'c',
                  text: 'Verify infusion delivery and prescribed POC checks during the wait, then document the tray’s actual arrival before releasing the meal step.',
                  rationale:
                    'These checks cover the IV-supported waiting interval and establish when its expected replacement becomes real. An estimated delivery time is not enough.',
                },
                {
                  id: 'd',
                  text: 'Document the replacement meal actually consumed, its clarified dose and transition POC checks, including the actual bridge-change time.',
                  rationale:
                    'The replacement pathway needs intake, dosing and support-transition data tied to actual events. Waiting for the delayed tray would miss the earlier meal change.',
                },
              ],
              accepted: ['c', 'd'],
              rationale:
                'Observe the pathway being used now rather than the pathway that was originally expected.',
            },
            {
              id: 'escalation',
              label: 'Specify the response to a failed transition',
              options: [
                {
                  id: 'a',
                  text: 'If the replacement meal is not consumed, a duplicate dose is suspected or glucose falls after the transition, activate the appropriate rescue and immediate order-reconciliation review.',
                  rationale:
                    'This addresses the substituted meal’s specific risk: the dose and actual intake may no longer match. The clinician needs the actual intake, dose and support-change timeline.',
                },
                {
                  id: 'b',
                  text: 'Treat agreement between the two units’ current order lists as confirmation that the suspected extra dose was not administered.',
                  rationale:
                    'Order lists describe intended prescriptions, not necessarily what reached the patient. A possible extra administration needs verification against actual records and staff confirmation; matching current lists cannot settle that exposure question.',
                },
                {
                  id: 'c',
                  text: 'Delay review of poor intake until the next routine meal to avoid another change to the plan.',
                  rationale:
                    'Poor intake after a meal-related dose can recreate the known mismatch. The case requires a timely response rather than waiting for the next scheduled meal.',
                },
                {
                  id: 'd',
                  text: 'If the tray delay extends, infusion delivery fails or glucose falls, obtain prompt bedside review before the waiting plan continues by default.',
                  rationale:
                    'This protects the bridge-dependent interval and provides a time-bound response if the promised meal remains unavailable or the temporary support fails.',
                },
              ],
              accepted: ['d', 'a'],
              rationale:
                'Use a contingency that can detect and correct the selected transition’s actual failure mode.',
            },
          ],
          keyCues: [
            'Oral intake is cleared but the planned meal is absent.',
            'Two specific replacement pathways are authorized.',
            'The old duplicated-dose order is discontinued.',
          ],
          reasoning:
            'Permission to eat does not supply carbohydrate. The bridge remains important until a verified meal and authorized insulin transition are in place; documenting actual intake, dose and IV-change times lets the team interpret the next glucose and respond to a failed transition.',
          debrief:
            'A successful transition is demonstrated by what reached the patient, what medicine was administered and how the response was reassessed—not by the presence of a future order.',
          format: 'plan',
          bloomLevel: 'create',
          links: [
            {
              id: 'action-observation',
              label:
                'Surveillance fits the actual carbohydrate and insulin pathway',
              leftSlot: 'action',
              rightSlot: 'monitor',
              pairs: [
                ['b', 'c'],
                ['c', 'd'],
              ],
              rationale:
                'Continuing the bridge requires monitoring its actual delivery until food is present. Using a verified replacement meal requires recording the carbohydrate actually consumed and matching the clarified dose to that meal. A tray-arrival plan is not adequate monitoring for an earlier substituted meal, and meal-intake checks cannot replace surveillance during an IV-only wait.',
            },
            {
              id: 'action-contingency',
              label:
                'The contingency addresses the selected pathway’s failure mode',
              leftSlot: 'action',
              rightSlot: 'escalation',
              pairs: [
                ['b', 'd'],
                ['c', 'a'],
              ],
              rationale:
                'A plan must respond to the way its actual support can fail. A feed/meal transition needs an intake and dose-timing contingency; continuing an IV bridge needs a delivery and fasting-coverage contingency. Naming a reasonable trigger from the other pathway leaves the selected one incomplete.',
            },
          ],
          examples: [
            ['action:b', 'monitor:c', 'escalation:d'],
            ['action:c', 'monitor:d', 'escalation:a'],
          ],
        },
      ],
    },
  ],
  scoringModel: 'equal-decisions-v1',
  progression: 'blooms',
  sourceCaseId: 'insulin-safety',
}
