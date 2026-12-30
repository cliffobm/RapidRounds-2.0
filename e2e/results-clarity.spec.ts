import { test, expect } from '@playwright/test'
import {
  resolveClinicalCase,
  clinicalCaseHref,
} from '../lib/learning/case-room'
import {
  clinicalCaseSessionId,
  newClinicalCaseSession,
} from '../lib/learning/clinical-case-session'
import type { CaseItem } from '../lib/learning/clinical-case-types'
import { learningStoragePrefix } from '../lib/learning/sessions'
import { clinicalText } from '../lib/learning/clinical-language'

const perfect = (item: CaseItem): string[] =>
  item.format === 'plan'
    ? item.examples[0]!
    : item.format === 'matrix'
      ? item.rows.map((row) => `${row.id}:${row.correct}`)
      : item.format === 'single'
        ? [item.correct]
        : item.correct

for (const [width, colorScheme] of [
  [320, 'light'],
  [390, 'dark'],
  [1440, 'light'],
] as const) {
  test(`case results show the score, next step and optional reasoning at ${width}px ${colorScheme}`, async ({
    page,
  }) => {
    const story = resolveClinicalCase('case-challenge-kidney-trend')!
    const variant = story.variants[0]!
    const answers = variant.items.map(perfect)
    const state = {
      ...newClinicalCaseSession(),
      started: true,
      complete: true,
      index: variant.items.length - 1,
      answers,
      selected: answers.at(-1)!,
    }
    const key = learningStoragePrefix + clinicalCaseSessionId(story)
    const raw = JSON.stringify({ revision: story.revision, state })
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await page.addInitScript(
      ({ key, raw }) => {
        if (localStorage.getItem(key) === null) localStorage.setItem(key, raw)
      },
      { key, raw }
    )
    await page.goto(clinicalCaseHref(story))
    await expect(
      page.getByRole('heading', { name: '100% · Case score', exact: true })
    ).toBeVisible()
    await expect(
      page.getByRole('region', { name: 'Case result', exact: true })
    ).toContainText('12 of 12 points')
    await expect(
      page.getByRole('link', { name: 'Practice this topic →', exact: true })
    ).toBeVisible()
    const reasoning = page.getByText(
      clinicalText(variant.items[0]!.reasoning),
      { exact: true }
    )
    await expect(reasoning).not.toBeVisible()
    await page.screenshot({
      path: `test-results/review-ui/case-results-${width}-${colorScheme}-summary.png`,
      fullPage: true,
      animations: 'disabled',
    })
    const saved = await page.evaluate((key) => localStorage.getItem(key), key)
    await page
      .getByRole('link', { name: 'Review answers & rationales →', exact: true })
      .click()
    await expect(page.locator('#case-decision-1')).toHaveAttribute('open', '')
    await expect(reasoning).toBeVisible()
    expect(await page.evaluate((key) => localStorage.getItem(key), key)).toBe(
      saved
    )
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
    await page.screenshot({
      path: `test-results/review-ui/case-results-${width}-${colorScheme}.png`,
      fullPage: true,
      animations: 'disabled',
    })
  })
}
