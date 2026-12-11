import type { RemediationPack, RemediationStep } from '../remediation-types'
import { contentRevision } from '../sessions'

// Original educational drafts; qualified review is pending. The source record
// documents intended scope and evidence limits. No doses or correction rates.
const steps: RemediationStep[] = [
  {
    id: 'renal-review-output-trend',
    phase: 'diagnostic',
    topicId: 'renal-metabolic',
    skill: 'recognize_cues',
    level: 'foundation',
    context:
      'Nadia weighs 68 kg and was admitted with vomiting and poor intake. Verified hourly urine output has fallen from about 50 mL/hour yesterday to 20 mL/hour for the past seven hours. The catheter tubing is patent and the bladder scan shows little retained urine. The latest creatinine result is still pending.',
    prompt:
      'Which assessment priority should the nurse communicate during rounds?',
    options: [
      {
        id: 'A',
        text: 'Assess the sustained low urine production alongside perfusion and fluid balance while obtaining the current kidney results.',
        explanation:
          'At 20 mL/hour, output is about 0.29 mL/kg/hour for seven hours, below the adult oliguria criterion. Reduced perfusion or kidney injury may lower urine production; assessment should proceed while creatinine is obtained.',
      },
      {
        id: 'B',
        text: 'Repeat the bladder scan and drainage checks first, treating unrecognized retention as the main explanation for the low output.',
        explanation:
          'Rechecking drainage can be appropriate if findings conflict, but the patent system, low retained volume and verified output already favor low production over bladder retention. Do not let repeated device checks postpone patient assessment.',
      },
      {
        id: 'C',
        text: 'Assess whether reduced intake has produced an expected conservation response, using the next output total to judge its significance.',
        explanation:
          'Kidneys can conserve water during poor intake, but sustained oliguria at this level may indicate inadequate perfusion or injury. A plausible cause does not make the change an expected, low-risk response.',
      },
      {
        id: 'D',
        text: 'Review the creatinine result before escalating the urine trend, because biochemical change would better establish the severity of kidney dysfunction.',
        explanation:
          'Creatinine helps characterize the change, but urine output is itself an established AKI criterion and may change before creatinine rises. Severity assessment uses both trends and the current clinical condition.',
      },
    ],
    correct: 'A',
    takeaway:
      'Distinguish reduced urine production from retained urine, then assess its significance. The duration and weight-adjusted output justify assessment now; they do not, by themselves, identify the cause or prove that more fluid will help.',
    sources: ['nice-aki-detection'],
  },
  {
    id: 'renal-review-baseline-creatinine',
    phase: 'diagnostic',
    topicId: 'renal-metabolic',
    skill: 'analyze_cues',
    level: 'foundation',
    context:
      'Nadia’s creatinine was 0.6 mg/dL before this illness and is now 1.1 mg/dL, measured 36 hours later. The laboratory’s reference interval extends to 1.2 mg/dL. A colleague describes the result as normal. Urine output remains below Nadia’s previous pattern.',
    prompt: 'How should the nurse clarify the result?',
    options: [
      {
        id: 'A',
        text: 'The in-range result favors preserved filtration; the low output should initially be attributed to reduced intake while the next sample is obtained.',
        explanation:
          'A population interval can hide a meaningful fall from an individual’s baseline filtration. Low intake may contribute to the kidney change, but it should not be used to separate or dismiss the linked creatinine and output trends.',
      },
      {
        id: 'B',
        text: 'The percentage rise is amplified by the low starting value; the current absolute concentration should determine whether the change warrants an AKI review.',
        explanation:
          'A low baseline can magnify a percentage change, but this rise is also 0.5 mg/dL over 36 hours. Both the absolute change and the approximately 83% rise exceed accepted detection criteria; the current concentration alone is insufficient.',
      },
      {
        id: 'C',
        text: 'The 0.5 mg/dL rise over 36 hours meets creatinine criteria for an acute kidney change, despite remaining inside the laboratory interval.',
        explanation:
          'Creatinine has increased by more than 0.3 mg/dL within 48 hours and by more than 50% from baseline. Report suspected AKI and assess the cause; a reference-range flag is not required for recognition.',
      },
      {
        id: 'D',
        text: 'The short interval favors a transient concentration effect from fluid loss; reassess after intake improves before describing an acute kidney change.',
        explanation:
          'Volume loss may reduce kidney perfusion and contribute to the rise. That potentially reversible cause is still compatible with AKI and needs timely assessment rather than waiting for fluid intake to normalize.',
      },
    ],
    correct: 'C',
    takeaway:
      'Interpret creatinine against baseline and time. A value can remain inside a laboratory interval while showing a meaningful acute loss of kidney function.',
    sources: ['nice-aki-detection'],
  },
  {
    id: 'renal-review-losses-and-edema',
    phase: 'focused',
    topicId: 'renal-metabolic',
    skill: 'prioritize_hypotheses',
    level: 'challenge',
    context:
      'Nadia has heart failure and mild ankle edema that is unchanged from home. There have been frequent watery stools and little oral intake for two days. Weight is down, blood pressure is lower than baseline, and Nadia becomes dizzy on standing. The lungs are clear and there is no new oxygen requirement. Creatinine is rising and urine output remains low.',
    prompt:
      'Which working explanation best fits the full trend and should guide the team’s fluid assessment?',
    options: [
      {
        id: 'A',
        text: 'Worsening venous congestion is limiting kidney function, with persistent ankle edema providing the strongest clue to the current volume problem.',
        explanation:
          'Congestion can impair kidney function, but the edema is unchanged while losses, weight decline and postural symptoms are new. Those time-linked findings make current circulating-volume depletion a stronger working concern.',
      },
      {
        id: 'B',
        text: 'Reduced cardiac forward flow is the dominant concern, with the lower pressure and urine output better explained by heart failure than by recent losses.',
        explanation:
          'Heart failure is a credible competing explanation for low kidney perfusion. Here, the temporal association with substantial losses and weight decline favors depletion; cardiac function and congestion should still be assessed before treatment is chosen.',
      },
      {
        id: 'C',
        text: 'Prolonged low perfusion has probably progressed to intrinsic kidney injury, making the creatinine trajectory more informative than the postural findings.',
        explanation:
          'Prolonged hypoperfusion can cause intrinsic injury, but creatinine alone cannot establish that progression. Current circulation and volume assessment remain necessary even if structural injury is also possible.',
      },
      {
        id: 'D',
        text: 'Recent gastrointestinal losses have likely reduced effective circulating volume, even though some fluid remains in the peripheral tissues.',
        explanation:
          'The losses, weight decline and postural symptoms support reduced circulating volume and renal perfusion. Residual peripheral edema can coexist with that state; this is a working explanation requiring reassessment, not proof of fluid responsiveness.',
      },
    ],
    correct: 'D',
    takeaway:
      'Use the whole fluid picture. Losses, weight, perfusion, breathing and examination guide reassessment; edema alone cannot determine the next fluid plan.',
    sources: ['nice-fluid-assessment'],
  },
  {
    id: 'renal-review-potassium-sample',
    phase: 'focused',
    topicId: 'renal-metabolic',
    skill: 'generate_solutions',
    level: 'challenge',
    context:
      'A difficult blood draw reports potassium of 6.7 mmol/L and the laboratory flags hemolysis. Nadia is awake, has a regular pulse and denies chest pain, but kidney function has worsened. No current ECG has been obtained. A repeat sample can be collected immediately while the nurse contacts the reviewing clinician.',
    prompt: 'Which next step best handles that uncertainty?',
    options: [
      {
        id: 'A',
        text: 'Send an urgent, carefully collected repeat sample and use the confirmed potassium level to determine when ECG assessment is needed.',
        explanation:
          'A reliable repeat addresses possible sampling error, but making it a prerequisite for assessment can delay recognition of cardiac toxicity. Current clinical and ECG assessment should proceed alongside confirmation.',
      },
      {
        id: 'B',
        text: 'Escalate for prompt bedside and ECG assessment with an urgent repeat sample; coordinate immediate protocol-based care if toxicity is suspected.',
        explanation:
          'Hemolysis creates uncertainty, not reassurance. Current assessment and a reliable repeat address different questions. ECG changes, instability or strong clinical suspicion can justify emergency treatment before confirmation; the parallel sampling plan must not delay indicated care.',
      },
      {
        id: 'C',
        text: 'Start potassium-lowering treatment from the reported concentration, then use the post-treatment potassium response to decide whether the initial hemolysis affected its accuracy.',
        explanation:
          'Empiric treatment can be justified when severe hyperkalemia is strongly suspected. A post-treatment result cannot verify the pretreatment concentration after therapy has changed it; assess and obtain a reliable sample promptly in parallel rather than treating response as validation.',
      },
      {
        id: 'D',
        text: 'Obtain a current ECG and use the presence or absence of conduction changes to decide how urgently the potassium needs repeating.',
        explanation:
          'The ECG is important for identifying cardiac involvement, but a normal tracing cannot exclude dangerous potassium elevation. A prompt reliable repeat is needed even when the ECG is unremarkable.',
      },
    ],
    correct: 'B',
    takeaway:
      'Sample-cell damage can release potassium outside the body. Recheck the concentration while assessing the patient; neither a hemolysis flag nor a normal ECG can establish safety when true hyperkalemia remains possible.',
    sources: ['ukka-laboratory', 'ukka-ecg-risk'],
  },
  {
    id: 'renal-review-potassium-ecg',
    phase: 'priority',
    topicId: 'renal-metabolic',
    skill: 'take_action',
    level: 'challenge',
    context:
      'The repeat non-hemolyzed potassium is 6.8 mmol/L. Nadia now reports lightheadedness, the pulse is 46/min and a new ECG shows QRS widening. Blood pressure has fallen to 96/58 mmHg. The emergency response team can attend the bedside.',
    prompt: 'Which response should the nurse initiate?',
    options: [
      {
        id: 'A',
        text: 'Activate urgent bedside help, maintain cardiac monitoring and prepare protocol-directed treatment for the immediate conduction risk and potassium excess.',
        explanation:
          'Severe confirmed hyperkalemia with new conduction change, bradycardia and symptoms needs a prompt monitored response. The team addresses immediate cardiac risk as well as shifting and removing potassium; stabilizing the ECG alone does not remove potassium.',
      },
      {
        id: 'B',
        text: 'Prioritize a prescribed potassium-removal treatment while monitoring the rhythm, using its biochemical effect to guide further cardiac intervention.',
        explanation:
          'Removing potassium is necessary for sustained control, but waiting for that effect leaves current cardiac toxicity insufficiently addressed. The new ECG and symptoms call for immediate protocol-based assessment and treatment alongside potassium removal.',
      },
      {
        id: 'C',
        text: 'Prioritize a fluid challenge for possible renal hypoperfusion while monitoring the ECG, then reassess potassium as kidney output recovers.',
        explanation:
          'Hypoperfusion may contribute to impaired potassium excretion, but improving kidney output is not an immediate solution to a new conduction abnormality. Assess fluid needs without postponing the hyperkalemia emergency response.',
      },
      {
        id: 'D',
        text: 'Treat the slow pulse through the symptomatic-bradycardia pathway first, then address potassium after reassessing the rhythm response.',
        explanation:
          'A symptomatic rhythm requires emergency support, but the confirmed potassium excess is a likely reversible contributor to conduction slowing. The cardiac and hyperkalemia pathways must be coordinated rather than treating the rate separately and postponing its cause.',
      },
    ],
    correct: 'A',
    takeaway:
      'Excess extracellular potassium can disturb cardiac conduction. A changing ECG and symptoms require the local emergency pathway while the team addresses potassium control.',
    sources: ['ukka-ecg-risk', 'ukka-escalation', 'ukka-potassium-treatment'],
  },
  {
    id: 'renal-review-acid-base-reassessment',
    phase: 'priority',
    topicId: 'renal-metabolic',
    skill: 'evaluate_outcomes',
    level: 'challenge',
    context:
      'After initial team treatment, Nadia’s potassium has fallen to 5.7 mmol/L. Over two hours, bicarbonate has fallen from 16 to 10 mmol/L and venous pH from 7.28 to 7.17. Chloride has risen from 103 to 112 mmol/L after chloride-rich IV fluids. Breathing is deeper and faster, Nadia is becoming fatigued, and blood pressure is 90/54 mmHg. Urine output remains low. A colleague points to the improved potassium as evidence that the current plan is working.',
    prompt: 'Which response best evaluates the overall trend?',
    options: [
      {
        id: 'A',
        text: 'The deeper breathing suggests effective compensation; continue the potassium plan and judge recovery from the next scheduled blood gas.',
        explanation:
          'Deeper breathing may help remove carbon dioxide during metabolic acidosis, but it does not establish recovery. Falling pH, fatigue and hypotension require prompt reassessment; the supplied values do not quantify whether respiratory compensation is adequate.',
      },
      {
        id: 'B',
        text: 'The chloride rise favors a fluid-associated acidosis; review the fluid prescription and repeat the gas before escalating the wider deterioration.',
        explanation:
          'Chloride-rich fluids may contribute to the low bicarbonate, so the prescription needs review. They do not establish the sole cause or justify deferring assessment of worsening acidemia, fatigue, hypotension and persistent oliguria.',
      },
      {
        id: 'C',
        text: 'Potassium has improved, but worsening acidemia and perfusion need urgent renal or critical care reassessment while the team reviews causes and respiratory reserve.',
        explanation:
          'Reduced renal acid excretion, gastrointestinal bicarbonate loss, chloride exposure or ongoing hypoperfusion may contribute. The adverse trajectory needs urgent multidisciplinary assessment and support; one pH value alone does not determine dialysis, and falling potassium does not establish recovery.',
      },
      {
        id: 'D',
        text: 'The potassium fall suggests successful cellular shifting; prioritize checks for rebound potassium before broadening the assessment to the acid–base trend.',
        explanation:
          'Rebound potassium monitoring is important after temporary shifting. It should occur alongside, not ahead of, urgent reassessment of the current acid–base, circulation and breathing concerns; successful shifting may leave other problems unresolved.',
      },
    ],
    correct: 'C',
    takeaway:
      'Falling bicarbonate and pH show worsening acid–base balance; deep breathing may be compensation. Evaluate circulation, fatigue and urine output alongside the treated potassium.',
    sources: [
      'nice-aki-escalation',
      'nice-fluid-reassessment',
      'ukka-potassium-treatment',
    ],
  },
  {
    id: 'renal-review-transfer-congestion',
    phase: 'transfer',
    topicId: 'renal-metabolic',
    skill: 'generate_solutions',
    level: 'advanced',
    context:
      'Ellis, a different patient with heart failure, had gastrointestinal losses before admission. After prescribed IV fluid, blood pressure improves from 92/58 to 114/70 mmHg, but the hands remain cool and urine output remains about 20 mL/hour. Weight is now up, jugular venous pressure is raised, and new crackles accompany an increasing oxygen requirement. Creatinine has risen from 1.2 to 1.9 mg/dL, and the usual diuretic has been withheld. An earlier PRN order allows another bolus for low output. The team must decide how to address the kidney trend without worsening breathing.',
    prompt:
      'Which proposal best guides the team’s next fluid-management decision?',
    options: [
      {
        id: 'A',
        text: 'Request a smaller fluid challenge while tracking pressure and urine output, using the earlier pressure response to support further volume replacement.',
        explanation:
          'The earlier pressure response is relevant, but it does not show that further fluid will improve flow or be tolerated now. New respiratory congestion and continued low-output findings change the benefit–harm balance before another challenge.',
      },
      {
        id: 'B',
        text: 'Request pausing the bolus and urgent bedside review of forward perfusion, congestion and kidney trends before selecting further fluid or a decongestion strategy.',
        explanation:
          'Poor forward perfusion and congestion can coexist, and both may impair kidney function. The team needs a current assessment of hemodynamics and fluid tolerance; neither the creatinine rise nor an improved pressure establishes which intervention will help.',
      },
      {
        id: 'C',
        text: 'Request restarting the diuretic as a therapeutic trial, using urine volume and oxygen need as the main measures before reassessing the cool periphery.',
        explanation:
          'Decongestion may ultimately be appropriate, and a creatinine rise alone does not rule it out. However, cool hands and persistent oliguria also raise perfusion concerns; the initial choice should follow an integrated bedside review rather than a congestion-only trial.',
      },
      {
        id: 'D',
        text: 'Request repeat renal testing and urinary-tract imaging before changing fluid or diuretic orders, using the improved pressure to support that sequence.',
        explanation:
          'Repeat testing and investigation of the kidney change can be useful, but improved pressure does not make new respiratory deterioration safe to defer. Assess the current cardiorespiratory and renal pattern while investigations proceed.',
      },
    ],
    correct: 'B',
    takeaway:
      'Choose the assessment that resolves the competing risks. Low output is not a test of fluid responsiveness, and congestion does not exclude poor forward perfusion. The team must weigh both before choosing more fluid or decongestion.',
    sources: ['nice-fluid-assessment', 'nice-fluid-reassessment'],
  },
  {
    id: 'renal-review-transfer-medicines',
    phase: 'transfer',
    topicId: 'renal-metabolic',
    skill: 'generate_solutions',
    level: 'advanced',
    context:
      'Rowan has heart failure with reduced ejection fraction and takes lisinopril and spironolactone. Two days of diarrhea and poor intake followed recent use of an over-the-counter NSAID. Creatinine has risen from 0.9 to 1.6 mg/dL over 48 hours and potassium from 4.7 to 5.8 mmol/L. Blood pressure is lower than baseline with postural dizziness, but there are no new crackles or oxygen needs. The current ECG shows no new changes. The team has stopped the NSAID and is reviewing the next heart-failure doses and follow-up.',
    prompt:
      'Which plan should the nurse request to balance today’s safety with the benefit of longer-term heart-failure treatment?',
    options: [
      {
        id: 'A',
        text: 'Continue lisinopril and spironolactone for their established benefit, then reassess potassium and creatinine once intake and circulating volume improve.',
        explanation:
          'Preserving effective heart-failure therapy matters, but the current potassium rise, AKI and postural symptoms need assessment before the next doses. Removing the NSAID does not immediately resolve the hemodynamic and potassium risks.',
      },
      {
        id: 'B',
        text: 'Hold both medicines through the diarrheal illness, restart the usual doses when symptoms settle, and arrange blood tests after resumption.',
        explanation:
          'Temporary withholding may be appropriate, but symptom recovery alone does not establish safe potassium, renal function or pressure. The plan should specify review and objective restart criteria rather than resume automatically and check afterward.',
      },
      {
        id: 'C',
        text: 'Hold both medicines and request a loop diuretic for potassium control, using renal recovery to determine when to restart the original regimen.',
        explanation:
          'A loop diuretic may help when congestion is present, but it is not a routine replacement for these medicines during AKI. Recent losses, postural dizziness and no new congestion make further depletion a concern; assess volume status and indications first.',
      },
      {
        id: 'D',
        text: 'Review each medicine against today’s kidney, potassium and volume findings, agree temporary holds or adjustments, and specify objective monitoring and restart criteria.',
        explanation:
          'Acute volume loss and impaired kidney function can alter the safety of established renin–angiotensin system and potassium-sparing treatment. Prescriber/pharmacist review should individualize temporary decisions and reintroduction, preserving prognostic benefit when clinically appropriate.',
      },
    ],
    correct: 'D',
    takeaway:
      'Distinguish temporary risk from long-term intolerance. Review the current hemodynamic and potassium effects, then record what will be monitored and what findings permit safe reintroduction of beneficial treatment.',
    sources: [
      'ukka-medication-review',
      'ukka-aki-medicines',
      'nice-aki-medicines',
      'nice-aki-escalation',
    ],
  },
  {
    id: 'renal-review-delayed-new-patient',
    phase: 'recheck',
    topicId: 'renal-metabolic',
    skill: 'prioritize_hypotheses',
    level: 'challenge',
    context:
      'At a later session, consider Cameron, a new patient recovering from an infection. Urine output has fallen substantially and creatinine has risen from 1.3 to 2.1 mg/dL over 36 hours. A reliable, non-hemolyzed sample shows potassium rising from 5.2 to 6.6 mmol/L. Cameron reports new leg weakness but denies chest pain; blood pressure is near baseline. A current ECG shows no specific hyperkalemia changes.',
    prompt:
      'Which plan best weighs the current ECG against the potassium and kidney trends?',
    options: [
      {
        id: 'A',
        text: 'Continue cardiac observation and repeat potassium promptly, using the unremarkable ECG and maintained pressure to await that result before emergency treatment review.',
        explanation:
          'Monitoring and repeat measurement are useful, but a normal current ECG has limited sensitivity for dangerous potassium elevation. A reliable severe result and new weakness warrant urgent treatment review rather than waiting for another sample.',
      },
      {
        id: 'B',
        text: 'Request a fluid trial with rhythm monitoring for possible renal hypoperfusion, then judge the need for potassium-directed treatment from the urine and biochemical response.',
        explanation:
          'Improving perfusion may support potassium excretion if depletion is present, but the volume state has not been established and a renal response is not immediate. Address the present potassium risk while assessing its causes.',
      },
      {
        id: 'C',
        text: 'Request urgent clinical review and monitored, protocol-directed management of severe hyperkalemia, while assessing the acute kidney change despite the unremarkable ECG.',
        explanation:
          'Reduced potassium elimination and the rapid rise increase concern, and weakness may accompany severe hyperkalemia. ECG changes are not required for an urgent response to a reliable potassium of 6.6 mmol/L; continue rhythm assessment and investigate the cause in parallel.',
      },
      {
        id: 'D',
        text: 'Arrange potassium-removal therapy and medication review on the ward, using a later biochemical response to decide whether urgent specialist escalation is needed.',
        explanation:
          'Removal and medication review belong in the plan, but severe hyperkalemia needs a timely monitored assessment and treatment pathway now. Selecting a slower or incomplete strategy before that review risks overlooking the need for additional immediate measures.',
      },
    ],
    correct: 'C',
    takeaway:
      'A normal ECG is not a potassium safety test. Integrate the reliable concentration, rate of rise, renal function and symptoms, and address the urgent risk while investigating its cause.',
    sources: ['ukka-ecg-risk', 'ukka-escalation'],
  },
]

export const renalMetabolicRemediationPack: RemediationPack = {
  id: 'renal-metabolic',
  title: 'Renal and metabolic trends',
  subtitle: 'Urine output, potassium and changing fluid balance',
  description:
    'Connect kidney-function changes with fluid status, electrolyte risk and the next assessment.',
  practiceCollectionId: 'renal-metabolic',
  revision: `renal-review-1:${contentRevision(steps)}`,
  reviewStatus: 'educational-draft',
  steps,
}
