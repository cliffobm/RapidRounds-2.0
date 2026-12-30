import { test, expect } from '@playwright/test'
import { getRemediationPack } from '../lib/learning/remediation-packs'
import { remediationRecordKey } from '../lib/learning/storage'
import { clinicalText } from '../lib/learning/clinical-language'
import {
  newRemediationSession,
  answerRemediationStep,
} from '../lib/learning/remediation-pathway'

const wording =
  'Activate the rapid response team and assess and support the client’s airway and breathing within your scope of practice.'
for (const width of [320, 390]) {
  test(`reviewed emergency-response terminology preserves a resumed answer at ${width}px`, async ({
    page,
  }) => {
    const packId = 'cardiorespiratory-deterioration'
    const pack = getRemediationPack(packId)
    const started = Date.now() - 10 * 60_000
    const at = (minute: number) =>
      new Date(started + minute * 60_000).toISOString()
    let session = newRemediationSession(packId, at(0))
    for (let index = 0; index < 4; index++) {
      session = answerRemediationStep(
        packId,
        session,
        pack.steps[index]!.correct,
        at(index + 1)
      )!
    }
    const key = remediationRecordKey(packId),
      raw = JSON.stringify(session)
    await page.setViewportSize({ width, height: 844 })
    await page.addInitScript(
      ({ key, raw }) => {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, raw)
      },
      { key, raw }
    )
    await page.goto(`/review/${packId}`)
    const answer = page.getByRole('radio', { name: wording, exact: true })
    await expect(answer).toBeVisible()
    await expect(answer).toHaveAttribute('value', 'B')
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
      raw
    )
    await answer.check()
    await page
      .getByRole('button', { name: 'Submit answer', exact: true })
      .click()
    await expect(
      page.getByRole('heading', { name: 'Correct', exact: true })
    ).toBeVisible()
    await expect(page.getByText(/within training and protocol/)).toHaveCount(0)
    const saved = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      key
    )
    expect(saved.id).toBe(session.id)
    expect(saved.revision).toBe(session.revision)
    expect(saved.answers.slice(0, 4)).toEqual(session.answers)
    expect(saved.answers[4].selected).toBe('B')
    await page.reload()
    await expect(
      page.getByRole('heading', {
        name: clinicalText(pack.steps[5]!.prompt),
        exact: true,
      })
    ).toBeVisible()
    await page
      .getByText('Your answers and explanations', { exact: true })
      .click()
    await expect(page.getByText(wording, { exact: true }).first()).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true)
  })
}
