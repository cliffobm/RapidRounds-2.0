import { clinicalText } from '../lib/learning/clinical-language'
import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import publishedReviews from '../lib/learning/__fixtures__/published-remediation-db1d48f.json'
import { getRemediationPack } from '../lib/learning/remediation-packs'
import { remediationRecordKey } from '../lib/learning/storage'
import { RECHECK_DELAY_MS } from '../lib/learning/remediation-pathway'
import {
  newRemediationSession as newMedication,
  answerRemediationStep as answerMedication,
  medicationRemediationPack,
  REMEDIATION_KEY,
} from '../lib/learning/remediation'

for (const packId of [
  'renal-metabolic',
  'cardiorespiratory-deterioration',
] as const) {
  const pack = getRemediationPack(packId)
  test(`${packId}: published answers are preserved before the updated questions start`, async ({
    page,
  }) => {
    const previous = publishedReviews.sessions.find(
      (entry) => entry.packId === packId
    )!
    const raw = JSON.stringify(previous.session)
    const key = remediationRecordKey(packId)
    const archiveKey = remediationRecordKey(packId, true)
    await page.addInitScript(
      ({ key, raw }) => {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, raw)
      },
      { key, raw }
    )
    await page.goto('/practice/review')
    const card = page.getByRole('region', {
      name: clinicalText(pack.title ?? ''),
      exact: true,
    })
    await expect(card.getByText('Saved version needs updating')).toBeVisible()
    await card
      .getByRole('link', {
        name: 'Keep previous work and update →',
        exact: true,
      })
      .click()
    await expect(page).toHaveURL(new RegExp(`/review/${packId}$`))
    await expect(page.getByRole('radio')).toHaveCount(0)
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
      raw
    )
    await page
      .getByRole('button', {
        name: 'Keep old copy and start updated review',
        exact: true,
      })
      .click()
    await expect(
      page.getByRole('heading', {
        name: clinicalText(pack.steps[0]!.prompt ?? ''),
        exact: true,
      })
    ).toBeVisible()
    const saved = await page.evaluate(
      ({ key, archiveKey }) => ({
        current: JSON.parse(localStorage.getItem(key)!),
        archive: JSON.parse(localStorage.getItem(archiveKey)!),
      }),
      { key, archiveKey }
    )
    expect(saved.current.revision).toBe(pack.revision)
    expect(saved.current.revision).not.toBe(previous.publishedRevision)
    expect(saved.current.answers).toEqual([])
    expect(saved.current.dueAt).toBeNull()
    expect(saved.archive).toHaveLength(1)
    expect(saved.archive[0].raw).toBe(raw)
    const first = pack.steps[0]!
    await page
      .getByRole('radio', {
        name: clinicalText(
          first.options.find((option) => option.id === first.correct)!.text ??
            ''
        ),
        exact: true,
      })
      .check()
    await page
      .getByRole('button', { name: 'Submit answer', exact: true })
      .click()
    await page.getByRole('link', { name: '← Progress', exact: true }).click()
    await expect(page).toHaveURL(/\/progress$/)
    await page.goto('/practice/review')
    await expect(
      page
        .getByRole('region', {
          name: clinicalText(pack.title ?? ''),
          exact: true,
        })
        .getByText('1 of 9 decisions completed.', { exact: true })
    ).toBeVisible()
    await page.goto('/settings/data')
    const downloaded = page.waitForEvent('download')
    await page
      .getByRole('button', { name: 'Export progress', exact: true })
      .click()
    const download = await downloaded
    const file = await download.path()
    expect(file).not.toBeNull()
    const exported = JSON.parse(await readFile(file!, 'utf8'))
    const review = exported.browserOnlyReviews.find(
      (entry: { packId: string }) => entry.packId === packId
    )
    expect(review.session.revision).toBe(pack.revision)
    expect(review.session.answers).toHaveLength(1)
    expect(review.archives[0].raw).toBe(raw)
  })
  test(`${packId}: phone entry, explanation, resume and matching case link`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/practice/review')
    await page
      .getByRole('link', {
        name:
          packId === 'renal-metabolic'
            ? 'Review renal and metabolic trends →'
            : 'Review cardiorespiratory deterioration →',
        exact: true,
      })
      .click()
    await expect(page).toHaveURL(new RegExp(`/review/${packId}$`))
    await page
      .getByRole('button', { name: 'Start review →', exact: true })
      .click()
    const step = pack.steps[0]!
    await page
      .getByRole('radio', {
        name: clinicalText(
          step.options.find((option) => option.id === step.correct)!.text ?? ''
        ),
        exact: true,
      })
      .check()
    await page
      .getByRole('button', { name: 'Submit answer', exact: true })
      .click()
    await expect(
      page.getByRole('heading', { name: 'Correct', exact: true })
    ).toBeVisible()
    await page.reload()
    await expect(
      page.getByRole('heading', {
        name: clinicalText(pack.steps[1]!.prompt ?? ''),
        exact: true,
      })
    ).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    const issues = await page.evaluate(async () => {
      const result = await (window as any).axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] },
      })
      return result.violations.map((issue: any) => ({
        id: issue.id,
        nodes: issue.nodes.map((node: any) => node.target),
      }))
    })
    expect(issues).toEqual([])
    await page.screenshot({
      path: `test-results/${packId}-mobile.png`,
      fullPage: true,
      animations: 'disabled',
    })
    await page.getByRole('link', { name: '← Progress', exact: true }).click()
    await expect(page).toHaveURL(/\/progress$/)
    await page.goto('/practice/review')
    const card = page.getByRole('region', {
      name: clinicalText(pack.title ?? ''),
      exact: true,
    })
    await expect(
      card.getByText('1 of 9 decisions completed.', { exact: true })
    ).toBeVisible()
    await card
      .getByRole('link', { name: 'Continue review →', exact: true })
      .click()
    await expect(
      page.getByRole('heading', {
        name: clinicalText(pack.steps[1]!.prompt ?? ''),
        exact: true,
      })
    ).toBeVisible()
  })
  test(`${packId}: saved next-day recheck completes with raw score and a concrete follow-up`, async ({
    page,
  }) => {
    await page.goto(`/review/${packId}`)
    await page
      .getByRole('button', { name: 'Start review →', exact: true })
      .click()
    for (let index = 0; index < 8; index++) {
      const step = pack.steps[index]!
      const option = step.options.find((option) =>
        index === 0 ? option.id !== step.correct : option.id === step.correct
      )!
      await page
        .getByRole('radio', {
          name: clinicalText(option.text ?? ''),
          exact: true,
        })
        .check()
      await page
        .getByRole('button', { name: 'Submit answer', exact: true })
        .click()
      await page
        .getByRole('button', {
          name: index === 7 ? 'View next step' : 'Next decision →',
          exact: true,
        })
        .click()
    }
    await expect(
      page.getByRole('heading', {
        name: 'Come back for a fresh check',
        exact: true,
      })
    ).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(0)
    await page.goto('/practice/review')
    await expect(
      page
        .getByRole('region', {
          name: clinicalText(pack.title ?? ''),
          exact: true,
        })
        .getByRole('link', { name: 'View saved review →', exact: true })
    ).toBeVisible()
    await page.evaluate(
      ({ key, shift }) => {
        const value = JSON.parse(localStorage.getItem(key)!)
        const earlier = (date: string) =>
          new Date(Date.parse(date) - shift).toISOString()
        value.startedAt = earlier(value.startedAt)
        value.updatedAt = earlier(value.updatedAt)
        value.dueAt = earlier(value.dueAt)
        value.answers = value.answers.map((answer: any) => ({
          ...answer,
          answeredAt: earlier(answer.answeredAt),
        }))
        localStorage.setItem(key, JSON.stringify(value))
      },
      { key: remediationRecordKey(packId), shift: RECHECK_DELAY_MS + 60_000 }
    )
    await page.reload()
    await page
      .getByRole('region', {
        name: clinicalText(pack.title ?? ''),
        exact: true,
      })
      .getByRole('link', { name: 'Take the recheck →', exact: true })
      .click()
    await expect(page).toHaveURL(new RegExp(`/review/${packId}$`))
    const recheck = pack.steps[8]!
    await expect(
      page.getByRole('heading', {
        name: clinicalText(recheck.prompt ?? ''),
        exact: true,
      })
    ).toBeVisible()
    await page
      .getByRole('radio', {
        name: clinicalText(
          recheck.options.find((option) => option.id === recheck.correct)!
            .text ?? ''
        ),
        exact: true,
      })
      .check()
    await page
      .getByRole('button', { name: 'Submit answer', exact: true })
      .click()
    await page
      .getByRole('button', { name: 'View review results', exact: true })
      .click()
    await expect(
      page.getByRole('heading', { name: 'One skill to revisit', exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('link', {
        name: 'Apply this reasoning in a case →',
        exact: true,
      })
    ).toHaveAttribute(
      'href',
      packId === 'renal-metabolic'
        ? '/evolving/case-room-kidney-trend?afterReview=renal-metabolic'
        : '/evolving/case-room-respiratory-change?afterReview=cardiorespiratory-deterioration'
    )
    await expect(page.getByText(/does not establish mastery/)).toBeVisible()
    await page.goto('/practice/review')
    await expect(
      page
        .getByRole('region', {
          name: clinicalText(pack.title ?? ''),
          exact: true,
        })
        .getByText(
          'Guided review: 7 of 8 answers correct. Delayed recheck: correct.',
          { exact: true }
        )
    ).toBeVisible()
  })
}
test('existing medication checkpoints survive use of a new renal pathway', async ({
  page,
}) => {
  const initial = newMedication(new Date().toISOString())
  const old = answerMedication(
    initial,
    medicationRemediationPack.steps[0]!.correct,
    new Date().toISOString()
  )!
  await page.addInitScript(
    ({ key, record }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify(record))
    },
    { key: REMEDIATION_KEY, record: old }
  )
  await page.goto('/review/renal-metabolic')
  await page
    .getByRole('button', { name: 'Start review →', exact: true })
    .click()
  const first = getRemediationPack('renal-metabolic').steps[0]!
  await page
    .getByRole('radio', {
      name: clinicalText(first.options[0]!.text ?? ''),
      exact: true,
    })
    .check()
  await page.getByRole('button', { name: 'Submit answer', exact: true }).click()
  await page.goto('/review/medication-safety')
  await expect(
    page.getByRole('heading', {
      name: clinicalText(medicationRemediationPack.steps[1]!.prompt ?? ''),
      exact: true,
    })
  ).toBeVisible()
  expect(
    await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      REMEDIATION_KEY
    )
  ).toEqual(old)
})
