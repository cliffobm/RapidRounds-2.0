import { clinicalText } from '../lib/learning/clinical-language'
import { expect, test, type Page } from '@playwright/test'
import {
  caseRoomCases,
  archivedClinicalCases,
  clinicalCaseHref,
  resolveClinicalCase,
} from '../lib/learning/case-room'
import { clinicalCases } from '../lib/learning/clinical-cases'
import { bloomStages } from '../lib/learning/blooms-taxonomy'
import {
  availablePoints,
  caseCredit,
  scoreCaseItem,
  type CaseItem,
} from '../lib/learning/clinical-case-types'
import { clinicalCaseSessionId } from '../lib/learning/clinical-case-session'
import { historyKey, readAttempts } from '../lib/learning/attempt-history'

function fullAnswer(item: CaseItem): string[] {
  if (item.format === 'plan') return item.examples[0]!
  if (item.format === 'matrix')
    return item.rows.map((row) => `${row.id}:${row.correct}`)
  return item.format === 'single' ? [item.correct] : item.correct
}
async function choose(
  page: Page,
  item: CaseItem,
  answer: string[],
  reloadPlan = false
) {
  if (item.format === 'plan') {
    for (const [index, slot] of item.slots.entries()) {
      await page
        .getByRole('button', {
          name: `${index + 1} ${slot.label}`,
          exact: false,
        })
        .click()
      const option = slot.options.find((o) =>
        answer.includes(`${slot.id}:${o.id}`)
      )!
      await page
        .getByRole('group', { name: clinicalText(slot.label), exact: true })
        .getByRole('radio', {
          name: clinicalText(option.text ?? ''),
          exact: true,
        })
        .check()
      if (reloadPlan && index === 0) {
        await page.reload()
        await expect(
          page.getByRole('region', {
            name:
              item.artifact === 'handoff'
                ? 'Your assembled handoff'
                : 'Your assembled plan',
            exact: true,
          })
        ).toContainText(clinicalText(option.text ?? ''))
        await expect(
          page.getByRole('button', { name: 'Confirm decision', exact: true })
        ).toBeDisabled()
      }
    }
  } else if (item.format === 'matrix') {
    for (const row of item.rows) {
      const column = item.columns.find((c) =>
        answer.includes(`${row.id}:${c.id}`)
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
    for (const id of answer)
      await page
        .getByRole(item.format === 'single' ? 'radio' : 'checkbox', {
          name: clinicalText(item.options.find((o) => o.id === id)!.text ?? ''),
          exact: true,
        })
        .check()
  }
}
async function axe(page: Page) {
  // Audit the readable, settled view; a normal entrance fade temporarily
  // blends every descendant with the background while it is appearing.
  await expect(page.locator('.rr-experience')).toHaveCSS('opacity', '1')
  await page.evaluate(() => document.fonts.ready)
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const violations = await page.evaluate(async () =>
    (
      await (window as any).axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] },
      })
    ).violations.map((v: any) => ({
      id: v.id,
      targets: v.nodes.map((n: any) => ({
        target: n.target,
        detail: n.failureSummary,
      })),
    }))
  )
  expect(violations).toEqual([])
}

