import type {
  ChoiceDraftV2,
  DistractorErrorV2,
  QuestionDraftV2,
} from '@/lib/cjis/question-v2'
import type { SourceId } from '@/lib/learning/sources'

/** Original formative items. Editorial levels are not calibrated difficulty.
 * Different exposure/response problems provide transfer opportunities; changing
 * a name, dose or laboratory value does not create a new independent item. */
type Alternative = [
  text: string,
  explanation: string,
  plausible: string,
  error: DistractorErrorV2,
]
type Seed = {
  key: string
  topic: string
  scenario: string
  cues: string[]
  question: string
  answer: [text: string, explanation: string]
  wrong: [Alternative, Alternative, Alternative]
  reasoning: [string, string, ...string[]]
  debrief: string
  references: string[]
  sources?: SourceId[]
  conflict?: string
  anticipation?: string
  uncertainty?: string
}
const ref = {
  reconciliation:
    'https://www.nice.org.uk/guidance/ng5/chapter/Recommendations',
  coTrimoxazole:
    'https://www.rightdecisions.scot.nhs.uk/media/2252/co-trimoxazole-use-in-adults-information-for-prescribers-20220831-pdf-v2-pdf.pdf',
  apixaban: 'https://packageinserts.bms.com/pi/pi_eliquis.pdf',
  hit: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6258919/',
  cefepime:
    'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e80c27e2-164d-4836-ba24-c160d75dc5d3',
  sglt2:
    'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/209806s011lbledt.pdf',
  metformin:
    'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=48846f1d-54df-479f-9f24-4c9adb1f8829',
  adrenal: 'https://www.nice.org.uk/guidance/ng243/chapter/Recommendations',
  methotrexate:
    'https://sps.nhs.uk/articles/managing-interactions-with-methotrexate',
  gabapentin:
    'https://www.fda.gov/safety/medical-product-safety-information/neurontin-gralise-horizant-gabapentin-and-lyrica-lyrica-cr-pregabalin-drug-safety-communication',
  lisinopril:
    'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f22bfb4d-dda6-4c7f-a485-cfb7710ef3de',
  gentamicin:
    'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=84f6eb1c-a287-489a-8c3e-aa5954cf1992',
  vancomycin:
    'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=57f58371-3ce6-4983-89df-acba33d1139a',
  phenytoin: 'https://sps.nhs.uk/monitorings/phenytoin-monitoring/',
  ondansetron:
    'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=e87a5803-e872-43f7-8a15-79aa236e8c07',
  acetaminophen:
    'https://www.fda.gov/drugs/safe-use-over-counter-pain-relievers-and-fever-reducers/health-bulletin-use-caution-pain-relievers-acetaminophen',
  linezolid:
    'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=3d630d3d-510d-43a4-8703-8b6234831564',
  serotonin:
    'https://www.merckmanuals.com/professional/injuries-poisoning/heat-illness/serotonin-syndrome',
  nms: 'https://www.merckmanuals.com/professional/injuries-poisoning/heat-illness/neuroleptic-malignant-syndrome',
  fab: 'https://www.dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=c05ee6a5-c98b-45f4-83fd-40781639d653&type=display',
  magnesium:
    'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ea05b8f9-6e11-45c3-824a-4a78818019df',
  salicylate:
    'https://www.acmt.net/wp-content/uploads/2022/06/PRS_130313_Management-Priorities-in-Salicylate-Toxicity.pdf',
  amiodarone:
    'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f49d011f-5ca6-4f75-ba16-2099fe42f5aa',
}

