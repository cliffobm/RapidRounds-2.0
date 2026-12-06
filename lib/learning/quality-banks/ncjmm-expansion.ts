import type {
  ChoiceDraftV2,
  DistractorErrorV2,
  QuestionDraftV2,
} from '@/lib/cjis/question-v2'

// Original formative drafts. The clinical key is authored first, then rotated.
// Editorial difficulty and machine checks do not substitute for clinical review.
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
type Input = Omit<QuestionDraftV2, 'correct' | 'setting'>
let position = 0
function item(input: Input): QuestionDraftV2 {
  const correct = (position++ % 4) as 0 | 1 | 2 | 3
  const options = input.options.map(
    (_, index) => input.options[(index - correct + 4) % 4]!
  ) as QuestionDraftV2['options']
  return { ...input, setting: 'Adult acute care', options, correct }
}

export const ncjmmExpansionQuestions: QuestionDraftV2[] = [
  item({
    id: 'v2-ncjmm-neuro-challenge-delayed-asymmetry',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    level: 'challenge',
    primaryCompetency: 'take_action',
    topic: 'New asymmetry during head-injury observation',
    scenario:
      'Morgan is being observed after a head strike and takes apixaban at home. At the last assessment both arms remained raised and speech was clear. Thirty minutes later the left arm drifts and naming familiar objects is difficult. Blood glucose is 112 mg/dL and the patient remains awake.',
    cues: [
      'Recent head strike with anticoagulant exposure',
      'Previously symmetric motor examination',
      'New left arm drift and language difficulty',
      'Glucose 112 mg/dL with preserved wakefulness',
    ],
    question: 'Which action should the nurse prioritize for this change?',
    options: [
      yes(
        'Activate urgent neurologic reassessment and prepare clinician-directed brain imaging',
        'A new focal deficit after head injury requires urgent reassessment for intracranial injury and other time-sensitive neurologic causes. Remaining awake does not establish that the brain examination is stable. Communicate the last normal examination, medication exposure and glucose while the team reassesses and arranges appropriate imaging; do not delay that response to complete less urgent screening.',
        [0, 1, 2, 3]
      ),
      no(
        'Request urgent repeat cognitive testing to distinguish attention from language impairment',
        'Repeat cognitive testing may clarify attention or language, but the new unilateral motor deficit already makes urgent neurologic reassessment and appropriate imaging the priority. Cognitive testing should contribute to that response rather than determine whether it is initiated.',
        'The patient remains awake, and language performance can vary with attention.',
        'misprioritization',
        [1, 2, 3]
      ),
      no(
        'Request urgent anticoagulant testing and pharmacy review of the actual medication exposure',
        'Drug exposure and selected testing may affect the medical plan, but they do not investigate the new focal deficit itself. Provide available information to the urgent neurologic response and clarify the remaining medication details in parallel.',
        'The timing of the last apixaban dose will affect the medical evaluation.',
        'misprioritization',
        [0, 2]
      ),
      no(
        'Request acute delirium assessment focused on environmental contributors',
        'Delirium can impair attention, but it does not adequately account for new unilateral arm drift. A general cognitive explanation should not close the evaluation of an evolving focal neurologic syndrome.',
        'New difficulty naming objects may initially resemble confusion in an unfamiliar setting.',
        'premature_closure',
        [1, 2, 3]
      ),
    ],
    reasoning: [
      'Compare the current focal examination with the documented baseline',
      'Prioritize urgent neurologic reassessment over completion of secondary assessments',
    ],
    debrief:
      'A change in a specific neurologic function can carry more urgency than a reassuring global description such as awake. Build the escalation around what changed, when it changed and what could be time-sensitive.',
    sources: ['headInjury', 'acsTbi2024', 'deterioration'],
  }),
  item({
    id: 'v2-ncjmm-neuro-challenge-gcs-components',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    level: 'challenge',
    primaryCompetency: 'analyze_cues',
    topic: 'A stable total with a changed motor response',
    scenario:
      'Avery has a traumatic brain injury and is not receiving sedatives. Earlier the examination was E3 V4 M6, with commands followed in both arms. The next assessment is E4 V4 M5, with localization to pressure but no command following despite repeated clear instructions. The chart displays a total Glasgow Coma Scale score of 13 at both times.',
    cues: [
      'No sedative exposure to explain the change',
      'Earlier motor score M6 with command following',
      'Current motor score M5 without command following',
      'Total GCS remains 13 because eye opening improved',
    ],
    question: 'Which interpretation should guide the nurse’s handover?',
    options: [
      yes(
        'Motor responsiveness has deteriorated despite the unchanged total Glasgow Coma Scale',
        'The total conceals a clinically meaningful loss of command following. Improved eye opening does not cancel a worsening motor response. Report the individual eye, verbal and motor components, how they were assessed and the time of change so the clinician can evaluate true neurologic deterioration and possible confounders.',
        [0, 1, 2, 3]
      ),
      no(
        'The examination is stable because component changes preserve the total',
        'The GCS is not a compensatory score in which improvement in one domain neutralizes deterioration in another. Losing command following can signal deterioration even when the sum remains the same.',
        'The electronic chart presents the total as the main trend.',
        'cue_misinterpretation',
        [1, 2, 3]
      ),
      no(
        'Improved eye opening favors recovery despite the motor response change',
        'Spontaneous eye opening is a favorable observation in isolation, but it does not explain or offset the loss of command following. Recovery cannot be inferred by treating one improved component as compensation for the worsening motor response.',
        'Eye opening has improved from response to speech to spontaneous opening.',
        'premature_closure',
        [1, 2, 3]
      ),
      no(
        'Observer variation is likely; repeat testing before initiating clinical escalation',
        'Technique and comprehension should be checked promptly, preferably with a competent second assessor when immediately available. They are not grounds for postponing escalation of a documented loss of command following.',
        'GCS component scoring can vary between observers.',
        'outdated_data',
        [0, 1, 2]
      ),
    ],
    reasoning: [
      'Disaggregate a summary score into its changing components',
      'Give the loss of motor command following appropriate weight in escalation',
    ],
    debrief:
      'Summary scores help organize observations, but they can hide opposing changes. Communicate component-level trends and the actual behavior observed rather than relying on an unchanged total.',
    sources: ['headInjury', 'acsTbi2024'],
  }),
  item({
    id: 'v2-ncjmm-neuro-challenge-restlessness',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    level: 'challenge',
    primaryCompetency: 'prioritize_hypotheses',
    topic: 'Restlessness after a head injury',
    scenario:
      'Sam was oriented and cooperative after a bicycle-related head injury. Over twenty minutes Sam becomes restless, repeatedly removes the blanket and answers location questions incorrectly. Oxygen saturation is 97% on room air and glucose is 106 mg/dL. A request is made for a sleep medicine because the ward is noisy.',
    cues: [
      'Recent head injury with a previously oriented baseline',
      'New restlessness and disorientation over twenty minutes',
      'Saturation 97% on room air',
      'Glucose 106 mg/dL',
    ],
    question:
      'Which concern should take priority before a sedating medicine is considered?',
    options: [
      yes(
        'An evolving intracranial complication producing new behavioral and cognitive changes',
        'New behavior and orientation changes after head injury can be deterioration even without hypoxemia or hypoglycemia. Assess the full neurologic and physiologic picture and escalate promptly. Sedation before that assessment may obscure the trajectory and does not address a possible intracranial cause.',
        [0, 1, 2, 3]
      ),
      no(
        'Environmental delirium producing disorientation after exposure to an unfamiliar noisy ward',
        'Noise reduction and reorientation are helpful supports, but an environmental explanation should not take priority over evaluation of a new neurologic change after trauma. They can occur alongside, rather than instead of, urgent reassessment.',
        'The noisy unfamiliar environment is a credible contributor to agitation.',
        'premature_closure',
        [0, 1]
      ),
      no(
        'Unrelieved pain reducing examination participation and producing restlessness',
        'Pain can cause restlessness and reduce participation, but the abrupt new disorientation after head injury requires evaluation for a neurologic complication. Assess pain and provide an authorized comfort plan without using discomfort as the explanation for the whole change.',
        'Restlessness can be a behavioral expression of pain.',
        'misprioritization',
        [0, 1]
      ),
      no(
        'Sleep deprivation producing reduced attention and behavioral distress during overnight observation',
        'Sleep loss may affect attention, but the abrupt behavioral and cognitive change after head injury makes a neurologic complication the higher-priority concern. A sedative trial would not distinguish these causes and could obscure the next examination.',
        'A tired patient may appear confused and improve after sleep.',
        'cue_misinterpretation',
        [0, 1, 2]
      ),
    ],
    reasoning: [
      'Identify the new behavioral trajectory as a neurologic cue',
      'Prioritize an intracranial complication before attributing symptoms to the environment',
    ],
    debrief:
      'Behavior is clinical data. An explanation such as tired or anxious remains a hypothesis until serious causes of a new post-injury change have been considered.',
    sources: ['headInjury', 'acsTbi2024', 'deterioration'],
  }),
  item({
    id: 'v2-ncjmm-neuro-challenge-discharge-change',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    level: 'challenge',
    primaryCompetency: 'evaluate_outcomes',
    topic: 'A changed examination before discharge',
    scenario:
      'Kai is preparing to leave after a head injury and an earlier CT without an acute abnormality. During discharge teaching the headache becomes markedly worse and vomiting occurs twice. The nurse now needs to call Kai’s name repeatedly to maintain attention. Blood pressure and oxygen saturation remain close to the earlier observations.',
    cues: [
      'Earlier CT without an acute abnormality',
      'Increasing headache with repeated vomiting',
      'New difficulty sustaining attention',
      'Resting blood pressure and saturation remain similar',
    ],
    question:
      'How should the nurse evaluate whether the discharge plan still fits?',
    options: [
      yes(
        'Suspend discharge for urgent repeat neurologic evaluation of the new changes',
        'Disposition depends on the current clinical condition, not solely on an earlier scan. Worsening headache, vomiting and reduced attention change the risk assessment and require urgent medical review, repeat neurologic observations and consideration of further investigation. Similar resting vital signs do not establish neurologic stability.',
        [0, 1, 2, 3]
      ),
      no(
        'Treat vomiting and assess oral tolerance before finalizing a supervised discharge plan',
        'Symptom relief does not establish that the cause is benign or that altered attention has resolved. The new combined deterioration must be assessed before deciding whether discharge is safe.',
        'Nausea and headache can occur after concussion and may respond to symptom treatment.',
        'premature_closure',
        [1, 2]
      ),
      no(
        'Arrange supervised discharge with expedited concussion review and detailed return precautions',
        'Supervision and return precautions are important for an appropriate discharge, but cannot replace assessment of warning signs already present. Worsening headache, vomiting and reduced attention need urgent review before a community follow-up plan is selected.',
        'A normal earlier scan and available home supervision can make discharge seem feasible.',
        'outdated_data',
        [0, 1, 2]
      ),
      no(
        'Extend observation to compare vital signs and symptoms after prescribed supportive treatment',
        'Rechecking physiology is appropriate in parallel, but near-baseline pressure and saturation do not rule out intracranial deterioration. A decision to escalate should not depend on those values becoming abnormal.',
        'Vital signs are readily available objective measures of stability.',
        'cue_misinterpretation',
        [1, 2, 3]
      ),
    ],
    reasoning: [
      'Test the earlier disposition decision against new observations',
      'Recognize that changing neurologic symptoms override reassurance from an earlier test',
    ],
    debrief:
      'A reassuring investigation is time-bound evidence. Reopen a plan when the patient’s course no longer matches the assumptions that supported it.',
    sources: ['headInjury', 'acsTbi2024'],
  }),
  item({
    id: 'v2-ncjmm-neuro-challenge-pupil-handover',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    level: 'challenge',
    primaryCompetency: 'generate_solutions',
    topic: 'Escalation during a new pupil change',
    scenario:
      'Noor is under observation after a fall with head impact. Both pupils were 3 mm and reactive at admission. The right pupil is now 5 mm and sluggish, and the left leg moves less strongly than it did fifteen minutes ago. A second competent nurse immediately confirms the changes while the supervising clinician is contacted.',
    cues: [
      'Head impact under observation',
      'Previously equal reactive pupils',
      'New right pupil enlargement and reduced reactivity',
      'New motor asymmetry confirmed promptly',
    ],
    question: 'Which plan best supports the urgent clinical response?',
    options: [
      yes(
        'Prepare urgent reassessment and imaging with the timed pupil and motor findings',
        'The response should combine a precise change report with readiness for urgent evaluation, imaging and continued airway, breathing and circulation assessment. Confirmation has already occurred; additional serial waiting would add delay. The pattern is concerning but does not identify the exact lesion without further assessment.',
        [0, 1, 2, 3]
      ),
      no(
        'Prepare medication and ophthalmic records for an urgent specialist eye assessment',
        'Prior eye disease can explain anisocoria, but the previously equal pupils and simultaneous motor change make a new neurologic process more concerning. Obtain relevant history in parallel without delaying the urgent response.',
        'Past eye surgery or medicines can produce unequal pupils.',
        'misprioritization',
        [1, 2, 3]
      ),
      no(
        'Prepare a seizure-focused assessment and request EEG to explain the motor change',
        'Seizures can complicate head injury, but the new pupil and contralateral motor findings require urgent structural reassessment. A seizure-focused investigation should not become the initial diagnostic priority in place of evaluation for an evolving intracranial lesion.',
        'A focal seizure or postictal deficit could produce asymmetric motor findings.',
        'cue_misinterpretation',
        [2, 3]
      ),
      no(
        'Prepare a further serial examination to establish persistence before discussing repeat imaging',
        'A concerning change has been confirmed promptly. Requiring a longer trend would delay the clinician’s assessment and imaging decision without resolving the immediate risk.',
        'Serial observations help distinguish persistent change from measurement variability.',
        'outdated_data',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Integrate new pupil and motor asymmetry',
      'Organize parallel escalation and preparation rather than sequential delay',
    ],
    debrief:
      'Useful escalation is specific and operational: baseline, time of change, current components and the support needed now. Avoid turning confirmation into a prolonged waiting period.',
    sources: ['headInjury', 'acsTbi2024'],
  }),
  item({
    id: 'v2-ncjmm-neuro-advanced-perfusion-after-osmotherapy',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    level: 'advanced',
    primaryCompetency: 'evaluate_outcomes',
    topic: 'Lower intracranial pressure with worsening perfusion pressure',
    scenario:
      'A ventilated patient with severe traumatic brain injury has an ordered intracranial pressure and perfusion management plan. Before prescribed osmotherapy, mean arterial pressure was 86 mm Hg and intracranial pressure was 24 mm Hg. Afterwards intracranial pressure falls to 21, but mean arterial pressure falls to 65 and urine output rises sharply. Oxygenation and ventilator settings are unchanged, and no new sedative was given. Another osmotherapy dose is listed as available if intracranial pressure rises again.',
    cues: [
      'MAP falls from 86 to 65 mm Hg',
      'ICP falls from 24 to 21 mm Hg',
      'Calculated CPP falls from 62 to 44 mm Hg',
      'Marked diuresis after osmotherapy',
      'No new sedative or ventilation change',
      'A further osmotherapy dose is available under the plan',
    ],
    question: 'Which reassessment and contingency should the nurse prioritize?',
    options: [
      yes(
        'Review the worsening cerebral perfusion gradient before giving further osmotherapy',
        'Cerebral perfusion pressure is approximated by MAP minus ICP. The small ICP reduction is outweighed by the systemic pressure fall, so estimated perfusion pressure has worsened rather than improved. Report the paired pressures and diuresis, verify measurements and obtain immediate clinician-directed hemodynamic and osmotherapy review; treating the ICP number alone may compound hypoperfusion.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Prioritize another osmotherapy dose and reassess the resulting perfusion-pressure response',
        'A further ICP reduction could be useful under a revised plan, but repeating osmotherapy without addressing the pressure fall and marked diuresis may worsen circulating volume and cerebral perfusion. The response must consider both sides of the perfusion gradient.',
        'Intracranial pressure remains near the treatment threshold and has responded to the first dose.',
        'cue_misinterpretation',
        [0, 1, 2, 3, 5]
      ),
      no(
        'Prioritize continued observation because improved ICP and stable oxygenation favor treatment benefit',
        'Stable oxygenation does not ensure adequate cerebral blood flow. Accepting the lower ICP as success overlooks the much greater MAP decline and the resulting deterioration in estimated perfusion pressure.',
        'The monitored treatment target moved in the desired direction.',
        'premature_closure',
        [0, 1, 2, 4]
      ),
      no(
        'Prioritize deeper sedation to reduce cerebral metabolic demand during the pressure reassessment',
        'Sedation can have an important prescribed role, but additional sedation may further lower systemic pressure and cannot substitute for immediate review of the perfusion change. No new agitation or ventilation problem is described to make it the first adjustment.',
        'Reducing cerebral metabolic demand is part of severe brain-injury management.',
        'misprioritization',
        [0, 2, 3, 4]
      ),
    ],
    reasoning: [
      'Calculate and compare the perfusion gradient before and after treatment',
      'Integrate the diuresis and blood pressure change with treatment risk',
      'Anticipate the effect of another dose before acting on one monitored value',
    ],
    conflict:
      'ICP improves while the larger MAP decline substantially reduces estimated cerebral perfusion pressure.',
    anticipation:
      'Reassess pressure validity, perfusion, fluid balance and response to the revised authorized plan before additional osmotherapy.',
    uncertainty:
      'The observations do not establish the entire cause of hypotension or directly measure regional brain blood flow.',
    debrief:
      'Evaluate the physiologic objective of treatment, not simply the treated number. A favorable ICP response can coexist with a worse pressure gradient for cerebral perfusion.',
    sources: ['acsTbi2024', 'headInjury', 'fluids'],
  }),
  item({
    id: 'v2-ncjmm-neuro-advanced-partial-reversal',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    level: 'advanced',
    primaryCompetency: 'evaluate_outcomes',
    topic: 'Improved breathing with persistent focal findings',
    scenario:
      'Devon is receiving observation after head trauma and becomes difficult to wake after an opioid dose. Prescribed opioid reversal improves respiratory rate from 7 to 15 breaths/min and Devon opens the eyes to speech. The right arm still fails to remain raised, and the left pupil is larger and less reactive than documented earlier. Glucose is 118 mg/dL and saturation is 97% with oxygen. The initial head CT preceded these changes.',
    cues: [
      'Arousal declined after an opioid',
      'Breathing improves after prescribed reversal',
      'Persistent new right arm weakness',
      'New pupil asymmetry with reduced reactivity',
      'Glucose 118 mg/dL',
      'Initial CT occurred before deterioration',
    ],
    question:
      'Which plan best evaluates the partial response and anticipates ongoing risk?',
    options: [
      yes(
        'Prioritize urgent neurologic reassessment of persistent pupil and motor asymmetry',
        'Improved breathing supports an opioid contribution but does not explain away new focal weakness and pupil change. Both mechanisms can coexist. Continue monitoring for recurrent respiratory depression while urgently escalating possible intracranial deterioration and preparing clinician-directed repeat assessment and imaging.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Prioritize reversal-focused observation and retest focal function after more complete opioid clearance',
        'Reversal-focused monitoring is necessary, but waiting for complete drug clearance leaves a separate time-sensitive neurologic process unassessed. Focal deficits and pupil change should not be attributed to a generalized medication effect without urgent evaluation.',
        'The respiratory response provides strong evidence that the opioid contributed.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
      no(
        'Prioritize additional reversal to test for residual opioid-related focal weakness',
        'Additional reversal may be appropriate for recurrent ventilatory impairment under the plan, but persistent unilateral weakness is not a reliable opioid dose endpoint. The neurologic changes require their own immediate evaluation rather than repeated diagnostic dosing.',
        'The first reversal dose improved only part of the examination.',
        'cue_misinterpretation',
        [1, 2, 3]
      ),
      no(
        'Prioritize EEG assessment for an unwitnessed seizure causing focal weakness',
        'A seizure-related deficit is possible, but it is not established by this course. The new pupil change and persistent focal weakness after trauma make urgent structural reassessment a higher diagnostic priority; EEG may have a role in the broader evaluation.',
        'Seizures can occur after brain injury and may leave transient focal weakness.',
        'outdated_data',
        [1, 2, 3, 5]
      ),
    ],
    reasoning: [
      'Distinguish the findings explained by reversal from those still unexplained',
      'Maintain respiratory safety while escalating a concurrent intracranial concern',
      'Avoid treating partial response as diagnostic closure',
    ],
    conflict:
      'Improved ventilation suggests a medication effect while new focal and pupil findings remain unexplained.',
    anticipation:
      'Monitor for recurrent hypoventilation and further neurologic decline during urgent evaluation and transport preparation.',
    uncertainty:
      'A partial response does not exclude intracranial injury or identify the lesion causing focal findings.',
    debrief:
      'One successful intervention may explain one part of the presentation. Reassess the residual abnormalities explicitly and keep concurrent threats active in the plan.',
    sources: ['acsTbi2024', 'headInjury', 'opioidSafety'],
  }),
  item({
    id: 'v2-ncjmm-neuro-advanced-anticoagulant-delay',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    level: 'advanced',
    primaryCompetency: 'generate_solutions',
    topic: 'Neurologic change with an uncertain anticoagulant history',
    scenario:
      'An older adult observed after a fall now has increasing headache, new right arm drift and a GCS change from 15 to 14. The initial CT performed six hours earlier showed no acute hemorrhage. The medication list includes apixaban, but the last dose is uncertain and the pharmacy record is unavailable. Current blood pressure is 136/78 and glucose is 104 mg/dL. A routine INR result is within the laboratory reference range.',
    cues: [
      'New headache and focal motor change',
      'GCS declines from 15 to 14',
      'Initial CT preceded the new findings',
      'Apixaban exposure with uncertain timing',
      'Routine INR is within range',
      'Blood pressure and glucose do not explain the deficits',
    ],
    question:
      'Which coordinated plan best addresses the immediate uncertainty?',
    options: [
      yes(
        'Prioritize urgent repeat brain imaging for the new focal examination',
        'The new examination warrants urgent evaluation regardless of the earlier CT. A routine INR does not reliably exclude clinically relevant apixaban activity. Provide the available medication history promptly, clarify timing in parallel and prepare clinician-led imaging and anticoagulation decisions without waiting for complete records.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Prioritize anticoagulant-specific testing with expedited medication reconciliation and pharmacy review',
        'Medication timing informs treatment but is not a prerequisite for recognizing neurologic deterioration. Waiting for unavailable records delays the diagnostic response to changes already present.',
        'Knowing the last anticoagulant dose helps the team assess bleeding and treatment risk.',
        'misprioritization',
        [0, 1, 3]
      ),
      no(
        'Prioritize concussion symptom management, using the normal INR to lower the immediate bleeding concern',
        'INR is not a dependable measure of apixaban effect. New focal weakness and reduced consciousness also exceed a symptom-only explanation and need urgent investigation even if anticoagulant activity were absent.',
        'INR is commonly associated with the assessment of anticoagulation.',
        'cue_misinterpretation',
        [0, 1, 3, 4]
      ),
      no(
        'Prioritize closer component examinations, using a larger GCS decline as the repeat-imaging trigger',
        'Closer observations are appropriate during escalation, not as a substitute for it. The new focal finding and worsening symptoms already change the risk; waiting for greater deterioration would add avoidable delay.',
        'The GCS reduction is small and systemic observations remain stable.',
        'outdated_data',
        [0, 1, 2, 5]
      ),
    ],
    reasoning: [
      'Compare new findings with the timing limits of the first scan',
      'Recognize the limitation of routine coagulation testing for a direct oral anticoagulant',
      'Resolve missing treatment information in parallel with urgent assessment',
    ],
    conflict:
      'Earlier imaging and a normal INR appear reassuring despite a newly worsening focal examination.',
    anticipation:
      'Prepare for further loss of consciousness and clinician-directed bleeding management if imaging identifies hemorrhage.',
    uncertainty:
      'The current examination does not confirm hemorrhage, its location or the degree of apixaban effect.',
    debrief:
      'Uncertain medication exposure should prompt parallel information gathering, not diagnostic delay. Distinguish tests that answer today’s question from familiar tests that do not.',
    sources: ['headInjury', 'acsTbi2024', 'medicationSafety'],
    referenceUrls: [
      'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/202155s042lbl.pdf',
    ],
  }),
  item({
    id: 'v2-ncjmm-neuro-advanced-carbon-dioxide',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    level: 'advanced',
    primaryCompetency: 'analyze_cues',
    topic: 'Rising carbon dioxide during intracranial pressure management',
    scenario:
      'A ventilated patient with severe brain injury becomes more deeply sedated for a procedure. Delivered minute ventilation subsequently decreases, and an arterial sample shows PaCO₂ rising from 39 to 54 mm Hg with pH falling to 7.29. Intracranial pressure rises from 18 to 27 mm Hg while mean arterial pressure remains 84. Saturation remains 98% on the same oxygen setting. The airway and critical-care team is present to review the ventilator and sedation plan.',
    cues: [
      'Deeper sedation before the change',
      'Reduced delivered minute ventilation',
      'PaCO₂ rises from 39 to 54 mm Hg',
      'pH falls to 7.29',
      'ICP rises while MAP is unchanged',
      'Saturation remains 98% on oxygen',
    ],
    question:
      'Which interpretation best guides the team’s immediate reassessment?',
    options: [
      yes(
        'Hypercapnia from reduced ventilation may be contributing to the intracranial pressure rise',
        'Carbon dioxide retention can cause cerebral vasodilation and contribute to increased intracranial blood volume and pressure. Oxygen-supported saturation does not measure carbon dioxide clearance. Promptly evaluate delivered ventilation, airway/ventilator problems and sedation with the team, restore the prescribed physiologic targets and reassess ICP and blood gases rather than assuming a new structural lesion is the sole cause.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Maintained saturation favors a new structural intracranial cause over a ventilation-related pressure change',
        'A normal saturation on oxygen does not rule out hypoventilation or its cerebral effects. Imaging may be needed if deterioration persists or other findings warrant it, but it should not postpone correction of a demonstrated ventilation problem.',
        'The most visible respiratory monitor remains reassuring while ICP is high.',
        'misprioritization',
        [1, 2, 4, 5]
      ),
      no(
        'Stable arterial pressure favors preserved cerebral perfusion despite the intracranial pressure change',
        'With MAP unchanged, higher ICP narrows the cerebral perfusion gradient. Stable systemic pressure therefore does not establish preserved cerebral perfusion, especially when ventilation is also abnormal.',
        'MAP has not fallen and remains above many general critical-care targets.',
        'cue_misinterpretation',
        [2, 3, 4]
      ),
      no(
        'The ICP pattern favors new intracranial bleeding as the principal immediate mechanism',
        'A new lesion remains possible, but the data do not establish it. The temporally linked ventilation decline and hypercapnia are immediately actionable contributors that need evaluation alongside the neurologic plan.',
        'A new intracranial lesion is an important cause of a rising ICP.',
        'premature_closure',
        [0, 1, 2, 4]
      ),
    ],
    reasoning: [
      'Link reduced minute ventilation to carbon dioxide retention',
      'Connect hypercapnia to cerebral vascular effects and the pressure trend',
      'Prioritize correction and reassessment without claiming a single confirmed cause',
    ],
    conflict:
      'Saturation and MAP remain reassuring while carbon dioxide, pH and intracranial pressure worsen.',
    anticipation:
      'Reassess blood gas, ICP and perfusion after the authorized ventilation adjustment and escalate persistent deterioration.',
    uncertainty:
      'Hypercapnia may contribute but does not exclude a new lesion or establish intact cerebral autoregulation.',
    debrief:
      'Separate oxygenation, ventilation and cerebral perfusion. A normal number in one system does not negate a mechanistically linked deterioration in another.',
    sources: ['acsTbi2024', 'ventilatoryFailure', 'ventilationMechanics'],
  }),
  item({
    id: 'v2-ncjmm-neuro-advanced-sodium-change',
    collectionId: 'neuro_template',
    domain: 'neurologic',
    level: 'advanced',
    primaryCompetency: 'prioritize_hypotheses',
    topic: 'New confusion with a falling sodium after brain injury',
    scenario:
      'On the third day after traumatic brain injury, Lee develops increasing headache, nausea and confusion. Sodium has fallen from 139 to 126 mmol/L over twenty-four hours and a repeat sample confirms the result. Pupils remain equal and limb strength is unchanged from the morning examination. Fluid intake, losses and urine concentration have not yet been reconciled. The latest CT was obtained before the symptoms and no sedative dose has changed.',
    cues: [
      'New headache, nausea and confusion after brain injury',
      'Confirmed sodium fall from 139 to 126 mmol/L within twenty-four hours',
      'No new focal pupil or motor finding',
      'Incomplete intake, loss and urine data',
      'Imaging predates the new symptoms',
      'No new sedative exposure',
    ],
    question: 'Which working assessment best supports a safe next plan?',
    options: [
      yes(
        'Symptomatic hyponatremia needs urgent evaluation, retaining concurrent intracranial deterioration in the differential',
        'The rapid sodium decline can contribute to cerebral swelling and neurologic symptoms, making it an urgent clinical concern. It does not prove the mechanism of hyponatremia or exclude a concurrent intracranial problem. Escalate the change, continue neurologic surveillance and obtain the data needed for clinician-directed sodium and volume management; different mechanisms require different fluid strategies.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Likely inappropriate antidiuresis favors a fluid-restriction plan while neurologic observations continue',
        'Brain injury can be associated with inappropriate antidiuresis, but the available data do not establish that mechanism or the patient’s volume status. Prematurely selecting a fluid strategy may worsen an alternative salt- or volume-loss process and does not address the urgent symptomatic change.',
        'Hyponatremia after neurologic injury commonly prompts concern about inappropriate antidiuresis.',
        'premature_closure',
        [0, 1, 3]
      ),
      no(
        'Likely renal salt wasting favors volume replacement before additional neurologic investigation',
        'A sodium concentration alone cannot establish renal salt wasting or hypovolemia. The missing balance and urine data matter, and symptomatic neurologic deterioration requires urgent coordinated evaluation rather than an assumed mechanism.',
        'Salt and water disturbances can follow traumatic brain injury.',
        'cue_misinterpretation',
        [1, 2, 3]
      ),
      no(
        'Likely isolated metabolic encephalopathy favors sodium management over further structural assessment',
        'The sodium change is actionable, but an unchanged focal examination cannot exclude all intracranial deterioration. The new symptoms still need a full neurologic and clinical review, including the timing limits of the prior scan.',
        'The sodium abnormality offers a plausible nonfocal explanation for confusion.',
        'premature_closure',
        [0, 1, 2, 4]
      ),
    ],
    reasoning: [
      'Integrate symptom timing with the rapid confirmed sodium decline',
      'Distinguish an urgent physiologic problem from its unconfirmed mechanism',
      'Preserve assessment for concurrent intracranial deterioration while planning treatment',
    ],
    conflict:
      'A major biochemical change offers an explanation while the earlier scan and unchanged focal findings appear reassuring.',
    anticipation:
      'Watch for seizures or worsening consciousness and reassess sodium and neurologic response under the authorized correction plan.',
    uncertainty:
      'These findings do not establish volume status, antidiuretic hormone physiology or a sole cause of deterioration.',
    debrief:
      'Name the urgent problem before overcommitting to its cause. In a changing neurologic patient, a plausible metabolic explanation should guide treatment while leaving room for concurrent structural disease.',
    sources: ['acsTbi2024', 'headInjury', 'sodium', 'fluids'],
  }),
  item({
    id: 'v2-ncjmm-sepsis-challenge-normal-pressure',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    level: 'challenge',
    primaryCompetency: 'analyze_cues',
    topic: 'Perfusion changes before marked hypotension',
    scenario:
      'Taylor is receiving care for a suspected urinary infection. Over an hour the blood pressure remains around 112/70, but capillary refill lengthens from two to five seconds. Urine output falls to 12 mL in the last hour and Taylor becomes newly inattentive. The temperature has decreased after an antipyretic.',
    cues: [
      'Suspected infection with a falling temperature after medication',
      'Blood pressure remains around 112/70',
      'Capillary refill lengthens to five seconds',
      'Urine output falls with new inattention',
    ],
    question: 'Which interpretation should guide the next assessment?',
    options: [
      yes(
        'Tissue perfusion may be worsening despite a preserved arterial pressure',
        'Arterial pressure is one contributor to organ blood flow, not proof that perfusion is adequate. New mental-status, peripheral-perfusion and urine changes form a concerning trajectory during infection. Escalate and reassess the whole circulation, breathing and possible causes; a lower temperature after an antipyretic does not establish resolution.',
        [0, 1, 2, 3]
      ),
      no(
        'Fever control and stable pressure favor an early treatment response',
        'Temperature treatment can improve the thermometer reading without reversing organ dysfunction. The newly prolonged refill, inattention and reduced output challenge the claim of stability and warrant an earlier review.',
        'Stable pressure and falling temperature are commonly perceived as treatment success.',
        'premature_closure',
        [0, 1, 2, 3]
      ),
      no(
        'Low output favors urinary obstruction as the leading explanation for the new findings',
        'Check drainage and possible obstruction promptly, but isolated obstruction does not explain the simultaneous mental-status and peripheral-perfusion changes. A focused catheter check should occur within a broader deterioration response.',
        'A urinary source and a low measured output can draw attention to the drainage system.',
        'cue_misinterpretation',
        [0, 2, 3]
      ),
      no(
        'New inattention favors hospital delirium with presently adequate systemic circulation',
        'Delirium assessment is appropriate, but preserved pressure cannot establish adequate circulation. The converging output and refill changes require evaluation of systemic deterioration rather than an isolated cognitive pathway.',
        'Infection and an unfamiliar environment both increase delirium risk.',
        'premature_closure',
        [1, 2, 3]
      ),
    ],
    reasoning: [
      'Integrate renal, mental-status and peripheral-perfusion trends',
      'Recognize the limits of an unchanged blood pressure and an antipyretic response',
    ],
    debrief:
      'Look for agreement across organ findings. A pressure value may remain acceptable while the patient’s perfusion trajectory becomes concerning.',
    sources: ['sepsis', 'ssc2026', 'deterioration'],
  }),
  item({
    id: 'v2-ncjmm-sepsis-challenge-culture-delay',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    level: 'challenge',
    primaryCompetency: 'take_action',
    topic: 'Cultures and antibiotics during shock assessment',
    scenario:
      'A patient with probable pneumonia has a blood pressure of 82/46 and new confusion. The sepsis team is resuscitating the patient and an authorized intravenous antimicrobial is ready. Blood cultures have not been obtained because the requested phlebotomy visit is delayed by forty-five minutes. A nurse qualified to collect cultures and a second intravenous line are available at the bedside.',
    cues: [
      'Probable infection with hypotension and confusion',
      'Authorized antimicrobial ready for administration',
      'Routine culture collection delayed forty-five minutes',
      'Qualified bedside collector and second line available',
    ],
    question: 'Which action best coordinates the next steps?',
    options: [
      yes(
        'Collect cultures now; prepare the antimicrobial in parallel and administer promptly after collection',
        'Collect the blood cultures immediately with the available qualified nurse while a colleague prepares the antimicrobial, then administer it promptly after collection. This preserves pre-antibiotic sampling without accepting the routine delay. Resuscitation continues concurrently. If prompt culture collection unexpectedly becomes impossible, inform the team rather than allowing diagnostic logistics to substantially delay time-sensitive treatment.',
        [0, 1, 2, 3]
      ),
      no(
        'Prepare treatment now; await scheduled phlebotomy before administering the antimicrobial',
        'The routine schedule is not appropriate to the current urgency when a qualified collector is already available. Waiting adds a substantial avoidable delay to treatment during shock.',
        'Pre-antibiotic cultures improve the likelihood of identifying the organism.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
      no(
        'Start antimicrobial now; collect cultures through the second line after administration begins',
        'Starting antibiotics immediately is important when cultures would cause a substantial delay. Here a qualified collector and second line are already available, so immediate pre-antibiotic collection with parallel drug preparation better uses the resources without delaying treatment.',
        'Septic shock requires prompt antimicrobials, making an administration-first sequence seem attractive.',
        'misprioritization',
        [0, 1, 3]
      ),
      no(
        'Collect sputum now; start treatment promptly and retain scheduled blood collection',
        'Sputum sampling may add information, but it does not justify postponing available pre-antibiotic blood collection for a routine visit. The two bedside lines and qualified nurse permit the requested blood cultures and prompt treatment to proceed without that tradeoff.',
        'A respiratory specimen may identify the suspected pulmonary pathogen.',
        'cue_misinterpretation',
        [0, 2, 3]
      ),
    ],
    reasoning: [
      'Balance diagnostic yield against the urgency of infection treatment',
      'Use available staff and access to organize parallel emergency tasks',
    ],
    debrief:
      'Good prioritization often means changing the workflow rather than choosing one necessary task and abandoning another. Make avoidable delays visible and coordinate around the patient’s current risk.',
    sources: ['sepsis', 'ssc2026', 'medicationSafety'],
  }),
  item({
    id: 'v2-ncjmm-sepsis-challenge-source-control',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    level: 'challenge',
    primaryCompetency: 'generate_solutions',
    topic: 'An undrained source during infection treatment',
    scenario:
      'Jordan has received antimicrobials for an intra-abdominal infection. CT now identifies a drainable abscess and the medical team requests a procedural consultation. Over the next hour abdominal tenderness persists, urine output falls and the heart rate increases. Blood pressure remains 108/66 and the next antimicrobial dose is due later in the shift.',
    cues: [
      'Imaging identifies a drainable intra-abdominal abscess',
      'Antimicrobials have started but source intervention is pending',
      'Increasing heart rate with falling urine output',
      'Persistent abdominal tenderness with preserved pressure',
    ],
    question: 'Which plan best addresses the emerging trajectory?',
    options: [
      yes(
        'Escalate the organ trend and expedite the pending source-control consultation',
        'An anatomical focus may continue driving infection despite antimicrobial exposure. The output and heart-rate trend make passive waiting unsafe. Communicate the imaging, pending consultation and changing physiology so the team can expedite source control and ongoing resuscitation; the nurse does not independently select the procedure.',
        [0, 1, 2, 3]
      ),
      no(
        'Request antimicrobial exposure and susceptibility review to guide the next infection treatment',
        'Antimicrobial adequacy deserves review, but it does not replace assessment of a known drainable focus during worsening physiology. The identified anatomy and organ trend make expedited source-control coordination the more immediate priority; medication review can proceed alongside it.',
        'Incomplete response can reflect an ineffective or inadequately delivered antimicrobial regimen.',
        'premature_closure',
        [0, 1, 2]
      ),
      no(
        'Expedite analgesia and fluid-balance review; retain the procedural schedule',
        'Analgesia and fluid-balance assessment are appropriate concurrent tasks, but they do not resolve the known drainable focus. Increasing heart rate and falling output make expedited source-control review a higher priority than retaining the original consultation schedule.',
        'The patient has pain and has not developed marked hypotension.',
        'cue_misinterpretation',
        [0, 2, 3]
      ),
      no(
        'Request repeat inflammatory markers and examination to distinguish progression from the expected response',
        'Laboratory trends may inform the assessment but are not needed to recognize the current deterioration and known source. Waiting for another panel delays communication of already actionable information.',
        'Objective inflammatory trends may help determine whether treatment is working.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
    ],
    reasoning: [
      'Connect persistent anatomical infection with worsening organ-perfusion findings',
      'Organize escalation and source-control review alongside continuing treatment',
    ],
    debrief:
      'Antibiotics and source control address different parts of the problem. A treatment plan is incomplete when an actionable source remains unresolved and the patient is deteriorating.',
    sources: ['sepsis', 'ssc2026', 'deterioration'],
  }),
  item({
    id: 'v2-ncjmm-sepsis-challenge-peripheral-vasopressor',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    level: 'challenge',
    primaryCompetency: 'take_action',
    topic: 'Persistent hypotension while central access is arranged',
    scenario:
      'A patient with septic shock remains hypotensive after initial prescribed fluid resuscitation. Mean arterial pressure is 54 and mentation has worsened. The clinician prescribes norepinephrine through the unit’s approved monitored peripheral-infusion pathway, and a suitable patent line has been assessed. Central venous access is being arranged but is not immediately available.',
    cues: [
      'Persistent hypotension after initial prescribed resuscitation',
      'MAP 54 with worsening mentation',
      'Authorized norepinephrine and an approved peripheral pathway',
      'Assessed suitable peripheral line while central access is pending',
    ],
    question: 'Which action should the nurse prioritize?',
    options: [
      yes(
        'Start prescribed norepinephrine through the approved pathway with access-site and perfusion monitoring',
        'Ongoing severe hypotension risks further organ hypoperfusion. When an appropriate order, assessed access and local monitored pathway are in place, waiting for central access can delay restoration of pressure. Initiate and monitor as authorized, including access-site surveillance, infusion delivery, pressure and patient response; arrange longer-term access with the team.',
        [0, 1, 2, 3]
      ),
      no(
        'Prioritize central access placement while maintaining close bedside observation of pressure and mentation',
        'Monitoring does not correct persistent hypotension. The scenario already provides an authorized peripheral pathway and suitable access, so central-line waiting is not the safest default response to current hypoperfusion.',
        'Vasopressor extravasation is a legitimate peripheral-infusion concern.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
      no(
        'Request another fixed-volume bolus and reassess whether vasopressor support remains necessary afterwards',
        'Further fluid may be appropriate after individualized reassessment, but an automatic additional bolus can delay necessary pressure support and may introduce harm. The current plan explicitly addresses persistent hypotension after initial resuscitation.',
        'Some septic patients remain fluid responsive after an initial bolus.',
        'cue_misinterpretation',
        [0, 1, 2]
      ),
      no(
        'Obtain repeat lactate and renal tests to establish the degree of organ dysfunction first',
        'The pressure and worsening mentation already show an urgent problem. Lactate adds information but should not become a gatekeeper that delays the authorized hemodynamic response.',
        'A lactate trend can help assess resuscitation and severity.',
        'misprioritization',
        [0, 1, 2]
      ),
    ],
    reasoning: [
      'Recognize persistent pressure-related organ risk',
      'Apply the authorized monitored route without making central access a prerequisite',
    ],
    debrief:
      'Balance treatment delay against route-specific risk using the actual care environment. Orders, access assessment and monitoring safeguards make the safe action different from an unmonitored peripheral infusion.',
    sources: ['sepsis', 'ssc2026', 'medicationSafety'],
  }),
  item({
    id: 'v2-ncjmm-sepsis-challenge-screening-limit',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    level: 'challenge',
    primaryCompetency: 'analyze_cues',
    topic: 'A low screening score with new organ findings',
    scenario:
      'Alex is admitted with a probable kidney infection and normally manages independently. Alex is now confused, with a respiratory rate of 20 and systolic pressure of 108. The documented qSOFA score is one. During the same hour, urine output falls to 10 mL and lactate is 3.6 mmol/L.',
    cues: [
      'Probable infection with new confusion',
      'Respiratory rate 20 and systolic pressure 108',
      'qSOFA score one',
      'New low urine output with lactate 3.6 mmol/L',
    ],
    question: 'How should the nurse use the screening result?',
    options: [
      yes(
        'Escalate the current organ findings despite a qSOFA below the alert threshold',
        'A screening score does not rule out sepsis or organ dysfunction. New confusion, low output and an elevated lactate require urgent clinical assessment despite a qSOFA below a commonly used alert threshold. Report the actual observations and trend, follow the local broader deterioration pathway and assess alternative contributors without waiting for the score to rise.',
        [0, 1, 2, 3]
      ),
      no(
        'Use the qSOFA risk category to guide observation frequency pending another score-component change',
        'That use turns a screening tool into an exclusion test. It misses renal and metabolic findings outside the three qSOFA components and delays assessment of a patient already changing.',
        'A threshold of two is often remembered as the trigger for concern.',
        'cue_misinterpretation',
        [0, 1, 2, 3]
      ),
      no(
        'Prioritize lactate confirmation to determine whether the new confusion reflects systemic hypoperfusion',
        'Confirming and trending lactate can be useful, but it should happen alongside clinical review. Confusion and very low output are already clinically important and do not require a second biochemical result to justify escalation.',
        'Lactate can be raised for reasons other than infection-related hypoperfusion.',
        'misprioritization',
        [0, 3]
      ),
      no(
        'Prioritize a bladder scan to distinguish obstruction from an infection-related change in renal perfusion',
        'A bladder scan can quickly assess retention and belongs in the broader evaluation. It does not account for new confusion and elevated lactate, so it should occur alongside rather than take priority over escalation of the combined organ findings.',
        'Urinary retention can cause low measured output and discomfort.',
        'premature_closure',
        [0, 1, 3]
      ),
    ],
    reasoning: [
      'Identify clinically important findings omitted from the screen',
      'Integrate those findings and escalate rather than treating a threshold as an exclusion rule',
    ],
    debrief:
      'Scores organize observations; they do not replace them. When the patient’s story is more concerning than the score, escalate the story with its specific evidence.',
    sources: ['sepsis', 'ssc2026', 'deterioration'],
  }),
  item({
    id: 'v2-ncjmm-sepsis-advanced-fluid-tolerance',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    level: 'advanced',
    primaryCompetency: 'generate_solutions',
    topic: 'Persistent hypoperfusion with declining fluid tolerance',
    scenario:
      'A patient with septic shock, chronic kidney disease and reduced left ventricular function has received the initial prescribed crystalloid resuscitation. MAP remains 57, capillary refill is five seconds and urine output is 8 mL over the last hour. Oxygen needs increase from 2 to 6 L/min and new bilateral crackles are heard. During a correctly performed passive leg raise, measured stroke volume changes by 2% and returns to baseline. The critical-care team is at the bedside and vasopressor treatment is available.',
    cues: [
      'Persistent MAP 57 after initial resuscitation',
      'Prolonged refill and very low urine output',
      'Increasing oxygen requirement with new crackles',
      'CKD and reduced ventricular function',
      'Measured stroke-volume change 2% during a technically adequate leg raise',
      'Immediate critical-care and vasopressor support available',
    ],
    question: 'Which plan best balances perfusion and treatment-related risk?',
    options: [
      yes(
        'Prioritize vasopressor and congestion review rather than another automatic fluid bolus',
        'The patient remains hypoperfused, but new respiratory congestion and a minimal measured stroke-volume response argue against assuming another bolus will improve flow. Coordinate urgent pressure support and cardiopulmonary reassessment under the authorized plan. Fluid responsiveness and fluid tolerance are distinct questions, and neither CKD nor one dynamic test supplies a complete hemodynamic diagnosis.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Prioritize another standard crystalloid bolus to correct a presumed persisting preload deficit',
        'Low pressure can reflect vasodilation or cardiac dysfunction as well as low circulating volume. An automatic bolus overlooks new congestion and the limited observed flow response, potentially worsening respiratory failure without restoring perfusion.',
        'Septic vasodilation and capillary leak often require substantial initial fluids.',
        'cue_misinterpretation',
        [0, 1, 2, 4]
      ),
      no(
        'Prioritize diuretic treatment of congestion before reassessing the remaining pressure-support requirement',
        'Congestion needs urgent assessment, but a diuretic-first sequence can further compromise circulation in a patient with MAP 57 and poor perfusion. The team must address pressure and respiratory risk together rather than postpone hemodynamic support.',
        'New crackles and increasing oxygen support suggest fluid intolerance.',
        'misprioritization',
        [0, 1, 2, 3]
      ),
      no(
        'Prioritize invasive filling-pressure measurements to resolve the volume uncertainty before treatment adjustment',
        'Additional monitoring can help selected patients, but waiting leaves demonstrated hypoperfusion and respiratory deterioration untreated. Existing clinical and dynamic data justify immediate individualized review and support.',
        'Complex heart and kidney disease can make bedside volume interpretation difficult.',
        'misprioritization',
        [0, 1, 2, 3, 5]
      ),
    ],
    reasoning: [
      'Separate persistent hypoperfusion from proof of fluid responsiveness',
      'Integrate dynamic flow response with emerging pulmonary intolerance',
      'Choose concurrent hemodynamic and respiratory reassessment with a contingency for further fluid',
    ],
    conflict:
      'Persistent low pressure suggests ongoing resuscitation need while respiratory congestion and minimal flow response argue against indiscriminate additional fluid.',
    anticipation:
      'Follow MAP, refill, mentation, output and oxygen requirement after the authorized adjustment; reassess the mechanism if perfusion remains poor.',
    uncertainty:
      'The findings do not quantify cardiac function or prove that any additional fluid will be harmful; the decision remains individualized.',
    debrief:
      'Ask two separate questions before giving more fluid: might flow increase, and can the patient tolerate it? Persistent shock demands action, but the action must fit the evolving physiology.',
    sources: ['sepsis', 'ssc2026', 'fluids', 'aki'],
  }),
  item({
    id: 'v2-ncjmm-sepsis-advanced-lactate-context',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    level: 'advanced',
    primaryCompetency: 'evaluate_outcomes',
    topic: 'A lactate that remains high during clinical improvement',
    scenario:
      'After initial sepsis treatment, Cameron’s lactate falls from 6.2 to 3.7 mmol/L over two hours. MAP is 70, capillary refill is now two seconds and attention has returned to baseline. Urine output increases from 10 to 40 mL in the last hour. Oxygen requirement has also increased and new basal crackles are present. A handover suggestion is to keep giving fluid until lactate enters the reference range.',
    cues: [
      'Lactate decreases but remains elevated',
      'MAP 70 with refill improved to two seconds',
      'Attention returns to baseline',
      'Urine output improves',
      'Oxygen requirement and crackles increase',
      'Additional fluid proposed to normalize lactate',
    ],
    question: 'Which evaluation best guides the next resuscitation decision?',
    options: [
      yes(
        'Reassess further fluid against improving organ perfusion and worsening respiratory tolerance',
        'The concordant improvements suggest a favorable perfusion response, while increasing respiratory support raises concern about tolerance of more fluid. Lactate kinetics reflect more than intravascular volume and may lag or have nonhypoperfusion contributors. Continue serial assessment and investigate persistent elevation, but individualize further resuscitation rather than automatically infusing to a normal lactate.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Continue crystalloid resuscitation to normalize lactate while trending the pulmonary findings',
        'An elevated lactate does not demonstrate fluid responsiveness. This approach ignores the improving organ findings and emerging pulmonary risk and may add fluid without a corresponding perfusion benefit.',
        'Lactate is a useful marker during resuscitation and remains above range.',
        'cue_misinterpretation',
        [0, 1, 3, 4]
      ),
      no(
        'Prioritize active fluid removal now that pressure and attention have returned to target',
        'Fluid removal may become appropriate for selected patients, but the early partial response and new respiratory findings do not establish that it is the next treatment. First reassess volume status, ongoing perfusion needs and the cause of the respiratory change rather than moving automatically from a bolus strategy to removal.',
        'Improved perfusion together with crackles and increasing oxygen support raises concern about excess fluid.',
        'premature_closure',
        [0, 1, 2, 3, 4]
      ),
      no(
        'Maintain crystalloid resuscitation while evaluating pneumonia progression as the oxygenation problem',
        'Pneumonia may contribute, but that explanation is not established by crackles alone. New oxygen needs during resuscitation should trigger review of fluid tolerance and other respiratory causes rather than leaving the fluid plan untouched.',
        'The original infection can produce lung findings and hypoxemia.',
        'premature_closure',
        [0, 4, 5]
      ),
    ],
    reasoning: [
      'Compare biochemical kinetics with multiple organ-perfusion changes',
      'Identify a competing treatment-harm signal',
      'Choose reassessment over chasing one laboratory target',
    ],
    conflict:
      'Lactate remains abnormal despite improved refill, attention and output, while breathing support has increased.',
    anticipation:
      'Trend perfusion and oxygen needs and investigate persistent lactate elevation or recurrent instability before additional treatment.',
    uncertainty:
      'The trend does not prove full recovery, identify every cause of lactate elevation or establish the cause of crackles.',
    debrief:
      'Evaluate direction and clinical context. A remaining abnormal value deserves attention, but it is not automatically an instruction to repeat the treatment associated with it.',
    sources: ['sepsis', 'ssc2026', 'fluids'],
  }),
  item({
    id: 'v2-ncjmm-sepsis-advanced-source-after-pressure',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    level: 'advanced',
    primaryCompetency: 'evaluate_outcomes',
    topic: 'A normal pressure maintained by increasing support',
    scenario:
      'Pat has septic shock associated with an obstructed infected urinary system and is awaiting a source-control procedure. MAP is now 67, compared with 55 earlier, but the norepinephrine dose has doubled over the last hour to maintain it. Lactate decreases modestly from 4.9 to 4.2 mmol/L and the temperature is lower. Flank pain persists, urine output remains low and mentation is less attentive. The procedural team has not yet received the new support requirement.',
    cues: [
      'Known obstructed infected urinary source awaiting intervention',
      'MAP rises to 67 with doubled norepinephrine',
      'Lactate falls modestly but remains elevated',
      'Temperature decreases',
      'Persistent pain and low output',
      'Worsening attention and uncommunicated support escalation',
    ],
    question: 'Which handover and action best reflect the current response?',
    options: [
      yes(
        'Escalate the support and organ trends to the source-control and critical-care teams',
        'A pressure achieved with substantially more vasopressor is not equivalent to spontaneous hemodynamic recovery. The unresolved anatomical source and worsening attention/output mean the team needs the new trajectory now. Continue authorized resuscitation and communicate promptly with the critical-care and source-control teams rather than interpreting a lower temperature or modest lactate decline as sufficient recovery.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Retain procedural timing while requesting review of the pressure target and vasopressor titration',
        'Pressure-target and titration review is appropriate, but retaining procedural timing without communicating the increased support and organ changes misses the larger deterioration. The unresolved source needs coordinated reassessment now, not after a separate pressure-target discussion.',
        'MAP has reached a familiar initial resuscitation target.',
        'cue_misinterpretation',
        [0, 1, 4, 5]
      ),
      no(
        'Retain procedural timing while repeating lactate to evaluate the early antimicrobial response',
        'A repeat lactate may help follow response, but it does not justify retaining procedural timing while support rises and organ findings worsen. The known obstructed source and current trajectory already warrant coordinated review.',
        'Lactate is falling and antimicrobial effects may require time.',
        'misprioritization',
        [0, 1, 2, 4, 5]
      ),
      no(
        'Escalate analgesia and antipyretic planning to reduce physiologic stress during ongoing observation',
        'Comfort measures matter but do not address obstruction, increasing vasopressor needs or organ changes. Source-control reassessment and hemodynamic management should proceed while symptoms are treated.',
        'Persistent discomfort may increase heart rate and distress during procedural preparation.',
        'misprioritization',
        [0, 1, 3, 4, 5]
      ),
    ],
    reasoning: [
      'Interpret a pressure trend in relation to the treatment required to produce it',
      'Integrate the unresolved source and organ findings',
      'Escalate source-control coordination without waiting for another isolated marker',
    ],
    conflict:
      'Pressure, temperature and lactate appear somewhat improved while treatment intensity and organ concerns worsen.',
    anticipation:
      'Communicate dose trajectory and monitor for further instability during preparation, transfer and source intervention.',
    uncertainty:
      'Current data do not establish whether obstruction is the sole driver or which intervention approach is appropriate.',
    debrief:
      'Always attach the support requirement to the result. The same pressure can mean recovery on less treatment or worsening shock masked by more treatment.',
    sources: ['sepsis', 'ssc2026', 'aki'],
  }),
  item({
    id: 'v2-ncjmm-sepsis-advanced-antimicrobial-review',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    level: 'advanced',
    primaryCompetency: 'generate_solutions',
    topic: 'Antimicrobial reassessment after organism identification',
    scenario:
      'Two days after initial broad antimicrobial treatment for sepsis, Quinn is off vasopressors and alert with improving urine output. Blood and source cultures identify the same organism with a susceptibility profile permitting a narrower agent. The source-control procedure is complete and no second infection has been identified. Creatinine remains above baseline, and two broad agents are still prescribed. The next doses are due during the shift.',
    cues: [
      'Clinical improvement with no vasopressor requirement',
      'Matching blood and source organisms with susceptibilities',
      'A narrower effective agent is available',
      'Source control is complete with no identified second infection',
      'Creatinine remains above baseline',
      'Two broad agents remain ordered with doses due',
    ],
    question:
      'Which plan should the nurse bring to the prescribing team before the next doses?',
    options: [
      yes(
        'Request culture-directed narrowing with renal dosing and a defined treatment duration',
        'The new microbiology and clinical response support reassessing spectrum rather than carrying the empirical regimen forward unchanged. Kidney dysfunction adds a medication-exposure concern. Ask for a coordinated review of an effective narrower regimen, dosing and duration after source control; the nurse should not independently stop or substitute prescribed antimicrobials.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Continue both broad agents until creatinine and output recover',
        'Renal recovery is not a prerequisite for stewardship review. Persisting broad exposure may add adverse-effect risk, and the susceptibility information permits a current review of effective narrower treatment with renal dosing.',
        'The earlier illness was severe and kidney recovery remains incomplete.',
        'outdated_data',
        [0, 1, 2, 4, 5]
      ),
      no(
        'Request renal dosing of both agents while completing the planned empirical combination course',
        'Dose adjustment is necessary to consider, but it does not answer whether both drugs remain needed. Continuing the original spectrum without reviewing the identified organism and source response misses an opportunity to reduce unnecessary exposure.',
        'Renal dysfunction creates an immediate and concrete prescribing concern.',
        'misprioritization',
        [1, 2, 3, 4, 5]
      ),
      no(
        'Request treatment cessation now given completed source control and the resolution of shock',
        'Improved physiology and source control do not by themselves establish that treatment is complete. Duration depends on the infection, organism, intervention and response; the best plan reviews those factors rather than equating vasopressor cessation with cure.',
        'Source control and a sustained clinical response can support shorter appropriate courses.',
        'premature_closure',
        [0, 1, 3]
      ),
    ],
    reasoning: [
      'Reassess an empirical plan against new microbiology and source information',
      'Integrate renal exposure risk with effective-spectrum selection',
      'Preserve authorized treatment while clarifying a justified duration',
    ],
    conflict:
      'The original severity encourages broad treatment while current cultures and improvement support a more targeted regimen.',
    anticipation:
      'Monitor tolerance and recurrence signs after the revised regimen and confirm that the handover includes dose and duration decisions.',
    uncertainty:
      'The facts do not define a specific drug, dose or exact duration without further infection and patient details.',
    debrief:
      'Clinical judgment includes reducing unnecessary treatment when better information arrives. Reassessment should address effectiveness, harm and remaining need together.',
    sources: ['sepsis', 'ssc2026', 'medicationSafety', 'aki'],
  }),
  item({
    id: 'v2-ncjmm-sepsis-advanced-new-obstructive-pattern',
    collectionId: 'sepsis_septic_shock',
    domain: 'sepsis_infectious',
    level: 'advanced',
    primaryCompetency: 'prioritize_hypotheses',
    topic: 'A new cardiopulmonary pattern during infection treatment',
    scenario:
      'An immobilized patient treated for pneumonia had been improving on a stable oxygen setting. The patient suddenly develops pleuritic chest pain, a respiratory rate of 34 and a new oxygen requirement. Systolic pressure falls from 118 to 84 and the heart rate rises to 132. Temperature and cough have not changed, and breath sounds remain present on both sides. A swollen left calf was documented earlier, but diagnostic imaging has not yet been performed.',
    cues: [
      'Sudden change after an improving infection trajectory',
      'Pleuritic chest pain with new hypoxemia',
      'Acute hypotension and tachycardia',
      'Immobility and a previously swollen calf',
      'Unchanged temperature and cough',
      'Bilateral air entry remains present',
    ],
    question:
      'Which working concern should shape the immediate emergency assessment?',
    options: [
      yes(
        'A new pulmonary embolism producing acute obstructive shock',
        'The abrupt chest symptoms, new hypoxemia, circulatory collapse and thromboembolic clues raise concern for a new obstructive process. Activate emergency assessment and support airway, breathing and circulation while the team evaluates PE and competing causes. Infection remains relevant, but automatically treating this as more septic vasodilation could delay a different time-sensitive response.',
        [0, 1, 2, 3, 4, 5]
      ),
      no(
        'Progressive infection producing worsening vasodilation and distributive shock',
        'Sepsis can worsen, but it does not specifically explain the abrupt pleuritic syndrome and prior unilateral calf swelling. The new pattern requires reopening the differential rather than anchoring to the admitting diagnosis.',
        'The patient already has a documented infection capable of causing shock.',
        'premature_closure',
        [0, 1, 2, 3, 4]
      ),
      no(
        'Fever-related volume depletion producing a hypovolemic shock pattern',
        'Fluid loss could coexist but does not account well for sudden pleuritic pain and hypoxemia after a stable respiratory course. A volume-only interpretation risks delaying evaluation of a new cardiopulmonary emergency.',
        'Fever and reduced intake commonly cause relative volume depletion during infection.',
        'cue_misinterpretation',
        [0, 1, 2, 4]
      ),
      no(
        'Progressive alveolar infection producing hypoxemia with secondary circulatory failure',
        'Pneumonia may progress, but the sudden timing, pleuritic pain and thromboembolic history make PE an important immediate competing concern. Unchanged cough or temperature cannot exclude infection progression, yet they weaken a simple continuation of the earlier pattern.',
        'An established lung infection can impair gas exchange and cause severe illness.',
        'outdated_data',
        [0, 1, 2, 3, 4]
      ),
    ],
    reasoning: [
      'Recognize a new pattern that does not fit the prior treatment trajectory',
      'Integrate thromboembolic risk with abrupt respiratory and circulatory findings',
      'Prioritize emergency evaluation without treating a working diagnosis as confirmation',
    ],
    conflict:
      'A familiar infection diagnosis competes with a sudden syndrome and previously unevaluated thromboembolic cues.',
    anticipation:
      'Prepare for further circulatory collapse and clinician-directed bedside evaluation; diagnostic transport depends on stability.',
    uncertainty:
      'The findings raise concern for PE but do not confirm it or exclude other acute causes of shock.',
    debrief:
      'A changing illness can acquire a second mechanism. Reopen the differential when the timing and cue pattern no longer fit the diagnosis that first explained the patient.',
    sources: ['sepsis', 'ssc2026', 'vte', 'deterioration'],
  }),
]