for (const [storyIndex, story] of caseRoomCases.entries())
  for (const variant of story.variants) {
    test(`Bloom progression ${story.id}/${variant.id}: all twelve decisions, plan resume and stage debrief`, async ({
      page,
    }) => {
      test.setTimeout(120_000)
      const narrow = storyIndex === 0 && variant.id === 'v01'
      const dark = storyIndex === 3 && variant.id === 'v02'
      await page.setViewportSize({ width: narrow ? 320 : 390, height: 844 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      if (dark) {
        await page.goto('/settings')
        await page.getByRole('radio', { name: 'Dark', exact: true }).check()
      }
      await page.goto(`/evolving/${story.id}`)
      await page
        .getByRole('radio', { name: variant.label, exact: true })
        .check()
      await expect(
        page.getByText('12 decisions · Six thinking stages', { exact: true })
      ).toBeVisible()
      await page
        .getByRole('button', { name: 'Start case', exact: true })
        .click()
      const handoff = page.locator('details').filter({
        has: page.locator('summary', { hasText: 'Admission handoff' }),
      })
      await expect(handoff).not.toHaveAttribute('open', '')
      await expect(handoff.locator('p')).not.toBeVisible()
      const answers = variant.items.map(fullAnswer)
      const first = variant.items[0]!
      if (first.format !== 'single')
        throw new Error('Recall fixture must provide one response')
      answers[0] = [first.options.find((o) => o.id !== first.correct)!.id]
      for (const [index, item] of variant.items.entries()) {
        await expect(
          page.getByRole('heading', {
            name: clinicalText(item.prompt ?? ''),
            exact: true,
          })
        ).toBeVisible()
        await expect(page.locator('[data-bloom-level]')).toHaveAttribute(
          'data-bloom-level',
          item.bloomLevel!
        )
        await expect(
          page.getByText(clinicalText(item.reasoning ?? ''), { exact: true })
        ).toHaveCount(0)
        const nextUpdate = variant.items[index + 1]?.update
        if (
          nextUpdate &&
          !variant.items
            .slice(0, index + 1)
            .some((previous) => previous.update === nextUpdate)
        )
          await expect(
            page.getByText(clinicalText(nextUpdate), { exact: true })
          ).toHaveCount(0)
        if (index === 4) {
          await page.reload()
          await expect(
            page.getByRole('heading', {
              name: clinicalText(item.prompt ?? ''),
              exact: true,
            })
          ).toBeVisible()
        }
        await choose(page, item, answers[index]!, index === 10)
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth
          )
        ).toBe(true)
        if (index === 10 && (narrow || dark)) {
          await axe(page)
          await page
            .getByRole('region', { name: 'Your assembled plan', exact: true })
            .scrollIntoViewIfNeeded()
          await page.screenshot({
            path: `test-results/bloom-${narrow ? '320-light' : '390-dark'}-plan.png`,
            fullPage: true,
          })
        }
        await page
          .getByRole('button', {
            name: index === 11 ? 'Finish case' : 'Confirm decision',
            exact: true,
          })
          .click()
      }
      const { earned, possible } = caseCredit(story, variant.items, answers)
      await expect(
        page.getByRole('heading', {
          name: `${Math.round((earned / possible) * 100)}% · Case score`,
          exact: true,
        })
      ).toBeVisible()
      await page.getByText('Score details', { exact: true }).click()
      await expect(
        page.getByText(
          'Each decision is worth one point. Multi-part answers can earn partial credit.',
          { exact: true }
        )
      ).toBeVisible()
      await page
        .getByText('Skills & thinking progression', { exact: true })
        .click()
      const stages = page.getByRole('list', {
        name: 'Bloom learning progression',
      })
      for (const stage of bloomStages)
        await expect(stages).toContainText(clinicalText(stage.title ?? ''))
      await expect(stages.getByText('Answered', { exact: true })).toHaveCount(6)
      if (narrow || dark)
        await page.screenshot({
          path: `test-results/bloom-${narrow ? '320-light' : '390-dark'}-debrief.png`,
          fullPage: true,
        })
      const attempts = readAttempts(
        await page.evaluate((key) => localStorage.getItem(key), historyKey)
      )
      expect(attempts).toHaveLength(1)
      expect(attempts[0]).toMatchObject({
        contentId: story.id,
        revision: story.revision,
        level: 'mixed',
        answered: 12,
        credit: { earned, possible },
      })
      expect(attempts[0]!.responses).toHaveLength(12)
      expect(
        attempts[0]!.skills.reduce((sum, skill) => sum + skill.answered, 0)
      ).toBe(12)
      await page.reload()
      expect(
        readAttempts(
          await page.evaluate((key) => localStorage.getItem(key), historyKey)
        )
      ).toHaveLength(1)
      await page.getByText(`Decision 11:`, { exact: false }).click()
      await expect(
        page
          .locator('#case-decision-11')
          .getByText('Plan meets this case’s criteria', { exact: true })
      ).toBeVisible()
      const last = variant.items.at(-1)!
      if (last.format === 'plan' && last.artifact === 'handoff') {
        await page.getByText('Decision 12:', { exact: false }).click()
        await expect(
          page
            .locator('#case-decision-12')
            .getByText('Handoff meets this case’s criteria', { exact: true })
        ).toBeVisible()
        await expect(
          page.getByText(clinicalText(last.reasoning ?? ''), { exact: true })
        ).toBeVisible()
      }
      await page.getByText('More learning options', { exact: true }).click()
      await expect(
        page.getByRole('link', { name: /^Practice this topic/ })
      ).toHaveAttribute(
        'href',
        `/practice?collection=${encodeURIComponent(variant.practiceCollectionId ?? story.practiceCollectionId)}&level=challenge`
      )
      await page
        .getByRole('link', { name: 'Study the reasoning', exact: true })
        .click()
      await expect(page).toHaveURL(
        new RegExp(`/study/topics/${story.studyTopicId}$`)
      )
    })
  }

