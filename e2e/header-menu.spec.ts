import { expect, test, type Page } from '@playwright/test'

async function accessible(page: Page) {
  await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
  const violations = await page.evaluate(async () =>
    (
      await (window as any).axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] },
      })
    ).violations.map((entry: any) => ({
      id: entry.id,
      targets: entry.nodes.map((node: any) => node.target),
    }))
  )
  expect(violations).toEqual([])
}

for (const width of [320, 390, 768, 1440]) {
  test(`header menu keeps the brand on one row and dismisses correctly at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/home')
    const menu = page.getByRole('button', { name: 'App menu', exact: true })
    const options = page.getByRole('navigation', {
      name: 'App options',
      exact: true,
    })
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await page.evaluate(() => document.fonts.ready)
    const brand = await page
      .getByRole('link', { name: 'Rapid Rounds home', exact: true })
      .boundingBox()
    const trigger = await menu.boundingBox()
    expect(brand).not.toBeNull()
    expect(trigger).not.toBeNull()
    expect(
      Math.abs(brand!.y + brand!.height / 2 - trigger!.y - trigger!.height / 2)
    ).toBeLessThan(2)
    expect(brand!.x + brand!.width).toBeLessThan(trigger!.x)
    await menu.focus()
    await menu.press('Enter')
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    await expect(
      options.getByRole('link', { name: 'Glossary', exact: true })
    ).toBeVisible()
    await expect(
      options.getByRole('link', { name: 'Settings', exact: true })
    ).toBeVisible()
    await expect(
      options.getByRole('button', { name: 'Use dark theme', exact: true })
    ).toBeVisible()
    expect(
      await options.evaluate((panel) => {
        const rect = panel.getBoundingClientRect()
        return (
          rect.left >= 0 &&
          rect.right <= innerWidth &&
          rect.bottom <= innerHeight &&
          panel.scrollWidth <= panel.clientWidth
        )
      })
    ).toBe(true)
    await menu.press('Tab')
    await expect(
      options.getByRole('link', { name: 'Glossary', exact: true })
    ).toBeFocused()
    if (width === 390) {
      await accessible(page)
      await page.screenshot({
        path: 'test-results/review-ui/header-menu-390-light.png',
        fullPage: true,
        animations: 'disabled',
      })
    }
    await page.keyboard.press('Escape')
    await expect(options).toHaveCount(0)
    await expect(menu).toBeFocused()
    await menu.click()
    // The panel covers part of the heading on phones. The brand remains
    // outside the panel and links to the current page, so this exercises
    // outside dismissal without selecting an option or changing routes.
    await page
      .getByRole('link', { name: 'Rapid Rounds home', exact: true })
      .click()
    await expect(options).toHaveCount(0)
    await menu.click()
    await options.getByRole('link', { name: 'Settings', exact: true }).click()
    await expect(page).toHaveURL(/\/settings$/)
    await expect(options).toHaveCount(0)
    await menu.click()
    await options.getByRole('link', { name: 'Settings', exact: true }).click()
    await expect(options).toHaveCount(0)
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
  })
}

test('appearance changes from the app menu preserve an active round and remain accessible in dark mode', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/rapid-rounds')
  await page.getByRole('button', { name: 'Start round', exact: true }).click()
  await expect(page).toHaveURL(/\/rapid-rounds\?session=/)
  const url = page.url()
  await page.getByRole('radio').first().check()
  await page.getByRole('button', { name: 'App menu', exact: true }).click()
  await page
    .getByRole('button', { name: 'Use dark theme', exact: true })
    .click()
  await expect(page.locator('html')).toHaveClass(/dark/)
  await expect(
    page.getByRole('navigation', { name: 'App options', exact: true })
  ).toHaveCount(0)
  await expect(page.getByRole('radio').first()).toBeChecked()
  expect(page.url()).toBe(url)
  await page.getByRole('button', { name: 'App menu', exact: true }).click()
  const options = page.getByRole('navigation', {
    name: 'App options',
    exact: true,
  })
  await expect(
    options.getByRole('link', { name: 'Glossary', exact: true })
  ).toBeVisible()
  await expect(
    options.getByRole('link', { name: 'Settings', exact: true })
  ).toBeVisible()
  await expect(
    options.getByRole('button', { name: 'Use light theme', exact: true })
  ).toBeVisible()
  await accessible(page)
  await page.screenshot({
    path: 'test-results/review-ui/header-menu-390-dark.png',
    fullPage: true,
    animations: 'disabled',
  })
})
