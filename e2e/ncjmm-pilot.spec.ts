import { clinicalText } from '../lib/learning/clinical-language'
import { test, expect, type Page } from '@playwright/test'
import { clinicalCases } from '../lib/learning/clinical-cases'
import { clinicalCaseSessionId } from '../lib/learning/clinical-case-session'
import { historyKey, readAttempts } from '../lib/learning/attempt-history'
import type { CaseItem } from '../lib/learning/clinical-case-types'

async function answer(page: Page, item: CaseItem, partial = false) {
  if (item.format === 'plan')
    throw new Error('Focused case fixtures must retain their original formats')
  if (item.format === 'matrix') {
    for (const [index, row] of item.rows.entries()) {
      const column = item.columns.find((c) =>
        partial && index === 2 ? c.id !== row.correct : c.id === row.correct
      )!
      await page
        .getByRole('group', { name: clinicalText(row.text ?? ''), exact: true })
        .getByRole('radio', {
          name: clinicalText(column.text ?? ''),
          exact: true,
        })
        .check()
    }
  } else {
    const ids =
      item.format === 'single'
        ? [item.correct]
        : partial
          ? [
              item.correct[0]!,
              item.options.find((o) => !item.correct.includes(o.id))!.id,
            ]
          : item.correct
    for (const id of ids)
      await page
        .getByRole(item.format === 'single' ? 'radio' : 'checkbox', {
          name: clinicalText(item.options.find((o) => o.id === id)!.text ?? ''),
          exact: true,
        })
        .check()
  }
}

for (const story of clinicalCases)
  for (const variant of story.variants) {
    test(`${story.id}/${variant.id}: phone case scores partial credit, resumes and links remediation`, async ({
      page,
    }) => {
      await page.setViewportSize({
        width:
          ['neuro-deterioration', 'lithium-toxicity'].includes(story.id) &&
          variant.id === 'v01'
            ? 320
            : 390,
        height: 844,
      })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      if (
        ['sepsis-reassessment', 'insulin-safety'].includes(story.id) &&
        variant.id === 'v02'
      ) {
        await page.goto('/settings')
        await page.getByRole('radio', { name: 'Dark', exact: true }).check()
      }
      await page.goto(`/evolving/${story.id}`)
      await page
        .getByRole('radio', { name: variant.label, exact: true })
        .check()
      await page
        .getByRole('button', { name: 'Start case', exact: true })
        .click()
      for (const [index, item] of variant.items.entries()) {
        await expect(
          page.getByRole('heading', {
            name: clinicalText(item.prompt ?? ''),
            exact: true,
          })
        ).toBeVisible()
        await expect(
          page.getByText(clinicalText(item.reasoning ?? ''), { exact: true })
        ).toHaveCount(0)
        if (index < 5)
          await expect(
            page.getByText(
              clinicalText(variant.items[index + 1]!.update ?? ''),
              { exact: true }
            )
          ).toHaveCount(0)
        await answer(page, item, index < 2)
        if (index === 1) {
          const before = await page.locator('input:checked').count()
          await page.reload()
          await expect(
            page.getByRole('heading', {
              name: clinicalText(item.prompt ?? ''),
              exact: true,
            })
          ).toBeVisible()
          await expect(page.locator('input:checked')).toHaveCount(before)
          await expect(
            page.getByText('Progress could not be saved on this device.', {
              exact: false,
            })
          ).toHaveCount(0)
        }
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth
          )
        ).toBe(true)
        if (
          index === 1 &&
          ((['neuro-deterioration', 'lithium-toxicity'].includes(story.id) &&
            variant.id === 'v01') ||
            (['sepsis-reassessment', 'insulin-safety'].includes(story.id) &&
              variant.id === 'v02'))
        ) {
          await page.addScriptTag({
            path: require.resolve('axe-core/axe.min.js'),
          })
          const violations = await page.evaluate(async () => {
            const result = await (window as any).axe.run(document, {
              runOnly: {
                type: 'tag',
                values: ['wcag2a', 'wcag2aa', 'wcag22aa'],
              },
            })
            return result.violations.map((v: any) => ({
              id: v.id,
              targets: v.nodes.map((node: any) => node.target),
            }))
          })
          expect(violations).toEqual([])
        }
        if (
          index === 1 &&
          ((['neuro-deterioration', 'lithium-toxicity'].includes(story.id) &&
            variant.id === 'v01') ||
            (story.id === 'insulin-safety' && variant.id === 'v02'))
        )
          await page.screenshot({
            path: `test-results/${story.id}-phone-matrix.png`,
            fullPage: true,
          })
        await page
          .getByRole('button', {
            name: index === 5 ? 'Finish case' : 'Confirm decision',
            exact: true,
          })
          .click()
      }
      await expect(
        page.getByRole('heading', { name: '83% · Case score', exact: true })
      ).toBeVisible()
      await expect(
        page.getByText('10 of 12 points', { exact: false })
      ).toBeVisible()
      if (
        (['neuro-deterioration', 'lithium-toxicity'].includes(story.id) &&
          variant.id === 'v01') ||
        (story.id === 'insulin-safety' && variant.id === 'v02')
      )
        await page.screenshot({
          path: `test-results/${story.id}-phone-debrief.png`,
          fullPage: true,
        })
      const attempts = readAttempts(
        await page.evaluate((key) => localStorage.getItem(key), historyKey)
      )
      expect(attempts).toHaveLength(1)
      expect(attempts[0]).toMatchObject({
        contentId: story.id,
        revision: story.revision,
        variantId: variant.id,
        correct: 4,
        answered: 6,
        credit: { earned: 10, possible: 12 },
        assisted: 0,
      })
      await page.reload()
      await expect(
        page.getByRole('heading', { name: '83% · Case score', exact: true })
      ).toBeVisible()
      expect(
        readAttempts(
          await page.evaluate((key) => localStorage.getItem(key), historyKey)
        )
      ).toHaveLength(1)
      await page.getByText('More learning options', { exact: true }).click()
      await expect(
        page.getByRole('link', { name: 'Practice this topic →', exact: true })
      ).toHaveAttribute(
        'href',
        `/practice?collection=${story.practiceCollectionId}&level=challenge`
      )
      await page
        .getByRole('link', { name: 'Study the reasoning', exact: true })
        .scrollIntoViewIfNeeded()
      const documentResponse = page.waitForResponse(
        (response) =>
          response.request().isNavigationRequest() &&
          new URL(response.url()).pathname ===
            `/study/topics/${story.studyTopicId}`
      )
      await page
        .getByRole('link', { name: 'Study the reasoning', exact: true })
        .click()
      expect((await documentResponse).status()).toBe(200)
      await expect(page).toHaveURL(
        new RegExp(`/study/topics/${story.studyTopicId}$`)
      )
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    })
  }