test('Bloom guided mode keeps feedback and the assembled plan through reload without advancing early', async ({
  page,
}) => {
  const story = caseRoomCases[0]!,
    variant = story.variants[0]!
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto(`/evolving/${story.id}`)
  await page
    .getByRole('radio', {
      name: 'Explain each answer · Feedback after each decision',
      exact: true,
    })
    .check()
  await page.getByRole('button', { name: 'Start case', exact: true }).click()
  for (const [index, item] of variant.items.entries()) {
    await choose(page, item, fullAnswer(item))
    await page
      .getByRole('button', { name: 'Confirm decision', exact: true })
      .click()
    await expect(
      page.getByText(clinicalText(item.reasoning ?? ''), { exact: true })
    ).toBeVisible()
    if (index === 10) {
      await page.reload()
      await expect(
        page.getByText(clinicalText(item.reasoning ?? ''), { exact: true })
      ).toBeVisible()
      for (const radio of await page.getByRole('radio').all())
        await expect(radio).toBeDisabled()
      await expect(
        page.getByText('Plan meets this case’s criteria', { exact: true })
      ).toBeVisible()
    }
    await page
      .getByRole('button', {
        name: index === 11 ? 'View case debrief' : 'Continue case',
        exact: true,
      })
      .click()
  }
  await expect(
    page.getByRole('heading', { name: '100% · Case score', exact: true })
  ).toBeVisible()
  const attempts = readAttempts(
    await page.evaluate((key) => localStorage.getItem(key), historyKey)
  )
  expect(attempts[0]).toMatchObject({ assisted: 12, answered: 12 })
})

test('Case Room presents all learning series and preserves focused versions', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/case-room')
  await expect(
    page.getByRole('heading', { name: 'Case Room', exact: true })
  ).toBeVisible()
  await page.getByText('More cases', { exact: true }).click()
  for (const story of caseRoomCases)
    await expect(
      page.locator(`a[href="${clinicalCaseHref(story)}"]`)
    ).toBeVisible()
  await axe(page)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
  await page.screenshot({
    path: 'test-results/bloom-room-390.png',
    fullPage: true,
  })
  await page
    .getByText('Earlier cases and other formats', { exact: true })
    .click()
  for (const story of clinicalCases)
    await expect(page.locator(`a[href="/evolving/${story.id}"]`)).toBeVisible()
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.screenshot({
    path: 'test-results/bloom-room-1440.png',
    fullPage: true,
  })
})

