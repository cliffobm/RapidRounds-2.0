export type Explanation = [text: string, why: string]
export type Finding = [text: string, promptFollowUp: boolean, why: string]
export type ClinicalVariation = {
  patient: string
  opening: string
  findings: [Finding, Finding, Finding, Finding]
  discriminator: string
  interpretation: Explanation
  plan: Explanation
  followup: string
  response: Explanation
  reassessment?: [Finding, Finding, Finding, Finding]
}
export const change = (text: string, why: string): Finding => [text, true, why]
export const stable = (text: string, why: string): Finding => [text, false, why]
export function presentation(
  patient: string,
  opening: string,
  findings: ClinicalVariation['findings'],
  discriminator: string,
  interpretation: Explanation,
  plan: Explanation,
  followup: string,
  response: Explanation,
  reassessment?: ClinicalVariation['reassessment']
): ClinicalVariation {
  return {
    patient,
    opening,
    findings,
    discriminator,
    interpretation,
    plan,
    followup,
    response,
    ...(reassessment ? { reassessment } : {}),
  }
}
