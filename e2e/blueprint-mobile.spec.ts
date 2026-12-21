import { clinicalText } from '../lib/learning/clinical-language'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { rapidRounds } from '../lib/learning/rapid-rounds'

// Check geometry and pointer hits: a visible button can still be covered by
// fixed navigation, and visible step text can still be clipped by its parent.
async function expectReachable(control: Locator, page: Page) {
  await control.scrollIntoViewIfNeeded()
  await expect(control).toBeVisible()
  expect(
    await control.evaluate((element) => {
      const box = element.getBoundingClientRect()
      return [
        [box.left + 12, box.top + 12],
        [box.right - 12, box.bottom - 12],
        [box.left + box.width / 2, box.top + box.height / 2],
      ].every(([x, y]) => {
        const hit = document.elementFromPoint(x!, y!)
        return hit !== null && element.contains(hit)
      })
    })
  ).toBe(true)
  const bounds = await control.boundingBox()
  expect(bounds).not.toBeNull()
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(
    // Browsers can round scroll positions to a fractional CSS pixel.
    page.viewportSize()!.height + 1
  )
}

async function expectHeadingClear(page: Page) {
  await expect
    .poll(async () => {
      const heading = await page
        .getByRole('heading', { level: 1 })
        .boundingBox()
      const header = await page.locator('.rr-topbar').boundingBox()
      return Boolean(heading && header && heading.y >= header.y + header.height)
    })
    .toBe(true)
}

for (const width of [320, 393, 430]) {
  for (const scheme of ['light', 'dark'] as const) {
    for (const mode of ['guided', 'independent'] as const) {
      test(`${width}px ${scheme} ${mode}: progress labels and round actions remain clear`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 740 })
        await page.emulateMedia({
          colorScheme: scheme,
          reducedMotion: 'reduce',
        })
        const errors: string[] = []
        page.on('pageerror', (error) => errors.push(error.message))
        const story = rapidRounds.find(
          (r) => r.id === 'the-target-is-not-the-whole-story'
        )!
        await page.goto(`/case-room/encounters?case=${story.id}&variant=v01`)
        if (mode === 'independent')
          await page.getByRole('radio', { name: /Independent round/ }).check()
        await page.getByRole('button', { name: `Start ${mode} round` }).click()
        const nav = page.getByRole('navigation', { name: 'Mobile navigation' })
        await expect(nav).toBeHidden()
        for (let i = 0; i < story.steps.length; i++) {
          const progress = page.getByRole('list', {
            name: `Prompt ${i + 1} of 4`,
            exact: true,
          })
          await expect(progress).toBeVisible()
          await expect(progress.locator('[aria-current="step"]')).toHaveCount(1)
          expect(
            await progress.locator('small').evaluateAll((labels) =>
              labels.every((label) => {
                const text = label.getBoundingClientRect(),
                  row = label.parentElement!.getBoundingClientRect()
                const bar =
                  label.parentElement!.parentElement!.getBoundingClientRect()
                return (
                  text.top >= row.top &&
                  text.bottom <= row.bottom &&
                  text.top >= bar.top &&
                  text.bottom <= bar.bottom
                )
              })
            )
          ).toBe(true)
          await expectHeadingClear(page)
          const prompt = story.steps[i]!
          if (prompt.format === 'matrix') {
            for (const row of await page
              .locator('.round-matrix fieldset')
              .all()) {
              await row
                .getByRole('radio', { name: 'Prompt follow-up', exact: true })
                .check()
            }
          } else {
            await page
              .getByRole('group', {
                name: clinicalText(prompt.prompt ?? ''),
                exact: true,
              })
              .getByRole('radio')
              .first()
              .check()
          }
          const submit = page.getByRole('button', {
            name: mode === 'guided' ? 'Explore this decision' : 'Save decision',
            exact: true,
          })
          await expectReachable(submit, page)
          await submit.click()
          if (mode === 'guided') {
            const next = page.getByRole('button', {
              name: i === 3 ? 'Take your takeaway' : 'Next patient update',
              exact: true,
            })
            await expectReachable(next, page)
            await next.click()
          }
        }
        await expect(
          page.getByRole('heading', {
            name: 'Take the next connection with you.',
          })
        ).toBeVisible()
        await expect(nav).toBeVisible()
        await expectHeadingClear(page)
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth
          )
        ).toBe(true)
        expect(errors).toEqual([])
      })
    }
  }
}

test('saving and leaving restores mobile navigation without losing the round', async ({
  page,
}) => {
  await page.setViewportSize({ width: 393, height: 740 })
  await page.goto(
    '/case-room/encounters?case=a-change-in-breathing&variant=v01'
  )
  const nav = page.getByRole('navigation', { name: 'Mobile navigation' })
  await expect(nav).toBeVisible()
  await page
    .getByRole('button', { name: 'Start guided round', exact: true })
    .click()
  await expect(nav).toBeHidden()
  await page
    .getByRole('button', { name: 'Save and leave', exact: true })
    .click()
  await expect(nav).toBeVisible()
  await page
    .getByRole('button', { name: /A change in breathing · Prompt 1/ })
    .click()
  await expect(page.getByRole('region', { name: 'Round paused' })).toBeVisible()
  await expect(nav).toBeHidden()
  await page.getByRole('button', { name: 'Resume round', exact: true }).click()
  await expect(
    page.getByRole('list', { name: 'Prompt 1 of 4', exact: true })
  ).toBeVisible()
})