test('Saved published work opens its original questions and scoring, while the updated case starts separately', async ({
  page,
}) => {
  const old = archivedClinicalCases[0]!,
    path = old.variants[0]!,
    index = 7
  await page.goto(`/evolving/${old.id}`)
  await page.evaluate(
    ({ key, revision, answers, index }) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          revision,
          state: {
            attemptId: 'published-case-resume',
            variantId: 'v01',
            mode: 'check',
            started: true,
            index,
            answers,
            selected: [],
            complete: false,
            updatedAt: new Date().toISOString(),
          },
        })
      )
    },
    {
      key: `rapidrounds-session-v1:${clinicalCaseSessionId(old)}`,
      revision: old.revision,
      answers: path.items.slice(0, index).map(fullAnswer),
      index,
    }
  )
  await page.goto('/progress/history')
  await page
    .locator(`a[href="${clinicalCaseHref(old)}"]`)
    .first()
    .click()
  await expect(
    page.getByRole('note', { name: 'Saved case version' })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', {
      name: clinicalText(path.items[index]!.prompt ?? ''),
      exact: true,
    })
  ).toBeVisible()
  await page
    .getByRole('link', { name: 'Start the updated case', exact: false })
    .click()
  await expect(
    page.getByRole('button', { name: 'Start case', exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole('note', { name: 'Saved case version' })
  ).toHaveCount(0)
  const response = await page.goto(`/evolving/${old.id}?revision=unknown`)
  // A streamed Next notFound response may retain HTTP 200. Verify that the
  // error page rejects the revision rather than substituting a different case.
  expect([200, 404]).toContain(response?.status())
  await expect(
    page.getByRole('heading', { name: 'Page Not Found', exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Start case', exact: true })
  ).toHaveCount(0)
  await expect(
    page.getByRole('heading', {
      name: clinicalText(path.items[index]!.prompt ?? ''),
      exact: true,
    })
  ).toHaveCount(0)
})

test('Case search narrows the expanded library without hiding saved activity access', async ({
  page,
}) => {
  await page.goto('/case-room')
  const search = page.getByRole('searchbox', { name: 'Search cases' })
  await search.fill('lithium')
  await expect(page.locator('.case-room-card')).toHaveCount(1)
  await expect(page.locator('.case-room-card')).toContainText('Lithium')
  await search.fill('no-such-clinical-topic')
  await expect(page.getByRole('status')).toContainText('No matching cases')
  await search.fill('')
  await expect(page.locator('.case-room-card')).toHaveCount(
    caseRoomCases.length
  )
})

test('A malformed twelve-question case cannot create a completed result', async ({
  page,
}) => {
  const story = caseRoomCases[0]!
  await page.goto(`/evolving/${story.id}`)
  await page.evaluate(
    ({ key, revision }) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          revision,
          state: {
            attemptId: 'forged-bloom',
            variantId: 'v01',
            mode: 'check',
            started: true,
            index: 5,
            answers: [],
            selected: [],
            complete: true,
            updatedAt: new Date().toISOString(),
          },
        })
      ),
    {
      key: `rapidrounds-session-v1:${clinicalCaseSessionId(story)}`,
      revision: story.revision,
    }
  )
  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Start case', exact: true })
  ).toBeVisible()
  expect(
    readAttempts(
      await page.evaluate((key) => localStorage.getItem(key), historyKey)
    )
  ).toHaveLength(0)
})

test('A high overall score still calls out an incompatible constructed plan', async ({
  page,
}) => {
  const story = resolveClinicalCase('case-room-neuro-deterioration')!,
    variant = story.variants[0]!
  const answers = variant.items.map(fullAnswer)
  const planIndex = variant.items.findIndex((item) => item.format === 'plan')
  const item = variant.items[planIndex]!
  if (item.format !== 'plan')
    throw new Error('Expected supported plan construction')
  const combinations = item.slots.reduce<string[][]>(
    (sets, slot) =>
      sets.flatMap((set) =>
        slot.accepted.map((id) => [...set, `${slot.id}:${id}`])
      ),
    [[]]
  )
  answers[planIndex] = combinations.find(
    (answer) => scoreCaseItem(item, answer) < availablePoints(item)
  )!
  const { earned, possible } = caseCredit(story, variant.items, answers)
  expect(earned / possible).toBeGreaterThan(0.9)
  await page.goto(`/evolving/${story.id}`)
  await page.evaluate(
    ({ key, revision, answers }) =>
      localStorage.setItem(
        key,
        JSON.stringify({
          revision,
          state: {
            attemptId: 'bloom-incompatible-plan',
            variantId: 'v01',
            mode: 'check',
            started: true,
            index: 11,
            answers,
            selected: answers[11],
            complete: true,
            updatedAt: new Date().toISOString(),
          },
        })
      ),
    {
      key: `rapidrounds-session-v1:${clinicalCaseSessionId(story)}`,
      revision: story.revision,
      answers,
    }
  )
  await page.reload()
  await expect(
    page.getByRole('heading', {
      name: `${Math.round((earned / possible) * 100)}% · Case score`,
      exact: true,
    })
  ).toBeVisible()
  const note = page.getByRole('note', {
    name: 'Constructed responses needing revision',
    exact: true,
  })
  await expect(note).toContainText('1 constructed response needs revision')
  await note
    .getByRole('link', {
      name: `Review Decision ${planIndex + 1} →`,
      exact: true,
    })
    .click()
  await expect(page.locator(`#case-decision-${planIndex + 1}`)).toHaveAttribute(
    'open',
    ''
  )
  await expect(
    page.getByText('Plan needs revision', { exact: true })
  ).toBeVisible()
})
