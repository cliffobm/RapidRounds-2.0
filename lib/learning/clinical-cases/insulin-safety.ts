import type { ClinicalCase } from '../clinical-case-types'

/** Original educational drafts. Doses below belong to the fictional prescribed MAR, not a dosing protocol. */
export const insulinSafetyCase: ClinicalCase = {
  id: 'insulin-safety',
  revision: '2026-12-06.1-medication',
  title: 'Recurrent hypoglycemia',
  topic: 'Insulin exposure, nutrition and changing clearance',
  summary:
    'Reconstruct insulin exposure and prevent another low when nutrition and the care setting change.',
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
        'Samira is normally alert and converses easily. The feeding prescription is 60 mL/hour. The MAR records regular insulin 4 units subcutaneously at 08:00 for that feeding and glargine 10 units at 21:00 yesterday; no additional insulin or oral glucose-lowering drug was given. The active hospital hypoglycemia order uses IV dextrose when oral intake is unsafe, with POC glucose rechecked every 15 minutes and repeat treatment for values below 70 mg/dL. Prescribers review recurrent episodes and any interrupted nutrition plan.',
      items: [
        {
          id: 'insulin-v01-notice',
          skill: 'recognize_cues',
          format: 'select-n',
          select: 2,
          update:
            'At 10:00 Samira is clammy and takes longer to answer. Feeding stopped at 09:00 because the tube became displaced. Nothing has replaced the carbohydrate delivery; she remains NPO and has a patent IV.',
          observations: [
            'POC glucose is 48 mg/dL, down from 164 mg/dL at 08:00.',
            'She identifies herself but gives the wrong day and loses track of a familiar question.',
            'Creatinine rose from 1.2 to 2.4 mg/dL since yesterday; urine output is 25 mL/hour.',
            'BP 114/68 mm Hg, HR 96/min, RR 18/min and SpO₂ 97% on room air.',
          ],
          prompt:
            'Which TWO findings establish a current symptomatic glucose problem, rather than vulnerability to a future episode?',
          options: [
            {
              id: 'a',
              text: 'The increase in creatinine from yesterday’s baseline.',
              rationale:
                'The acute renal change increases concern about continuing drug effect and recurrence. It does not itself establish that current cerebral symptoms are associated with low glucose; the immediate measurement and examination do.',
            },
            {
              id: 'b',
              text: 'The bedside glucose of 48 mg/dL.',
              rationale:
                'This is an actual low glucose result, not a prediction from the prescription. In the presence of new cognitive change, it calls for immediate treatment through the authorized route.',
            },
            {
              id: 'c',
              text: 'The 4-unit regular insulin dose recorded two hours earlier.',
              rationale:
                'The dose is important exposure information and may still be active. A recorded dose alone does not identify a symptomatic episode; its meaning depends on current glucose, intake and the patient’s response.',
            },
            {
              id: 'd',
              text: 'The feeding interruption without replacement carbohydrate.',
              rationale:
                'The interruption creates a mismatch and helps explain recurrence risk. It is an important cause to address after rescue begins, but is not itself evidence of current neuroglycopenic symptoms.',
            },
            {
              id: 'e',
              text: 'The new disorientation and loss of attention.',
              rationale:
                'An acute change in cognition accompanying measured hypoglycemia indicates a symptomatic event. The nurse should reassess its response to treatment and investigate a persistent deficit if cognition does not recover.',
            },
          ],
          correct: ['b', 'e'],
          keyCues: [
            'Glucose has fallen to 48 mg/dL.',
            'Attention and orientation have changed from baseline.',
            'Oral treatment is unsafe and IV access is available.',
          ],
          reasoning:
            'Low glucose and a new examination change establish a current event; feeding interruption, insulin exposure and kidney injury explain why it may recur. Immediate rescue and cause analysis answer different questions and should both appear in the plan.',
          debrief:
            'Separate evidence that harm is occurring from factors that make harm more likely. Identifying the current episode does not finish the medication assessment.',
        },
        {
          id: 'insulin-v01-connect',
          skill: 'analyze_cues',
          format: 'matrix',
          update:
            'The nurse gives the prescribed IV rescue treatment and obtains help with the feeding and insulin plan. At 10:15 POC glucose is 104 mg/dL and Samira’s attention returns to baseline. The displaced tube remains out of use.',
          observations: [
            'No nutrition or background dextrose infusion has restarted.',
            'The 08:00 regular insulin dose and last night’s glargine were actually administered.',
            'The prescriber is reviewing the acute creatinine rise; no repeat renal result is available yet.',
          ],
          prompt:
            'Classify what each finding contributes to the next decision.',
          columns: [
            { id: 'response', text: 'Evidence of response to rescue' },
            { id: 'risk', text: 'Ongoing reason to anticipate recurrence' },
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
        },
        {
          id: 'insulin-v01-prioritize',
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
            'Which problem should guide the request for a revised plan after repeat rescue has started?',
          options: [
            {
              id: 'a',
              text: 'Avoiding another glucose bolus by shortening the feeding interruption as the main intervention.',
              rationale:
                'Restoring feeding is desirable, but safe tube use will remain unavailable for two hours. A plan that depends on an unavailable route leaves the active insulin–carbohydrate mismatch insufficiently addressed.',
            },
            {
              id: 'b',
              text: 'Re-establishing usual insulin timing once the next glucose result is within range.',
              rationale:
                'A result obtained after a second rescue still reflects treatment support. The original schedule was written for a different intake situation and needs reassessment in the context of kidney injury.',
            },
            {
              id: 'c',
              text: 'Preventing further low glucose while administered insulin remains active and nutrition is unavailable.',
              rationale:
                'Recurrence despite an initial response identifies a continuing mismatch. The team needs an authorized interim carbohydrate/monitoring plan and review of subsequent insulin, rather than relying on repeated rescue as the complete strategy.',
            },
            {
              id: 'd',
              text: 'Limiting dextrose exposure to avoid rebound hyperglycemia during the next two hours.',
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
        },
        {
          id: 'insulin-v01-plan',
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
            'Which TWO proposals most directly address recurrence during the period without safe feeding?',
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
        },
        {
          id: 'insulin-v01-act',
          skill: 'take_action',
          format: 'single',
          update:
            'At 11:05 a new order specifies D10W at 40 mL/hour while feeding is interrupted, continuation of 15-minute POC checks until stabilized under the hypoglycemia protocol, and prescriber review before the 14:00 nutritional insulin dose. The newly ordered D10W bag is not yet connected. POC glucose is 58 mg/dL and Samira is again slow to respond.',
          observations: [
            'A patent IV is available and the rescue order remains active.',
            'The ordered D10W infusion provides ongoing support; it is not the protocol’s rescue dose.',
            'A colleague can prepare the infusion while the bedside nurse remains with Samira.',
          ],
          prompt:
            'What should the bedside nurse do first while the colleague prepares the new infusion?',
          options: [
            {
              id: 'a',
              text: 'Obtain a laboratory glucose confirmation before repeating rescue through the patent IV.',
              rationale:
                'A laboratory check may help if results conflict with the clinical picture. Here a low bedside value accompanies recurrent symptoms, and waiting to treat would delay the authorized immediate response.',
            },
            {
              id: 'b',
              text: 'Begin the background infusion and use the next 15-minute value to decide whether rescue is necessary.',
              rationale:
                'The maintenance-rate infusion addresses ongoing substrate needs. It does not replace the standing rescue treatment for a current symptomatic low.',
            },
            {
              id: 'c',
              text: 'Clarify the later insulin schedule with the prescriber before administering more IV glucose.',
              rationale:
                'The later dose needs review and the team can arrange that in parallel. The nurse already has an authorized rescue response for the current low; clarifying the later schedule must not delay it.',
            },
            {
              id: 'd',
              text: 'Repeat the authorized IV rescue treatment and arrange the scheduled glucose and cognition recheck.',
              rationale:
                'Samira currently meets the rescue criteria. Treating now and reassessing the response addresses the immediate threat while the colleague establishes the separately ordered prevention support.',
            },
          ],
          correct: 'd',
          keyCues: [
            'POC glucose is 58 mg/dL with recurrent cognitive change.',
            'The standing rescue order is active.',
            'The background infusion is a separate component of prevention.',
          ],
          reasoning:
            'Rescue and maintenance support serve different time scales. The nurse can use the existing authorized rescue pathway immediately while the new bridge and the subsequent insulin review are implemented concurrently.',
          debrief:
            'Do not let a newly written prevention order displace treatment of an event that is happening now. Implement the correct intervention for its intended purpose.',
        },
        {
          id: 'insulin-v01-reassess',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          update:
            'By 12:30 POC values are 112, 118 and 121 mg/dL at the ordered intervals, and Samira is conversing normally. The D10W infusion is running as prescribed. A replacement tube has been cleared for use, but feeding has not yet restarted.',
          observations: [
            'Creatinine is now 2.5 mg/dL; output remains below the earlier baseline.',
            'The prescriber has deferred the 14:00 nutritional dose pending a documented feeding and glucose plan.',
            'No independent evidence shows how glucose will behave after the IV carbohydrate support is reduced.',
          ],
          prompt:
            'For each conclusion, indicate whether the present record supports it.',
          columns: [
            { id: 'supported', text: 'Supported by the present record' },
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
        },
      ],
    },
    {
      id: 'v02',
      label: 'A type 1 diabetes transfer and duplicated meal coverage',
      patient:
        'Noel Ortiz, 29, has type 1 diabetes and transfers from the emergency unit to a surgical ward for an infected ankle wound.',
      handoff:
        'Noel’s home insulin and CGM were reconciled on admission. Hospital insulin is administered and documented by staff; Noel is not self-dosing. The chart shows glargine 18 units at 21:00 yesterday and lispro 6 units at 08:05 for breakfast. The correction order begins at POC glucose 180 mg/dL; the 08:00 value was 168 mg/dL. An 08:10 change made Noel NPO for a procedure before breakfast was eaten. Active orders provide IV hypoglycemia rescue for NPO patients and 15-minute POC reassessment; personal CGM alarms require hospital POC confirmation for treatment decisions.',
      items: [
        {
          id: 'insulin-v02-notice',
          skill: 'recognize_cues',
          format: 'select-n',
          select: 2,
          update:
            'At 08:40 Noel reports trembling and difficulty concentrating. CGM reads 79 mg/dL with a downward arrow. The nurse obtains a hospital POC glucose of 61 mg/dL. The complete transfer administration record has not yet arrived.',
          observations: [
            'The 08:05 lispro dose is documented as administered, not merely scheduled.',
            'Breakfast intake is zero after the 08:10 NPO order.',
            'Noel is awake, follows commands and has a patent IV; BP 122/74, RR 16/min.',
            'Basal glargine was administered last night.',
          ],
          prompt:
            'Which TWO findings should govern the immediate glucose response rather than reassurance from the CGM number?',
          options: [
            {
              id: 'a',
              text: 'The confirmed POC glucose of 61 mg/dL with current symptoms.',
              rationale:
                'The hospital measurement and symptoms establish the current treatment decision under the stated protocol. A higher interstitial sensor value does not negate this bedside evidence.',
            },
            {
              id: 'b',
              text: 'The overnight basal dose was given at the usual time.',
              rationale:
                'Basal exposure informs later planning, particularly in type 1 diabetes. Its usual timing does not establish whether current glucose is safe or replace the immediate bedside assessment.',
            },
            {
              id: 'c',
              text: 'The CGM value is above 70 mg/dL despite its downward trend.',
              rationale:
                'The sensor offers useful trend information, but the stated inpatient protocol uses POC confirmation for hypoglycemia decisions. A sensor value above the threshold should not overrule a confirmed symptomatic low.',
            },
            {
              id: 'd',
              text: 'Meal insulin was administered and the intended meal has not been eaten.',
              rationale:
                'This identifies an active mismatch likely to persist beyond the first rescue. The nurse should treat the current episode and incorporate the missing carbohydrate into the prevention plan.',
            },
            {
              id: 'e',
              text: 'The 08:00 glucose did not require correction insulin.',
              rationale:
                'That earlier result helps reconstruct what should have been administered. It is not a current glucose measurement and does not remove the effect of the meal dose that was actually given.',
            },
          ],
          correct: ['a', 'd'],
          keyCues: [
            'POC glucose is 61 mg/dL with symptoms.',
            'Lispro was given before a meal that was then omitted.',
            'The hospital protocol uses POC confirmation and an IV route while NPO.',
          ],
          reasoning:
            'The immediate decision combines a confirmed current low with a known continuing exposure–intake mismatch. CGM can alert the team to a trend, while the hospital measurement directs the specified inpatient response.',
          debrief:
            'Use the measurement intended for the current decision and reconstruct actual intake. A device trend and a prior value are useful context, not substitutes for the current bedside finding.',
        },
        {
          id: 'insulin-v02-connect',
          skill: 'analyze_cues',
          format: 'matrix',
          update:
            'After the authorized IV rescue, Noel feels better and POC glucose is 108 mg/dL at 09:00. CGM still reads 55 mg/dL. The transfer packet arrives: signed administrations show lispro 6 units at 08:05 and another 6 units at 08:20, both labeled as the one breakfast dose. The sending nurse confirms both injections occurred.',
          observations: [
            'No breakfast or replacement carbohydrate has been given.',
            'No correction dose was indicated by the available 08:00 order and result.',
            'The team is notified of the duplicate exposure and is reviewing the intake/insulin plan.',
          ],
          prompt:
            'Assign the most appropriate interpretation to each part of the record.',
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
        },
        {
          id: 'insulin-v02-prioritize',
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
            'Which medication problem should the team distinguish from the later basal-insulin decision?',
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
        },
        {
          id: 'insulin-v02-plan',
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
            'Which TWO proposals best address the confirmed error and the continuing fasting period?',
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
        },
        {
          id: 'insulin-v02-act',
          skill: 'take_action',
          format: 'single',
          update:
            'By 21:00 the duplicate rapid-acting exposure has been managed with serial observation and an ordered carbohydrate bridge; there have been no further lows since 11:00. Noel remains NPO. The prescriber has explicitly replaced the home basal order with glargine 12 units at 21:00, continued D10W at 30 mL/hour while NPO, and POC checks every two hours, with notification below 100 mg/dL.',
          observations: [
            'Current POC glucose is 144 mg/dL; the last two values were 138 and 149 mg/dL.',
            'D10W is running at the prescribed rate through a patent IV.',
            'The glargine order and last actual basal dose at 21:00 yesterday have been verified in the reconciled MAR.',
            'Noel asks whether all insulin should wait until breakfast.',
          ],
          prompt: 'Which response best implements the reviewed overnight plan?',
          options: [
            {
              id: 'a',
              text: 'Maintain the carbohydrate bridge and ask for meal intake before implementing the basal component.',
              rationale:
                'That would make basal coverage depend on a meal even though the prescriber has separately reviewed fasting needs. The current result and verified support fit the clarified order; continued NPO status is already incorporated into it.',
            },
            {
              id: 'b',
              text: 'Administer the verified basal order, maintain the prescribed bridge and continue the scheduled POC reassessment.',
              rationale:
                'The reviewed order separates basal needs from meal coverage and provides glucose support and monitoring. Implementing it does not mean returning to the duplicated breakfast regimen or independently choosing a new dose.',
            },
            {
              id: 'c',
              text: 'Continue the glucose bridge and request correctional insulin in place of the reviewed basal dose overnight.',
              rationale:
                'Correctional insulin responds to elevated measurements and does not substitute for basal insulin needs in type 1 diabetes. The team has already reviewed and prescribed an individualized fasting plan.',
            },
            {
              id: 'd',
              text: 'Give the reviewed basal dose and request that monitoring return to premeal timing because the recent results are stable.',
              rationale:
                'The stable values were achieved during active support and prolonged NPO status continues. The specified two-hour checks and notification threshold remain part of the reviewed plan; premeal timing does not match the present situation.',
            },
          ],
          correct: 'b',
          keyCues: [
            'A prescriber has explicitly revised the basal dose and fasting plan.',
            'Current POC glucose and IV delivery meet the plan’s stated conditions.',
            'Type 1 basal coverage is distinct from meal or correction insulin.',
          ],
          reasoning:
            'Implement a reconciled and individualized order with its monitoring conditions. The earlier hypoglycemia changes how the plan is reviewed and supported; it does not make all future insulin inappropriate while the patient is fasting.',
          debrief:
            'A safe transition includes medication, substrate support and follow-up. Verify the actual last dose and implement the whole authorized plan rather than carrying forward a generic “NPO means no insulin” rule.',
        },
        {
          id: 'insulin-v02-reassess',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          update:
            'At 01:00 Noel remains comfortable and alert. POC glucose has been 151 and 148 mg/dL on the ordered two-hour checks. The prescribed basal dose was given, the D10W bridge continues at 30 mL/hour, and oral intake is still absent.',
          observations: [
            'Serum bicarbonate is 24 mmol/L, anion gap 10 mmol/L and blood ketones 0.3 mmol/L.',
            'The transfer MAR now contains one verified administration timeline.',
            'A decision about discontinuing the glucose bridge has not yet been ordered.',
          ],
          prompt:
            'Which conclusions are supported by these overnight observations?',
          columns: [
            { id: 'supported', text: 'Supported by the present record' },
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
        },
      ],
    },
  ],
}
