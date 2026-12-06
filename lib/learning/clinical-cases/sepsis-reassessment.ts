import type { ClinicalCase } from '../clinical-case-types'

/** Original educational cases. Draft status requires clinical review before validated-use claims. */
export const sepsisReassessmentCase: ClinicalCase = {
  id: 'sepsis-reassessment',
  revision: '2026-12-06.1',
  title: 'Sepsis: reassess the response',
  topic: 'Sepsis, perfusion, and fluid tolerance',
  summary: 'Reassess perfusion and fluid tolerance as resuscitation unfolds.',
  practiceCollectionId: 'sepsis_septic_shock',
  studyTopicId: 'sepsis-reassessment',
  reviewStatus: 'draft',
  references: [
    {
      title: 'SCCM/ESICM: Surviving Sepsis Campaign adult guidelines (2026)',
      url: 'https://www.sccm.org/clinical-resources/guidelines/guidelines/surviving-sepsis-campaign-international-guidelines-for-management-of-sepsis-and-septic-shock-2026',
    },
    {
      title:
        'SCCM/ESICM: Adult sepsis resuscitation and hemodynamic support quick guide (2026)',
      url: 'https://www.sccm.org/SCCM/media/SCCM/PDFs/SSC-Adult-Quick-Guide-Infographic-2026.pdf',
    },
  ],
  variants: [
    {
      id: 'v01',
      label: 'Pneumonia with reduced cardiac reserve',
      patient:
        'Rowan Ellis, 62, admitted with pneumonia; heart failure with reduced ejection fraction (LVEF 35%) and stage 3 chronic kidney disease.',
      handoff:
        'Rowan is normally alert, has a usual BP near 112/70 mm Hg, and uses no home oxygen. Blood cultures have been obtained and the prescribed IV antimicrobial is infusing. During the first hour, the team has given 750 mL balanced crystalloid in reassessed increments. You are reviewing the response with the bedside nurse; the rapid response team is available.',
      items: [
        {
          id: 'sepsis-v01-notice',
          skill: 'recognize_cues',
          format: 'select-n',
          select: 2,
          update:
            'Over the last 20 minutes Rowan has become slower to answer and says breathing feels harder. The next fluid increment has not started. Identify the findings that most urgently require reassessment of both circulation and respiratory tolerance.',
          observations: [
            'BP 82/46 mm Hg (MAP 58), previously 94/56; HR 118/min; capillary refill 4 seconds.',
            'Urine output 6 mL in 20 minutes through a patent catheter; lactate 4.2 mmol/L.',
            'RR 30/min; SpO₂ 91% on 4 L/min oxygen, previously 95% on 2 L/min; new bilateral basal crackles.',
            'Temperature 38.5°C; right lower-lobe infiltrate on admission imaging.',
          ],
          prompt:
            'Which TWO changes most strongly indicate that the current resuscitation plan needs immediate bedside review?',
          options: [
            {
              id: 'c',
              text: 'Persistent fever while the first antimicrobial dose is infusing.',
              rationale:
                'Fever still needs monitoring, but an immediate temperature fall is not expected during the first infusion. It does not distinguish whether another fluid increment is helping or causing harm.',
            },
            {
              id: 'a',
              text: 'Falling MAP with new slowed responses and prolonged capillary refill.',
              rationale:
                'Correct. A downward pressure trend plus altered mentation and slow peripheral refill suggests inadequate organ perfusion. These current changes carry more urgency than an isolated historical diagnosis.',
            },
            {
              id: 'd',
              text: 'The admission infiltrate remains visible on the chest image.',
              rationale:
                'The infiltrate helps establish an infectious source. An unchanged admission image cannot establish the cause of the new respiratory and circulatory deterioration.',
            },
            {
              id: 'e',
              text: 'A baseline ejection fraction of 35% with chronic kidney disease.',
              rationale:
                'These conditions increase vulnerability and inform the plan, but they are background risk rather than the two acute changes. Treating the history as the only cue can obscure the new deterioration.',
            },
            {
              id: 'b',
              text: 'A higher oxygen requirement with new bilateral crackles after fluid.',
              rationale:
                'Correct. Worsening gas exchange and new bilateral lung findings during resuscitation raise concern about fluid tolerance. Pneumonia may also contribute, so the team must reassess rather than assume a single cause.',
            },
          ],
          correct: ['a', 'b'],
          keyCues: [
            'MAP is falling below Rowan’s baseline.',
            'Mentation and capillary refill have worsened.',
            'Oxygen requirement and bilateral crackles have increased during resuscitation.',
          ],
          reasoning:
            'Circulating blood flow and lung fluid tolerance must be considered together. Low pressure may coexist with excess lung water when vasodilation, capillary leak, and impaired cardiac reserve limit effective circulation.',
          debrief:
            'Recognize a change across systems. The decision is not whether Rowan has a reason to be hypotensive; it is whether current findings still support the treatment being given.',
        },
        {
          id: 'sepsis-v01-connect',
          skill: 'analyze_cues',
          format: 'matrix',
          update:
            'The rapid response clinician assesses Rowan before another bolus. During a correctly performed passive leg raise, measured stroke volume rises only 3% and returns to baseline. The local assessment protocol regards this as no meaningful response. Bedside lung assessment shows new diffuse bilateral B-lines compared with the earlier assessment.',
          observations: [
            'MAP remains 58–60 mm Hg.',
            'Lactate was 3.7 mmol/L at recognition and is now 4.2 mmol/L.',
            'The prescribed antimicrobial is running without a rash, wheeze, or other new infusion-reaction findings.',
          ],
          prompt:
            'For each proposed interpretation, decide whether it is supported by the current findings.',
          columns: [
            { id: 'supported', text: 'Supported' },
            { id: 'unsupported', text: 'Not supported' },
          ],
          rows: [
            {
              id: 'r1',
              text: 'The present flow response and respiratory trend favor reassessing the circulatory approach before another increment.',
              correct: 'supported',
              rationale:
                'The present leg-raise response suggests little increase in stroke volume from added preload under the stated protocol. Rising oxygen need and new diffuse lung findings add a harm signal. Together they support immediate review of the next circulatory intervention, without establishing a single shock mechanism.',
            },
            {
              id: 'r2',
              text: 'The rising lactate favors another small crystalloid trial before changing the type of circulatory support.',
              correct: 'unsupported',
              rationale:
                'A rising lactate supports concern about unresolved illness, but it does not show that another fluid trial will improve flow. The limited current dynamic response and worsening breathing argue against making fluid the required step before other circulatory support. Interpret lactate alongside perfusion, infection treatment and possible nonhypoperfusion contributors.',
            },
            {
              id: 'r3',
              text: 'The earlier brief MAP rise should carry more weight in the next fluid decision than the current leg-raise and lung findings.',
              correct: 'unsupported',
              rationale:
                'The earlier pressure rise is relevant but transient and less current than the present flow test and respiratory changes. Pressure, forward flow and tolerance are different endpoints; a previous MAP response should not outweigh evidence that the balance of benefit and harm has changed.',
            },
          ],
          keyCues: [
            'Stroke-volume change is only 3% with passive leg raise.',
            'New bilateral lung findings accompany higher oxygen need.',
            'Perfusion markers remain abnormal.',
          ],
          reasoning:
            'Fluid responsiveness asks whether added preload improves flow. Fluid tolerance asks whether the patient can accept that volume without clinically important congestion. Persistent hypotension answers neither question by itself.',
          debrief:
            'Connect evidence that supports and limits a treatment. A plausible mechanism for low pressure does not justify repeating an intervention whose expected benefit is small and whose harm is increasing.',
        },
        {
          id: 'sepsis-v01-prioritize',
          skill: 'prioritize_hypotheses',
          format: 'single',
          update:
            'Rowan remains lightheaded and cool peripherally. The clinician finds no new focal neurologic deficit, chest pain, or hemorrhage. Infection treatment is underway, but the circulatory and respiratory findings have not resolved.',
          observations: [
            'BP 80/48 mm Hg (MAP 59); capillary refill 4 seconds.',
            'SpO₂ 92% on 4 L/min; bilateral crackles persist.',
            'No meaningful stroke-volume response to passive leg raise under the assessment protocol.',
          ],
          prompt:
            'Which working concern should guide the team’s immediate priorities?',
          options: [
            {
              id: 'c',
              text: 'Persistent volume depletion; achieve a preset cumulative fluid volume before changing circulatory support.',
              rationale:
                'Relative intravascular depletion may occur in sepsis, but a preset volume cannot override emerging intolerance and absent meaningful dynamic response. Continuing unchanged would ignore new information.',
            },
            {
              id: 'd',
              text: 'Delayed antimicrobial effect; observe the pressure trend until the initial infusion has finished.',
              rationale:
                'Antimicrobials address infection but do not immediately restore organ perfusion. Waiting for an infusion to finish leaves current circulatory and respiratory threats untreated.',
            },
            {
              id: 'b',
              text: 'Ongoing sepsis-associated hypoperfusion with limited fluid tolerance, potentially involving both vasodilation and cardiac dysfunction.',
              rationale:
                'Correct. This explanation accommodates the infection, persistent organ-perfusion abnormalities, limited preload response, and worsening pulmonary findings. It supports urgent monitored reassessment and tailored support without claiming that one bedside test proves the shock mechanism.',
            },
            {
              id: 'a',
              text: 'Isolated pulmonary congestion; reduce lung water before addressing the low perfusion pressure.',
              rationale:
                'Congestion is important, but this plan treats only one threat and could further reduce effective circulation. Poor mentation, prolonged refill, and low pressure require concurrent hemodynamic support and respiratory reassessment.',
            },
          ],
          correct: 'b',
          keyCues: [
            'Persistent hypoperfusion despite initial resuscitation.',
            'New congestion with limited dynamic response.',
            'Antimicrobials are already underway.',
          ],
          reasoning:
            'Sepsis can lower vascular tone while myocardial dysfunction and capillary leak limit forward flow. Prioritizing hypoperfusion alongside fluid intolerance avoids premature closure on either dehydration or heart failure alone.',
          debrief:
            'Prioritize the explanation that accounts for the dangerous findings and changes the next action. The team can support circulation while continuing to investigate the exact mixture of shock mechanisms.',
        },
        {
          id: 'sepsis-v01-plan',
          skill: 'generate_solutions',
          format: 'select-n',
          select: 2,
          update:
            'The critical care team joins the assessment. No additional bolus is currently ordered. Rowan needs a plan that addresses perfusion without treating worsening oxygenation as an acceptable cost of a volume target.',
          observations: [
            'MAP 59 mm Hg with slowed mentation and oliguria.',
            'Increasing oxygen need and new bilateral lung findings.',
            'IV antimicrobial remains on schedule; source evaluation is continuing.',
          ],
          prompt:
            'Which TWO components best address the immediate circulatory problem and the risk of further respiratory harm?',
          options: [
            {
              id: 'c',
              text: 'Request a smaller fluid increment, using MAP and lactate as the principal response measures.',
              rationale:
                'A smaller increment is not automatically safe when the present flow response is limited and breathing is worsening. MAP and lactate alone do not test respiratory tolerance or demonstrate increased forward flow. Any further fluid requires individualized clinician review rather than a volume reduction alone.',
            },
            {
              id: 'a',
              text: 'Obtain urgent orders for monitored vasoactive support and review oxygenation support with the critical care team.',
              rationale:
                'Correct. Persistent low perfusion pressure and concerning tolerance require a clinician-directed alternative to automatic fluid repetition. Respiratory support must be reassessed in parallel; vasoactive therapy requires orders, monitoring, and an appropriate care setting.',
            },
            {
              id: 'd',
              text: 'Request decongestion first, using the subsequent MAP response to decide whether vasoactive support is needed.',
              rationale:
                'Fluid removal may become part of a tailored plan, but prioritizing it alone while MAP and organ-perfusion findings remain poor can worsen circulation. The team must address both threats.',
            },
            {
              id: 'b',
              text: 'Set short reassessment intervals for mentation, refill, MAP, urine output, and oxygen need, with repeat lactate as ordered.',
              rationale:
                'Correct. These endpoints test whether circulation is improving and whether harm is emerging. A pressure target alone can miss continuing tissue-perfusion problems or worsening respiratory function.',
            },
            {
              id: 'e',
              text: 'Prioritize renal review and use the next creatinine and urine response to choose the hemodynamic strategy.',
              rationale:
                'Renal review is a useful parallel task, but creatinine changes lag and urine output has several determinants. Current mental-status, refill, pressure and respiratory deterioration already require immediate integrated support; the next renal result should not select or delay that response.',
            },
          ],
          correct: ['a', 'b'],
          keyCues: [
            'A further bolus is not currently ordered.',
            'The patient has signs of both poor perfusion and limited fluid tolerance.',
            'Several reassessment endpoints are available now.',
          ],
          reasoning:
            'A useful plan names the intervention pathway and the evidence that will determine whether it is helping. Orders and local policy define how therapy is delivered; integrated bedside trends define whether it should be reconsidered.',
          debrief:
            'Generate a plan with measurable endpoints and an escalation route. Continue source treatment, but do not expect it to replace immediate circulatory and respiratory support.',
        },
        {
          id: 'sepsis-v01-act',
          skill: 'take_action',
          format: 'single',
          update:
            'The critical care prescriber orders norepinephrine titrated to an individualized MAP goal of 65–70 mm Hg. A proximal upper-arm peripheral IV has been checked and is patent. The local policy permits monitored peripheral administration with specified site checks and an extravasation response process; a trained nurse and the required monitoring are present. Central access is being arranged.',
          observations: [
            'MAP 57 mm Hg; Rowan remains slow to respond.',
            'No evidence of IV infiltration; the dedicated infusion setup is ready.',
            'Respiratory support is being reviewed at the bedside.',
          ],
          prompt:
            'Which action best implements the ordered treatment without an avoidable delay?',
          options: [
            {
              id: 'a',
              text: 'Give another crystalloid increment while waiting for central access, then begin the ordered infusion centrally.',
              rationale:
                'The current assessment does not support automatic further fluid, and central-access preparation need not delay a permitted, monitored peripheral start. This substitutes a concerning intervention for the ordered one.',
            },
            {
              id: 'c',
              text: 'Obtain a repeat lactate before starting the infusion to establish an immediate pretreatment comparison.',
              rationale:
                'A pretreatment comparison can be useful, but an earlier lactate is available and current pressure and mentation show a time-sensitive problem. Sampling can be coordinated without turning another laboratory result into a prerequisite to the ordered infusion.',
            },
            {
              id: 'd',
              text: 'Use frequent BP measurements and reserve additional IV-site checks for pain, swelling, or loss of infusion effect.',
              rationale:
                'The stated pathway requires proactive site surveillance, not checks triggered only by symptoms or loss of effect. Slowed mentation may also limit symptom reporting. Continue the specified access checks along with hemodynamic, organ-perfusion and respiratory reassessment.',
            },
            {
              id: 'b',
              text: 'Begin the ordered infusion through the verified peripheral line using policy-required pump, monitoring, and site checks.',
              rationale:
                'Correct. The stated order, trained staff, checked line, monitoring, and local safeguards support timely initiation while central access is arranged. Peripheral suitability is a policy-based clinical assessment, not a universal claim that any IV is acceptable.',
            },
          ],
          correct: 'b',
          keyCues: [
            'An individualized prescriber order is present.',
            'The verified peripheral route meets the stated local policy.',
            'The patient remains hypotensive with altered mentation.',
          ],
          reasoning:
            'Timely implementation includes the route, monitoring, and response to complications. Waiting for a preferred access route can prolong hypoperfusion when a safe policy-defined alternative is already available.',
          debrief:
            'Take action within the explicit order and local safeguards. Correct medication selection does not remove the need to verify delivery, observe the site, and reassess the patient.',
        },
        {
          id: 'sepsis-v01-reassess',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          update:
            'Thirty minutes after ordered hemodynamic support begins, Rowan answers promptly and says the lightheadedness is easing. The team reassesses perfusion and respiratory status before deciding whether the current plan is adequate.',
          observations: [
            'MAP 68 mm Hg; capillary refill 2.5 seconds.',
            'Lactate 3.8 mmol/L, down from 4.2; urine output 7 mL during the last 30 minutes.',
            'Oxygen requirement has risen from 4 to 6 L/min to maintain SpO₂ 92%; RR 32/min.',
          ],
          prompt:
            'Classify each outcome as evidence of improvement or a finding that still requires prompt reassessment.',
          columns: [
            { id: 'improving', text: 'Evidence of improvement' },
            { id: 'reassess', text: 'Needs prompt reassessment' },
          ],
          rows: [
            {
              id: 'r1',
              text: 'MAP is in the ordered range, mentation is clearer, and capillary refill has shortened.',
              correct: 'improving',
              rationale:
                'Together these changes support improvement in perfusion. They are stronger evidence than the MAP alone, but they do not establish that every organ has recovered or that support can be stopped.',
            },
            {
              id: 'r2',
              text: 'Lactate has decreased modestly, but urine output remains very low through a patent catheter.',
              correct: 'reassess',
              rationale:
                'The lactate direction is encouraging, yet marked oliguria remains unresolved. Renal recovery may lag and CKD adds complexity; review the trend, perfusion, fluid balance, and other renal causes rather than treating the lactate decline as proof of complete recovery.',
            },
            {
              id: 'r3',
              text: 'A higher oxygen flow is needed to maintain the same saturation, with persistent tachypnea.',
              correct: 'reassess',
              rationale:
                'An unchanged saturation achieved with more support is not respiratory stability. The rising requirement and work of breathing require prompt reassessment for congestion, infection-related lung injury, and other causes, with support adjusted by the team.',
            },
          ],
          keyCues: [
            'Pressure, mentation, and refill improve together.',
            'Oliguria persists despite a modest lactate decrease.',
            'Maintained saturation requires more oxygen.',
          ],
          reasoning:
            'Reassessment tests benefit and harm separately. Improved circulation can coexist with unresolved renal dysfunction and worsening respiratory function; a single reassuring number should not end the evaluation.',
          debrief:
            'Describe performance against the intended outcomes: some perfusion markers improved, but the case is not resolved. The next plan must address persistent organ findings and the rising respiratory support requirement.',
        },
      ],
    },
    {
      id: 'v02',
      label: 'Urinary infection with changing fluid response',
      patient:
        'Dana Morgan, 58, admitted with urinary-source sepsis; stage 3b chronic kidney disease and heart failure with preserved ejection fraction.',
      handoff:
        'Dana is usually fully oriented, with creatinine 1.6 mg/dL and no oxygen requirement. A recent echocardiogram showed LVEF 60% with diastolic dysfunction. Cultures have been collected, the prescribed renal-adjusted antimicrobial has started, and the team has given 500 mL balanced crystalloid with bedside reassessment. Urinary drainage is patent; the team is also evaluating the source.',
      items: [
        {
          id: 'sepsis-v02-notice',
          skill: 'recognize_cues',
          format: 'select-n',
          select: 2,
          update:
            'Dana’s BP has fallen during the last 30 minutes. A family member reports that Dana is now repeating questions. You review the trend before discussing the next resuscitation step.',
          observations: [
            'BP 84/46 mm Hg (MAP 59), previously 102/62; HR 116/min.',
            'Lactate 3.8 mmol/L; capillary refill 4 seconds; urine output 10 mL during the last hour.',
            'RR 24/min; SpO₂ 95% on 2 L/min; lungs remain clear on the current examination.',
            'Creatinine is 2.2 mg/dL; temperature 38.8°C.',
          ],
          prompt:
            'Which TWO findings most strongly support urgent reassessment for impaired organ perfusion?',
          options: [
            {
              id: 'd',
              text: 'Very low urine output with prolonged refill and an elevated lactate.',
              rationale:
                'Correct. These converging findings raise concern about inadequate tissue perfusion, even though kidney disease can also affect urine output and lactate has multiple determinants.',
            },
            {
              id: 'a',
              text: 'A previously preserved ejection fraction with documented diastolic dysfunction.',
              rationale:
                'This history affects fluid tolerance, but a preserved ejection fraction does not establish current adequate circulation. It is not the acute evidence that should drive urgency.',
            },
            {
              id: 'e',
              text: 'Continued fever soon after the first antimicrobial dose started.',
              rationale:
                'Fever supports the infection context, but persistence early in treatment does not itself establish treatment failure or quantify the immediate perfusion problem.',
            },
            {
              id: 'c',
              text: 'New repetitive questioning together with a falling MAP.',
              rationale:
                'Correct. The change from baseline cognition and declining perfusion pressure suggest acute deterioration. Mental status must be interpreted alongside other findings rather than attributed to fever alone.',
            },
            {
              id: 'b',
              text: 'A current oxygen saturation of 95% while receiving low-flow oxygen.',
              rationale:
                'This value describes oxygenation under support, not whether blood flow to organs is adequate. It cannot counter the declining pressure and new cognitive change.',
            },
          ],
          correct: ['c', 'd'],
          keyCues: [
            'Cognition differs from baseline.',
            'MAP is falling.',
            'Oliguria, slow refill, and elevated lactate converge.',
          ],
          reasoning:
            'Organ perfusion is inferred from several current findings. Chronic kidney disease may explain part of an abnormal result but should not explain away a new cluster of deterioration.',
          debrief:
            'Notice the acute pattern rather than sorting each abnormal value into an isolated diagnosis. Recognizing change from baseline prevents a chronic condition from masking a new threat.',
        },
        {
          id: 'sepsis-v02-connect',
          skill: 'analyze_cues',
          format: 'matrix',
          update:
            'A trained clinician performs a passive leg raise while measuring stroke volume. Stroke volume rises 16%, then returns to baseline when Dana is repositioned. The local protocol defines this response as evidence of fluid responsiveness. Lung findings and oxygen need are unchanged during the assessment.',
          observations: [
            'MAP remains near 59 mm Hg when supine.',
            'Recent LVEF 60% with diastolic dysfunction.',
            'Creatinine 2.2 mg/dL compared with baseline 1.6; urine output remains low.',
          ],
          prompt:
            'Decide whether each inference is supported by this assessment.',
          columns: [
            { id: 'supported', text: 'Supported' },
            { id: 'unsupported', text: 'Not supported' },
          ],
          rows: [
            {
              id: 'r1',
              text: 'A prescribed preload trial could improve forward flow, with further treatment determined by both its benefit and respiratory effects.',
              correct: 'supported',
              rationale:
                'The reversible stroke-volume increase supports a potential benefit from added preload at this time. A prescribed trial still needs flow, perfusion and breathing reassessment because the test does not establish a safe cumulative volume or durable responsiveness.',
            },
            {
              id: 'r2',
              text: 'The preserved ejection fraction makes the positive leg-raise result reassuring about tolerance as well as flow response.',
              correct: 'unsupported',
              rationale:
                'The leg raise addresses a change in forward flow. LVEF 60% does not show normal filling pressures or a wide tolerance margin; diastolic dysfunction may still allow congestion during a trial. Clear lungs now are a useful baseline for monitoring rather than proof that added fluid will be tolerated.',
            },
            {
              id: 'r3',
              text: 'Reduced renal reserve is the leading explanation for the urine trend, making the next chemistry panel the most useful check of the current circulatory response.',
              correct: 'unsupported',
              rationale:
                'CKD may contribute, but the creatinine is above Dana’s baseline and the urine trend accompanies new hypotension, altered cognition and slow refill. Chemistry can lag and cannot replace immediate bedside assessment of the circulatory response. The cause of the renal change remains to be evaluated.',
            },
          ],
          keyCues: [
            'A reversible 16% stroke-volume rise supports responsiveness.',
            'Diastolic dysfunction limits reassurance from LVEF.',
            'Renal findings have changed from baseline.',
          ],
          reasoning:
            'This assessment supports a potential benefit from carefully tested preload augmentation, not a standing instruction for repeated fluid. Benefit, lung tolerance, and the overall clinical trajectory remain separate questions.',
          debrief:
            'Analyze what a test can and cannot tell you. A positive response supports a monitored trial when prescribed; it does not cancel the need for stop criteria or ongoing organ assessment.',
        },
        {
          id: 'sepsis-v02-prioritize',
          skill: 'prioritize_hypotheses',
          format: 'single',
          update:
            'Dana remains awake but repeats questions, with slow refill and low urine output. There is no new crackle or oxygen escalation yet. The clinician asks which problem should organize the next few minutes of care.',
          observations: [
            'MAP 59 mm Hg; HR 116/min.',
            'Current dynamic assessment suggests fluid responsiveness.',
            'Diastolic dysfunction and CKD increase the risk of harm from cumulative fluid.',
          ],
          prompt:
            'Which priority best integrates the current benefit and risk information?',
          options: [
            {
              id: 'c',
              text: 'Prioritize fluid removal because heart failure history outweighs the positive dynamic assessment.',
              rationale:
                'Heart failure raises concern about tolerance but does not prove current overload. With unchanged lung findings and a positive response, removing fluid before reassessment could worsen perfusion.',
            },
            {
              id: 'a',
              text: 'Treat likely ongoing hypoperfusion with a reassessed circulatory plan, while anticipating a limited margin for added fluid.',
              rationale:
                'Correct. Dana has a current perfusion threat and evidence that preload augmentation may help, but limited cardiac and renal reserve requires close reassessment. This priority permits an ordered, bounded trial and timely escalation if benefit is absent or intolerance develops.',
            },
            {
              id: 'd',
              text: 'Use the positive leg-raise result to plan the next several fluid increments, reassessing the overall strategy if low pressure persists.',
              rationale:
                'The test supports a possible flow response now, not a standing plan for several increments. Responsiveness and tolerance can change, and vasodilation may persist. Reassess benefit and harm after each prescribed intervention and coordinate timely pressure support when needed.',
            },
            {
              id: 'b',
              text: 'Treat low urine output primarily as established kidney disease and postpone circulatory changes pending repeat chemistry.',
              rationale:
                'This anchors on a chronic diagnosis despite new hypotension, cognitive change, slow refill, and higher creatinine. Waiting for another chemistry result fails to address the current multisystem pattern.',
            },
          ],
          correct: 'a',
          keyCues: [
            'There is a current organ-perfusion threat.',
            'The dynamic test supports possible benefit from preload.',
            'HFpEF and CKD narrow the tolerance margin.',
          ],
          reasoning:
            'Prioritization must account for uncertainty rather than force a choice between dehydration and overload before enough evidence exists. The immediate task is to improve perfusion while looking for the point where the balance of benefit and harm changes.',
          debrief:
            'Choose a priority that remains responsive to new evidence. A conditional plan is stronger than committing to either repeated fluid or fluid removal from the history alone.',
        },
        {
          id: 'sepsis-v02-plan',
          skill: 'generate_solutions',
          format: 'select-n',
          select: 2,
          update:
            'The prescriber orders a 250 mL balanced-crystalloid trial, with immediate reassessment and no automatic repeat if oxygen need rises, new crackles develop, or perfusion does not improve. A critical care clinician is present. The next antimicrobial dose and renal function review are scheduled.',
          observations: [
            'MAP 59 mm Hg with persistent perfusion abnormalities.',
            'No new respiratory intolerance before this trial.',
            'A predefined stop-and-escalate plan is available.',
          ],
          prompt:
            'Which TWO plan components best test whether the prescribed trial helps without allowing the trial to become an open-ended fluid strategy?',
          options: [
            {
              id: 'b',
              text: 'Assess flow and perfusion response promptly, and escalate persistent hypotension for an ordered support plan rather than automatically repeating fluid.',
              rationale:
                'Correct. The purpose is a bounded therapeutic test. If the intended benefit is absent or short lived, the team should review the mechanism and next treatment rather than assume the original response persists.',
            },
            {
              id: 'c',
              text: 'Repeat the trial when urine output stays low, using the next urine measurement as the main stop criterion.',
              rationale:
                'Urine output is important but may lag and is affected by renal disease. Using it as the main repeat trigger can add fluid without demonstrating hemodynamic benefit or detecting respiratory harm.',
            },
            {
              id: 'd',
              text: 'Use the earlier leg-raise result to authorize successive increments until the scheduled chemistry review.',
              rationale:
                'Responsiveness is time dependent. A previous positive result does not authorize later increments or replace the explicit reassessment and stop criteria.',
            },
            {
              id: 'e',
              text: 'Use completion of the 250 mL trial as the first formal comparison of oxygen need, lung findings, and perfusion.',
              rationale:
                'A measurement after the trial is useful, but a new oxygen requirement or distress during administration requires action at that time. Waiting for full completion disregards the prescribed safety limits.',
            },
            {
              id: 'a',
              text: 'Assess lung findings, oxygen requirement, and breathing effort during the trial, using the ordered stop criteria.',
              rationale:
                'Correct. Tolerance can change within an intervention. Early reassessment can identify respiratory harm before a cumulative volume target is reached.',
            },
          ],
          correct: ['a', 'b'],
          keyCues: [
            'The order is a single bounded trial.',
            'Stop criteria include new respiratory findings.',
            'Response and tolerance must be reassessed during and after the trial.',
          ],
          reasoning:
            'A therapeutic trial needs a dose, a desired effect, a harm threshold, and a decision after reassessment. Urine, pressure, and lactate trends contribute but cannot individually dictate more fluid.',
          debrief:
            'Generate solutions with a decision rule. The same volume can be appropriate to test at one moment and inappropriate to repeat after the response changes.',
        },
        {
          id: 'sepsis-v02-act',
          skill: 'take_action',
          format: 'single',
          update:
            'After 150 mL of the ordered trial, Dana becomes more breathless. New bilateral crackles appear, and oxygen must increase from 2 to 5 L/min to maintain SpO₂ 93%. MAP is 60 mm Hg, without improvement in mentation or refill. The order’s stop criteria are met; the critical care clinician is still at the bedside.',
          observations: [
            'RR rises from 24 to 32/min.',
            'No sustained perfusion improvement during the trial.',
            'New respiratory findings appear before the full 250 mL is delivered.',
          ],
          prompt: 'What should the nurse do now?',
          options: [
            {
              id: 'c',
              text: 'Stop the trial under its order, support oxygenation, and immediately report the changed response for a revised hemodynamic plan.',
              rationale:
                'Correct. The response now fails both the benefit and tolerance test. Stop the fluid according to the order, reassess breathing and circulation, and coordinate clinician-directed support, including vasoactive therapy if prescribed, in an appropriate monitored setting.',
            },
            {
              id: 'a',
              text: 'Finish the remaining volume, then compare the completed trial with the earlier dynamic result.',
              rationale:
                'This ignores the explicit stop criteria. A previously positive dynamic test does not justify continuing after new harm and absent benefit appear.',
            },
            {
              id: 'd',
              text: 'Request diuresis first, using improvement in crackles to determine whether further circulatory support is needed.',
              rationale:
                'Congestion needs urgent attention, but low pressure and organ-perfusion signs remain. Treating lung findings in isolation can worsen circulation and delay a coordinated plan; medication changes require clinician assessment and orders.',
            },
            {
              id: 'b',
              text: 'Pause briefly, then restart more slowly if the saturation returns to 93% with the higher oxygen flow.',
              rationale:
                'A saturation restored by more oxygen does not demonstrate restored fluid tolerance. New crackles, increased breathing effort and absent perfusion benefit still meet the stopping criteria, so restarting requires a revised authorized plan rather than a rate change alone.',
            },
          ],
          correct: 'c',
          keyCues: [
            'The prescribed stop criteria are met.',
            'Oxygen need and work of breathing rise during fluid.',
            'Perfusion has not improved.',
          ],
          reasoning:
            'Clinical state changes faster than a fixed treatment sequence. An intervention should be reconsidered when observed effects contradict the anticipated benefit; responsiveness at an earlier time is not permanent permission.',
          debrief:
            'Act on current evidence and the explicit order. Stopping a trial when its criteria are met is a purposeful clinical action, followed by coordinated support rather than passive observation.',
        },
        {
          id: 'sepsis-v02-reassess',
          skill: 'evaluate_outcomes',
          format: 'matrix',
          update:
            'The clinician revises the plan and starts ordered norepinephrine with policy-required monitoring. Forty-five minutes later, Dana is oriented and breathing more comfortably. The team compares the new findings with the goals rather than assuming that a better BP means complete recovery.',
          observations: [
            'MAP 67 mm Hg, within the ordered range; capillary refill improves from 4 to 2 seconds.',
            'Oxygen need falls from 5 to 3 L/min; RR 23/min; SpO₂ 95%.',
            'Lactate decreases from 3.8 to 2.8 mmol/L; urine output is 12 mL over the last hour through a patent catheter.',
          ],
          prompt:
            'For each conclusion, decide whether the current trend supports it.',
          columns: [
            { id: 'supported', text: 'Supported' },
            { id: 'unsupported', text: 'Not supported' },
          ],
          rows: [
            {
              id: 'r1',
              text: 'Clearer mentation, shorter refill, and a lower lactate support improved perfusion under the revised plan.',
              correct: 'supported',
              rationale:
                'Several independent findings move in a favorable direction. This supports benefit, while continued monitoring and infection treatment are still needed; the trend does not prove that all perfusion deficits have resolved.',
            },
            {
              id: 'r2',
              text: 'The same or better saturation on less oxygen with lower RR supports improved respiratory tolerance.',
              correct: 'supported',
              rationale:
                'Oxygenation is maintained with less support and less tachypnea. This is more informative than saturation alone, although continued oxygen need means respiratory recovery remains incomplete.',
            },
            {
              id: 'r3',
              text: 'Persistent oliguria should trigger another automatic fluid trial now that the MAP is in range.',
              correct: 'unsupported',
              rationale:
                'Low urine output remains important, but prior fluid caused intolerance without sustained benefit. Reassess perfusion, renal injury, drainage, medications, and fluid balance with the team. A normal-range MAP neither proves renal recovery nor authorizes more fluid.',
            },
          ],
          keyCues: [
            'Multiple perfusion measures improve.',
            'Breathing improves with less oxygen support.',
            'Urine output remains low despite the improved pressure.',
          ],
          reasoning:
            'A revised plan may improve some outcomes while others lag or reflect additional injury. Persistent oliguria requires investigation, not automatic repetition of a treatment that recently caused harm.',
          debrief:
            'Evaluate trajectories rather than endpoints in isolation. Identify the benefits, name what remains unresolved, and use the patient’s observed response to guide the next reassessment.',
        },
      ],
    },
  ],
}
