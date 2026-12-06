import type { ClinicalCase } from '../clinical-case-types'

export const lithiumToxicityCase: ClinicalCase = {
  id: 'lithium-toxicity',
  revision: '2026-12-06.1-medication',
  title: 'Lithium accumulation',
  topic: 'Lithium safety, renal clearance, and neurologic trends',
  summary:
    'Connect medication changes, renal function, timed concentrations, and an evolving neurologic examination.',
  practiceCollectionId: 'medications-safety',
  studyTopicId: 'medication-toxicity',
  reviewStatus: 'draft',
  references: [
    {
      title:
        'DailyMed: Lithium carbonate capsules, prescribing information, revised June 2026',
      url: 'https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=1a62d5ae-a4a3-4b10-8281-feba134bbe3a&type=display',
    },
    {
      title: 'EXTRIP Workgroup: Lithium poisoning recommendations',
      url: 'https://www.extrip-workgroup.org/lithium',
    },
  ],
  variants: [
    {
      id: 'v01',
      label: 'An unchanged prescription during a new illness',
      patient:
        'Nadia Reed, 46, taking maintenance lithium for bipolar I disorder.',
      handoff:
        'Nadia normally works independently, walks without assistance, and has only a slight longstanding hand tremor. Her lithium prescription has been unchanged for two years; a correctly timed maintenance concentration six weeks ago was 0.8 mmol/L. She has had three days of diarrhea and reduced food and fluid intake. She continued her usual lithium and started over-the-counter naproxen for back pain. Her partner brings the medication containers and confirms the last lithium dose was yesterday at 20:00. No extra dose is reported, and no further lithium has been administered since arrival.',
      items: [
        {
          id: 'lithium-v01-recognize',
          skill: 'recognize_cues',
          format: 'select-n',
          select: 2,
          update:
            '09:30: Nadia’s partner reports that her shaking is much worse and that she needed support to reach the bathroom this morning. You compare the assessment with her usual function.',
          observations: [
            'She answers slowly, has a coarse bilateral hand tremor, and is unsteady when assisted to stand.',
            'Creatinine 2.0 mg/dL, compared with 0.9 mg/dL one month ago; sodium 132 mmol/L.',
            'BP 104/66 mm Hg; HR 106/min; temperature 37.1°C; bedside glucose 112 mg/dL.',
            'Lithium concentration from a 09:00 sample is pending; diarrhea and poor intake are continuing.',
          ],
          prompt:
            'Which TWO findings most strongly require urgent review of lithium safety during this illness?',
          options: [
            {
              id: 'a',
              text: 'Sodium is 132 mmol/L during continued diarrhea and reduced intake.',
              rationale:
                'The sodium change deserves assessment and may contribute to vulnerability. The new neurologic syndrome and more-than-doubled creatinine are stronger evidence of the immediate medication-safety problem than this mild sodium reduction considered by itself.',
            },
            {
              id: 'b',
              text: 'BP is 104/66 mm Hg with a pulse of 106/min during the gastrointestinal illness.',
              rationale:
                'These observations support assessment of fluid loss and perfusion. They are less direct evidence of lithium-related harm than the new neurologic findings paired with an acute clearance change; blood pressure and pulse cannot establish the cause or severity alone.',
            },
            {
              id: 'c',
              text: 'New coarse tremor, slowed responses, and impaired balance compared with her usual function.',
              rationale:
                'Correct. This neurologic change is more concerning than the slight tremor described at baseline. It requires prompt clinical assessment in a lithium-treated patient, without assuming that lithium is the only possible cause.',
            },
            {
              id: 'd',
              text: 'Diarrhea and reduced intake continue while the repeat exposure history is being checked.',
              rationale:
                'The losses and intake history are important contributors to altered exposure and require management. The new motor/cognitive change and documented renal decline more directly demonstrate why the previously tolerated regimen is now unsafe to assume unchanged.',
            },
            {
              id: 'e',
              text: 'Creatinine has more than doubled during diarrhea and poor intake, with recent naproxen exposure.',
              rationale:
                'Correct. A new decline in renal function and volume depletion can impair lithium elimination; an NSAID can add risk through effects on renal function and clearance. This timeline changes the safety of a previously tolerated regimen.',
            },
          ],
          correct: ['c', 'e'],
          keyCues: [
            'Neurologic function differs from baseline.',
            'Renal function has worsened during fluid losses.',
            'A new NSAID exposure occurred while lithium continued.',
          ],
          reasoning:
            'A medication can accumulate without a prescription change. Link what entered the body with what changed in elimination, then ask whether new symptoms fit a clinically important adverse effect.',
          debrief:
            'Recognize a medication-safety problem from the patient’s changing physiology. The previous stable concentration is a comparison point, not clearance to continue the same regimen during a new illness.',
        },
        {
          id: 'lithium-v01-analyze',
          skill: 'analyze_cues',
          format: 'matrix',
          update:
            '10:00: The 09:00 lithium concentration returns at 1.9 mmol/L, about 13 hours after the verified last dose. The prescriber reviews Nadia at the bedside and requests toxicology advice. She remains slow to answer, with symmetric strength and persistent coarse tremor.',
          observations: [
            'The sample time and last dose time are documented.',
            'Creatinine remains above baseline; oral intake has been poor for three days.',
            'No sedative or additional lithium has been administered in the department.',
          ],
          prompt:
            'Assign the most useful role to each piece of information in interpreting this result.',
          columns: [
            {
              id: 'clearance',
              text: 'Supports a mechanism for reduced elimination',
            },
            {
              id: 'clinical',
              text: 'Supports clinically important new toxicity',
            },
            { id: 'baseline', text: 'Describes the earlier stable state' },
          ],
          rows: [
            {
              id: 'r1',
              text: 'Diarrhea, low intake, a creatinine rise, and recent naproxen use.',
              correct: 'clearance',
              rationale:
                'These findings form a plausible route to reduced lithium clearance. They do not determine the complete cause of kidney injury, but they explain why the same prescription may now produce a different exposure.',
            },
            {
              id: 'r2',
              text: 'A new coarse tremor and impaired coordination together with the current concentration.',
              correct: 'clinical',
              rationale:
                'The examination makes the concentration clinically meaningful. Serum results must be interpreted with symptoms, chronic exposure, renal function, and timing rather than used as a stand-alone severity score.',
            },
            {
              id: 'r3',
              text: 'A correctly timed concentration of 0.8 mmol/L six weeks earlier.',
              correct: 'baseline',
              rationale:
                'That result supports prior stability, not current safety. It predates the gastrointestinal illness, NSAID use, and renal change and cannot overrule the present examination.',
            },
          ],
          keyCues: [
            'The current sample has a documented timing context.',
            'Several new factors can reduce elimination.',
            'The current examination and earlier baseline differ.',
          ],
          reasoning:
            'Separate a mechanism, evidence of current harm, and historical reassurance. They contribute different information; none should replace a paired clinical and laboratory assessment.',
          debrief:
            'Interpret the concentration in its timeline. A useful handoff includes the last dose, sample time, kidney trend, concurrent medicines, and specific neurologic changes.',
        },
        {
          id: 'lithium-v01-prioritize',
          skill: 'prioritize_hypotheses',
          format: 'single',
          update:
            '10:20: Nadia’s speech is now mildly slurred, and her partner confirms this is new. She has no new unilateral weakness, but needs help to remain seated securely. The team continues assessing other causes of altered function.',
          observations: [
            'Coarse tremor, slowed responses, and poor coordination persist.',
            'The lithium concentration is 1.9 mmol/L after chronic prescribed use.',
            'Recent gastrointestinal losses, naproxen use, and renal deterioration are documented.',
          ],
          prompt:
            'Which working concern should lead the urgent handoff while other causes remain under evaluation?',
          options: [
            {
              id: 'a',
              text: 'Volume-depletion encephalopathy as the main explanation for the symmetric motor and cognitive changes.',
              rationale:
                'Volume depletion is part of the problem, but it does not adequately account for the whole neurologic pattern or remove the need for medication-toxicity review. Hydration response should not become a prerequisite for escalation.',
            },
            {
              id: 'b',
              text: 'NSAID-associated renal injury without a clinically important lithium contribution to the neurologic findings.',
              rationale:
                'The NSAID may contribute to renal injury and lithium accumulation. Focusing on creatinine alone misses the current neurologic findings and the need to assess lithium exposure and clinical severity together.',
            },
            {
              id: 'c',
              text: 'A primary structural neurologic disorder with an incidental concentration rise during the renal illness.',
              rationale:
                'A new neurologic disorder remains a legitimate differential consideration. The medication timeline and renal findings already support a concurrent toxicity assessment, so these pathways should not be arranged as mutually exclusive steps.',
            },
            {
              id: 'd',
              text: 'Clinically important lithium accumulation during renal decline, with an evolving neurologic syndrome.',
              rationale:
                'Correct. This concern links the exposure, impaired elimination, and evolving examination. It warrants urgent team and toxicology assessment without presenting the cause as proven or using a single concentration to determine definitive treatment.',
            },
          ],
          correct: 'd',
          keyCues: [
            'Neurologic function is worsening.',
            'Exposure is chronic rather than a confirmed one-time overdose.',
            'Clearance has changed during the illness.',
          ],
          reasoning:
            'Prioritize the concern that explains the dangerous pattern and changes immediate care. The absence of a reported overdose does not exclude accumulation from a prescribed regimen.',
          debrief:
            'State a working concern with its supporting evidence and uncertainty. Urgent toxicology and renal input can proceed while the team investigates competing explanations.',
        },
        {
          id: 'lithium-v01-generate',
          skill: 'generate_solutions',
          format: 'select-n',
          select: 2,
          update:
            '10:45: The team orders lithium and naproxen withheld, monitored isotonic IV fluid with reassessment, serial lithium and renal/electrolyte measurements, and frequent neurologic observations. Toxicology and renal clinicians will review whether the course requires additional treatment. No fixed oral-fluid target has been prescribed.',
          observations: [
            'Nadia is awake but slow, with persistent coordination impairment.',
            'She can currently manage secretions; nausea is present.',
            'The first repeat concentration has not yet been collected.',
          ],
          prompt:
            'Which TWO nursing-plan components best determine whether this monitored approach remains appropriate as the situation evolves?',
          options: [
            {
              id: 'a',
              text: 'Track hourly urine output and creatinine as the main endpoints for selecting the ongoing monitoring level.',
              rationale:
                'Urine output contributes to assessment but does not establish neurologic recovery or lithium clearance by itself. Reducing observation on this basis could miss a worsening examination despite an improving renal sign.',
            },
            {
              id: 'b',
              text: 'Use consistent neurologic and airway observations, assistance with mobility, and clear triggers for immediate reassessment.',
              rationale:
                'Correct. Serial function and protective ability reveal whether the patient is improving or becoming less safe. Fall precautions and timely escalation address current harm while treatment decisions remain with the authorized team.',
            },
            {
              id: 'c',
              text: 'Use blood pressure and nausea improvement as the main targets for moving from IV to oral replacement.',
              rationale:
                'Pressure and nausea contribute to fluid assessment, but they do not establish safe swallowing, neurologic recovery or adequate lithium clearance. An IV-to-oral change requires the prescribed individualized assessment rather than these two targets alone.',
            },
            {
              id: 'd',
              text: 'Pair timed serial concentrations and renal/electrolyte trends with the examination, and communicate divergence promptly.',
              rationale:
                'Correct. A falling serum concentration does not guarantee simultaneous neurologic recovery. The team needs the combined trajectory to reassess monitoring, supportive care, and any need for specialist treatment.',
            },
            {
              id: 'e',
              text: 'Use entry into the laboratory interval as the main trigger for reducing neurologic observation intensity.',
              rationale:
                'A lower concentration is useful but may not coincide with neurologic recovery. Observation intensity should reflect the examination, trajectory and authorized monitoring plan rather than a laboratory-interval crossing alone.',
            },
          ],
          correct: ['b', 'd'],
          keyCues: [
            'The treatment and medication holds are explicitly ordered.',
            'Functional and airway risk can change before the next sample.',
            'Clinical and serum trends may not recover in parallel.',
          ],
          reasoning:
            'Monitoring must answer whether benefit is occurring and whether new danger is emerging. The plan therefore combines patient function, exposure trends, and renal context rather than elevating one number into a stop rule.',
          debrief:
            'Generate an assessment plan that can change the treatment pathway. Report worsening consciousness, airway protection, seizures, or dysrhythmias urgently rather than waiting for a predefined concentration.',
        },
        {
          id: 'lithium-v01-take',
          skill: 'take_action',
          format: 'single',
          update:
            '12:15: While the next lithium sample is being processed, Nadia becomes more drowsy and coughs after attempting a sip of water. She needs repeated prompting to answer. The earlier order remains to withhold lithium and provide monitored supportive care.',
          observations: [
            'She opens her eyes to speech and gives confused answers; cough is weak.',
            'RR 12/min; SpO₂ 95% on room air; BP 110/68 mm Hg.',
            'A repeat sample has been sent, but there is no new concentration result yet.',
          ],
          prompt: 'Which response best addresses the change now?',
          options: [
            {
              id: 'a',
              text: 'Prioritize airway and swallowing safety with immediate bedside clinical review.',
              rationale:
                'Correct. Reduced alertness and possible impaired swallowing create an immediate safety concern even with a currently maintained saturation. Escalation and protective measures should occur while results are pending, with definitive treatment directed by the clinical team.',
            },
            {
              id: 'b',
              text: 'Prioritize renal-perfusion reassessment and preparation for the next prescribed fluid adjustment.',
              rationale:
                'Perfusion and fluid response still need review, but improved pressure does not resolve the new impaired protective function. Address airway and swallowing safety first while the team continues renal and fluid assessment in parallel.',
            },
            {
              id: 'c',
              text: 'Prioritize urgent toxicology review of extracorporeal treatment and preparation for monitored transfer.',
              rationale:
                'The new deterioration may change specialist treatment decisions, and consultation can be expedited. Immediate airway and swallowing assessment must accompany that coordination before movement; a definitive-treatment discussion does not itself protect against aspiration or further loss of protective function.',
            },
            {
              id: 'd',
              text: 'Prioritize stat serial concentrations and cardiac monitoring to assess worsening systemic toxicity.',
              rationale:
                'Serial concentrations and rhythm monitoring inform severity and treatment, but they cannot replace action on the newly reduced alertness and weak cough. Escalate and protect immediate physiology while those investigations continue.',
            },
          ],
          correct: 'a',
          keyCues: [
            'Consciousness has declined.',
            'Coughing after intake raises concern about protective function.',
            'A pending concentration does not negate current deterioration.',
          ],
          reasoning:
            'The bedside threat determines the timing of action. A patient can require urgent support and specialist reassessment before a new concentration is available or a numeric threshold is crossed.',
          debrief:
            'Act on the changed examination. Protect immediate physiology, communicate the trend, and let the authorized team integrate clinical severity, renal function, and serial concentrations into the next treatment decision.',
        },
        {
          id: 'lithium-v01-evaluate',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          update:
            '06:00 the next day: Following renewed bedside and specialist review, Nadia remains in monitored care under a revised plan. She is more alert and manages secretions without difficulty. The team compares her clinical and laboratory responses before discussing later disposition.',
          observations: [
            'Lithium concentrations were 1.9 mmol/L at 09:00 yesterday, 1.5 at 18:00 yesterday, and 1.0 at 06:00 today.',
            'Creatinine has decreased to 1.4 mg/dL, but remains above the baseline 0.9.',
            'She still has a coarse tremor, cannot walk safely without help, and occasionally loses the thread of conversation.',
          ],
          prompt: 'Classify the status of each stated recovery target.',
          columns: [
            { id: 'improved', text: 'Evidence of improvement' },
            { id: 'unresolved', text: 'Recovery remains incomplete' },
          ],
          rows: [
            {
              id: 'r1',
              text: 'Greater alertness and improved ability to manage secretions after the earlier deterioration.',
              correct: 'improved',
              rationale:
                'These observations support improvement in an immediate safety target. They still require ongoing reassessment and do not establish return to Nadia’s previous cognition, coordination, or independent function.',
            },
            {
              id: 'r2',
              text: 'Persistent coarse tremor, unsafe gait, and intermittent difficulty following conversation despite the falling concentration.',
              correct: 'unresolved',
              rationale:
                'Clinically important neurologic abnormalities persist. Serum and tissue effects need not resolve together; a lower concentration cannot establish readiness for independent mobility, discharge, or medication restart.',
            },
            {
              id: 'r3',
              text: 'Renal function has not returned to baseline: creatinine remains 1.4 mg/dL compared with 0.9.',
              correct: 'unresolved',
              rationale:
                'The direction is favorable, but renal recovery is not complete. Continued reassessment is needed because elimination, fluid balance, and future medication safety remain affected by renal function.',
            },
          ],
          keyCues: [
            'Airway-related function has improved.',
            'Neurologic function has not returned to baseline.',
            'Renal function remains abnormal despite an improving trend.',
          ],
          reasoning:
            'Judge recovery by separate targets. Better concentrations and creatinine support progress, while persistent neurologic impairment and incomplete renal recovery still change the monitoring and disposition plan.',
          debrief:
            'Explain what improved and what remains unsafe. A reassuring direction is not the same as complete recovery, and medication resumption requires an explicit individualized plan.',
        },
      ],
    },
    {
      id: 'v02',
      label: 'A new medicine and an uncertain dose time',
      patient:
        'Evan Cole, 67, taking extended-release lithium for longstanding bipolar I disorder.',
      handoff:
        'Evan normally manages his own medicines and walks independently. Hydrochlorothiazide was added for hypertension eight days ago; no post-change lithium sample is documented. Creatinine was 1.0 mg/dL and sodium 139 mmol/L two weeks ago. He has eaten poorly for two days and now reports nausea and more shaking. His daughter brings an extended-release lithium bottle and a pill organizer, but neither can yet verify whether his last dose was at 21:00 yesterday or whether he repeated it this morning. A possible extra dose has not been established.',
      items: [
        {
          id: 'lithium-v02-recognize',
          skill: 'recognize_cues',
          format: 'select-n',
          select: 2,
          update:
            '08:40: Evan is assessed in urgent care. The first lithium sample is collected before the medication history is fully reconciled. He says his hands are usually steadier than they are today.',
          observations: [
            'He is oriented but needs support when turning and has a new coarse bilateral tremor.',
            'Creatinine 1.8 mg/dL; sodium 129 mmol/L; bedside glucose 118 mg/dL.',
            'BP 118/72 mm Hg; HR 92/min; RR 16/min; temperature 36.9°C.',
            'He has had no further lithium in the department; the first concentration is pending.',
          ],
          prompt:
            'Which TWO information clusters most strongly change the safety assessment of Evan’s usual lithium regimen?',
          options: [
            {
              id: 'a',
              text: 'Nausea and reduced intake over two days, without a reported witnessed ingestion.',
              rationale:
                'This history matters because reduced intake can alter fluid balance, but it is less direct evidence of the current medication-safety problem than the new interacting medicine/renal trend and changed motor function. Lack of a witnessed ingestion does not establish safety.',
            },
            {
              id: 'b',
              text: 'A newly added thiazide, worsening renal function, and a sodium fall since the prior results.',
              rationale:
                'Correct. Diuretic-related sodium changes and altered renal handling can increase lithium exposure. The temporal link and laboratory changes warrant prompt medication and clinical review rather than assuming the longstanding regimen remains safe.',
            },
            {
              id: 'c',
              text: 'An extended-release product with uncertain timing of the most recent dose.',
              rationale:
                'Formulation and dose timing matter for interpreting serial samples, but do not themselves demonstrate current organ injury or neurologic decline. The new thiazide/renal/sodium cluster and observed motor changes more directly establish why the previously tolerated regimen needs urgent review.',
            },
            {
              id: 'd',
              text: 'No further lithium has been administered locally while the first sample is pending.',
              rationale:
                'Preventing further local exposure is appropriate, but does not establish whether pre-arrival absorption or accumulation is continuing. The present clearance changes and new motor findings remain more direct reasons to reassess the usual regimen.',
            },
            {
              id: 'e',
              text: 'A new coarse tremor and impaired turning compared with independent baseline function.',
              rationale:
                'Correct. The motor changes are new and clinically relevant. They may have more than one contributor, but in this exposure context they require targeted neurologic and medication-toxicity assessment.',
            },
          ],
          correct: ['b', 'e'],
          keyCues: [
            'A thiazide was added before symptoms appeared.',
            'Renal function and sodium differ from baseline.',
            'New neurologic findings accompany an uncertain exposure timeline.',
          ],
          reasoning:
            'A medication change can alter another medicine’s safety without a deliberate overdose. Reconcile both prescribed and actually taken medicines while assessing the patient rather than waiting for the history to become perfect.',
          debrief:
            'Recognize changed risk and changed function together. Preserve uncertainty about the extra dose instead of converting it into either reassurance or an unsupported overdose diagnosis.',
        },
        {
          id: 'lithium-v02-analyze',
          skill: 'analyze_cues',
          format: 'matrix',
          update:
            '09:10: The 08:40 lithium concentration is 1.0 mmol/L. The electronic record displays it within the local laboratory’s reference interval. The last dose and possible morning repeat remain unverified; Evan’s tremor and impaired balance persist.',
          observations: [
            'The sample was not collected as a verified maintenance trough.',
            'The brought bottle is extended-release lithium.',
            'The new thiazide and renal/electrolyte changes remain under review.',
          ],
          prompt:
            'Decide whether each interpretation is supported by the available information.',
          columns: [
            { id: 'supported', text: 'Supported' },
            { id: 'unsupported', text: 'Not supported' },
          ],
          rows: [
            {
              id: 'r1',
              text: 'The first value can be treated as Evan’s stable maintenance trough without clarifying the dose time.',
              correct: 'unsupported',
              rationale:
                'A maintenance comparison requires an appropriate documented sampling context. Unknown dose timing, an extended-release formulation, and possible recent exposure limit what this random sample can establish.',
            },
            {
              id: 'r2',
              text: 'The within-interval result is useful information but does not exclude clinically important toxicity in this presentation.',
              correct: 'supported',
              rationale:
                'Clinical assessment cannot be replaced by a laboratory flag. New neurologic findings, impaired elimination, and uncertain timing still require evaluation and serial measurements as directed by the treating team.',
            },
            {
              id: 'r3',
              text: 'Verifying formulation and actual doses while documenting exact collection times can improve the interpretation of serial results.',
              correct: 'supported',
              rationale:
                'Those details help distinguish a changing concentration from an incorrectly assumed steady state. They inform the team’s interpretation without requiring the nurse to infer an ingestion amount from the value alone.',
            },
          ],
          keyCues: [
            'The first concentration has an uncertain post-dose interval.',
            'Symptoms persist despite the laboratory flag.',
            'Formulation and exact times affect interpretation.',
          ],
          reasoning:
            'A serum concentration is a time-specific measurement. It does not independently identify total exposure, establish tissue effects, or guarantee that later measurements will remain similar.',
          debrief:
            'Use the result with its limitations clearly stated. Do not delay assessment of a symptomatic patient merely to obtain a routine trough, and do not assume a random sample is equivalent to one.',
        },
        {
          id: 'lithium-v02-prioritize',
          skill: 'prioritize_hypotheses',
          format: 'single',
          update:
            '12:40: A repeat lithium concentration is 1.8 mmol/L despite no lithium being given in the department. Evan now has slurred speech and intermittently gives the wrong month. His daughter confirms these findings are new.',
          observations: [
            'The examination shows a coarse tremor and poor coordination without new unilateral weakness.',
            'Creatinine remains 1.8 mg/dL; sodium is 129 mmol/L.',
            'An extra morning dose remains possible but unconfirmed; the team is reviewing the extended-release exposure.',
          ],
          prompt:
            'Which interpretation should lead urgent toxicology and medical reassessment?',
          options: [
            {
              id: 'a',
              text: 'Stable maintenance exposure, with most of the numerical difference attributable to sampling timing.',
              rationale:
                'The first sample was not a verified trough, and the new examination is worsening. Treating the earlier value as definitive overlooks both the trajectory and the uncertain exposure timing.',
            },
            {
              id: 'b',
              text: 'Thiazide-associated hyponatremia as the primary explanation for the new neurologic findings.',
              rationale:
                'The sodium change may contribute and needs clinical management, but it does not remove the lithium concern. A rising concentration, renal change, and new neurologic abnormalities warrant parallel assessment rather than a sequential exclusion rule.',
            },
            {
              id: 'c',
              text: 'Concerning lithium accumulation or recent ingestion, with impaired clearance and worsening neurologic function.',
              rationale:
                'Correct. This interpretation fits the serial results and examination while preserving the unresolved history. It supports urgent specialist assessment of severity and treatment without assigning a specific ingestion pattern or using a single dialysis threshold.',
            },
            {
              id: 'd',
              text: 'Expected extended-release absorption, with the examination changes mainly reflecting volume depletion.',
              rationale:
                'Formulation may affect the concentration trajectory, but it is not a reason to disregard clinical deterioration. Worsening cognition and coordination require action now, even before the exact contribution of absorption and elimination is established.',
            },
          ],
          correct: 'c',
          keyCues: [
            'The serial concentration rises while the examination worsens.',
            'No further lithium has been administered locally.',
            'Actual recent dosing and ongoing absorption remain uncertain.',
          ],
          reasoning:
            'A later result can overturn an early reassuring interpretation. Escalation should integrate the examination, exposure pattern, renal function, and concentration trend; the specific toxicokinetic explanation may remain unresolved initially.',
          debrief:
            'Prioritize the changing clinical pattern. Uncertainty about dose timing is a reason to communicate carefully and obtain expert input, not a reason to wait for a more dramatic number.',
        },
        {
          id: 'lithium-v02-generate',
          skill: 'generate_solutions',
          format: 'select-n',
          select: 2,
          update:
            '13:10: Toxicology and renal clinicians advise continued monitored assessment while they review the evolving exposure. The prescriber orders lithium and hydrochlorothiazide withheld, an individualized IV fluid plan, serial concentrations and renal/electrolyte testing, and frequent neurologic observations. The team will reassess the need for further treatment from the combined course.',
          observations: [
            'Evan remains awake, intermittently confused, and unsafe to walk alone.',
            'He currently manages secretions and has no seizure or dysrhythmia.',
            'The last dose history is not yet resolved.',
          ],
          prompt:
            'Which TWO additions would make the ongoing assessment and handoff most useful to the treating teams?',
          options: [
            {
              id: 'a',
              text: 'Lead with the latest concentration and current examination, leaving the earlier sequence for routine chart review.',
              rationale:
                'The latest value and examination are useful but insufficient for this changing exposure. Leaving the earlier sequence to routine chart review can obscure rising concentrations or clinical divergence; transmit the serial values with collection times and documented dose uncertainty.',
            },
            {
              id: 'b',
              text: 'Use telemetry and seizure surveillance as the main basis for adjusting the observation level.',
              rationale:
                'Telemetry and seizure surveillance address important severe manifestations, but neither substitutes for serial cognition, coordination and protective-function assessment. The current confusion and unsafe gait already affect the monitoring plan even without a new rhythm event or seizure.',
            },
            {
              id: 'c',
              text: 'Record serial concentrations beside collection times, neurologic findings, renal/electrolyte trends, and the response to ordered support.',
              rationale:
                'Correct. This paired timeline helps the team judge whether the patient and concentration are improving together or diverging. It is more informative than reporting the newest result without its clinical context.',
            },
            {
              id: 'd',
              text: 'Reconstruct a likely last-dose time from pill counts and use that estimate as the main sampling reference.',
              rationale:
                'Pill counts can contribute to reconciliation, but they do not verify when tablets were taken. Record their source and uncertainty instead of allowing an estimated time to become the main reference that determines interpretation of the serial samples.',
            },
            {
              id: 'e',
              text: 'Have pharmacy reconcile the brought products and new thiazide, distinguishing verified doses from uncertain ones and documenting the active hold orders.',
              rationale:
                'Correct. Reconciliation reduces both interpretation error and further exposure risk. Make clear which sources verify each fact and which questions remain unresolved, including the plan that replaces the home medication schedule.',
            },
          ],
          correct: ['c', 'e'],
          keyCues: [
            'The exposure timeline remains uncertain.',
            'Concentrations, clinical findings, and renal changes must be interpreted together.',
            'Active hold orders differ from the home regimen.',
          ],
          reasoning:
            'An effective handoff transmits what is known, what is uncertain, what changed, and what actions are authorized. That structure supports safer decisions when different teams encounter the patient at different times.',
          debrief:
            'Generate a shared record that can withstand transfer. Accurate uncertainty and active medication instructions are clinical information, not missing details to smooth over.',
        },
        {
          id: 'lithium-v02-take',
          skill: 'take_action',
          format: 'single',
          update:
            '08:30 the next day: After overnight monitoring and further specialist review, Evan is transferring to another monitored unit. The acute-care orders explicitly withhold lithium and hydrochlorothiazide until prescriber reassessment. A draft transfer medication list has instead copied the home evening lithium and daily thiazide as scheduled to give. His daughter asks whether the usual medicines should restart tonight.',
          observations: [
            'The most recent lithium concentration is 1.4 mmol/L; creatinine is 1.5 mg/dL.',
            'Evan is less confused, but coordination remains abnormal.',
            'There is no new order authorizing either medicine to restart.',
          ],
          prompt:
            'Which action best resolves the medication discrepancy before the next administration?',
          options: [
            {
              id: 'a',
              text: 'Use the home schedule on the draft list and ask the receiving team to review subsequent doses after the next concentration.',
              rationale:
                'The draft list does not override the active acute-care hold orders. Giving a dose before clarifying the discrepancy could create renewed exposure while recovery and elimination remain unsettled.',
            },
            {
              id: 'b',
              text: 'Clarify and correct the transfer list with the prescriber and pharmacy, maintain the active holds, and hand off the reassessment requirement explicitly.',
              rationale:
                'Correct. This implements the existing orders and prevents a copied home schedule from becoming an unintended restart. The nurse does not independently decide a permanent discontinuation or a replacement dose.',
            },
            {
              id: 'c',
              text: 'Send the hold instructions separately while leaving the copied scheduled orders for receiving-team verification.',
              rationale:
                'Separate instructions do not resolve conflicting active administration records. The receiving team could follow the copied schedule, so clarify and correct the transfer orders themselves and give a consistent handoff of the current holds.',
            },
            {
              id: 'd',
              text: 'Request an early restart-dose plan from the prescriber before reconciling the receiving-unit schedule.',
              rationale:
                'A future restart plan is important, but first resolve the immediate contradiction between active holds and copied administration orders. The family and receiving unit need the current authorized action even if the longer-term psychiatric regimen has not yet been settled.',
            },
          ],
          correct: 'b',
          keyCues: [
            'The active order is a hold pending reassessment.',
            'A draft transfer list conflicts with that order.',
            'Lower concentrations have not established full clinical recovery.',
          ],
          reasoning:
            'Transitions can reintroduce a medicine that the acute team intentionally withheld. Medication safety requires reconciling the action to take now, not simply copying a familiar home list.',
          debrief:
            'Resolve the discrepancy before it reaches administration. Explain the temporary plan to the family and receiving team, including who will reassess resumption and what monitoring remains necessary.',
        },
        {
          id: 'lithium-v02-evaluate',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          update:
            '20:40 on the second day: Evan is now oriented and no longer nauseated. His lithium concentration is 0.9 mmol/L and creatinine 1.2 mg/dL. The corrected medication holds remain active while the team reviews ongoing monitoring and the next treatment plan.',
          observations: [
            'He follows conversation more reliably than during the first day’s deterioration at 12:40.',
            'Tremor remains greater than his usual baseline, and turning still requires assistance.',
            'The timing of the possible morning dose on the first day has not been verified; no further lithium has been given in care.',
          ],
          prompt:
            'Classify each conclusion about Evan’s response and readiness for the next step.',
          columns: [
            { id: 'improved', text: 'Evidence of improvement' },
            { id: 'review', text: 'Needs continued clinical review' },
            { id: 'unproven', text: 'Not established by these data' },
          ],
          rows: [
            {
              id: 'r1',
              text: 'Orientation and nausea have improved alongside the later concentration and renal trend.',
              correct: 'improved',
              rationale:
                'These changes support progress under the current plan. They are more informative together than a laboratory value alone, while still leaving functional recovery and future medication safety to assess.',
            },
            {
              id: 'r2',
              text: 'Residual tremor and the need for assistance when turning mean independent mobility has not returned to baseline.',
              correct: 'review',
              rationale:
                'Function remains impaired despite improvement in several other targets. Continue safety measures and reassess the neurologic course rather than treating the within-interval concentration as proof of readiness for independent activity.',
            },
            {
              id: 'r3',
              text: 'The improved concentration is sufficient to select the previous home regimen for administration tonight.',
              correct: 'unproven',
              rationale:
                'A single later concentration cannot establish every aspect of clearance, tissue effects, or safe prescribing after an interaction and renal change. Resumption requires the documented clinical and medication review; uncertainty must remain accurately represented.',
            },
          ],
          keyCues: [
            'Some symptoms and laboratory trends improve together.',
            'Coordination and mobility remain abnormal.',
            'Dose uncertainty and the future prescribing plan are unresolved.',
          ],
          reasoning:
            'Evaluate the patient’s trajectory, not just whether a number has entered a reference interval. Recovery of cognition, coordination, renal function, and medication safety are related but separate outcomes.',
          debrief:
            'Name the progress and the remaining limits. A safe next step includes current function, continued monitoring where needed, and a clear authorized plan for interacting medicines and lithium resumption.',
        },
      ],
    },
  ],
}
