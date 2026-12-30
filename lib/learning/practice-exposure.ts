/** Conservative editorial families, not a claim of equated difficulty.
 * A new ID must not make a familiar clinical problem independent again.
 * Keep aliases stable across editions and apply the same identity to selection
 * and evidence. Distinct questions still retain their own wording and scores. */
const relatedProblems: Record<string, string> = {
  'v2-progress-renal-creatinine-low-muscle': 'v2-renal-f-creatinine',
  'v2-progress-renal-hemodynamic-exposures': 'v2-renal-f-medicine',
  'v2-progress-renal-retention-with-bag': 'v2-renal-f-retention',
  'v2-progress-renal-hemolyzed-potassium': 'v2-renal-c-sample',
  'v2-progress-renal-potassium-rebound': 'v2-renal-c-rebound',
  'v2-progress-renal-post-insulin-sweating': 'v2-renal-c-glucose',
  'v2-progress-renal-fluid-challenge-no-benefit': 'v2-renal-c-fluid',
  'v2-progress-renal-dka-glucose-before-ketones': 'v2-renal-c-ketones',
  'v2-progress-renal-dka-hyperchloremic-recovery': 'v2-renal-a-resolution',
  'v2-progress-renal-post-obstruction-losses': 'v2-renal-a-diuresis',
  'v2-progress-cr-postoperative-pleuritic-change':
    'v2-ac-pulm-template-foundation-new-dyspnea-after-immobilization',
  'v2-ac-pulm-template-advanced-new-pleuritic-pain-during-pneumonia-treatment':
    'v2-ac-pulm-template-foundation-new-dyspnea-after-immobilization',
  'v2-progress-cr-oximeter-poor-signal':
    'v2-ac-pulm-template-advanced-low-saturation-with-uncertain-signal-quality',
  'v2-progress-cr-recurrent-anaphylaxis-breathing':
    'v2-ac-anaphylaxis-mods-trauma-sedation-challenge-persistent-breathing-compromise-after-epinephrine',
}

export function practiceExposureId(itemId: string) {
  return relatedProblems[itemId] ?? itemId
}
