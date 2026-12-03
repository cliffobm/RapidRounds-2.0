import {
  presentation as p,
  change as c,
  stable as s,
  type ClinicalVariation,
} from './round-variation-types'
export const respiratoryPresentations: Record<string, ClinicalVariation[]> = {
  'a-change-in-breathing': [
    p(
      'Kai · 62',
      'During pneumonia treatment, compare the next assessment with the documented handoff.',
      [
        c(
          'RR is now 30/min with accessory-muscle use.',
          'The new effort and rate show increased respiratory work.'
        ),
        c(
          'SpO₂ is 91% despite an increase in prescribed oxygen support.',
          'A higher oxygen requirement with a below-target reading suggests worsening oxygenation.'
        ),
        s(
          'The blood pressure is unchanged from the previous assessment.',
          'An unchanged pressure is not a new circulatory decline in this row.'
        ),
        s(
          'The previously documented cough is unchanged.',
          'This background symptom has not changed, although it remains part of the respiratory history.'
        ),
      ],
      'The device is correctly fitted and the repeat oximeter signal is reliable.',
      [
        'Gas exchange and respiratory work are worsening despite support.',
        'The reliable below-target saturation and increased work belong together; stable pressure does not cancel the respiratory change.',
      ],
      [
        'Report the increased oxygen requirement, reliable saturation and work of breathing for urgent bedside reassessment.',
        'The support needed to produce a reading is part of the trend and makes the deterioration concrete.',
      ],
      'After team-directed care, SpO₂ reaches 95%, but RR remains 30/min with accessory-muscle use.',
      [
        'Oxygenation has improved while respiratory work remains unresolved.',
        'Reassess effort, rate and responsiveness alongside oxygen need instead of treating the saturation target as complete recovery.',
      ]
    ),
    p(
      'Devon · 47',
      'A favorable oxygen reading is recorded after a change in prescribed support.',
      [
        c(
          'Prescribed oxygen has increased from 2 L/min to 5 L/min to maintain SpO₂ 95%.',
          'A maintained saturation on substantially greater support can conceal a deterioration in oxygen requirement.'
        ),
        c(
          'The patient can now speak only in shorter phrases.',
          'A new speech limitation can indicate increased respiratory burden.'
        ),
        c(
          'RR is 28/min rather than 20/min.',
          'The rise from the documented baseline adds to the clinical concern.'
        ),
        s(
          'Alertness remains at the documented baseline.',
          'This is reassuring in that domain but does not negate the other changes.'
        ),
      ],
      'A reliable repeat remains 95% on the higher prescribed support; there is no device problem.',
      [
        'The same saturation is being maintained at a greater physiological support cost.',
        'The oxygen requirement and changing speech and rate are evidence of deterioration even when the displayed saturation matches handoff.',
      ],
      [
        'Communicate both the oxygen-support increase and the new speech and breathing changes.',
        'Reporting the number without the support level would omit the key comparison needed for review.',
      ],
      'The team reviews the patient. Later, RR returns to 20/min, full sentences are comfortable and SpO₂ remains 95% on a lower prescribed oxygen requirement.',
      [
        'Several respiratory measures now support improvement.',
        'The coordinated response is more persuasive than saturation alone; continue the ordered monitoring and reassess any reversal.',
      ]
    ),
    p(
      'Robin · 70',
      'The respiratory rate has fallen after a period of visibly rapid breathing.',
      [
        c(
          'RR is now 18/min but breaths are shallow after an earlier rate of 32/min.',
          'A lower rate with shallow breathing may represent reduced effective ventilation rather than recovery.'
        ),
        c(
          'The patient is newly difficult to engage.',
          'New reduced responsiveness needs prompt assessment with the breathing pattern.'
        ),
        c(
          'Reliable SpO₂ is 89% on unchanged prescribed oxygen.',
          'The below-target saturation adds an oxygenation concern.'
        ),
        s(
          'The oxygen tubing is connected and the flow matches the prescription.',
          'The equipment check shows no new delivery discrepancy in this row.'
        ),
      ],
      'Repeated assessment confirms shallow breathing and reduced responsiveness rather than comfortable rest.',
      [
        'The lower rate may reflect worsening respiratory effectiveness, not successful recovery.',
        'Rate alone cannot establish adequate ventilation; the shallow breaths, hypoxemia and new mental-state change argue against reassurance.',
      ],
      [
        'Obtain immediate help and reassess airway and breathing under the deterioration pathway.',
        'The current respiratory effectiveness and responsiveness determine urgency, not whether the numerical rate looks closer to normal.',
      ],
      'Following team-directed care, the patient is more responsive and SpO₂ improves, but breaths remain shallow.',
      [
        'The response is incomplete because respiratory effectiveness still needs reassessment.',
        'Describe the improving and persisting findings separately and continue the team’s ventilation and observation plan.',
      ]
    ),
    p(
      'Eden · 56',
      'An unexpectedly low spot reading is obtained during a routine pneumonia reassessment.',
      [
        c(
          'The first probe reads 84% with a poor waveform and cold fingers.',
          'The measurement needs prompt verification rather than automatic acceptance or dismissal.'
        ),
        s(
          'The patient is alert and speaks in full sentences.',
          'No new responsiveness or speech limitation is described.'
        ),
        s(
          'RR remains 20/min without increased effort.',
          'The current breathing assessment is unchanged in this row.'
        ),
        s(
          'The oxygen device and prescription are unchanged.',
          'There is no reported new oxygen-delivery requirement.'
        ),
      ],
      'After checking the patient and warming the hand, two reliable probes read 95%; breathing and cognition remain at baseline.',
      [
        'The verified discrepancy supports artifact in the isolated first reading.',
        'The reliable repeat and concordant clinical assessment support that interpretation; a poor signal alone would not have been enough to ignore the low reading.',
      ],
      [
        'Document the unreliable reading and reliable repeats, then continue the prescribed observation plan.',
        'The discrepancy has been assessed in context; keep monitoring and reassess any genuinely new respiratory change.',
      ],
      'The next reliable check remains 95% on the same support, with comfortable speech and no new effort.',
      [
        'The subsequent assessment supports continued clinical stability.',
        'Use reliable measurements and the whole patient rather than carrying an unverified value forward as established deterioration.',
      ]
    ),
    p(
      'Cameron · 44',
      'The patient reports pleuritic discomfort during pneumonia treatment.',
      [
        c(
          'Pain is limiting deep breaths and RR rises to 26/min.',
          'New pain-related breathing limitation needs assessment in the respiratory context.'
        ),
        s(
          'Reliable SpO₂ remains 95% on the prescribed support.',
          'This row shows no new oxygenation decline.'
        ),
        s(
          'The patient remains alert and can explain the pain.',
          'There is no new cognitive change in this row.'
        ),
        s(
          'Pressure and peripheral perfusion are unchanged.',
          'No new circulation change is described here.'
        ),
      ],
      'Following prescribed analgesia and review, the patient breathes more comfortably and RR returns to 20/min without an oxygen increase.',
      [
        'Pain-related splinting appears to have contributed to the earlier respiratory change.',
        'The temporal improvement supports a contribution from pain without proving that the underlying pneumonia has resolved.',
      ],
      [
        'Report the linked pain and respiratory response and continue the reviewed respiratory plan.',
        'The reassessment supports an individualized response rather than either dismissing pain or declaring the infection cured.',
      ],
      'The patient remains comfortable, RR 20/min and SpO₂ 95%; the prescribed pneumonia treatment and follow-up continue.',
      [
        'The immediate breathing response has improved while the underlying illness still requires care.',
        'Distinguish a supported symptom improvement from proof of complete disease resolution.',
      ]
    ),
    p(
      'Parker · 65',
      'The next assessment shows a new change that is not captured by the oxygen reading.',
      [
        c(
          'The patient is newly disoriented.',
          'A new mental-state change is clinically important even when oxygen saturation is maintained.'
        ),
        c(
          'RR has risen to 26/min.',
          'The breathing trend adds a second changed domain.'
        ),
        s(
          'SpO₂ remains 95% on the same prescribed support.',
          'There is no new saturation decline in this row.'
        ),
        s(
          'The previously documented sputum color is unchanged.',
          'This background finding has no new change by itself.'
        ),
      ],
      'The mental-state change is confirmed against the handoff; a repeat saturation remains reliable and in target.',
      [
        'The patient has a genuine acute change despite maintained oxygenation.',
        'A target-range saturation does not account for new confusion and tachypnea; respiratory, systemic and other acute causes need assessment.',
      ],
      [
        'Escalate the confirmed baseline-to-current cognitive and breathing changes rather than waiting for saturation to fall.',
        'The current clinical change already supports review while the cause remains uncertain.',
      ],
      'After review and prescribed care, cognition returns toward baseline, but RR remains above the earlier rate.',
      [
        'There is improvement in cognition with a persisting respiratory trend to follow.',
        'Reassessment should identify both the benefit and the unresolved finding rather than converting one improvement into an all-clear.',
      ]
    ),
    p(
      'Finley · 52',
      'This pneumonia reassessment is performed after the prescribed treatment plan has been reviewed.',
      [
        s(
          'RR is 18/min with comfortable, unlabored breathing.',
          'This is not an adverse rise or ineffective-breathing pattern in the information shown.'
        ),
        s(
          'SpO₂ is 96% on a lower prescribed oxygen requirement.',
          'The target is maintained with less support, supporting improvement in this domain.'
        ),
        s(
          'The patient is alert and conversing at baseline.',
          'No new mental-state change is described.'
        ),
        s(
          'The patient can sit and speak without the earlier distress.',
          'The functional respiratory response is improving rather than worsening.'
        ),
      ],
      'The lower support level was prescribed by the team and reliable measurements remain in target.',
      [
        'The combined findings support improvement rather than a new acute deterioration.',
        'Comfort, cognition, rate and oxygen requirement are moving in a consistent direction; this does not establish that all treatment can stop.',
      ],
      [
        'Continue the reviewed treatment and observation plan and report any renewed deterioration.',
        'The described response supports planned monitoring rather than automatically escalating an emergency or stopping the illness treatment.',
      ],
      'At the agreed next check, the same favorable pattern is sustained.',
      [
        'The reassessment supports a sustained response under the current plan.',
        'Continue to judge the whole response and the prescribed monitoring interval; recovery is a trend rather than a single value.',
      ]
    ),
    p(
      'Alexis · 60',
      'After a brief earlier improvement, new respiratory changes develop.',
      [
        c(
          'RR rises again to 34/min.',
          'A renewed upward trend after initial improvement requires another assessment.'
        ),
        c(
          'Reliable SpO₂ falls to 90% on the prescribed support.',
          'The renewed below-target reading indicates that the earlier response has not been sustained.'
        ),
        c(
          'The patient is increasingly restless.',
          'A new behavior change adds to the current respiratory concern.'
        ),
        s(
          'The original antibiotic administration is documented as completed.',
          'Treatment administration is not a new observation of recovery.'
        ),
      ],
      'The oxygen setup is correct; the repeat confirms the same findings.',
      [
        'The earlier improvement has not been sustained.',
        'The current reliable respiratory and behavioral changes outweigh reassurance based only on treatment having been given.',
      ],
      [
        'Re-escalate the new trajectory and the time of recurrence for urgent review.',
        'A renewed change requires an updated response even if the patient was reviewed recently.',
      ],
      'Following further team assessment, saturation improves but restlessness has not returned to baseline.',
      [
        'The second response also needs whole-patient reassessment.',
        'Persistent behavioral change remains part of the clinical picture and should not be dismissed because oxygenation improved.',
      ]
    ),
    p(
      'Reese · 39',
      'The patient looks more breathless even though the monitor remains in target.',
      [
        c(
          'RR is 30/min with new chest recession.',
          'The work of breathing has increased from the handoff.'
        ),
        c(
          'The patient pauses between short phrases.',
          'The new functional limitation supports the observed respiratory burden.'
        ),
        s(
          'Reliable SpO₂ remains 95% on unchanged support.',
          'This reading is reassuring for oxygenation alone.'
        ),
        s(
          'The patient remains oriented.',
          'No cognitive decline is described in this row.'
        ),
      ],
      'The increased effort persists during a repeat bedside assessment rather than only immediately after a cough.',
      [
        'Maintained oxygenation is coexisting with increased respiratory work.',
        'The current effort and speech changes need interpretation alongside saturation; the number alone does not establish adequate respiratory reserve.',
      ],
      [
        'Communicate the persistent effort and speech changes with the oxygen context for prompt review.',
        'The request should describe the patient’s functional change, rather than only repeating the reassuring monitor value.',
      ],
      'After reviewed treatment, RR is lower and speech improves, but new fatigue is reported.',
      [
        'The observed benefit needs to be weighed alongside the new fatigue.',
        'Reassess respiratory effectiveness and alertness instead of assuming that a lower rate alone proves recovery.',
      ]
    ),
  ],
  'the-target-is-not-the-whole-story': [
    p(
      'Ellis · 71',
      'The patient has the documented prior hypercapnic failure and prescribed 88–92% target.',
      [
        c(
          'New drowsiness follows a sedating medicine.',
          'The exposure timeline is a relevant possible contributor.'
        ),
        c(
          'RR is 8/min.',
          'The reduced rate with drowsiness raises concern about ventilation.'
        ),
        s(
          'SpO₂ remains 90% on controlled oxygen.',
          'The target-range saturation does not directly measure ventilation.'
        ),
        s(
          'The oxygen device matches the current prescription.',
          'There is no new device discrepancy in this row.'
        ),
      ],
      'The administration record confirms that the medicine preceded the change in alertness and breathing.',
      [
        'Medication-associated ventilatory impairment is a priority concern.',
        'The timing, drowsiness and slow breathing fit a possible contribution that is not excluded by target-range saturation.',
      ],
      [
        'Obtain urgent bedside review and provide the dose, timing, alertness and breathing trend.',
        'The responder needs the exposure timeline and current physiology while the team assesses ventilation and other causes.',
      ],
      'After reviewed care, classify these observations individually.',
      [
        'The response must be assessed using alertness, breathing and the reviewed gas trend.',
        'An oxygen reading within the prescription cannot independently confirm recovery of ventilation.',
      ],
      [
        c(
          'The patient becomes harder to wake.',
          'This is a new worsening responsiveness trend.'
        ),
        c(
          'A reviewed repeat gas shows increasing carbon dioxide with a falling pH.',
          'The new respiratory acidosis needs prompt review.'
        ),
        s(
          'SpO₂ remains 90% on the prescribed device.',
          'This is unchanged oxygenation in the stated target.'
        ),
        s(
          'The medicine exposure and follow-up plan have been directly acknowledged by the team.',
          'This communication task is already completed; report subsequent changes.'
        ),
      ]
    ),
    p(
      'Rowan · 66',
      'Breathing has remained fast during the COPD admission.',
      [
        c(
          'RR is now 30/min with smaller breaths.',
          'Rapid breathing does not guarantee adequate alveolar ventilation.'
        ),
        c(
          'The patient is newly fatigued and less engaged.',
          'The change in alertness and endurance needs assessment with breathing effectiveness.'
        ),
        s(
          'SpO₂ is 91% within the prescribed target.',
          'The oxygenation target does not show carbon dioxide clearance.'
        ),
        s(
          'The current oxygen flow matches the prescription.',
          'No delivery discrepancy is described.'
        ),
      ],
      'The team reports a repeat gas with worsening respiratory acidosis compared with handoff.',
      [
        'Ventilatory deterioration can occur despite tachypnea and a target-range saturation.',
        'The shallow pattern, fatigue and gas trend challenge an assumption that a fast rate guarantees adequate ventilation.',
      ],
      [
        'Report the pattern, fatigue and gas change for urgent reassessment of respiratory support.',
        'Support decisions require the whole clinical and investigation picture rather than the oxygen reading alone.',
      ],
      'During continued team care, classify each follow-up finding.',
      [
        'Reassessment should distinguish a genuine response from persisting ventilatory concerns.',
        'The rate, depth, alertness and gas trend are complementary rather than interchangeable.',
      ],
      [
        c(
          'The breaths become shallower with increasing drowsiness.',
          'The clinical pattern is worsening even if the numerical rate is still high.'
        ),
        c(
          'The reviewed gas shows a further pH decline.',
          'A worsening acidosis adds objective concern.'
        ),
        c(
          'The patient can no longer complete the same short phrase as earlier.',
          'The new functional decline requires prompt attention.'
        ),
        s(
          'The prescribed saturation target remains documented as 88–92%.',
          'This row describes an unchanged prescription, not a new clinical deterioration.'
        ),
      ]
    ),
    p(
      'Sage · 74',
      'A device change has occurred since handoff; the patient remains readily responsive.',
      [
        c(
          'SpO₂ is now 97% on a device that does not match the prescribed controlled-oxygen plan.',
          'The discrepancy and above-target reading need prompt review against the prescription.'
        ),
        s('RR remains 22/min.', 'There is no new rate change in this row.'),
        s(
          'The patient is alert and conversing at baseline.',
          'There is no new responsiveness decline.'
        ),
        s(
          'Pressure is unchanged from the last assessment.',
          'No new pressure decline is described.'
        ),
      ],
      'The prescription is confirmed as 88–92%; a treating clinician is available to review the device discrepancy and gas assessment.',
      [
        'The immediate issue is a mismatch between delivered oxygen and the individualized prescription.',
        'An above-target saturation should prompt a prescription and delivery check; it does not by itself prove respiratory acidosis.',
      ],
      [
        'Reconcile the device with the prescription and local oxygen protocol and notify the team of the discrepancy.',
        'Do not assume that more oxygen is necessarily better or remove oxygen indiscriminately; use the individualized plan and clinical assessment.',
      ],
      'After the prescribed device is restored, review the following findings.',
      [
        'Restoring the prescription is a process correction; the clinical and gas response still matters.',
        'A corrected device alone does not establish the absence of an associated physiological effect.',
      ],
      [
        s(
          'SpO₂ returns to 90% on the correct prescribed device.',
          'The reading and device now match the stated plan.'
        ),
        s(
          'The patient remains alert with RR 22/min.',
          'The clinical assessment remains at baseline in this row.'
        ),
        s(
          'The team has reviewed the gas and documented no new acidosis.',
          'This investigation describes no new adverse change.'
        ),
        c(
          'The patient later develops new drowsiness.',
          'A subsequent mental-state change still needs assessment despite correction of the device.'
        ),
      ]
    ),
    p(
      'Jules · 63',
      'A new low oxygen reading develops during controlled-oxygen treatment.',
      [
        c(
          'SpO₂ falls to 84%.',
          'The below-target reading needs prompt assessment.'
        ),
        c(
          'The oxygen tubing is found disconnected.',
          'A delivery interruption is an immediately actionable assessment finding.'
        ),
        c(
          'RR is 28/min with new breathlessness.',
          'The clinical breathing change adds to the oxygenation concern.'
        ),
        s(
          'The patient is oriented and can describe the onset.',
          'Responsiveness remains unchanged in this row.'
        ),
      ],
      'The prescribed delivery is restored under protocol and SpO₂ returns to 90%, but breathing remains more labored than handoff.',
      [
        'A delivery problem contributed, but the persisting clinical change is not yet explained away.',
        'Correcting the setup and saturation does not establish that all respiratory concerns have resolved.',
      ],
      [
        'Report the delivery interruption, correction and persisting effort for prompt reassessment.',
        'The team needs both the corrected cause and what remains unresolved, including the possible need for gas assessment.',
      ],
      'After further review, assess each follow-up observation.',
      [
        'The full response determines whether recovery is sustained.',
        'Continue to compare effort, alertness and ventilation information with the prescribed oxygen target.',
      ],
      [
        s(
          'The device remains connected and matches the prescription.',
          'The earlier delivery fault has been corrected.'
        ),
        s(
          'SpO₂ remains in the prescribed range.',
          'There is no new oxygenation decline in this row.'
        ),
        c(
          'Breathlessness increases again despite the correct setup.',
          'A renewed clinical change needs follow-up beyond another equipment check.'
        ),
        c(
          'The patient becomes less responsive than at handoff.',
          'New reduced responsiveness raises an additional ventilatory concern.'
        ),
      ]
    ),
    p(
      'Blair · 69',
      'The team is comparing the present assessment with a documented chronic blood-gas pattern.',
      [
        s(
          'SpO₂ is 90% on the prescribed controlled oxygen.',
          'This matches the individual oxygen target.'
        ),
        s(
          'RR is 22/min and breathing is comfortable.',
          'No acute adverse breathing pattern is described.'
        ),
        s(
          'The patient is alert and conversing at baseline.',
          'There is no new responsiveness decline.'
        ),
        s(
          'A reviewed gas shows the documented chronic carbon-dioxide elevation without a new pH decline.',
          'Chronic hypercapnia and new respiratory acidosis are different findings.'
        ),
      ],
      'The treating team confirms that the gas is consistent with the documented stable baseline and sets the next reassessment.',
      [
        'The combined information supports the documented stable pattern rather than a newly established acute acidosis.',
        'Interpret a gas against baseline and current clinical findings; carbon dioxide elevation alone does not establish a new acute decline.',
      ],
      [
        'Continue the individualized oxygen and observation plan and report new symptoms or a changed gas trend.',
        'Stable baseline information supports the reviewed plan without eliminating the need for continued observation.',
      ],
      'At the next prescribed check, classify these findings individually.',
      [
        'The sustained baseline pattern is reassuring while any new change remains actionable.',
        'Do not manufacture deterioration from a chronic value, or dismiss a genuinely new clinical finding because the prior gas was stable.',
      ],
      [
        s(
          'Alertness remains at the documented baseline.',
          'No new cognitive change is described.'
        ),
        s(
          'RR remains 22/min without new effort.',
          'The breathing pattern is unchanged.'
        ),
        s(
          'The reviewed gas again shows no new pH decline.',
          'There is no new acidosis described.'
        ),
        s(
          'SpO₂ remains 90% on the prescribed support.',
          'This is sustained target-range oxygenation, interpreted with the other stable findings.'
        ),
      ]
    ),
    p(
      'Ari · 72',
      'The patient is found with eyes closed after a quiet period on the ward.',
      [
        s(
          'The patient wakes readily to voice and converses normally.',
          'Readily reversible rest with baseline conversation is different from worsening responsiveness.'
        ),
        s(
          'RR is 20/min with normal depth for this patient.',
          'No ineffective or newly depressed breathing pattern is described.'
        ),
        s(
          'SpO₂ is 90% on the prescribed device.',
          'The reading remains within the individualized target.'
        ),
        s(
          'The team has reviewed an unchanged gas without new acidosis.',
          'The available investigation does not show a new acidotic trend.'
        ),
      ],
      'Repeat bedside assessment confirms comfortable breathing and usual cognition after waking.',
      [
        'The information supports ordinary rest more than an acute ventilatory decline.',
        'The interpretation uses easy arousal, breathing and the reviewed gas together; closed eyes or saturation alone would be insufficient.',
      ],
      [
        'Continue prescribed observation while remaining alert for a genuinely new breathing or responsiveness change.',
        'There is no new acute decline described that independently requires emergency escalation.',
      ],
      'Later, review each new or unchanged observation on its own.',
      [
        'A reassuring assessment does not remove the need to respond to later change.',
        'Use the current patient and trajectory at each reassessment.',
      ],
      [
        s(
          'The patient again wakes easily and converses at baseline.',
          'This is sustained usual responsiveness.'
        ),
        s(
          'Breathing remains comfortable at the documented rate.',
          'No new respiratory decline is described.'
        ),
        c(
          'A later assessment finds the patient much harder to wake.',
          'This would be a genuine new change rather than the earlier pattern of ordinary rest.'
        ),
        s(
          'The oxygen prescription remains unchanged.',
          'An unchanged prescription is background information, not proof of a new event.'
        ),
      ]
    ),
    p(
      'Noel · 67',
      'The recorded respiratory rate looks numerically reassuring.',
      [
        c(
          'RR is 16/min but the breaths are newly shallow.',
          'Adequate ventilation depends on effective air movement, not rate alone.'
        ),
        c(
          'The patient is less responsive than at handoff.',
          'The mental-state change increases concern about ventilation.'
        ),
        s(
          'SpO₂ remains 91% on the prescribed oxygen.',
          'Target-range oxygenation does not measure carbon dioxide clearance.'
        ),
        s(
          'There is no new pressure decline.',
          'This row has no new circulatory change.'
        ),
      ],
      'The team reviews a repeat gas showing rising carbon dioxide and a falling pH.',
      [
        'The current pattern supports inadequate ventilation despite a rate within a familiar numerical range.',
        'The shallow breaths, altered responsiveness and acidotic trend account for the concern more convincingly than the rate alone.',
      ],
      [
        'Escalate the breathing effectiveness, responsiveness and gas trend together.',
        'A focused handoff should explain why an apparently ordinary respiratory rate is not reassuring in this patient.',
      ],
      'During team-directed care, classify these reassessment findings.',
      [
        'Improvement in ventilation needs confirmation in the clinical and investigation response.',
        'Continue reassessment rather than using one favorable number as a substitute for the whole response.',
      ],
      [
        c(
          'Shallow breathing persists with increasing drowsiness.',
          'The clinical ventilatory concern remains unresolved.'
        ),
        c(
          'A reviewed gas has a further pH decline.',
          'The investigation trend is worsening.'
        ),
        s(
          'SpO₂ remains within the prescribed range.',
          'There is no new saturation change in this row.'
        ),
        s(
          'The exposure history and recent medicine timings have been reviewed.',
          'This assessment task is completed; communicate subsequent exposures or changes.'
        ),
      ]
    ),
    p(
      'Lee · 75',
      'A new symptom cluster appears during the respiratory admission.',
      [
        c(
          'There is new fever and changed sputum compared with handoff.',
          'New infection-related symptoms need integration with the respiratory assessment.'
        ),
        c(
          'RR rises to 28/min with increased effort.',
          'This is a clinically relevant breathing change.'
        ),
        s(
          'SpO₂ remains 91% within the prescribed target.',
          'The target remains met for oxygenation, but does not explain the other findings.'
        ),
        s(
          'The patient remains alert.',
          'No new cognitive decline is described in this row.'
        ),
      ],
      'The team is assessing possible infection and the need for repeat blood gases; no single cause has yet been confirmed.',
      [
        'There is a new respiratory illness pattern that needs assessment beyond the saturation value.',
        'The infection-related and breathing changes may alter the working explanation even while the oxygen target is maintained.',
      ],
      [
        'Communicate the new symptom timing and breathing change under the ward deterioration pathway.',
        'The review should include possible contributors and ventilation information without assuming that every change is solely carbon-dioxide retention.',
      ],
      'After prescribed care, classify these findings in the next assessment.',
      [
        'Separate a symptom response from resolution of the respiratory concern.',
        'A lower fever does not establish recovery of breathing or ventilation.',
      ],
      [
        s(
          'Temperature falls after the prescribed antipyretic.',
          'This is a response in one symptom and does not establish full recovery.'
        ),
        c(
          'RR and effort continue to increase.',
          'The continuing respiratory trend needs prompt review.'
        ),
        c(
          'New drowsiness develops.',
          'A new responsiveness decline adds a ventilation concern.'
        ),
        s(
          'The team has acknowledged the changed sputum and exposure history.',
          'This communication gap is closed in the information shown.'
        ),
      ]
    ),
    p(
      'Dale · 70',
      'A previously improved assessment changes again later in the shift.',
      [
        c(
          'New drowsiness returns after an earlier period of usual alertness.',
          'The recurrence changes the assessment despite the earlier benefit.'
        ),
        c(
          'RR falls to 10/min.',
          'The new reduction with drowsiness raises a ventilatory concern.'
        ),
        s(
          'SpO₂ stays at 90% on controlled oxygen.',
          'Maintained target saturation does not exclude recurrent ventilatory impairment.'
        ),
        s(
          'The prescribed oxygen device has not changed.',
          'There is no new delivery mismatch in this row.'
        ),
      ],
      'A new sedating exposure is identified in the administration record after the earlier review.',
      [
        'The recurrent breathing and responsiveness changes require a renewed exposure and ventilation assessment.',
        'An earlier improvement does not exclude a later contributor or recurring impairment.',
      ],
      [
        'Re-escalate with the recurrence time and new medicine exposure, following the unit’s immediate support protocol.',
        'The response needs to be updated to the current physiology and timeline rather than relying on the earlier assessment.',
      ],
      'While the team reassesses, classify each follow-up finding.',
      [
        'Reassessment must establish whether the recurrence is resolving or persisting.',
        'Continue the individualized plan and communicate new adverse trends even when the oxygen number remains in target.',
      ],
      [
        c(
          'The patient is increasingly difficult to rouse.',
          'This is a worsening responsiveness trend.'
        ),
        s(
          'The team has the new medicine name, dose and time.',
          'The exposure communication is complete in this row.'
        ),
        c(
          'RR falls further below the last recorded rate.',
          'The respiratory change is worsening.'
        ),
        s(
          'The saturation target and correct device remain documented.',
          'The prescription is unchanged; it is not evidence that ventilation has recovered.'
        ),
      ]
    ),
  ],
}
