import { expect, test, type Page } from '@playwright/test'
import { loadPractice } from '../lib/cjis/practice'
import { clinicalText } from '../lib/learning/clinical-language'
import {
  getPracticeQuestion,
  PRACTICE_LIBRARY_REVISION,
} from '../lib/learning/practice-library'
import {
  PRACTICE_SESSIONS_KEY,
  readPracticeSessions,
} from '../lib/learning/practice-session'
import {
  legacyPracticeFixture,
  seedLegacyPractice,
} from './legacy-practice-fixture'

async function currentPractice(page: Page) {
  const id = new URL(page.url()).searchParams.get('session')
  const raw = await page.evaluate(
    (key) => localStorage.getItem(key),
    PRACTICE_SESSIONS_KEY
  )
  const session = readPracticeSessions(raw).find((entry) => entry.id === id)
  expect(session).toBeDefined()
  return session!
}

test('fresh bank links open reviewed topic practice and preserve modern answers through reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 })
  const original = legacyPracticeFixture('acute_mi')
  await page.goto('/quiz?bank=acute_mi')
  await expect(
    page.getByRole('heading', {
      name: 'Practice your next decision',
      exact: true,
    })
  ).toBeVisible()
  await expect(
    page.getByRole('complementary', { name: 'Saved question edition' })
  ).toHaveCount(0)
  // A document-only marker distinguishes a real saved-session handoff from
  // an optimistic question that leaves the original quiz document in place.
  await page.evaluate(() => Reflect.set(window, '__rrEntryDocumentProbe', true))
  await page
    .getByRole('button', {
      name: 'Start 5-question guided practice',
      exact: true,
    })
    .click()
  await expect(page).toHaveURL(/\/practice\?session=/)
  expect(
    await page.evaluate(() => Reflect.has(window, '__rrEntryDocumentProbe'))
  ).toBe(false)
  const session = await currentPractice(page)
  expect(session.collectionId).toBe('acute_mi')
  expect(session.revision).toBe(PRACTICE_LIBRARY_REVISION)
  expect(session.ids).toHaveLength(5)
  const item = getPracticeQuestion(session.ids[0]!, session.revision)!
  const correct = item.options.find((option) =>
    item.correct.includes(option.id)
  )!
  await page
    .getByRole('radio', { name: clinicalText(correct.text), exact: true })
    .check()
  await page.getByRole('button', { name: 'Submit answer', exact: true }).click()
  await expect(
    page.getByRole('heading', { name: 'Correct', exact: true })
  ).toBeVisible()
  const saved = await currentPractice(page)
  await page.reload()
  await expect(
    page.getByRole('radio', { name: clinicalText(correct.text), exact: true })
  ).toBeChecked()
  expect((await currentPractice(page)).answers).toEqual(saved.answers)
  expect(
    await page.evaluate((key) => localStorage.getItem(key), original.key)
  ).toBeNull()
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
})

test('a saved original edition resumes its answers and can open updated questions without replacing its checkpoint', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 900 })
  const original = await seedLegacyPractice(page, 'acute_mi', 1)
  const item = loadPractice('acute_mi').items[1]!
  await page.goto('/quiz?bank=acute_mi')
  await expect(
    page.getByRole('complementary', { name: 'Saved question edition' })
  ).toBeVisible()
  await expect(page.getByText('Question 2 of 5', { exact: true })).toBeVisible()
  await expect(
    page.getByText(clinicalText(item.prompt), { exact: true })
  ).toBeVisible()
  expect(
    await page.evaluate((key) => localStorage.getItem(key), original.key)
  ).toBe(original.raw)
  const correct = item.options.find(
    (option) => option.id === item.correct_option_id
  )!
  await page
    .getByRole('radio', { name: clinicalText(correct.text), exact: true })
    .check()
  await page.getByRole('button', { name: 'Check answer', exact: true }).click()
  await page.reload()
  await expect(page.getByRole('radio', { checked: true })).toHaveValue(
    correct.id
  )
  await expect(page.getByRole('radio', { checked: true })).toBeDisabled()
  const saved = await page.evaluate(
    (key) => localStorage.getItem(key),
    original.key
  )
  expect(JSON.parse(saved!).state.responses).toHaveLength(2)
  await page
    .getByRole('button', { name: 'Use updated questions →', exact: true })
    .click()
  await expect(
    page.getByRole('heading', {
      name: 'Practice your next decision',
      exact: true,
    })
  ).toBeVisible()
  expect(
    await page.evaluate((key) => localStorage.getItem(key), original.key)
  ).toBe(saved)
  await page
    .getByRole('button', {
      name: 'Start 5-question guided practice',
      exact: true,
    })
    .click()
  await expect(page).toHaveURL(/\/practice\?session=/)
  expect((await currentPractice(page)).revision).toBe(PRACTICE_LIBRARY_REVISION)
  expect(
    await page.evaluate((key) => localStorage.getItem(key), original.key)
  ).toBe(saved)
  await page.goto('/quiz?bank=acute_mi')
  await expect(
    page.getByRole('complementary', { name: 'Saved question edition' })
  ).toBeVisible()
  await expect(page.getByRole('radio', { checked: true })).toHaveValue(
    correct.id
  )
  await expect(page.getByRole('radio', { checked: true })).toBeDisabled()
  expect(
    await page.evaluate((key) => localStorage.getItem(key), original.key)
  ).toBe(saved)
})

test('an unreadable original checkpoint offers recovery and reviewed practice without overwriting the original bytes', async ({
  page,
}) => {
  const original = legacyPracticeFixture('acute_mi')
  const raw = '{"incomplete":"original checkpoint"'
  await page.addInitScript(
    ({ key, raw }) => {
      if (localStorage.getItem(key) === null) localStorage.setItem(key, raw)
    },
    { key: original.key, raw }
  )
  await page.goto('/quiz?bank=acute_mi')
  await expect(
    page.getByText('Saved work needs recovery.', { exact: false })
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Open Your data →', exact: true })
  ).toHaveAttribute('href', '/settings/data')
  await page
    .getByRole('button', {
      name: 'Start 5-question guided practice',
      exact: true,
    })
    .click()
  await expect(page).toHaveURL(/\/practice\?session=/)
  expect((await currentPractice(page)).revision).toBe(PRACTICE_LIBRARY_REVISION)
  expect(
    await page.evaluate((key) => localStorage.getItem(key), original.key)
  ).toBe(raw)
})