test('guided feedback survives reload and the next case version starts a separate attempt', async ({
  page,
}) => {
  const story = clinicalCases[0]!,
    variant = story.variants[0]!,
    item = variant.items[0]!
  await page.goto(`/evolving/${story.id}`)
  await page
    .getByRole('radio', {
      name: 'Explain each answer · Feedback after each decision',
      exact: true,
    })
    .check()
  await page.getByRole('button', { name: 'Start case', exact: true }).click()
  await answer(page, item)
  await page
    .getByRole('button', { name: 'Confirm decision', exact: true })
    .click()
  await expect(
    page.getByText(clinicalText(item.reasoning ?? ''), { exact: true })
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByText(clinicalText(item.reasoning ?? ''), { exact: true })
  ).toBeVisible()
  for (const checkbox of await page.getByRole('checkbox').all())
    await expect(checkbox).toBeDisabled()
  for (let index = 0; index < 6; index++) {
    if (index > 0) {
      await answer(page, variant.items[index]!)
      await page
        .getByRole('button', { name: 'Confirm decision', exact: true })
        .click()
    }
    await page
      .getByRole('button', {
        name: index === 5 ? 'View case debrief' : 'Continue case',
        exact: true,
      })
      .click()
  }
  await expect(
    page.getByRole('heading', { name: '100% · Case score', exact: true })
  ).toBeVisible()
  await page.getByText('More learning options', { exact: true }).click()
  await page
    .getByRole('button', { name: 'Try the other case version', exact: true })
    .click()
  await expect(
    page.getByRole('radio', { name: story.variants[1]!.label, exact: true })
  ).toBeChecked()
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    `rapidrounds-session-v1:${clinicalCaseSessionId(story)}`
  )
  const session = JSON.parse(raw!).state
  expect(session.answers).toEqual([])
  expect(session.complete).toBe(false)
  expect(
    readAttempts(
      await page.evaluate((key) => localStorage.getItem(key), historyKey)
    )[0]!.assisted
  ).toBe(6)
})

test('Case Room exposes unfolding cases and a malformed saved case recovers safely', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/case-room')
  await page
    .getByText('Earlier cases and other formats', { exact: true })
    .click()
  for (const story of clinicalCases)
    await expect(
      page
        .locator('details')
        .filter({
          has: page.getByText('Earlier cases and other formats', {
            exact: true,
          }),
        })
        .getByRole('link')
        .filter({
          has: page.getByRole('heading', {
            name: clinicalText(story.title ?? ''),
            exact: true,
          }),
        })
    ).toBeVisible()
  const story = clinicalCases[0]!
  await page.evaluate(
    ({ key, revision }) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          revision,
          state: {
            attemptId: 'broken',
            index: 99,
            started: true,
            complete: true,
            selected: [],
            answers: [],
            variantId: 'v01',
            mode: 'check',
          },
        })
      ),
    {
      key: `rapidrounds-session-v1:${clinicalCaseSessionId(story)}`,
      revision: story.revision,
    }
  )
  await page.goto(`/evolving/${story.id}`)
  await expect(
    page.getByRole('button', { name: 'Start case', exact: true })
  ).toBeVisible()
})
