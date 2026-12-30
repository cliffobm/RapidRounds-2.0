import { expect, test, type Locator, type Page } from '@playwright/test'

// A reproducible occlusion probe, not an emulation of Safari's native chrome.
// Physical iOS Safari (including its expanded toolbar and keyboard) still
// needs a device check before treating the reported behavior as resolved.
const obstructionHeight = 88

async function noHorizontalOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1
    )
  ).toBe(true)
}

async function aboveObstruction(page: Page, target: Locator) {
  // Desktop automation leaves a mouse behind after checking a radio. Keep it
  // away while scrolling: at the bottom edge of a button, its hover lift can
  // otherwise alternate under/away from the stationary pointer indefinitely.
  await page.mouse.move(0, 0)
  await target.evaluate((element) =>
    element.scrollIntoView({ block: 'end', inline: 'nearest' })
  )
  await expect
    .poll(() =>
      target.evaluate((element, blocked) => {
        const rect = element.getBoundingClientRect()
        const header = document.querySelector('.rr-topbar')!
        return (
          rect.top >= header.getBoundingClientRect().bottom - 1 &&
          rect.bottom <= innerHeight - blocked &&
          rect.left >= 0 &&
          rect.right <= innerWidth
        )
      }, obstructionHeight)
    )
    .toBe(true)
}

async function openPractice(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/practice')
  await page
    .getByRole('button', { name: 'Start 5 questions', exact: true })
    .click()
  await expect(page).toHaveURL(/\/practice\?session=[a-zA-Z0-9_-]+$/)
  await expect(
    page.getByRole('region', { name: 'Current practice question' })
  ).toBeVisible()
  await expect(
    page.getByRole('navigation', { name: 'Mobile navigation', exact: true })
  ).toBeHidden()
  await page.evaluate((height) => {
    const obstruction = document.createElement('div')
    obstruction.dataset.testBottomObstruction = 'true'
    obstruction.setAttribute('aria-hidden', 'true')
    Object.assign(obstruction.style, {
      position: 'fixed',
      inset: `auto 0 0`,
      height: `${height}px`,
      background: '#666d',
      zIndex: '10000',
    })
    document.body.append(obstruction)
  }, obstructionHeight)
}

for (const viewport of [
  { width: 320, height: 640 },
  { width: 390, height: 844 },
  { width: 740, height: 360 },
]) {
  test(`practice actions and feedback clear a bottom obstruction at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport)
    await openPractice(page)
    const lastChoice = page.getByRole('radio').last()
    // Check the visible choice, not the transparent 1px native input inside it.
    await aboveObstruction(page, lastChoice.locator('..'))
    await lastChoice.check()
    const submit = page.getByRole('button', {
      name: 'Submit answer',
      exact: true,
    })
    await aboveObstruction(page, submit)
    await submit.click()
    const next = page.getByRole('button', {
      name: 'Next question',
      exact: true,
    })
    await aboveObstruction(page, next)
    const clarify = page.getByRole('button', {
      name: 'Suggest a clarification',
      exact: true,
    })
    await aboveObstruction(page, clarify)
    await clarify.click()
    const suggestion = page.getByRole('textbox', {
      name: 'Your suggestion',
      exact: true,
    })
    await aboveObstruction(page, suggestion)
    await suggestion.fill('Please clarify the clinical wording in this item.')
    await aboveObstruction(
      page,
      page.getByRole('button', { name: 'Send suggestion', exact: true })
    )
    const close = page.getByRole('button', { name: 'Close', exact: true })
    await aboveObstruction(page, close)
    // Reaching the actual document end must leave its final content visible,
    // even with no app navigation bar to provide accidental extra spacing.
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    const footer = page.getByText('Time away does not affect your score.', {
      exact: true,
    })
    expect(
      await footer.evaluate(
        (element, blocked) =>
          element.getBoundingClientRect().bottom <= innerHeight - blocked,
        obstructionHeight
      )
    ).toBe(true)
    await noHorizontalOverflow(page)
    await aboveObstruction(page, close)
    await close.click()
    await aboveObstruction(page, next)
    await next.click()
    await expect(
      page.getByText('Question 2 of 5', { exact: true })
    ).toBeVisible()
    await noHorizontalOverflow(page)
  })
}

test('feedback controls and access notice remain reachable after the viewport shrinks for typing', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await openPractice(page)
  const clarify = page.getByRole('button', {
    name: 'Suggest a clarification',
    exact: true,
  })
  await aboveObstruction(page, clarify)
  await clarify.click()
  const suggestion = page.getByRole('textbox', {
    name: 'Your suggestion',
    exact: true,
  })
  await suggestion.fill('Please explain the assessment finding more clearly.')
  // A reduced usable viewport exercises the keyboard constraint without
  // claiming that desktop automation opens a real phone keyboard.
  await page.setViewportSize({ width: 390, height: 390 })
  await aboveObstruction(page, suggestion)
  await expect(suggestion).toBeFocused()
  await noHorizontalOverflow(page)
  await page.route('**/api/item-feedback', (route) =>
    route.fulfill({
      status: 403,
      contentType: 'application/json',
      body: JSON.stringify({
        error: 'This account does not have feedback access.',
      }),
    })
  )
  const send = page.getByRole('button', {
    name: 'Send suggestion',
    exact: true,
  })
  await aboveObstruction(page, send)
  await send.click()
  const notice = page
    .getByRole('status')
    .filter({ hasText: 'This account does not have feedback access.' })
  await expect(notice).toHaveText(
    'This account does not have feedback access. Your draft remains on this device.'
  )
  await aboveObstruction(page, notice)
  await expect(suggestion).toHaveValue(
    'Please explain the assessment finding more clearly.'
  )
  const close = page.getByRole('button', { name: 'Close', exact: true })
  await aboveObstruction(page, close)
  await close.click()
  await expect(suggestion).toHaveCount(0)
  await noHorizontalOverflow(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await aboveObstruction(page, clarify)
  await clarify.click()
  await expect(suggestion).toHaveValue(
    'Please explain the assessment finding more clearly.'
  )
})