const challenge: Seed[] = [
  {
    key: 'warfarin-new-antibiotic',
    topic: 'Warfarin exposure after a new antibiotic',
    scenario:
      'A client takes warfarin for atrial fibrillation and had an INR of 2.4 last week. Trimethoprim-sulfamethoxazole was started four days ago for a urinary infection. Today the client reports gum bleeding and new bruises, and INR is 5.8. The medication administration record shows no extra warfarin doses.',
    cues: [
      'Previously stable warfarin treatment',
      'Trimethoprim-sulfamethoxazole started four days ago',
      'New bleeding with INR 5.8',
      'No extra warfarin doses recorded',
    ],
    question:
      'Which explanation best connects the medication history with the new findings?',
    answer: [
      'The new antibiotic may have increased the anticoagulant effect of the usual warfarin dose.',
      'Trimethoprim-sulfamethoxazole can potentiate warfarin. The timing, elevated INR and bleeding support an interaction requiring prompt assessment and dose clarification; an administration error is not necessary for excessive anticoagulation.',
    ],
    wrong: [
      [
        'The infection has made warfarin less effective, despite the new bruising and gum bleeding.',
        'Reduced anticoagulation would not explain an increased INR with new bleeding. Infection can affect control, but the direction of the results matters.',
        'Acute illness can destabilize anticoagulation.',
        'cue_misinterpretation',
      ],
      [
        'The prior therapeutic INR makes a medication interaction less likely than a local gum problem.',
        'Last week’s result predates the antibiotic. It cannot establish current safety or explain bruises at other sites.',
        'The previous INR was within the intended treatment range.',
        'outdated_data',
      ],
      [
        'The current findings are most consistent with an undocumented extra dose of warfarin.',
        'An extra dose is worth investigating, but the supplied record does not support it. A known new interaction already connects the timing and response.',
        'An excessive anticoagulant effect may be associated with a dosing error.',
        'premature_closure',
      ],
    ],
    reasoning: [
      'Compare the new exposure with the timing of INR change',
      'Distinguish an interaction from a presumed administration error',
    ],
    debrief:
      'A stable prescription does not guarantee stable effect. Reconcile recently started medicines and interpret the direction of the clinical and laboratory changes together.',
    references: [ref.coTrimoxazole],
  },
  {
    key: 'apixaban-bleeding-normal-inr',
    topic: 'Bleeding assessment during apixaban therapy',
    scenario:
      'A client taking apixaban develops dark stools and dizziness over two days. Hemoglobin falls from 12.8 to 9.2 g/dL, while the INR is 1.1. The client took the morning dose and reports no missed tablets. The nurse is preparing an urgent bleeding assessment handoff.',
    cues: [
      'Apixaban taken that morning',
      'Dark stools with dizziness',
      'Hemoglobin falls from 12.8 to 9.2 g/dL',
      'Current INR 1.1',
    ],
    question:
      'How should the nurse interpret the normal INR alongside the other findings?',
    answer: [
      'The INR does not exclude an apixaban effect, and the bleeding pattern remains concerning.',
      'INR is not a reliable measure of apixaban anticoagulant activity. Melena, symptoms and a substantial hemoglobin decline support urgent assessment regardless of this INR; specialized testing, if indicated, requires appropriate local interpretation.',
    ],
    wrong: [
      [
        'The INR suggests little anticoagulant exposure, so the hemoglobin fall probably has another cause.',
        'A normal INR cannot quantify apixaban exposure. Attributing the decline elsewhere from that test risks missing clinically important bleeding.',
        'INR is commonly used to monitor a different oral anticoagulant.',
        'cue_misinterpretation',
      ],
      [
        'The recent dose is unlikely to matter because the INR is within the laboratory reference interval.',
        'The assay limitation persists after a recent dose. Medication timing contributes to assessment even when INR is normal.',
        'A result inside the reference interval can appear reassuring.',
        'premature_closure',
      ],
      [
        'The hemoglobin trend should be confirmed after the next dose before linking it to anticoagulation.',
        'Repeat testing may be useful, but current symptoms and melena warrant prompt escalation and clarification of further doses. Another exposure is not needed to establish concern.',
        'Repeat samples can identify laboratory variation.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Identify what the coagulation test can and cannot measure',
      'Integrate symptoms and the serial hemoglobin decline',
    ],
    debrief:
      'Match the test to the medicine. A reassuring number from the wrong monitoring system cannot outweigh evidence of bleeding.',
    references: [ref.apixaban],
    sources: ['apixabanLabel'],
  },
  {
    key: 'heparin-platelet-relative-fall',
    topic: 'Relative platelet decline during heparin exposure',
    scenario:
      'A client has received unfractionated heparin for seven days after major surgery. Platelets have fallen from 340 to 150 × 10^9/L. Today the client reports new unilateral calf pain and swelling. There is no overt bleeding, and the nurse is comparing possible explanations before the urgent team review.',
    cues: [
      'Seven days of heparin exposure',
      'Platelet fall from 340 to 150 × 10^9/L',
      'New unilateral calf pain and swelling',
      'No overt bleeding',
    ],
    question:
      'Which interpretation best accounts for both the platelet trend and the new limb findings?',
    answer: [
      'A heparin-related immune reaction with thrombosis needs urgent assessment despite the near-normal platelet count.',
      'A fall exceeding 50% in the typical exposure window plus possible thrombosis raises concern for HIT. The absolute count can remain near normal, and the complication is prothrombotic rather than simply a bleeding disorder; use the local urgent pathway.',
    ],
    wrong: [
      [
        'Postoperative dilution is the stronger explanation because the platelet count remains near the reference interval.',
        'The large relative decline, timing and new unilateral symptoms need consideration together. An isolated absolute count does not establish benign dilution.',
        'Postoperative changes commonly lower platelet counts.',
        'outdated_data',
      ],
      [
        'Excess heparin effect is causing platelet consumption through occult bleeding into the affected calf.',
        'Bleeding remains an assessment consideration, but HIT can produce thrombosis without excessive anticoagulant effect. This explanation overlooks the characteristic exposure and platelet pattern.',
        'Anticoagulant treatment can cause concealed bleeding.',
        'cue_misinterpretation',
      ],
      [
        'An ordinary postoperative clot unrelated to heparin is the leading explanation for both changes.',
        'Surgery is a thrombotic risk, but separating the clot symptoms from the marked platelet decline misses a potentially connected drug reaction.',
        'Surgery and reduced mobility increase venous thrombosis risk.',
        'premature_closure',
      ],
    ],
    reasoning: [
      'Calculate the relative rather than absolute platelet change',
      'Connect timing and new thrombosis symptoms to a drug-related mechanism',
    ],
    debrief:
      'A result can be within a reference interval and still represent a dangerous change. Report baseline, percentage fall, exposure dates and suspected thrombosis together.',
    references: [ref.hit],
  },
  {
    key: 'levothyroxine-iron-coadministration',
    topic: 'Reduced replacement response after adding iron',
    scenario:
      'A client has taken an unchanged levothyroxine dose with stable thyroid results for a year. Ferrous sulfate was added six weeks ago, and both tablets are now taken together each morning. Fatigue and cold intolerance have returned, with TSH above the laboratory interval and free T4 lower than before. The client’s pill count and history support regular use of both medicines.',
    cues: [
      'Previously stable levothyroxine replacement',
      'Ferrous sulfate started six weeks ago and taken at the same time',
      'Fatigue and cold intolerance with higher TSH and lower free T4',
      'History and pill count support regular dosing',
    ],
    question:
      'Which explanation best connects the new medicine routine with the changed response?',
    answer: [
      'Iron may be reducing levothyroxine absorption even though the client is taking the prescribed doses.',
      'Ferrous sulfate can bind levothyroxine and reduce absorption. The timing and biochemical trend support reviewing administration separation with the pharmacist or prescriber rather than assuming nonadherence or increasing the dose without checking the routine.',
    ],
    wrong: [
      [
        'Iron is increasing levothyroxine clearance through the kidneys, producing a lower active concentration.',
        'The recognized interaction is reduced gastrointestinal absorption, not increased renal elimination. Identifying the mechanism matters because a timing change may be part of the authorized plan.',
        'A new medicine can reduce another medicine’s exposure through faster elimination.',
        'cue_misinterpretation',
      ],
      [
        'The unchanged prescription makes missed levothyroxine doses the strongest explanation for the thyroid trend.',
        'Missed doses can reduce replacement effect, but regular use is supported and the newly combined administration provides a specific interaction to investigate.',
        'Poor adherence is a common cause of an unexpected treatment response.',
        'premature_closure',
      ],
      [
        'The thyroid trend most likely reflects a short-lived iron treatment effect unrelated to levothyroxine exposure.',
        'The exposure timeline and known absorption interaction make separation of the findings unsafe. New thyroid abnormalities after six weeks deserve medication-routine review.',
        'Fatigue can persist while iron-deficiency treatment takes effect.',
        'outdated_data',
      ],
    ],
    reasoning: [
      'Compare the new administration routine with the delayed thyroid-response trend',
      'Distinguish impaired absorption from missed doses or increased elimination',
    ],
    debrief:
      'Ask how medicines are taken together, not just whether they are taken. A correct dose can have a reduced effect when a new product changes absorption.',
    references: [
      'https://dailymed.nlm.nih.gov/dailymed/getFile.cfm?setid=686ba2cf-7651-44de-9b4d-eeaaf2a0e364&type=pdf',
    ],
  },
  {
    key: 'allopurinol-rash-systemic-change',
    topic: 'New rash with systemic findings after allopurinol',
    scenario:
      'A client started allopurinol three weeks ago for gout prevention. A new widespread rash now accompanies fever and facial puffiness. Eosinophils are elevated and creatinine has risen from the client’s baseline. No other new medicine is identified, and the nurse is arranging urgent assessment before another dose.',
    cues: [
      'Allopurinol started three weeks earlier',
      'New widespread rash with fever',
      'Facial puffiness and eosinophilia',
      'New creatinine rise with no other identified new medicine',
    ],
    question:
      'Which explanation best accounts for the combination that needs urgent review?',
    answer: [
      'A serious allopurinol-associated hypersensitivity reaction may be involving both skin and internal organs.',
      'Allopurinol can cause serious hypersensitivity reactions, including DRESS. Rash with systemic and renal findings needs urgent assessment and medication safety action under the local pathway; the exact syndrome requires clinical evaluation rather than a rash-only label.',
    ],
    wrong: [
      [
        'An uncomplicated drug rash is the stronger explanation because several weeks have passed since initiation.',
        'Delayed onset does not make a serious reaction unlikely. Fever, eosinophilia, facial change and renal deterioration extend concern beyond an isolated benign rash.',
        'Some mild drug eruptions develop after a medicine has been taken for days or weeks.',
        'premature_closure',
      ],
      [
        'A gout-related inflammatory response better explains the fever and kidney change than the new medicine.',
        'The supplied presentation emphasizes widespread rash, facial swelling and eosinophilia, not a new inflamed joint. The exposure and multisystem pattern require medication-related assessment.',
        'Gout and renal impairment often coexist and can produce inflammatory findings.',
        'cue_misinterpretation',
      ],
      [
        'An isolated kidney problem with secondary skin irritation best explains the current findings.',
        'Separating the organ findings loses the timing and systemic hypersensitivity pattern. An isolated renal explanation does not adequately integrate the new rash, fever and eosinophilia.',
        'Kidney dysfunction can coexist with itching and skin complaints.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Connect delayed medicine exposure with a multisystem hypersensitivity pattern',
      'Distinguish a systemic adverse reaction from an isolated skin complaint',
    ],
    debrief:
      'A new rash becomes a different safety problem when fever or organ dysfunction accompanies it. Use the timeline and connected systems to frame the urgent handoff.',
    references: [
      'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=5d330416-4289-762e-e063-6294a90a532e',
    ],
  },
  {
    key: 'cefepime-neurologic-change',
    topic: 'New neurologic findings during cefepime treatment',
    scenario:
      'A client receiving cefepime for pneumonia has less fever and a lower oxygen requirement. Over four days, estimated renal function declines substantially without a documented dose reassessment. The client is now confused and has new brief muscle jerks in both arms. Bedside glucose is 108 mg/dL, and the nurse is organizing urgent neurologic and medication review.',
    cues: [
      'Cefepime exposure with declining renal function',
      'No documented dose reassessment',
      'Improving infection observations',
      'New confusion and bilateral muscle jerks with glucose 108 mg/dL',
    ],
    question:
      'Which explanation should be included prominently in the differential discussed with the team?',
    answer: [
      'Cefepime accumulation with possible neurotoxicity during renal decline.',
      'Cefepime is renally cleared and can cause encephalopathy, myoclonus or seizures, especially with impaired clearance. Improving infection findings do not prove the cause, but strengthen the need to assess medication-related deterioration alongside other neurologic causes.',
    ],
    wrong: [
      [
        'Persistent infection-related delirium with no important contribution from the antibiotic regimen.',
        'Delirium has many causes, but this interpretation discounts the new renal risk and myoclonus during cefepime exposure.',
        'Infection and hospitalization frequently cause delirium.',
        'premature_closure',
      ],
      [
        'Symptomatic hypoglycemia despite the bedside glucose being within the expected range.',
        'The supplied current glucose does not support hypoglycemia as the explanation. Recheck if clinically indicated while assessing the more coherent renal-drug pattern.',
        'Altered behavior and muscle jerks can occur with hypoglycemia.',
        'cue_misinterpretation',
      ],
      [
        'An expected recovery fluctuation as temperature and respiratory function return toward baseline.',
        'New confusion and muscle jerks represent neurologic deterioration, not evidence of uncomplicated recovery. Favorable respiratory findings do not explain them.',
        'Delirium can fluctuate during recovery from infection.',
        'outdated_data',
      ],
    ],
    reasoning: [
      'Compare improvement in infection with deterioration in neurologic function',
      'Link changing clearance to a recognized antibiotic adverse effect',
    ],
    debrief:
      'Improvement in the original illness does not make new deterioration benign. Review how changing organ function affects the current regimen.',
    references: [ref.cefepime],
    sources: ['aki'],
  },
  {
    key: 'sglt2-postfasting-acidosis',
    topic: 'Ketosis with modest glucose during SGLT2 treatment',
    scenario:
      'A client taking ertugliflozin has eaten very little during a gastrointestinal illness. Today the client has abdominal pain and deep rapid breathing. Glucose is 174 mg/dL, blood ketones are elevated and venous pH is 7.24. The client assumes ketoacidosis is unlikely because the glucose is below previous high readings.',
    cues: [
      'SGLT2 inhibitor exposure with reduced intake',
      'Abdominal pain and deep rapid breathing',
      'Elevated blood ketones',
      'Glucose 174 mg/dL with pH 7.24',
    ],
    question: 'Which interpretation should guide the urgent handoff?',
    answer: [
      'Ketoacidosis remains a concern because this medicine can lower glucose while ketosis and acidosis develop.',
      'SGLT2-mediated urinary glucose loss can blunt hyperglycemia despite significant ketoacidosis. The ketones, acidemia and clinical pattern require urgent assessment; a modest glucose result does not exclude this emergency.',
    ],
    wrong: [
      [
        'The glucose concentration favors uncomplicated fasting ketosis over a medication-related emergency.',
        'Fasting can cause ketosis, but marked acidemia with symptoms during SGLT2 therapy needs urgent evaluation rather than reassurance from glucose.',
        'Reduced intake is a common cause of ketone production.',
        'premature_closure',
      ],
      [
        'Rapid breathing is causing the low pH, with incidental ketones from reduced food intake.',
        'Hyperventilation generally lowers carbon dioxide and compensates for metabolic acidosis. It does not explain the supplied low pH as a primary respiratory alkalosis.',
        'Breathing pattern changes can affect blood pH.',
        'cue_misinterpretation',
      ],
      [
        'The current glucose suggests recovery from ketoacidosis and reduces the urgency of the ketone result.',
        'There is no supplied previous treated ketoacidosis or improving acid-base trend. The current acidemia and symptoms remain concerning.',
        'Glucose often falls during effective treatment of hyperglycemic emergencies.',
        'outdated_data',
      ],
    ],
    reasoning: [
      'Connect SGLT2 glucose loss with a misleading glucose result',
      'Integrate ketones, pH and symptoms rather than glucose alone',
    ],
    debrief:
      'A familiar diagnostic shortcut can fail when a medicine changes the usual presentation. Read glucose alongside ketones and acid-base findings.',
    references: [ref.sglt2],
  },
  {
    key: 'metformin-acidosis-aki',
    topic: 'Metformin exposure during acute kidney injury',
    scenario:
      'A client continues metformin during three days of vomiting and markedly reduced urine output. Creatinine rises from 0.9 to 3.1 mg/dL. The client is now tachypneic, lactate is 7 mmol/L and venous pH is 7.19. The team is evaluating dehydration, infection and medication-related contributors together.',
    cues: [
      'Metformin continued during vomiting',
      'Markedly reduced urine output with creatinine rise',
      'Lactate 7 mmol/L with pH 7.19',
      'Concurrent assessment for infection and hypoperfusion',
    ],
    question:
      'Which statement best describes the medication-related concern without overstating the cause?',
    answer: [
      'Reduced metformin elimination may contribute to the acidosis, while other causes still need urgent assessment.',
      'Acute renal impairment increases metformin accumulation risk. Severe lactic acidosis can have several contributors, including hypoperfusion or infection; identify the exposure promptly without claiming a drug level or mechanism that has not been established.',
    ],
    wrong: [
      [
        'The lactate proves metformin is the cause, so the infection and circulation assessments can be deprioritized.',
        'Lactate is not drug-specific. Prematurely assigning the entire acidosis to metformin risks missing coexisting shock or infection.',
        'Metformin-associated lactic acidosis is a recognized serious adverse effect.',
        'premature_closure',
      ],
      [
        'Vomiting reduces oral absorption enough that continued metformin use is unlikely to affect the acid-base problem.',
        'Reduced intake does not establish absent absorption or safe exposure. The documented renal decline increases concern about elimination.',
        'Gastrointestinal illness can reduce medication intake and absorption.',
        'cue_misinterpretation',
      ],
      [
        'The creatinine rise is a separate problem because metformin safety depends chiefly on the prescribed daily amount.',
        'Renal elimination is central to safe metformin use. The same dose may become unsafe during acute kidney injury.',
        'No extra metformin dose or prescribing change has been reported.',
        'outdated_data',
      ],
    ],
    reasoning: [
      'Link renal elimination with accumulation risk',
      'Preserve competing explanations for severe lactic acidosis',
    ],
    debrief:
      'A sound handoff states the medication risk and the uncertainty. It supports parallel assessment rather than replacing one unproven diagnosis with another.',
    references: [ref.metformin],
    sources: ['aki'],
  },
  {
    key: 'insulin-pen-cross-client-exposure',
    topic: 'Cross-client exposure from an insulin pen',
    scenario:
      'A nurse discovers that the insulin pen selected for one client is labeled for another client. The pen was used yesterday, but a new needle has been attached today. Both clients use the same insulin formulation and prescribed strength. No dose has yet been given, and the nurse is reviewing why the pen must be replaced rather than relabeled.',
    cues: [
      'Pen carries another client’s identifier',
      'Reservoir was used for that client previously',
      'A fresh needle has been attached',
      'Same insulin formulation and strength but no dose yet administered',
    ],
    question:
      'Which explanation best identifies the remaining risk despite the fresh needle?',
    answer: [
      'Blood contamination can remain inside a used pen, so matching insulin and a fresh needle do not make cross-client use safe.',
      'Blood can enter the pen reservoir during use. Changing the needle does not remove potential internal contamination; obtain the correct dedicated pen and follow the local medication-safety process before administration.',
    ],
    wrong: [
      [
        'The risk is mainly the old identifier, because replacing the needle removes the contaminated components.',
        'The reservoir, not just the needle surface, may be contaminated. Relabeling does not convert a previously used pen into a safe device for another client.',
        'A new sterile needle removes one obvious route of cross-contamination.',
        'cue_misinterpretation',
      ],
      [
        'The main concern is an unknown insulin dose, so verifying the current dose would make the selected pen acceptable.',
        'Dose verification is necessary but does not solve cross-client contamination. The device must remain dedicated to its intended individual.',
        'The formulation and strength match the intended prescription.',
        'premature_closure',
      ],
      [
        'The medicine preservative is expected to control internal contamination, making the fresh needle the decisive safety check.',
        'Preservative does not establish protection against bloodborne pathogen transmission from a shared pen. The original client-specific use restriction remains necessary.',
        'Some multidose medicine containers contain preservatives.',
        'cue_misinterpretation',
      ],
    ],
    reasoning: [
      'Separate needle sterility from potential reservoir contamination',
      'Recognize that formulation matching does not address an infection-control hazard',
    ],
    debrief:
      'A device safety check is broader than matching the drug and dose. Inspect the actual client assignment and prior use of the equipment that will deliver it.',
    references: ['https://www.cdc.gov/injection-safety/hcp/infection-control/'],
  },
  {
    key: 'steroid-interruption-hypotension',
    topic: 'Glucocorticoid interruption during acute illness',
    scenario:
      'A client has taken daily prednisolone for several months. A refill problem led to three missed days, followed by a febrile illness. Today the client is vomiting, profoundly weak and hypotensive at 84/50 mmHg. Glucose is 62 mg/dL, and emergency assessment is underway.',
    cues: [
      'Several months of daily glucocorticoid use',
      'Three missed days before acute illness',
      'Vomiting and hypotension',
      'Glucose 62 mg/dL with profound weakness',
    ],
    question:
      'Which medication history most directly changes the interpretation of this deterioration?',
    answer: [
      'Long-term glucocorticoid suppression may leave an inadequate cortisol response after abrupt interruption.',
      'Prolonged glucocorticoid use can suppress the hypothalamic-pituitary-adrenal response. Abrupt interruption during illness adds concern for adrenal crisis, requiring urgent treatment pathways alongside evaluation for infection and other causes of shock.',
    ],
    wrong: [
      [
        'Stopping prednisolone should restore normal cortisol rapidly, making an adrenal contribution less likely.',
        'Suppressed endogenous cortisol production may not recover rapidly. Acute illness increases demand at precisely the time replacement exposure has stopped.',
        'Stopping a suppressive medicine may be mistaken for immediate physiologic recovery.',
        'cue_misinterpretation',
      ],
      [
        'The low glucose suggests excessive glucocorticoid activity rather than a consequence of interrupted treatment.',
        'Excess glucocorticoid generally raises glucose. Low glucose with hypotension after interruption is compatible with inadequate cortisol, though not diagnostic alone.',
        'Glucocorticoids strongly affect glucose regulation.',
        'cue_misinterpretation',
      ],
      [
        'The refill gap is less relevant than the fever because medication withdrawal does not affect circulatory response.',
        'Infection can precipitate adrenal crisis in a suppressed client. The fever and refill gap may be connected contributors rather than competing explanations.',
        'Fever and hypotension strongly suggest infection-related deterioration.',
        'premature_closure',
      ],
    ],
    reasoning: [
      'Connect prolonged exposure with adrenal suppression',
      'Relate interruption and acute stress to the hemodynamic pattern',
    ],
    debrief:
      'Medication reconciliation includes omissions. A missed maintenance medicine can change the body’s ability to respond to an otherwise familiar illness.',
    references: [ref.adrenal],
  },
  {
    key: 'methotrexate-daily-label',
    topic: 'Low-dose methotrexate frequency error',
    scenario:
      'A client takes methotrexate once weekly for rheumatoid arthritis. After a care transition, the new medication list states the same tablet amount every day. The client followed that list for five days and now has painful mouth ulcers and a sore throat. The nurse is reconciling the list with the original prescription during urgent assessment.',
    cues: [
      'Original once-weekly methotrexate for rheumatoid arthritis',
      'Transition list changed frequency to daily',
      'Five consecutive daily doses',
      'New mouth ulcers and sore throat',
    ],
    question: 'Which explanation should lead the medication-safety handoff?',
    answer: [
      'A frequency error may have caused excessive methotrexate exposure with early mucosal and marrow toxicity.',
      'Low-dose methotrexate for inflammatory disease is usually weekly. Daily use can cause serious toxicity; oral ulcers and infection symptoms warrant urgent specialist assessment and clarification of further doses rather than routine symptom management.',
    ],
    wrong: [
      [
        'A rheumatoid flare is the stronger explanation because the tablet strength did not change.',
        'The total exposure changed markedly through frequency even though tablet strength stayed constant. A flare does not account for the documented dosing discrepancy.',
        'The medicine and strength are familiar maintenance treatment.',
        'outdated_data',
      ],
      [
        'An isolated viral sore throat is more likely because mouth ulcers commonly occur during illness.',
        'Viral illness remains possible, but the clear frequency error plus mucosal symptoms demands urgent toxicity evaluation.',
        'Sore throat and mouth ulcers can have infectious causes.',
        'premature_closure',
      ],
      [
        'Reduced folate intake during the transition explains the symptoms without a meaningful dose error.',
        'Folate status can influence adverse effects, but it does not negate the documented fivefold weekly dosing exposure. The frequency discrepancy is the central safety signal.',
        'Methotrexate adverse effects are associated with folate pathways.',
        'cue_misinterpretation',
      ],
    ],
    reasoning: [
      'Compare intended frequency with actual total exposure',
      'Link mucosal symptoms and sore throat to a potentially serious dosing error',
    ],
    debrief:
      'Reconcile frequency and indication, not just medicine name and tablet strength. Transition errors can multiply a dose without changing the label strength.',
    references: [ref.methotrexate],
  },
  {
    key: 'methotrexate-trimethoprim-cytopenia',
    topic: 'Antifolate interaction during methotrexate therapy',
    scenario:
      'A client on weekly methotrexate starts trimethoprim-sulfamethoxazole at an urgent-care visit. One week later the client has mouth ulcers and unusual bruising. The blood count shows new neutropenia and thrombocytopenia. The client confirms that methotrexate was taken weekly rather than daily.',
    cues: [
      'Weekly methotrexate use confirmed',
      'New trimethoprim-sulfamethoxazole exposure',
      'Mouth ulcers and unusual bruising',
      'New neutropenia and thrombocytopenia',
    ],
    question: 'Which mechanism best explains the new pattern?',
    answer: [
      'The combined antifolate effects and interaction may have increased methotrexate-related marrow toxicity.',
      'Trimethoprim or co-trimoxazole with methotrexate can cause severe marrow suppression. Correct weekly dosing does not prevent an interaction; the mucosal findings and falling cell lines require urgent assessment and medicine review.',
    ],
    wrong: [
      [
        'The weekly schedule excludes methotrexate-related toxicity, making immune thrombocytopenia the stronger explanation.',
        'Weekly dosing excludes one error, not interaction-related toxicity. A platelet-specific disorder also does not integrate neutropenia and mucosal change.',
        'Daily rather than weekly use is a well-known methotrexate error.',
        'premature_closure',
      ],
      [
        'The antibiotic has reduced methotrexate activity, allowing inflammatory disease to suppress the blood count.',
        'The important recognized interaction increases toxicity risk rather than providing protection from methotrexate effects. The new temporal pattern needs medication review.',
        'A new medicine can reduce the effect of another through an interaction.',
        'cue_misinterpretation',
      ],
      [
        'The blood-count changes are an expected short-term infection response without a medication contribution.',
        'Infection can affect counts, but new multilineage cytopenia with oral ulcers during this high-risk combination cannot be presumed benign.',
        'Acute infections can transiently affect circulating blood cells.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Connect an added antifolate medicine with toxicity despite correct dosing',
      'Interpret changes across more than one blood-cell line',
    ],
    debrief:
      'A correct administration record does not exclude medication harm. Ask whether a new prescription changes the safety of an established regimen.',
    references: [ref.methotrexate],
  },
  {
    key: 'gabapentin-opioid-supplemental-oxygen',
    topic: 'Combined sedative effects with supplemental oxygen',
    scenario:
      'A postoperative client receives prescribed oxycodone after a gabapentin dose. An hour later the client is difficult to keep awake and breathing shallowly at 8 breaths/min. Oxygen saturation is 97% on supplemental oxygen. The nurse calls for urgent assistance and assesses airway and breathing within scope of practice.',
    cues: [
      'Recent gabapentin and oxycodone exposure',
      'New difficulty sustaining wakefulness',
      'Shallow breathing at 8 breaths/min',
      'SpO₂ 97% on supplemental oxygen',
    ],
    question:
      'Which interpretation best explains the apparent mismatch between saturation and bedside assessment?',
    answer: [
      'Combined central nervous system depression may be impairing ventilation while oxygen maintains saturation.',
      'Gabapentinoids with opioids increase respiratory-depression risk. Supplemental oxygen can preserve saturation despite reduced ventilation, so sedation and respiratory depth/rate remain important evidence of danger.',
    ],
    wrong: [
      [
        'The saturation indicates preserved ventilation, making ordinary postoperative sleep the stronger explanation.',
        'Oximetry estimates oxygenation, not carbon dioxide clearance. Marked sedation and shallow bradypnea are not explained away by supplemental-oxygen saturation.',
        'A normal saturation is often used as a shorthand for respiratory stability.',
        'cue_misinterpretation',
      ],
      [
        'Gabapentin is unlikely to contribute because respiratory effects are confined to the opioid component.',
        'The combination can have additive respiratory effects. Attributing risk to one agent misses a recognized interaction and may undermine later regimen review.',
        'Opioids are a familiar cause of postoperative respiratory depression.',
        'premature_closure',
      ],
      [
        'The low respiratory rate is balanced by oxygen therapy and does not imply reduced minute ventilation.',
        'Oxygen delivery does not replace tidal volume or respiratory frequency. Shallow, slow breathing can markedly reduce ventilation despite adequate oxygen saturation.',
        'Supplemental oxygen is an appropriate part of respiratory support in some contexts.',
        'cue_misinterpretation',
      ],
    ],
    reasoning: [
      'Integrate additive drug effects with a new sedation pattern',
      'Separate oxygenation from ventilation when interpreting monitoring',
    ],
    debrief:
      'Assess the person as well as the monitor. Normal oxygen saturation on oxygen is compatible with dangerous hypoventilation.',
    references: [ref.gabapentin],
    sources: ['opioidSafety'],
  },
  {
    key: 'lisinopril-tongue-no-rash',
    topic: 'Tongue swelling during long-term ACE inhibitor use',
    scenario:
      'A client who has taken lisinopril for years develops new tongue swelling and a muffled voice. There is no urticaria and the client reports no new food or medicine. Breathing is becoming noisy despite a normal oxygen saturation. Emergency airway assessment and support are being organized.',
    cues: [
      'Long-term lisinopril exposure',
      'New tongue swelling and muffled voice',
      'No urticaria or new exposure reported',
      'Increasing noisy breathing despite normal saturation',
    ],
    question:
      'Which explanation remains important despite the long treatment history and absent rash?',
    answer: [
      'ACE inhibitor-associated angioedema can occur after prolonged use and threaten the airway without urticaria.',
      'ACE inhibitor angioedema may occur at any time during treatment and can involve the tongue or larynx. A normal saturation or absence of hives does not establish airway safety; prompt emergency airway care and medication review are essential.',
    ],
    wrong: [
      [
        'A new contact allergy is more likely because medication reactions occur soon after the first dose.',
        'The onset can be delayed for years with ACE inhibitors. Absence of a new exposure does not exclude a medication-related cause.',
        'Many immediate hypersensitivity reactions occur shortly after an exposure.',
        'outdated_data',
      ],
      [
        'Anxiety-related throat tightness is favored because saturation remains normal and no rash is visible.',
        'Visible tongue swelling, altered voice and noisy breathing provide objective airway warning signs. Saturation can remain normal before obstruction progresses.',
        'Anxiety can cause throat tightness with preserved oxygenation.',
        'premature_closure',
      ],
      [
        'Fluid retention from hypertension better explains swelling because the medicine has been tolerated previously.',
        'Localized tongue swelling with voice change is not the usual dependent edema pattern. Previous tolerance does not exclude ACE inhibitor angioedema.',
        'Swelling can be associated with cardiovascular disease and fluid retention.',
        'cue_misinterpretation',
      ],
    ],
    reasoning: [
      'Distinguish previous tolerance from exclusion of delayed adverse effects',
      'Integrate localized swelling and voice change as an airway pattern',
    ],
    debrief:
      'Timing rules vary by adverse effect. Describe objective airway changes rather than waiting for rash, hypoxemia or a newly started medicine.',
    references: [ref.lisinopril],
  },
  {
    key: 'gentamicin-tinnitus-output',
    topic: 'Auditory and renal changes during aminoglycoside therapy',
    scenario:
      'A client receiving gentamicin reports new ringing in both ears and imbalance. Urine output has declined and creatinine rises from 1.0 to 1.8 mg/dL over two days. The infection temperature trend is improving. The next dose is scheduled while pharmacy and the prescriber reassess the regimen.',
    cues: [
      'Gentamicin exposure',
      'New tinnitus and imbalance',
      'Declining urine output with rising creatinine',
      'Improving temperature during infection treatment',
    ],
    question:
      'Which interpretation best connects the new renal and sensory findings?',
    answer: [
      'Possible gentamicin nephrotoxicity and ototoxicity require prompt assessment of ongoing exposure.',
      'Aminoglycosides can injure the kidneys and auditory or vestibular system. Renal decline can further increase exposure, while improving infection markers do not establish drug safety; clarify the due dose under the local pathway.',
    ],
    wrong: [
      [
        'The improving infection trend makes transient dehydration a sufficient explanation for both new changes.',
        'Dehydration can worsen renal function, but does not safely account for new tinnitus during an ototoxic medicine. Both toxicity and other causes need assessment.',
        'Acute illness and reduced intake can impair kidney perfusion.',
        'premature_closure',
      ],
      [
        'An independent vestibular problem explains the ear symptoms, while the kidney change reflects the acute illness.',
        'A separate vestibular disorder remains possible, but new auditory and balance symptoms during gentamicin exposure with renal decline require assessment for a linked toxicity before treating them as unrelated.',
        'Vestibular illness and acute-illness kidney dysfunction can coexist without a shared medication cause.',
        'cue_misinterpretation',
      ],
      [
        'The unchanged prescribed dose is reassuring until a measured concentration confirms accumulation.',
        'A concentration may help guide management, but symptoms and renal change already justify prompt review. A normal or unavailable level cannot erase clinical toxicity concerns.',
        'Aminoglycoside dosing often uses measured concentrations.',
        'outdated_data',
      ],
    ],
    reasoning: [
      'Connect organ-specific adverse effects to a shared exposure',
      'Recognize the feedback between renal injury and drug accumulation',
    ],
    debrief:
      'Treatment benefit and treatment harm can coexist. New sensory symptoms deserve attention even when the original infection is improving.',
    references: [ref.gentamicin],
    sources: ['aki'],
  },
  {
    key: 'vancomycin-rate-related-flushing',
    topic: 'Infusion timing and an acute vancomycin reaction',
    scenario:
      'A client develops facial and upper-body flushing with itching shortly after vancomycin begins. The pump history shows the infusion ran much faster than prescribed. Blood pressure remains at baseline and there is no wheeze, tongue swelling or voice change at the current assessment. The nurse stops the infusion and reassesses while contacting the team.',
    cues: [
      'Flushing and itching begin during vancomycin',
      'Pump rate faster than prescribed',
      'Blood pressure remains at baseline',
      'No current wheeze, tongue swelling or voice change',
    ],
    question:
      'Which explanation is best supported while the nurse continues to watch for deterioration?',
    answer: [
      'A rate-related vancomycin infusion reaction is plausible, while evolving anaphylaxis still needs surveillance.',
      'A rapid vancomycin infusion can cause histamine-mediated flushing and itching. The current findings favor an infusion reaction but do not justify ignoring new airway or circulatory signs; document the observed reaction rather than inventing a confirmed allergy mechanism.',
    ],
    wrong: [
      [
        'The skin changes establish an IgE-mediated allergy requiring the same explanation for every future exposure.',
        'Skin symptoms overlap between mechanisms. The rate error and stable airway/circulation favor an infusion reaction, while definitive allergy classification requires assessment.',
        'Immediate itching and flushing can occur in an allergic reaction.',
        'premature_closure',
      ],
      [
        'Inflammatory flushing from the underlying infection is the leading explanation while airway and circulation remain stable.',
        'Infection can cause flushing, but the abrupt itching and upper-body flushing during an excessive infusion rate provide a more direct explanation for this new episode. Continue reassessment because a stable initial airway and pressure do not rule out progression.',
        'Infection itself can produce flushing and temperature change.',
        'cue_misinterpretation',
      ],
      [
        'The stable blood pressure makes the itching an expected effect that needs no change in the medication plan.',
        'A stable pressure does not make an administration-rate error or acute reaction acceptable. The event requires reassessment and an authorized plan before further exposure.',
        'The assessment does not currently show circulatory collapse.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Relate onset and infusion rate to the reaction pattern',
      'Distinguish the current leading explanation from certainty about allergy mechanism',
    ],
    debrief:
      'Describe what happened, when it happened and the actual infusion rate. Preserve surveillance for anaphylaxis without labeling every infusion reaction as the same mechanism.',
    references: [ref.vancomycin],
  },
  {
    key: 'phenytoin-low-albumin',
    topic: 'Total phenytoin concentration with hypoalbuminemia',
    scenario:
      'A client on phenytoin develops new nystagmus and an unsteady gait. Total phenytoin is 14 mg/L, within the laboratory treatment interval of 10–20 mg/L. Albumin has fallen to 2.0 g/dL during critical illness. The nurse requests review rather than assuming that the total result rules out toxicity.',
    cues: [
      'Phenytoin exposure',
      'New nystagmus and gait instability',
      'Total concentration 14 mg/L within stated interval',
      'Albumin 2.0 g/dL',
    ],
    question:
      'Which explanation best reconciles the symptoms with the total concentration?',
    answer: [
      'Reduced protein binding can increase active unbound phenytoin despite an apparently acceptable total result.',
      'Phenytoin is highly protein bound. With hypoalbuminemia, the unbound active fraction may be increased; assess clinical toxicity and seek appropriate free-level or specialist interpretation rather than relying on the total concentration alone.',
    ],
    wrong: [
      [
        'The total concentration excludes phenytoin toxicity, so vestibular disease should explain the gait change.',
        'The stated interval applies imperfectly when protein binding changes. A separate neurologic cause remains possible, but the total level does not exclude toxicity.',
        'Therapeutic ranges are commonly used to judge medication exposure.',
        'premature_closure',
      ],
      [
        'Low albumin lowers both total and active phenytoin proportionally, making under-treatment more likely.',
        'Lower binding can increase the free fraction rather than reduce both fractions proportionally. New nystagmus and ataxia require toxicity assessment, not an inferred dose increase.',
        'Low protein concentrations can reduce measured total drug levels.',
        'cue_misinterpretation',
      ],
      [
        'The symptoms primarily indicate poor seizure control because the total level is in the lower treatment range.',
        'The supplied findings are compatible with phenytoin toxicity and there is no seizure recurrence described. A dose increase based on the total alone could worsen harm.',
        'Some clients need individualized concentrations for seizure control.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Separate total concentration from pharmacologically active unbound exposure',
      'Integrate protein binding and new neurologic findings',
    ],
    debrief:
      'A treatment interval is not a stand-alone safety test. Check whether illness has changed what the assay represents.',
    references: [ref.phenytoin],
  },
  {
    key: 'ondansetron-electrolyte-qt',
    topic: 'Combined repolarization risks during antiemetic treatment',
    scenario:
      'A client with persistent vomiting has received ondansetron. Potassium is 2.8 mmol/L and magnesium is below the laboratory reference interval. Compared with the admission ECG, QTc has lengthened to 520 ms and ventricular ectopy is new. The nurse is escalating the findings before another antiemetic dose.',
    cues: [
      'Ondansetron exposure',
      'Potassium 2.8 mmol/L with low magnesium',
      'QTc increases to 520 ms',
      'New ventricular ectopy',
    ],
    question:
      'Which interpretation best explains why this combination matters?',
    answer: [
      'Drug-related QT effects and electrolyte depletion may combine to increase ventricular arrhythmia risk.',
      'Hypokalemia and hypomagnesemia increase susceptibility to QT-associated arrhythmia. New QT prolongation and ectopy during ondansetron exposure require prompt review of the medicine, rhythm and electrolyte plan rather than assessment of each finding in isolation.',
    ],
    wrong: [
      [
        'Vomiting-related electrolyte loss explains the ectopy, making the medication history less relevant.',
        'Electrolyte loss and medication effects can act together. Removing one from the interpretation misses a modifiable contributor to repolarization risk.',
        'Vomiting commonly causes electrolyte depletion and arrhythmias.',
        'premature_closure',
      ],
      [
        'The QT change mainly reflects successful nausea treatment and a slower sympathetic response.',
        'QTc is corrected for rate and marked new prolongation with ectopy is not a therapeutic endpoint. The supplied abnormalities support proarrhythmic risk.',
        'Relief of distress can change autonomic tone and heart rate.',
        'cue_misinterpretation',
      ],
      [
        'A previously acceptable admission ECG lowers the significance of the current electrolyte and rhythm changes.',
        'The admission ECG predates the new exposure and losses. The trajectory demonstrates a new risk state rather than protection from it.',
        'Baseline ECGs are used in medication-risk assessment.',
        'outdated_data',
      ],
    ],
    reasoning: [
      'Combine medication and electrolyte effects on repolarization',
      'Interpret new ectopy alongside a changing QT interval',
    ],
    debrief:
      'Some harms emerge through stacked risks. A medicine tolerated earlier may become unsafe after vomiting, electrolyte loss or a new interacting exposure.',
    references: [ref.ondansetron],
  },
  {
    key: 'acetaminophen-duplicate-products',
    topic: 'Hidden duplicate acetaminophen exposure',
    scenario:
      'A client uses prescribed hydrocodone-acetaminophen after dental surgery. The client also takes an over-the-counter cold remedy and a separate pain reliever, both containing acetaminophen. The combined label-based total exceeds each product’s recommended daily limits when used together. The client feels well and believes the different brand names mean the ingredients are different.',
    cues: [
      'Combination prescription contains acetaminophen',
      'Two additional products contain the same ingredient',
      'Combined use exceeds recommended limits',
      'No symptoms yet and brand-name misunderstanding',
    ],
    question:
      'Which interpretation best identifies the medication-safety problem?',
    answer: [
      'Duplicate active ingredients create excessive total exposure even when each product is taken as its own label directs.',
      'Acetaminophen appears in many combination products. Total exposure must include every source, and early well-being does not exclude delayed liver injury; obtain prompt poison-service or clinical guidance based on the dose and timing history.',
    ],
    wrong: [
      [
        'The lack of abdominal symptoms makes clinically important excess exposure unlikely at present.',
        'Early acetaminophen toxicity can be minimally symptomatic. The exposure history, not early comfort, determines the need for timely advice.',
        'Medication harm is often recognized by new symptoms.',
        'premature_closure',
      ],
      [
        'Different product indications reduce the overlap because cold treatment and pain treatment act separately.',
        'Indication and brand do not change the amount of the shared active ingredient reaching the body.',
        'The products were selected for different symptoms.',
        'cue_misinterpretation',
      ],
      [
        'The prescription combination should be excluded from the total because its opioid is the principal analgesic.',
        'Both ingredients contribute to medication exposure. Excluding the acetaminophen in a prescription combination undercounts the relevant total.',
        'The prescription may be discussed mainly by its opioid name.',
        'cue_misinterpretation',
      ],
    ],
    reasoning: [
      'Reconcile active ingredients across prescription and nonprescription products',
      'Separate early symptoms from the risk created by total dose',
    ],
    debrief:
      'Ask clients to show ingredient labels. Brand names, different indications and early absence of symptoms are weak safeguards against duplicate exposure.',
    references: [ref.acetaminophen],
  },
  {
    key: 'linezolid-ssri-clonus',
    topic: 'Neuromuscular change after a serotonergic interaction',
    scenario:
      'A client taking sertraline starts linezolid for a resistant infection. Within a day the client becomes agitated and sweaty with diarrhea. Examination shows new inducible ankle clonus and hyperreflexia. Temperature is 38.6°C, and the team is urgently reassessing infection and medication effects.',
    cues: [
      'Sertraline with newly started linezolid',
      'Symptoms begin within a day',
      'Agitation, sweating and diarrhea',
      'New clonus, hyperreflexia and fever',
    ],
    question:
      'Which explanation best connects the exposure and the examination findings?',
    answer: [
      'A serotonergic interaction is an important concern because autonomic changes accompany clonus and hyperreflexia.',
      'Linezolid has monoamine oxidase-inhibiting activity and can interact with serotonergic medicines. The rapid onset and neuromuscular pattern support concern for serotonin toxicity, while infection and other causes still require assessment.',
    ],
    wrong: [
      [
        'The fever establishes worsening infection as the explanation for the agitation and new reflex changes.',
        'Fever is nonspecific. New clonus and hyperreflexia after this combination require medication-toxicity assessment rather than attributing the entire pattern to infection.',
        'Infection can cause fever, sweating and altered behavior.',
        'premature_closure',
      ],
      [
        'Antidepressant withdrawal better explains the pattern because the antibiotic is treating the underlying illness.',
        'No interruption of sertraline is supplied. Starting linezolid adds an interaction risk, and clonus with autonomic findings fits toxicity better than an assumed withdrawal.',
        'Changes in antidepressant exposure can cause neurologic and gastrointestinal symptoms.',
        'cue_misinterpretation',
      ],
      [
        'Expected antibiotic gastrointestinal effects account for the presentation without a broader drug interaction.',
        'Diarrhea may be an antibiotic effect, but does not explain the new clonus, hyperreflexia and agitation as an isolated gastrointestinal reaction.',
        'Diarrhea is a familiar adverse effect of antibiotic treatment.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Connect the added monoamine oxidase-inhibiting medicine with serotonergic exposure',
      'Use the neuromuscular pattern to assess competing causes of fever and agitation',
    ],
    debrief:
      'A symptom cluster is more discriminating than fever alone. New clonus and hyperreflexia should change how the medication timeline is interpreted.',
    references: [ref.linezolid, ref.serotonin],
  },
]

const advanced: Seed[] = [
  {
    key: 'opioid-osa-wake-sleep-response',
    topic: 'Respiratory recovery that changes with sleep',
    scenario:
      'A postoperative client with known obstructive sleep apnea became unusually sedated after opioid analgesia. The team reduces opioid exposure and uses a regional analgesic technique, with pain now acceptable and awake respirations 16/min. While awake, room-air saturation is 96% and conversation is normal. When the client falls asleep, repeated obstructed breaths and brief desaturations recur until the client arouses. The prescribed home positive-airway-pressure device has not yet been re-established, and monitored care continues while the anesthesia team reviews the response.',
    cues: [
      'Known sleep apnea with recent opioid-related sedation',
      'Reduced opioid exposure and regional analgesia with acceptable pain',
      'Normal conversation and respiratory rate while awake',
      'Recurrent obstructed breaths and desaturation during sleep',
      'Home positive-airway-pressure therapy not yet re-established',
    ],
    question:
      'Which evaluation best reflects whether the revised analgesic plan has restored respiratory safety?',
    answer: [
      'Awake recovery and pain control improved, but recurring sleep-related obstruction means the respiratory safety problem remains unresolved.',
      'Wakefulness can temporarily restore airway tone and mask sleep-related vulnerability. Opioid reduction is beneficial but does not establish safe unmonitored sleep; ongoing observation and the authorized airway-pressure and analgesic plan need reassessment before de-escalation.',
    ],
    wrong: [
      [
        'Normal awake breathing and acceptable pain show the medication problem is resolved, so routine observation is now sufficient.',
        'The observed sleep-related events are current evidence against complete respiratory recovery. Assessing after waking the client can repeatedly miss the vulnerable state.',
        'The reassessment while awake shows improvement in sedation, respiratory rate and comfort.',
        'premature_closure',
      ],
      [
        'The ability to arouse confirms that each obstruction is self-correcting and has little importance for monitoring decisions.',
        'Arousal can terminate an episode without establishing safety during future sleep. Repeated events after sedative exposure require a deliberate monitoring and treatment plan.',
        'Breathing improves when the client awakens.',
        'cue_misinterpretation',
      ],
      [
        'The regional technique eliminates respiratory risk, so the sleep events should be managed separately from analgesic review.',
        'An opioid-sparing technique reduces exposure but does not erase residual drug effects or baseline sleep apnea. The airway, monitoring and pain plans remain connected.',
        'Regional analgesia can reduce the need for systemic opioids.',
        'outdated_data',
      ],
    ],
    reasoning: [
      'Compare the intended opioid-sparing response in awake and sleeping states',
      'Recognize that an aroused assessment can miss persistent airway vulnerability',
      'Anticipate recurrent obstruction when evaluating monitoring and airway-pressure needs',
    ],
    conflict:
      'Comfort and awake observations improve while obstruction recurs during sleep.',
    anticipation:
      'Report observed sleep events and verify the anesthesia-directed monitoring, positive-airway-pressure and analgesic plan before reducing observation.',
    uncertainty:
      'The pattern does not quantify residual opioid concentration or prove that every event has a single cause.',
    debrief:
      'Reassess in the state where the risk occurs. Improvement during conversation does not demonstrate safe sleep after a respiratory-depressant exposure.',
    references: [
      'https://www.apsf.org/article/opioid-induced-respiratory-depression-beyond-sleep-disordered-breathing/',
      'https://www.apsf.org/podcast/225-collaborative-guidelines-for-safe-anesthesia-in-osa/',
    ],
    sources: ['opioidSafety'],
  },
  {
    key: 'glargine-error-recurrence',
    topic: 'Initial recovery after excess long-acting insulin',
    scenario:
      'A client accidentally receives a duplicate insulin glargine dose, confirmed by the administration record. Several hours later, symptomatic hypoglycemia is treated under protocol. Glucose rises from 42 to 126 mg/dL and the client becomes alert. One hour later glucose is 84 mg/dL despite a supervised meal, while renal function is reduced from baseline. The team is deciding whether the initial response permits less frequent monitoring.',
    cues: [
      'Confirmed duplicate long-acting insulin dose',
      'Symptomatic glucose 42 mg/dL treated',
      'Initial recovery to 126 mg/dL with alertness',
      'Subsequent fall to 84 mg/dL despite food',
      'Reduced renal function during ongoing long-acting exposure',
    ],
    question: 'Which evaluation should guide the monitoring plan?',
    answer: [
      'The initial low glucose was corrected, but ongoing insulin exposure and renewed decline leave a substantial recurrence risk.',
      'Rescue carbohydrate treats the low concentration, not the remaining insulin depot. Long-acting exposure and impaired clearance can sustain risk after apparent recovery; the downward trend supports continued close monitoring and an individualized treatment plan.',
    ],
    wrong: [
      [
        'The return of alertness shows that the excess dose has been neutralized, supporting routine glucose checks.',
        'Alertness shows response to glucose correction, not elimination or neutralization of the long-acting insulin. Renewed decline contradicts resolution.',
        'Mental-status recovery is an important response to hypoglycemia treatment.',
        'premature_closure',
      ],
      [
        'The current value is above 70 mg/dL, so the earlier duplicate dose no longer determines the monitoring intensity.',
        'The current threshold does not describe the remaining duration of exposure or the falling trajectory. The administration error remains relevant.',
        'The latest reading does not meet the common biochemical hypoglycemia threshold.',
        'outdated_data',
      ],
      [
        'Food has replaced the missing carbohydrate, making poor absorption the leading explanation for any later decline.',
        'No malabsorption is supplied. Persistent insulin action after an excessive basal dose is a direct explanation that the plan must anticipate.',
        'Eating often helps prevent recurrent hypoglycemia after a missed meal.',
        'cue_misinterpretation',
      ],
    ],
    reasoning: [
      'Distinguish rescue response from removal of the causative exposure',
      'Interpret renewed decline despite intake in the context of long-acting insulin',
      'Anticipate recurrent hypoglycemia and continued monitoring needs',
    ],
    conflict:
      'The client looks recovered while glucose is again falling during prolonged drug action.',
    anticipation:
      'Reassess glucose at the locally directed frequency and maintain a plan for recurrent low values through the residual exposure period.',
    uncertainty:
      'A single normal glucose cannot establish how long the excess dose will remain clinically active.',
    debrief:
      'Judge recovery against the duration of the exposure. A short-lived rescue response is insufficient evidence that a long-acting medication error is over.',
    references: [
      'https://dailymed.awsprod.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=0ad21db3-2b1c-4ed9-a687-bdd6a74d0aae&type=display',
    ],
    sources: ['insulinSafety'],
  },
  {
    key: 'warfarin-reversal-ongoing-loss',
    topic: 'Laboratory correction versus control of bleeding',
    scenario:
      'A client with warfarin-associated gastrointestinal bleeding receives the prescribed reversal treatment and resuscitation. INR falls from 6.2 to 1.4. Over the next hour the client passes more maroon stool and develops increasing dizziness, with blood pressure falling from 110/68 to 90/54 mmHg. Heart rate rises from 92 to 118 beats/min and hemoglobin continues to fall on repeat testing. The team is evaluating the response before arranging the next level of care.',
    cues: [
      'Warfarin-associated gastrointestinal bleeding treated with reversal',
      'INR improves from 6.2 to 1.4',
      'Further maroon stool and worsening dizziness',
      'Falling blood pressure with rising pulse',
      'Continued hemoglobin decline',
    ],
    question: 'Which evaluation is best supported by the combined response?',
    answer: [
      'Anticoagulant reversal has improved the INR, but the clinical pattern still suggests uncontrolled bleeding and impaired perfusion.',
      'Correcting coagulation does not guarantee control of the bleeding source. Further blood loss, hemodynamic decline and symptoms require urgent escalation and continued resuscitation and source-control assessment, even though the reversal endpoint improved.',
    ],
    wrong: [
      [
        'The improved INR establishes effective bleeding control, with stool findings reflecting blood already in the bowel.',
        'Old blood can pass after hemostasis, but worsening hemodynamics and ongoing hemoglobin decline prevent that reassuring conclusion.',
        'Residual intestinal blood can persist after a gastrointestinal bleed stops.',
        'premature_closure',
      ],
      [
        'The falling hemoglobin is most likely dilution, so the normalized INR is the stronger indicator of recovery.',
        'Dilution may contribute after fluids, but does not safely explain new stool loss, tachycardia, hypotension and dizziness as a benign pattern.',
        'Resuscitation fluids can reduce measured hemoglobin through hemodilution.',
        'cue_misinterpretation',
      ],
      [
        'The remaining problem is an incomplete laboratory reversal and should be judged chiefly by the next INR.',
        'The immediate failure is clinical perfusion and possible ongoing hemorrhage, not a supplied persistently high INR. Another coagulation result must not delay reassessment.',
        'Reversal treatment is often monitored with serial INR results.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Separate pharmacologic reversal from source hemostasis',
      'Integrate ongoing losses with perfusion rather than an isolated improved test',
      'Anticipate deterioration despite a corrected INR',
    ],
    conflict:
      'The reversal test improves while blood-loss and perfusion observations worsen.',
    anticipation:
      'Track ongoing blood loss, mentation, hemodynamics and serial hemoglobin during urgent hemorrhage management.',
    uncertainty:
      'The supplied response does not identify the anatomical source or establish whether dilution contributes to the hemoglobin change.',
    debrief:
      'Evaluate the endpoint that matters to the client. A corrected test is evidence of one treatment effect, not proof that the whole clinical problem has resolved.',
    references: [ref.coTrimoxazole],
    sources: ['deterioration'],
  },
  {
    key: 'hit-count-recovery-new-symptoms',
    topic: 'Platelet recovery with possible new thrombosis',
    scenario:
      'A client with confirmed heparin-induced thrombocytopenia has stopped heparin and is receiving prescribed non-heparin anticoagulation. Platelets rise from 65 to 115 × 10^9/L over two days. Today the client develops sudden pleuritic chest pain and breathlessness. Oxygen saturation falls from 97% to 90% on room air and heart rate rises to 124 beats/min. The infusion pump is running, but the latest treatment-monitoring result has not returned.',
    cues: [
      'Confirmed HIT treated with a non-heparin anticoagulant',
      'Platelets rise from 65 to 115 × 10^9/L',
      'New sudden pleuritic pain and breathlessness',
      'New hypoxemia and tachycardia',
      'Current anticoagulant effect not yet confirmed',
    ],
    question:
      'How should the nurse evaluate the improving platelet count in this new situation?',
    answer: [
      'Platelet recovery is encouraging, but new symptoms require urgent assessment for thrombosis despite treatment.',
      'An improving count does not prove that existing thrombosis has resolved or exclude a new event. HIT is prothrombotic, and running an infusion is not proof of adequate anticoagulant effect; escalate the acute cardiopulmonary change promptly.',
    ],
    wrong: [
      [
        'The rising platelet count makes HIT-related clot progression unlikely enough to await routine reassessment.',
        'The count is one response marker, not a rule-out test for thrombosis. Acute pleuritic symptoms with hypoxemia and tachycardia need urgent evaluation.',
        'Recovery of platelets is a desired response after stopping heparin.',
        'premature_closure',
      ],
      [
        'The pump running at the prescribed rate establishes adequate anticoagulation, favoring anxiety as the explanation.',
        'Administration does not establish the current treatment effect, and anxiety does not safely explain a new objective oxygen decline in this context.',
        'A prescribed anticoagulant is intended to prevent further clot formation.',
        'cue_misinterpretation',
      ],
      [
        'The remaining thrombocytopenia makes pulmonary bleeding more important than a new thrombotic complication.',
        'Bleeding belongs in the differential, but the supplied abrupt pleuritic pattern and HIT context require urgent thrombotic assessment rather than a platelet-count shortcut.',
        'A low platelet count is commonly associated with bleeding risk.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Separate a recovering blood count from resolution of thrombotic risk',
      'Reassess the treatment goal against new organ symptoms',
      'Anticipate a time-sensitive thrombotic complication while verifying treatment delivery and effect',
    ],
    conflict:
      'The hematologic response improves while acute cardiopulmonary findings emerge.',
    anticipation:
      'Escalate the acute deterioration and reassess oxygenation, perfusion and the anticoagulation plan while the team investigates.',
    uncertainty:
      'Symptoms raise concern for pulmonary embolism but do not establish the diagnosis or anticoagulant level.',
    debrief:
      'A favorable trend in one system must not anchor the evaluation after another system deteriorates. Reassess the original complication risk against the current bedside findings.',
    references: [ref.hit],
    sources: ['vte', 'deterioration'],
  },
  {
    key: 'acetylcysteine-level-organ-discordance',
    topic: 'Concordant recovery at antidote completion review',
    scenario:
      'A client receives prescribed acetylcysteine after an acute acetaminophen overdose and has had no further ingestion. At the end of the initial regimen, two scheduled samples show undetectable acetaminophen, normal stable transaminases and INR 1.0. The client is alert, eating normally and has no new symptoms. The poison-service plan calls for completion review using these drug, liver and clinical findings rather than the clock alone. The infusion has reached its prescribed duration and the team is reviewing whether further treatment is indicated.',
    cues: [
      'Acute acetaminophen overdose treated with no further ingestion',
      'Prescribed treatment duration reached',
      'Serial acetaminophen undetectable with normal stable transaminases',
      'INR 1.0 with normal alertness and intake',
      'Poison-service plan specifies combined laboratory and clinical completion review',
    ],
    question:
      'Which evaluation should the nurse report at the scheduled treatment-completion review?',
    answer: [
      'The serial drug, liver and clinical findings support the planned completion review, without a supplied sign that an additional course is needed.',
      'The response is concordantly favorable across exposure, liver-injury, synthetic-function and clinical endpoints. These findings support assessing completion under the documented poison-service criteria; the team should confirm the authorized stop plan rather than extend treatment from exposure history alone or stop solely because time elapsed.',
    ],
    wrong: [
      [
        'The original toxic exposure remains the stronger indicator, supporting a further full course despite the concordant recovery findings.',
        'The initial exposure justified treatment, but does not itself establish an ongoing need after the prescribed review criteria are satisfied. Duration is individualized using the current course and specialist plan.',
        'Delayed acetaminophen injury is a legitimate concern when evaluating antidote duration.',
        'outdated_data',
      ],
      [
        'The normal INR is sufficient evidence for completion, making the serial drug and liver-injury results less important.',
        'INR contributes to recovery assessment but does not replace the other prescribed endpoints. The strength here is agreement across the full response, not one reassuring result.',
        'INR is a useful marker when evaluating hepatic synthetic function.',
        'premature_closure',
      ],
      [
        'The treatment clock is the decisive endpoint, with the normal results reassuring but unnecessary to the completion decision.',
        'A fixed duration does not safely replace the specified reassessment, because some clients require treatment beyond the initial regimen. The supplied favorable results matter to this review.',
        'Acetylcysteine is commonly prescribed using a time-based initial regimen.',
        'cue_misinterpretation',
      ],
    ],
    reasoning: [
      'Compare the complete response against the documented completion criteria',
      'Distinguish concordant recovery evidence from a single result or elapsed treatment time',
      'Judge whether a reason for treatment extension is actually present',
    ],
    conflict:
      'The original serious exposure raises caution, but current serial and clinical endpoints are all favorable.',
    anticipation:
      'Verify the specialist-authorized completion and follow-up plan; report any new symptoms or revised results before an infusion change.',
    uncertainty:
      'These findings support this scheduled review, not a universal rule for stopping every acetylcysteine regimen or an independent nursing discontinuation order.',
    debrief:
      'Evaluation should recognize genuine success as well as failure. Use the documented multi-endpoint criteria rather than extending treatment reflexively or stopping by the clock.',
    references: [
      'https://dailymed.nlm.nih.gov/dailymed/fda/fdaDrugXsl.cfm?setid=f811ddfc-d7c1-4637-ae81-80c38a77cb80&type=display',
    ],
  },
  {
    key: 'methotrexate-mucosa-count-discordance',
    topic: 'Symptom improvement with worsening marrow suppression',
    scenario:
      'A client is receiving specialist-directed treatment after a methotrexate dosing error. Mouth pain is improving and the client can eat soft food. Over the next day, absolute neutrophils fall from 1.4 to 0.6 × 10^9/L and platelets fall from 120 to 72 × 10^9/L. Temperature is currently 37.2°C and no bleeding is visible. The client asks whether feeling better means the toxicity monitoring can stop.',
    cues: [
      'Specialist treatment after methotrexate dosing error',
      'Improved mouth pain and intake',
      'Neutrophils fall from 1.4 to 0.6 × 10^9/L',
      'Platelets fall from 120 to 72 × 10^9/L',
      'Currently afebrile without visible bleeding',
    ],
    question: 'Which evaluation should the nurse communicate?',
    answer: [
      'Mucosal recovery is encouraging, but worsening cytopenias show ongoing infection and bleeding risk that still needs monitoring.',
      'Different toxic effects recover at different rates. Improved mouth pain does not establish marrow recovery; falling neutrophils and platelets require continued specialist review and surveillance, even before fever or bleeding appears.',
    ],
    wrong: [
      [
        'Better oral intake is the more meaningful recovery marker, so the lower counts can be treated as a resolving laboratory lag.',
        'The continuing decline is not proof of harmless recovery. It describes an important current risk that must be assessed alongside symptom improvement.',
        'Laboratory changes can lag behind visible clinical improvement.',
        'premature_closure',
      ],
      [
        'A normal temperature and no visible bleeding indicate that the falling cell counts have not changed immediate care needs.',
        'Low neutrophils and platelets increase vulnerability before complications become visible. Waiting for fever or bleeding forfeits preventive surveillance.',
        'The client currently lacks the complications associated with the low counts.',
        'misprioritization',
      ],
      [
        'The improved mouth pain suggests that a separate new blood disorder is more likely than continuing medication toxicity.',
        'Improvement in one tissue does not exclude ongoing toxicity in another. The supplied recent exposure and serial multilineage decline remain a coherent explanation.',
        'Symptoms from a single cause may be expected to improve together.',
        'cue_misinterpretation',
      ],
    ],
    reasoning: [
      'Compare symptom recovery with independent marrow endpoints',
      'Evaluate risk from the direction and severity of serial cell-count changes',
      'Anticipate infection and bleeding before overt complications appear',
    ],
    conflict:
      'The client feels better while neutrophils and platelets continue to decline.',
    anticipation:
      'Continue specialist-directed counts, infection surveillance and bleeding assessment, with prompt reporting of fever or new bleeding.',
    uncertainty:
      'The trend does not establish when the marrow nadir or recovery will occur.',
    debrief:
      'Evaluate recovery by affected organ system. Feeling better is meaningful but cannot substitute for monitoring a toxicity whose complications may emerge later.',
    references: [
      'https://sps.nhs.uk/monitorings/methotrexate-monitoring/',
      'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f177e6fa-c482-432d-8208-937468ab3f10',
    ],
  },
  {
    key: 'magnesium-calcium-response',
    topic: 'Temporary improvement during magnesium toxicity care',
    scenario:
      'A client receiving magnesium sulfate develops respiratory depression and absent patellar reflexes as urine output falls. The infusion is stopped and the emergency team administers prescribed intravenous calcium. Respiratory effort improves, but reflexes remain absent and the measured magnesium concentration remains elevated. Oxygen saturation is 98% with support, and renal function has worsened. The team is evaluating whether the calcium response means toxicity has resolved.',
    cues: [
      'Magnesium infusion stopped for respiratory depression and absent reflexes',
      'Low urine output with worsening renal function',
      'Respiratory effort improves after prescribed calcium',
      'Reflexes remain absent with elevated magnesium',
      'Oxygen saturation maintained with support',
    ],
    question: 'Which evaluation best explains the partial response?',
    answer: [
      'Calcium has opposed some magnesium effects, but persistent excess magnesium and impaired elimination leave ongoing toxicity risk.',
      'Calcium can antagonize magnesium’s neuromuscular effects without removing the excess magnesium. Continued clinical and laboratory assessment is necessary, particularly with impaired renal elimination; improved breathing during support does not establish sustained recovery.',
    ],
    wrong: [
      [
        'The respiratory improvement shows that calcium has cleared the magnesium, so reflex recovery can be checked later.',
        'Calcium does not clear magnesium from the body. Persistent absent reflexes and impaired elimination remain important toxicity evidence.',
        'A rapid antidotal response can be mistaken for removal of the toxic substance.',
        'cue_misinterpretation',
      ],
      [
        'The supported oxygen saturation establishes adequate recovery even though magnesium and reflexes are unchanged.',
        'Oxygen saturation under support does not establish safe spontaneous ventilation or removal of neuromuscular depression.',
        'Oxygenation improved after emergency treatment.',
        'premature_closure',
      ],
      [
        'The elevated magnesium is now chiefly a laboratory issue because respiratory symptoms have responded.',
        'The same excess exposure remains capable of causing recurrent or persistent effects. Clinical response must be assessed over time with clearance and neurologic findings.',
        'A measurable abnormality can persist after some acute symptoms improve.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Distinguish physiologic antagonism from toxin removal',
      'Integrate residual findings with reduced elimination',
      'Anticipate recurrent respiratory impairment after a partial response',
    ],
    conflict:
      'Breathing improves after calcium while reflexes, concentration and clearance remain abnormal.',
    anticipation:
      'Continue respiratory, reflex, rhythm and magnesium assessment while the team addresses impaired elimination and further treatment.',
    uncertainty:
      'The initial response cannot establish the duration of benefit or the need for additional specialist-directed measures.',
    debrief:
      'An antidote may change the effect before it changes the exposure. Evaluate whether the underlying burden and elimination problem have also been addressed.',
    references: [ref.magnesium],
    sources: ['aki'],
  },
  {
    key: 'salicylate-falling-level-worsening',
    topic: 'Falling salicylate concentration with clinical deterioration',
    scenario:
      'A client is being treated for salicylate toxicity with poison-service involvement. The measured salicylate concentration falls on serial testing. At the same time, the client becomes confused and venous pH falls from 7.42 to 7.25. Creatinine is rising and deep rapid breathing continues. The nurse compares the laboratory concentration with the client’s overall response.',
    cues: [
      'Known salicylate toxicity under treatment',
      'Falling measured salicylate concentration',
      'New confusion',
      'pH falls from 7.42 to 7.25',
      'Rising creatinine with persistent deep rapid breathing',
    ],
    question: 'Which evaluation best accounts for this discordant response?',
    answer: [
      'The client is deteriorating despite the falling concentration, so acid-base, neurologic and renal findings require urgent toxicology reassessment.',
      'Acidemia increases the fraction of salicylate that can enter tissues, including the central nervous system. A falling blood concentration does not guarantee decreasing tissue toxicity; confusion, acidemia and renal decline are important escalation findings.',
    ],
    wrong: [
      [
        'The falling concentration is the strongest evidence of recovery, with confusion likely reflecting fatigue from treatment.',
        'New neurologic deterioration with acidemia cannot be dismissed as fatigue. Salicylate distribution and clinical toxicity depend on more than the serial serum number.',
        'Serial drug concentrations are central to many poisoning assessments.',
        'premature_closure',
      ],
      [
        'The lower pH should keep salicylate in the bloodstream and make the falling concentration especially reassuring.',
        'Acidemia increases the nonionized fraction and favors tissue entry; this interpretation reverses the important distribution effect.',
        'Ionization influences movement between blood and tissues.',
        'cue_misinterpretation',
      ],
      [
        'Renal decline can be reviewed after the next concentration because the toxin burden is already falling.',
        'Impaired renal elimination and clinical deterioration affect urgent management now. Waiting for another favorable or unfavorable number risks delay.',
        'A downward concentration trajectory can appear to indicate adequate elimination.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Interpret the drug concentration alongside pH-dependent distribution',
      'Judge treatment response using neurologic and renal deterioration',
      'Anticipate continued toxicity despite a lower circulating concentration',
    ],
    conflict:
      'Serum concentration falls while acidemia and neurologic dysfunction worsen.',
    anticipation:
      'Urgently report the neurologic, pH and renal trends to the poison and emergency teams for reassessment of treatment and clearance support.',
    uncertainty:
      'The available data do not quantify tissue concentrations or determine a definitive extracorporeal-treatment prescription.',
    debrief:
      'A favorable laboratory direction can be misleading when distribution changes. The person’s clinical trajectory must remain central to poisoning reassessment.',
    references: [ref.salicylate],
  },
  {
    key: 'serotonin-temperature-clonus',
    topic: 'Partial response during serotonin toxicity treatment',
    scenario:
      'A client with suspected serotonin toxicity has the implicated medicines withheld by the team and receives prescribed supportive treatment. Temperature falls from 39.2°C to 37.8°C after cooling. The client remains agitated with marked inducible clonus and persistent tachycardia. Urine becomes dark and creatine kinase is rising. The nurse is evaluating whether the lower temperature supports stepping down observation.',
    cues: [
      'Suspected serotonin toxicity under active treatment',
      'Temperature improves after cooling',
      'Persistent agitation and marked clonus',
      'Persistent tachycardia',
      'Dark urine with rising creatine kinase',
    ],
    question: 'Which evaluation best reflects the current response?',
    answer: [
      'Cooling improved temperature, but continuing neuromuscular activity and muscle-injury findings show unresolved toxicity and complication risk.',
      'Temperature reduction is a desired response, but clonus, agitation and muscle-injury markers indicate continuing physiological stress. Persistent muscle activity can contribute to rhabdomyolysis and renal harm, requiring continued close assessment and team-directed treatment.',
    ],
    wrong: [
      [
        'The lower temperature shows that the toxic syndrome is resolving sufficiently to reduce observation intensity.',
        'Temperature can improve directly from cooling while the underlying neuromuscular and autonomic abnormalities continue. The new muscle-injury findings oppose de-escalation.',
        'Hyperthermia is a prominent marker of severe serotonin toxicity.',
        'premature_closure',
      ],
      [
        'Persistent clonus is expected after temperature control and does not contribute to the new muscle-injury risk.',
        'Ongoing neuromuscular overactivity remains clinically relevant and can contribute to muscle breakdown. It cannot be classified as harmless residual activity here.',
        'Some neurologic findings can outlast an initial improvement.',
        'cue_misinterpretation',
      ],
      [
        'The dark urine is probably dehydration, making repeat temperature the main response measure needed next.',
        'Dehydration may coexist, but dark urine with rising creatine kinase and sustained muscle activity requires assessment for rhabdomyolysis, not a temperature-only evaluation.',
        'Fluid depletion can darken urine during febrile illness.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Distinguish direct cooling effects from resolution of the toxic syndrome',
      'Link persistent muscle activity with evolving organ risk',
      'Anticipate rhabdomyolysis and renal complications during incomplete recovery',
    ],
    conflict:
      'Temperature improves while neuromuscular and muscle-injury evidence remain concerning.',
    anticipation:
      'Continue neurologic, autonomic, renal and muscle-injury monitoring and report escalating rigidity, agitation or urine changes promptly.',
    uncertainty:
      'Dark urine is not specific for myoglobin, and the available results do not establish the degree of renal injury.',
    debrief:
      'Choose more than the most visible response marker. A therapy can lower temperature while ongoing muscle activity continues to cause harm.',
    references: [ref.serotonin],
  },
  {
    key: 'nms-muscle-kidney-response',
    topic: 'Neuromuscular recovery and renal risk after dopamine blockade',
    scenario:
      'A client developed fever, generalized rigidity and altered consciousness after a rapid antipsychotic dose increase. The team stops the medicine and treats suspected neuroleptic malignant syndrome. Temperature falls and the client becomes more interactive, but rigidity remains pronounced. Creatine kinase rises further and urine output falls over the next six hours. Blood pressure is currently within the client’s usual range.',
    cues: [
      'Rapid antipsychotic increase before fever, rigidity and altered consciousness',
      'Medicine stopped with team-directed treatment',
      'Improved temperature and interaction',
      'Persistent marked rigidity with rising creatine kinase',
      'Falling urine output despite current usual-range blood pressure',
    ],
    question: 'Which evaluation should guide the next clinical review?',
    answer: [
      'There is partial symptomatic improvement, but continuing muscle injury and reduced urine output require reassessment for evolving renal complications.',
      'Improved temperature and interaction do not demonstrate recovery from sustained rigidity or muscle breakdown. Rhabdomyolysis can threaten renal function, and a usual-range blood pressure does not exclude evolving kidney injury.',
    ],
    wrong: [
      [
        'Improved alertness makes the remaining creatine kinase rise a benign recovery marker rather than a current concern.',
        'The combination of continuing rigidity, rising creatine kinase and falling output cannot be assumed benign. The organ trajectory matters alongside mental status.',
        'Creatine kinase may peak after the initial clinical event.',
        'premature_closure',
      ],
      [
        'Usual-range blood pressure excludes an important renal complication, so urine output can be followed routinely.',
        'Kidney injury from muscle breakdown can develop without hypotension. Reduced output in this setting needs active review.',
        'Hypotension is a familiar cause of acute kidney injury.',
        'cue_misinterpretation',
      ],
      [
        'Stopping the antipsychotic establishes removal of the exposure, making further complication assessment less urgent.',
        'Stopping further doses does not instantly reverse the syndrome or its consequences. Ongoing muscle injury can persist after the medicine is withheld.',
        'Withdrawal of the causative medicine is a central intervention.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Compare improving symptoms with ongoing muscle injury',
      'Connect rigidity and rhabdomyolysis risk with a new renal endpoint',
      'Anticipate complications that persist after further dosing stops',
    ],
    conflict:
      'Temperature and interaction improve while rigidity, muscle markers and urine output remain unfavorable.',
    anticipation:
      'Escalate the urine-output and muscle-injury trends and follow the team’s electrolyte, renal and supportive-care plan.',
    uncertainty:
      'The available findings support suspected NMS with complication risk, not a definitive exclusion of every infectious or neurologic alternative.',
    debrief:
      'Stopping a harmful exposure is the beginning of recovery assessment. Track downstream tissue injury rather than assuming that improved appearance means the process has ended.',
    references: [ref.nms],
    sources: ['aki'],
  },
  {
    key: 'anaphylaxis-skin-versus-circulation',
    topic: 'Skin improvement with persistent anaphylaxis physiology',
    scenario:
      'A client develops wheezing, generalized hives and hypotension during an antibiotic infusion. The infusion is stopped and emergency treatment, including prescribed intramuscular epinephrine, begins. The hives fade, but the client remains breathless with wheezing. Blood pressure is 82/48 mmHg and the client is increasingly lightheaded five minutes after the initial dose. Oxygen saturation is supported at 95%, and the emergency team is at the bedside.',
    cues: [
      'Abrupt wheeze, hives and hypotension during an antibiotic infusion',
      'Infusion stopped and first intramuscular epinephrine given',
      'Hives fade',
      'Persistent wheeze and hypotension five minutes later',
      'Increasing lightheadedness despite supported oxygen saturation',
    ],
    question: 'Which evaluation should guide continued emergency treatment?',
    answer: [
      'The skin has improved, but persistent breathing and circulation problems show an incomplete response to anaphylaxis treatment.',
      'Airway, breathing and circulation determine the emergency response, not the rash alone. Persistent wheeze and hypotension after the initial dose require continued emergency treatment, including reassessment for repeat intramuscular epinephrine and fluid support under the applicable protocol.',
    ],
    wrong: [
      [
        'Fading hives show the allergic process has settled, leaving an isolated asthma problem and transient low pressure.',
        'The ongoing respiratory and circulatory findings remain compatible with active anaphylaxis. Skin improvement does not separate them into harmless residual problems.',
        'The rash is a visible marker that changed promptly after treatment.',
        'premature_closure',
      ],
      [
        'The saturation indicates adequate respiratory recovery, so attention can shift primarily to observing the skin.',
        'Supported oxygen saturation does not exclude ongoing bronchospasm or circulatory compromise. Wheeze, hypotension and symptoms remain important.',
        'Oxygen saturation is a familiar indicator used during respiratory emergencies.',
        'cue_misinterpretation',
      ],
      [
        'The response should be judged after a longer interval before escalating because the first epinephrine dose improved the rash.',
        'Persistent airway, breathing or circulation problems at this reassessment require action according to the emergency pathway. Waiting for skin findings to guide escalation can delay necessary treatment.',
        'Epinephrine and supportive measures take time to produce all their effects.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Compare improvement in skin findings with unresolved breathing and circulation endpoints',
      'Identify inadequate response at the protocol reassessment time',
      'Anticipate continued cardiovascular collapse if treatment is prematurely de-escalated',
    ],
    conflict:
      'The most visible manifestation improves while life-threatening physiology persists.',
    anticipation:
      'Continue the local anaphylaxis algorithm with repeated ABC assessment and team-directed treatment for persistent problems.',
    uncertainty:
      'The clinical response does not identify the allergenic component or establish future antibiotic cross-reactivity.',
    debrief:
      'Judge emergency treatment by the threatened functions. Less rash is welcome, but breathing and perfusion are the decisive response measures.',
    references: [
      'https://www.resus.org.uk/professional-library/2025-resuscitation-guidelines/special-circumstances-guidelines',
    ],
    sources: ['anaphylaxis'],
  },
  {
    key: 'bronchodilator-airflow-potassium',
    topic: 'Improved airflow with a new bronchodilator safety problem',
    scenario:
      'A client receives repeated prescribed nebulized albuterol for an acute asthma exacerbation. The client can now speak in full sentences and peak expiratory flow has increased substantially. Palpitations and a fine tremor develop, while potassium falls from 3.8 to 2.7 mmol/L. The ECG now shows ventricular ectopy, although oxygen saturation is 96% and wheezing is reduced. The team is reassessing the treatment intensity and electrolyte plan.',
    cues: [
      'Repeated nebulized albuterol for acute asthma',
      'Speech and measured peak flow improve',
      'New palpitations and fine tremor',
      'Potassium falls from 3.8 to 2.7 mmol/L with new ectopy',
      'Reduced wheeze and SpO₂ 96%',
    ],
    question: 'Which evaluation best weighs the treatment response?',
    answer: [
      'Bronchodilation has improved, but the new hypokalemia and ectopy require prompt medication and electrolyte reassessment.',
      'Beta-agonists can move potassium into cells and cause tremor or tachycardia. Improved airflow is meaningful, but new marked hypokalemia with ectopy is a safety problem; reassess ongoing bronchodilator need and correction under the team’s plan rather than judging by wheeze alone.',
    ],
    wrong: [
      [
        'Improved peak flow means the response is safe, and the palpitations can be treated as expected discomfort.',
        'Some tremor or palpitations may occur, but marked hypokalemia with ventricular ectopy warrants clinical review rather than blanket reassurance.',
        'Tremor and tachycardia are familiar beta-agonist effects.',
        'premature_closure',
      ],
      [
        'The potassium fall is a temporary intracellular shift, so improved peak flow supports waiting for spontaneous electrolyte recovery.',
        'A beta-agonist shift may contribute, but a potentially reversible mechanism does not make potassium 2.7 mmol/L with ventricular ectopy safe to observe without prompt review. The electrolyte and rhythm findings affect the current treatment plan.',
        'Beta-agonist effects on circulating potassium can be transient as the drug effect wanes.',
        'cue_misinterpretation',
      ],
      [
        'The ectopy should be reviewed after the respiratory treatment course ends because oxygenation remains acceptable.',
        'Rhythm risk needs assessment during the current treatment, not after completion. Preserved oxygen saturation does not protect against electrolyte-associated arrhythmia.',
        'Respiratory distress initially required urgent treatment.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Use measured airflow to assess intended benefit',
      'Connect a new electrolyte shift and rhythm change with treatment exposure',
      'Anticipate arrhythmia while balancing continuing respiratory needs',
    ],
    conflict:
      'Respiratory measures improve while an electrolyte-related cardiac risk emerges.',
    anticipation:
      'Follow rhythm and potassium response while the team individualizes bronchodilator intensity and replacement, without assuming the asthma is fully resolved.',
    uncertainty:
      'The pattern supports a treatment contribution but does not establish that albuterol is the sole cause of the low potassium.',
    debrief:
      'Assess a treatment across connected systems. Improved airway function and emerging cardiac risk can both be true and should both shape the next plan.',
    references: [
      'https://www.dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=b7c6ae06-b1a8-4bf1-934d-439572e19931',
    ],
  },
  {
    key: 'diuretic-decongestion-orthostasis',
    topic: 'Decongestion with a new perfusion concern',
    scenario:
      'After prescribed intravenous diuresis for heart-failure congestion, a client’s orthopnea and crackles improve. Weight is down 2 kg and urine output has been brisk. The client now becomes dizzy on sitting, with blood pressure falling from 112/70 supine to 86/54 sitting. Creatinine has risen modestly and the next loop-diuretic dose is due. Mild peripheral edema remains, and the nurse requests a volume and medication reassessment.',
    cues: [
      'Orthopnea and crackles improve after diuresis',
      'Weight falls 2 kg with brisk urine output',
      'New positional dizziness and symptomatic pressure drop',
      'Modest creatinine rise before next loop-diuretic dose',
      'Residual peripheral edema',
    ],
    question: 'Which evaluation best supports the next team discussion?',
    answer: [
      'Congestion improved, but symptomatic hypotension suggests a new tolerance problem requiring reassessment before further diuresis.',
      'Fluid removal may relieve pulmonary congestion while exceeding current circulatory tolerance. Symptoms and positional pressure change need evaluation with examination, renal trend and residual congestion; edema alone does not establish adequate intravascular perfusion or mandate another dose.',
    ],
    wrong: [
      [
        'Residual edema shows that the circulation remains overloaded enough to tolerate the next unchanged dose.',
        'Peripheral edema can coexist with poor effective circulation. The new symptomatic hypotension is important evidence against assuming unchanged tolerance.',
        'Residual edema is a visible sign associated with congestion.',
        'premature_closure',
      ],
      [
        'The improved breathing shows that the renal and blood-pressure changes are acceptable consequences of successful treatment.',
        'A modest creatinine change may sometimes be tolerated during decongestion, but symptomatic hypotension needs active reassessment. Benefit does not make all accompanying changes safe.',
        'Decongestion can coincide with a transient creatinine rise.',
        'cue_misinterpretation',
      ],
      [
        'The creatinine rise establishes intrinsic renal injury, so the remaining congestion no longer informs the evaluation.',
        'The supplied results do not establish the mechanism of kidney dysfunction. The next plan must integrate perfusion, symptoms and congestion rather than replacing one isolated marker with another.',
        'Rising creatinine raises concern for kidney injury.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Compare intended decongestion endpoints with new hemodynamic intolerance',
      'Distinguish interstitial edema from evidence of current circulatory tolerance',
      'Anticipate falls or worsening perfusion if the plan is continued without reassessment',
    ],
    conflict:
      'Breathing and weight improve while positional perfusion symptoms emerge despite residual edema.',
    anticipation:
      'Reassess clinical volume status, positional symptoms, renal trend and the authorized fluid/diuretic plan before further exposure.',
    uncertainty:
      'The findings do not establish a precise intravascular volume or prove structural renal injury.',
    debrief:
      'Evaluate both effectiveness and tolerance. Neither residual edema nor a modest creatinine change should replace an integrated bedside reassessment.',
    references: [
      'https://www.nice.org.uk/guidance/cg174/chapter/recommendations',
    ],
    sources: ['fluids', 'aki'],
  },
  {
    key: 'amiodarone-withdrawal-persistence',
    topic: 'Persistent adverse effects after stopping amiodarone',
    scenario:
      'A client on long-term amiodarone develops a dry cough, exertional dyspnea and new interstitial changes on chest imaging. The specialist team suspects pulmonary toxicity, stops amiodarone and arranges further evaluation. Three days later the cough and oxygen requirement remain unchanged. Heart rhythm remains controlled and there is no new fever. The client worries that the lack of rapid improvement means the team selected the wrong explanation.',
    cues: [
      'Long-term amiodarone before new cough and dyspnea',
      'New interstitial imaging changes under specialist evaluation',
      'Amiodarone stopped three days earlier',
      'Persistent respiratory symptoms and oxygen requirement',
      'Controlled rhythm without new fever',
    ],
    question: 'Which evaluation best interprets the early follow-up?',
    answer: [
      'Persistent symptoms do not rule out toxicity because amiodarone and its effects can persist after discontinuation; respiratory reassessment must continue.',
      'Amiodarone has a long and variable half-life, with adverse effects potentially persisting after dosing stops. Three days without improvement does not disprove a medication contribution, but the team must continue assessing oxygen need, imaging and alternative causes rather than treating the diagnosis as certain.',
    ],
    wrong: [
      [
        'The lack of improvement within three days effectively excludes a drug effect and favors restarting the previous regimen.',
        'Slow elimination and persistent tissue effects make rapid resolution an unreliable test. Restart decisions require specialist reassessment rather than a short response deadline.',
        'Symptoms from some medication adverse effects improve quickly after withdrawal.',
        'cue_misinterpretation',
      ],
      [
        'Controlled rhythm shows that stopping the medicine has had no physiological effect, making continued pulmonary monitoring less useful.',
        'Rhythm control can also persist because of the long drug residence. It does not establish pulmonary safety or eliminate monitoring needs.',
        'The medicine’s intended rhythm effect remains present.',
        'premature_closure',
      ],
      [
        'The imaging pattern establishes toxicity conclusively, so continued assessment for alternative respiratory causes is unnecessary.',
        'The case is a suspected diagnosis under evaluation. Imaging and exposure support concern but do not exclude infection, heart failure or other interstitial processes.',
        'The history and imaging fit a recognized adverse-effect pattern.',
        'premature_closure',
      ],
    ],
    reasoning: [
      'Interpret withdrawal response in the context of prolonged elimination',
      'Separate persistence from evidence that disproves the working explanation',
      'Maintain monitoring and competing-cause assessment during uncertain recovery',
    ],
    conflict:
      'Dosing has stopped while both intended and suspected harmful effects persist.',
    anticipation:
      'Follow respiratory symptoms, oxygen requirement and specialist investigations over an appropriate course, with escalation for deterioration.',
    uncertainty:
      'Exposure and imaging do not by themselves prove amiodarone is the cause or predict the recovery time.',
    debrief:
      'The medicine’s time course changes what a dechallenge can show. Avoid both premature exclusion and premature certainty when effects outlast dosing.',
    references: [ref.amiodarone],
  },
  {
    key: 'steroid-rescue-glucose-tradeoff',
    topic: 'Hemodynamic recovery with glucocorticoid-related hyperglycemia',
    scenario:
      'A client with known adrenal insufficiency receives prescribed stress-dose hydrocortisone and fluids during an acute infection. Blood pressure improves from 82/46 to 114/70 mmHg and vomiting settles. Glucose rises from 126 to 286 mg/dL during treatment, without ketonemia. The client remains on antimicrobial therapy and is starting to tolerate oral intake. The nurse is reviewing both the benefit and the new treatment burden with the team.',
    cues: [
      'Known adrenal insufficiency during acute infection',
      'Stress-dose hydrocortisone and fluids administered',
      'Blood pressure and vomiting improve',
      'Glucose rises to 286 mg/dL without ketonemia',
      'Acute illness continues despite improving intake',
    ],
    question: 'Which evaluation best supports a safe updated plan?',
    answer: [
      'Hemodynamic recovery supports the treatment response, while hyperglycemia needs management without unplanned interruption of required glucocorticoid cover.',
      'Stress glucocorticoids support the inadequate adrenal response but can raise glucose. Manage the new glucose problem through the authorized plan while the team reviews stress dosing as illness resolves; abruptly withholding necessary cover can recreate adrenal risk.',
    ],
    wrong: [
      [
        'The glucose rise shows that steroid treatment has become more harmful than helpful and should be withheld before further review.',
        'The new harm requires management, but does not independently cancel essential stress cover. Sudden interruption during ongoing illness may cause renewed adrenal insufficiency.',
        'Clinically important hyperglycemia is a recognized glucocorticoid adverse effect.',
        'misprioritization',
      ],
      [
        'Improved blood pressure establishes adrenal recovery, so stress cover can now be judged unnecessary.',
        'The pressure may improve because replacement and fluids are working. It does not demonstrate recovery of endogenous adrenal reserve during ongoing illness.',
        'The most urgent presenting circulatory abnormality has corrected.',
        'premature_closure',
      ],
      [
        'Hyperglycemia without ketones is an expected finding that does not need an additional monitoring or treatment plan.',
        'Absence of ketonemia does not make sustained hyperglycemia harmless. The team should monitor and individualize management while maintaining indicated treatment.',
        'Glucocorticoids predictably increase glucose and the client does not currently have ketoacidosis.',
        'cue_misinterpretation',
      ],
    ],
    reasoning: [
      'Evaluate the desired circulatory response separately from a new metabolic effect',
      'Avoid treating replacement response as proof of endogenous adrenal recovery',
      'Balance glucose management with continuing stress-cover needs',
    ],
    conflict:
      'Lifesaving hemodynamic improvement coexists with a clinically important metabolic adverse effect.',
    anticipation:
      'Continue glucose surveillance and the authorized management plan while the team reviews stress dosing and transition as illness and intake improve.',
    uncertainty:
      'The supplied response does not establish chronic diabetes or the point at which stress cover can safely be reduced.',
    debrief:
      'A new adverse effect may require an added safety plan rather than abrupt removal of essential treatment. Reassess the whole treatment purpose and current illness.',
    references: [ref.adrenal],
    sources: ['insulinSafety'],
  },
  {
    key: 'anticoagulant-education-nsaid-transfer',
    topic: 'Demonstrated transfer of anticoagulant safety teaching',
    scenario:
      'A client beginning apixaban receives teaching about bleeding, medicine interactions and when to seek help. At follow-up, the client correctly describes the twice-daily schedule and reports no missed doses or visible bleeding. For a new knee strain, the client brought an unfamiliar over-the-counter packet to the pharmacist before taking it and identified ibuprofen on the ingredient list. The pharmacist and prescriber provided an alternative pain plan, and the client explains the reason for avoiding unsupervised NSAID use. The client also accurately describes the action to take for black stools or a significant head injury, while a previous ulcer remains part of the risk history.',
    cues: [
      'Apixaban schedule correctly recalled and followed',
      'No current visible bleeding',
      'Client checked an unfamiliar product ingredient before taking it',
      'Pharmacist and prescriber provided an alternative pain plan that the client understands',
      'Appropriate escalation teach-back despite continuing historical ulcer risk',
    ],
    question:
      'Which evaluation best reflects whether the teaching has been applied beyond remembering the dose?',
    answer: [
      'The client has demonstrated practical transfer by checking a new ingredient, obtaining a safe-use review and explaining when to seek help.',
      'The new situation tests application rather than recall. The client recognized an interaction risk in an unfamiliar package, sought appropriate review and explains escalation; those behaviors support the teaching response while not eliminating future bleeding risk or the need for follow-up.',
    ],
    wrong: [
      [
        'The absence of visible bleeding is the strongest evidence of successful teaching and makes the demonstrated product check secondary.',
        'No bleeding is welcome but does not show why it has not occurred or whether the safety principle was learned. The observed new-product decision is more direct evidence of transfer.',
        'Avoidance of bleeding is an important overall treatment goal.',
        'premature_closure',
      ],
      [
        'The previous ulcer means the teaching response remains unsuccessful despite the client’s appropriate handling of the new product.',
        'Teaching cannot erase a historical risk factor. Its effect is assessed through understanding and safer behavior while the clinical team continues individualized risk management.',
        'A previous ulcer remains clinically relevant during anticoagulation.',
        'outdated_data',
      ],
      [
        'The correct twice-daily schedule provides the strongest evidence of transfer, with interaction decisions assessed at a later review.',
        'Schedule recall shows one achievement, but does not test applying knowledge to a different product. The supplied ingredient check and consultation directly demonstrate that additional step.',
        'Accurate timing is essential to taking the anticoagulant as prescribed.',
        'cue_misinterpretation',
      ],
    ],
    reasoning: [
      'Differentiate dose recall from demonstrated behavior in an unfamiliar situation',
      'Evaluate the action, professional consultation and escalation explanation together',
      'Distinguish successful teaching from elimination of the medicine’s underlying risk',
    ],
    conflict:
      'Historical bleeding risk persists even though the client demonstrates appropriate new safety behaviors.',
    anticipation:
      'Reinforce continued ingredient checks, consultation for changes and the agreed bleeding/head-injury escalation plan at future transitions.',
    uncertainty:
      'One successful transfer example does not prove future adherence or guarantee freedom from bleeding.',
    debrief:
      'Recognize demonstrated application without overstating it. A concrete new-product decision is stronger learning evidence than a compliment, a recalled schedule or absence of harm.',
    references: [ref.apixaban, ref.reconciliation],
    sources: ['sharedDecisions'],
  },
  {
    key: 'lithium-postdialysis-rebound',
    topic: 'Lithium rebound after extracorporeal treatment',
    scenario:
      'A client receives specialist-directed hemodialysis for severe lithium poisoning with kidney impairment. At the end of dialysis, lithium has fallen to 0.7 mmol/L and the client is more alert. Six hours later the concentration is 1.2 mmol/L despite no further lithium administration. The client’s neurologic examination remains improved, while renal function is still impaired. The poison and renal teams requested serial post-treatment concentrations before deciding whether the monitoring period or treatment could end.',
    cues: [
      'Severe lithium poisoning treated with hemodialysis',
      'End-treatment lithium 0.7 mmol/L with improved alertness',
      'Six-hour result rises to 1.2 mmol/L without another dose',
      'Neurologic improvement persists',
      'Renal impairment with planned serial post-treatment assessment',
    ],
    question:
      'Which evaluation best interprets the rebound for the specialist handoff?',
    answer: [
      'The initial removal was effective, but post-dialysis rebound requires continued serial and clinical assessment before treatment is considered complete.',
      'Lithium can redistribute from tissue into blood after dialysis, and ongoing absorption can also cause rebound in some exposures. Report timing, trend, formulation history and neurologic status; the rise does not independently prove a new dose or determine whether another dialysis session is needed.',
    ],
    wrong: [
      [
        'The rising result proves treatment failure, so the improved neurologic examination should carry little weight.',
        'A rebound can occur after effective circulating drug removal. Treatment decisions integrate the magnitude, trajectory, exposure history and clinical course rather than labeling every rise failure.',
        'The concentration increased again after a treatment intended to lower it.',
        'cue_misinterpretation',
      ],
      [
        'The improved examination establishes lasting recovery, so post-treatment concentration checks add little to the plan.',
        'The impaired clearance and rebound are reasons for the requested observation. A favorable examination at one point does not establish that the subsequent trajectory will remain safe.',
        'The most concerning initial neurologic findings improved.',
        'premature_closure',
      ],
      [
        'A new lithium administration is the leading explanation because blood concentrations should continue falling after dialysis.',
        'No additional dose is supplied, and redistribution or continued absorption can explain rebound. Inventing a new administration error misrepresents the evidence.',
        'A new dose is one familiar reason for a rising medicine concentration.',
        'outdated_data',
      ],
    ],
    reasoning: [
      'Distinguish effective initial removal from the later redistribution phase',
      'Compare the post-treatment concentration trajectory with neurologic recovery',
      'Anticipate a need for prolonged assessment without independently prescribing another dialysis session',
    ],
    conflict:
      'The client remains clinically improved while the concentration rebounds after initial removal.',
    anticipation:
      'Continue the specialist-requested serial concentrations and neurologic observations and promptly report a continued rise or renewed symptoms.',
    uncertainty:
      'The supplied results cannot distinguish the precise contribution of redistribution and ongoing absorption or establish a redialysis decision.',
    debrief:
      'Evaluate the whole post-treatment trajectory. A rebound can be physiologically explainable while still requiring observation and an individualized specialist decision.',
    references: ['https://pmc.ncbi.nlm.nih.gov/articles/PMC4422246/'],
    sources: ['lithiumLabel', 'aki'],
  },
  {
    key: 'phenytoin-hold-functional-recovery',
    topic:
      'Concordant functional and exposure recovery after regimen adjustment',
    scenario:
      'A client with epilepsy developed ataxia and nystagmus with an elevated free phenytoin concentration during hypoalbuminemia. After supervised withholding and dose adjustment, two appropriately timed free concentrations are within the agreed individualized interval. Nystagmus has resolved, walking has returned to the documented baseline and no seizures have occurred during monitored care. Albumin remains low and the total concentration is below the laboratory’s usual total-drug interval. The specialist and pharmacist have documented the revised maintenance regimen and follow-up, and the client accurately demonstrates the new dosing schedule.',
    cues: [
      'Previously documented toxicity with elevated free phenytoin',
      'Two appropriately timed free concentrations now meet the individualized target',
      'Neurologic and walking function return to baseline without observed seizures',
      'Low albumin and below-range total concentration persist',
      'Revised specialist regimen, follow-up and accurate dose teach-back are documented',
    ],
    question:
      'Which evaluation best supports the planned transition to the revised maintenance regimen?',
    answer: [
      'The free concentrations, restored function and workable follow-up plan support recovery despite a misleadingly low total concentration.',
      'Low albumin changes the relationship between total and active unbound phenytoin. Concordant appropriately timed free concentrations and functional recovery support the individualized plan; increasing the dose to chase the total result could recreate toxicity. A short seizure-free observation does not prove that treatment is no longer needed.',
    ],
    wrong: [
      [
        'The low total concentration indicates insufficient treatment, so the previous higher dose should be reconsidered before transition.',
        'With altered protein binding, the total result can misrepresent active exposure. Two suitable free results and restored function support the revised plan rather than chasing the total interval.',
        'A low total concentration can suggest underexposure when protein binding is normal.',
        'cue_misinterpretation',
      ],
      [
        'Persistent hypoalbuminemia means recovery cannot be accepted until albumin normalizes, even with appropriate free levels and restored function.',
        'Low albumin requires individualized interpretation and follow-up, not automatic rejection of concordant recovery evidence. The plan already addresses the active concentration and functional response.',
        'Reduced protein binding contributed to the initial toxicity risk.',
        'outdated_data',
      ],
      [
        'The seizure-free interval shows that ongoing medication is unnecessary, so continued maintenance treatment adds avoidable toxicity risk.',
        'A short observed interval without seizures does not establish that epilepsy no longer requires treatment. The documented revised maintenance plan balances protection and toxicity risk.',
        'No seizures occurred while the regimen was interrupted and adjusted.',
        'premature_closure',
      ],
    ],
    reasoning: [
      'Evaluate appropriately timed active-drug concentrations with restored function',
      'Resolve the low total result using the persistent protein-binding context',
      'Distinguish recovery on a revised plan from evidence that ongoing treatment is unnecessary',
    ],
    conflict:
      'The total concentration appears low while free exposure, function and the individualized plan are reassuring.',
    anticipation:
      'Maintain the revised authorized regimen and scheduled clinical/free-level follow-up, with reporting of renewed ataxia, visual change or seizures.',
    uncertainty:
      'The favorable current response does not guarantee future seizure freedom or remove the need to reassess binding, interactions and organ function.',
    debrief:
      'Strong evaluation can justify continuing an appropriate plan. Interpret the assay that reflects active exposure and confirm real functional recovery before reacting to an isolated total result.',
    references: [ref.phenytoin],
    sources: ['falls'],
  },
  {
    key: 'linezolid-infection-response-counts',
    topic: 'Antimicrobial benefit with a new hematologic adverse effect',
    scenario:
      'A client is on day 17 of linezolid for a resistant infection under specialist care. Temperature has normalized and the infected wound is improving. Platelets fall from 210 to 82 × 10^9/L over one week, and the client develops new gum bleeding. Kidney function is impaired and no heparin exposure is recorded during this admission. The next dose is due while the team reviews the antimicrobial plan.',
    cues: [
      'Seventeen days of linezolid treatment',
      'Improving infection temperature and wound findings',
      'Platelets fall from 210 to 82 × 10^9/L',
      'New gum bleeding',
      'Renal impairment without recorded heparin exposure',
    ],
    question: 'Which evaluation best describes the benefit-risk response?',
    answer: [
      'The antimicrobial response is favorable, but thrombocytopenia with bleeding requires prompt review for treatment-related marrow toxicity.',
      'Linezolid can cause myelosuppression, particularly with longer treatment and in higher-risk clients. Infection improvement does not establish safety; the platelet trend and bleeding require urgent clinical and pharmacy review, while alternative causes are assessed.',
    ],
    wrong: [
      [
        'The wound response supports finishing the unchanged course before investigating the platelet decline.',
        'A falling count with active bleeding changes the current safety balance. Completing an unchanged course without review risks worsening harm.',
        'Successful treatment of a resistant infection is an important goal.',
        'misprioritization',
      ],
      [
        'The absence of heparin makes a clinically important medication-related platelet problem unlikely.',
        'Heparin is not the sole medicine associated with thrombocytopenia. The present exposure and duration support review for linezolid-related myelosuppression.',
        'HIT is a familiar medication-related cause of platelet decline.',
        'cue_misinterpretation',
      ],
      [
        'Normal temperature indicates infection control, so the gum bleeding is most likely an unrelated local problem.',
        'Local disease may coexist, but new bleeding with a major platelet fall cannot be separated from the systemic safety assessment.',
        'Gum bleeding can have dental causes and the infection appears improved.',
        'premature_closure',
      ],
    ],
    reasoning: [
      'Assess infection benefit separately from hematologic safety',
      'Connect treatment duration and host risk with new cytopenia',
      'Anticipate worsening bleeding while preserving an effective infection-treatment plan',
    ],
    conflict:
      'The target infection improves while a clinically important blood-cell adverse effect emerges.',
    anticipation:
      'Report bleeding and serial counts promptly and verify a specialist-authorized continuation, modification or alternative antimicrobial plan.',
    uncertainty:
      'The pattern supports concern for linezolid contribution but does not exclude other causes of thrombocytopenia.',
    debrief:
      'Successful infection treatment can coexist with new medication harm. Response review should ask what improved, what worsened and what the next exposure may do.',
    references: [ref.linezolid],
  },
  {
    key: 'antihypertensive-resting-standing-response',
    topic: 'Blood-pressure target versus functional tolerance',
    scenario:
      'An older client’s antihypertensive regimen is intensified after repeatedly high seated readings. At follow-up, seated pressure is 128/74 mmHg compared with 164/88 mmHg previously. Standing pressure is 92/58 mmHg with dizziness and a near-fall, while pulse remains 64 beats/min. The client has also eaten and drunk less during a recent illness. A diuretic remains on the list, and no medication review has occurred since the illness began.',
    cues: [
      'Recently intensified antihypertensive regimen',
      'Seated pressure reaches the intended range',
      'Symptomatic standing pressure 92/58 mmHg with near-fall',
      'Reduced intake during recent illness',
      'Continued diuretic without post-illness review',
    ],
    question:
      'Which evaluation best reflects treatment success and current safety?',
    answer: [
      'Seated pressure improved, but symptomatic postural hypotension means the regimen’s current tolerance needs review.',
      'A numerical seated target does not establish safe perfusion during activity. New illness, reduced intake and medication exposure may contribute; assess postural symptoms, falls risk and the individualized regimen rather than labeling the target value a complete success.',
    ],
    wrong: [
      [
        'The seated target demonstrates successful control, with standing symptoms best managed by reassurance about adjustment time.',
        'Symptomatic hypotension with a near-fall is a meaningful safety failure. It requires assessment rather than reassurance based on the seated value.',
        'Some adverse effects are transient after a medication change.',
        'premature_closure',
      ],
      [
        'A pulse of 64 beats/min excludes a circulatory cause for the near-fall and favors a balance disorder.',
        'A normal-range pulse does not exclude postural hypotension. The measured pressure change coincides with symptoms and must be incorporated.',
        'Tachycardia is often expected during volume depletion.',
        'cue_misinterpretation',
      ],
      [
        'Reduced intake explains the episode independently, so the recently changed medication plan need not be revisited.',
        'Illness and medication effects can interact. A plan tolerated before reduced intake may no longer be safe, particularly with a diuretic.',
        'Short-term illness can cause dehydration and dizziness.',
        'misprioritization',
      ],
    ],
    reasoning: [
      'Compare target achievement with function during position change',
      'Integrate changed intake with the intensified regimen',
      'Anticipate falls and reassess medication tolerance after intercurrent illness',
    ],
    conflict:
      'The measured treatment target improves while everyday function and standing perfusion worsen.',
    anticipation:
      'Arrange clinician-led medication and hydration review and provide individualized falls precautions while the cause and plan are clarified.',
    uncertainty:
      'The observations do not identify one culprit medicine or authorize unsupervised permanent discontinuation.',
    debrief:
      'A treatment target is useful when it serves safe function. Check the circumstances in which the client lives and moves, not just the best resting number.',
    references: [ref.reconciliation],
    sources: ['falls', 'fluids'],
  },
]

function compileSeed(
  seed: Seed,
  index: number,
  level: 'challenge' | 'advanced'
): QuestionDraftV2 {
  const cueIndices = seed.cues.map((_, i) => i)
  const initial: QuestionDraftV2['options'] = [
    { text: seed.answer[0], explanation: seed.answer[1], cues: cueIndices },
    ...seed.wrong.map(
      ([text, explanation, plausible, error]): ChoiceDraftV2 => ({
        text,
        explanation,
        plausible,
        error,
        cues: cueIndices,
      })
    ),
  ] as QuestionDraftV2['options']
  const correct = (index % 4) as 0 | 1 | 2 | 3
  const options = initial.map(
    (_, i) => initial[(i - correct + 4) % 4]!
  ) as QuestionDraftV2['options']
  return {
    id: `v2-progress-med-${seed.key}`,
    revision: '2.0:2026-12-29.1',
    collectionId: 'medications-safety',
    domain: 'pharmacology',
    setting: 'Adult interdisciplinary medication-safety review',
    level,
    primaryCompetency:
      level === 'challenge' ? 'analyze_cues' : 'evaluate_outcomes',
    topic: seed.topic,
    scenario: seed.scenario,
    cues: seed.cues,
    question: seed.question,
    options,
    correct,
    reasoning: seed.reasoning,
    debrief: seed.debrief,
    sources: ['medicationSafety', ...(seed.sources ?? [])],
    referenceUrls: seed.references,
    ...(seed.conflict ? { conflict: seed.conflict } : {}),
    ...(seed.anticipation ? { anticipation: seed.anticipation } : {}),
    ...(seed.uncertainty ? { uncertainty: seed.uncertainty } : {}),
  }
}

export const progressMedicationQuestions: QuestionDraftV2[] = [
  ...challenge.map((seed, i) => compileSeed(seed, i, 'challenge')),
  ...advanced.map((seed, i) => compileSeed(seed, i, 'advanced')),
]
