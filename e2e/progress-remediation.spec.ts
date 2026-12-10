import { test, expect } from '@playwright/test'
import {
  medicationRemediationPack as pack,
  REMEDIATION_KEY,
  RECHECK_DELAY_MS,
} from '../lib/learning/remediation'

test('phone review saves the first response and is discoverable from Progress', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/progress')
  await expect(
    page.getByRole('heading', { name: 'Recorded practice patterns' })
  ).toBeVisible()
  await page
    .getByRole('link', { name: 'Review opioids, sedation and breathing →' })
    .click()
  await page.getByRole('button', { name: 'Start review →' }).click()
  const question = pack.steps[0]!
  await page
    .getByRole('radio', {
      name: question.options.find((option) => option.id === question.correct)!
        .text,
      exact: true,
    })
    .check()
  await page.getByRole('button', { name: 'Submit answer', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Correct', exact: true })
  ).toBeVisible()
  await page.reload()
  await expect(
    page.getByRole('heading', { name: pack.steps[1]!.prompt, exact: true })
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
      targets: issue.nodes.map((node: any) => node.target),
    }))
  })
  expect(issues).toEqual([])
  await page.screenshot({
    path: 'test-results/medication-review-mobile.png',
    fullPage: true,
    animations: 'disabled',
  })
  await page.goto('/progress')
  await expect(
    page.getByRole('link', { name: 'Continue review →' })
  ).toBeVisible()
  await expect(page.getByText('1 of 9 decisions completed.')).toBeVisible()
  await expect(
    page.getByRole('combobox', { name: 'Activity', exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByRole('button', { name: 'Export progress', exact: true })
  ).toBeVisible()
  await page.screenshot({
    path: 'test-results/recorded-progress-mobile.png',
    fullPage: true,
    animations: 'disabled',
  })
})

test('saved waiting state becomes a different-item recheck and remains separate from competency trends', async ({
  page,
}) => {
  await page.goto('/review/medication-safety')
  await page.getByRole('button', { name: 'Start review →' }).click()
  for (let i = 0; i < 8; i++) {
    const question = pack.steps[i]!
    await page
      .getByRole('radio', {
        name: question.options.find((option) => option.id === question.correct)!
          .text,
        exact: true,
      })
      .check()
    await page
      .getByRole('button', { name: 'Submit answer', exact: true })
      .click()
    await page
      .getByRole('button', {
        name: i === 7 ? 'View next step' : 'Next decision →',
        exact: true,
      })
      .click()
  }
  await expect(
    page.getByRole('heading', { name: 'Come back for a fresh check' })
  ).toBeVisible()
  await expect(page.getByRole('radio')).toHaveCount(0)
  await page.goto('/progress')
  await expect(
    page.getByRole('link', { name: 'View saved review →' })
  ).toBeVisible()
  // Simulate elapsed browser time in this test-owned offline record. The state
  // validator still requires the exact 24h relationship to the transfer answer.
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
    { key: REMEDIATION_KEY, shift: RECHECK_DELAY_MS + 60_000 }
  )
  await page.reload()
  await page.getByRole('link', { name: 'Take the recheck →' }).click()
  await expect(page).toHaveURL(/\/review\/medication-safety$/)
  const question = pack.steps[8]!
  await expect(
    page.getByRole('heading', { name: question.prompt, exact: true })
  ).toBeVisible()
  await page
    .getByRole('radio', {
      name: question.options.find((option) => option.id === question.correct)!
        .text,
      exact: true,
    })
    .check()
  await page.getByRole('button', { name: 'Submit answer', exact: true }).click()
  await page
    .getByRole('button', { name: 'View review results', exact: true })
    .click()
  await expect(page.getByText(/does not establish mastery/)).toBeVisible()
  await page.goto('/progress')
  await expect(
    page.getByText(
      /Review finished: 9 of 9 answers correct. Later recheck: correct./
    )
  ).toBeVisible()
  await expect(
    page.getByText('RECOMMENDED REVIEW', { exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByText(/Older summary scores stay in your history/)
  ).toBeVisible()
})
