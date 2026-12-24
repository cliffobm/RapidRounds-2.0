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

async function fits(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
}

for (const width of [320, 390, 1440]) {
  for (const theme of ['light', 'dark'] as const) {
    test(`mint glow Home and landing remain readable at ${width}px in ${theme}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' })
      const errors: string[] = []
      const medicalBackdropRequests: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('request', (request) => {
        if (request.url().includes('clinical-atmosphere.webp'))
          medicalBackdropRequests.push(request.url())
      })
      for (const route of ['/home', '/']) {
        await page.goto(route)
        await expect(page.getByRole('heading', { level: 1 })).toContainText(
          'Miss Less.'
        )
        await expect(page.locator('html')).toHaveAttribute(
          'data-rr-motion',
          'true'
        )
        await page.evaluate(() => document.fonts.ready)
        if (route === '/') {
          const mixedRound = page.getByRole('link', {
            name: 'Five or ten mixed questions. Rapid Rounds',
            exact: true,
          })
          await expect(mixedRound).toBeVisible()
          await expect(mixedRound).toHaveAttribute('href', '/rapid-rounds')
          await expect(
            page.getByRole('link', {
              name: /One client\. Four focused prompts/,
            })
          ).toHaveCount(0)
        }
        const decoration = await page.locator('.rr-app').evaluate((app) => {
          const style = getComputedStyle(app, '::before')
          return {
            image: style.backgroundImage,
            pointerEvents: style.pointerEvents,
          }
        })
        expect(decoration.image).toContain('gradient(')
        expect(decoration.image).not.toMatch(/url\(/i)
        expect(decoration.pointerEvents).toBe('none')
        await expect(page.getByRole('dialog')).toHaveCount(0)
        await fits(page)
        await accessible(page)
        await page.screenshot({
          path: testInfo.outputPath(
            `${route === '/' ? 'landing' : 'home'}-${width}-${theme}.png`
          ),
          fullPage: true,
          animations: 'disabled',
        })
      }
      await page.goto('/practice')
      expect(
        await page
          .locator('.rr-app')
          .evaluate((app) => getComputedStyle(app, '::before').backgroundImage)
      ).toBe('none')
      expect(medicalBackdropRequests).toEqual([])
      expect(errors).toEqual([])
    })
  }
}

test('high contrast and larger text remove the glow without losing Home actions', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' })
  await page.goto('/settings')
  await page.getByRole('checkbox', { name: /Increase contrast/ }).check()
  await page.getByLabel('Text size').selectOption('larger')
  await page.goto('/home')
  await expect(page.locator('html')).toHaveAttribute('data-rr-contrast', 'true')
  await expect(page.locator('html')).toHaveAttribute('data-rr-text', 'larger')
  expect(
    await page
      .locator('.rr-app')
      .evaluate((app) => getComputedStyle(app, '::before').display)
  ).toBe('none')
  await expect(
    page.getByRole('link', { name: 'Start 5', exact: true })
  ).toBeVisible()
  await expect(
    page.getByRole('link', { name: 'Start 10', exact: true })
  ).toBeVisible()
  await fits(page)
  await accessible(page)
  await page.screenshot({
    path: testInfo.outputPath('home-high-contrast-320.png'),
    fullPage: true,
    animations: 'disabled',
  })
})

test('menu replay uses the original muted movie and supports Skip and Escape', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/home')
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toBeVisible()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const replay = async () => {
    await page.getByRole('button', { name: 'App menu', exact: true }).click()
    await page
      .getByRole('link', { name: 'Replay introduction', exact: true })
      .click()
    const dialog = page.getByRole('dialog', {
      name: 'RapidRounds introduction',
      exact: true,
    })
    await expect(dialog).toBeVisible()
    await expect(page.locator('.home-dashboard')).toBeAttached()
    const movie = dialog.locator('video')
    await expect(movie).toHaveAttribute('src', '/brand/rapidrounds-intro.mp4')
    expect(
      await movie.evaluate((video: HTMLVideoElement) => ({
        muted: video.muted,
        inline: video.playsInline,
        autoplay: video.autoplay,
      }))
    ).toEqual({ muted: true, inline: true, autoplay: true })
    return dialog
  }
  const dialog = await replay()
  await expect(
    dialog.getByRole('button', { name: 'Skip introduction', exact: true })
  ).toBeFocused()
  await fits(page)
  await page.screenshot({
    path: testInfo.outputPath('intro-390.png'),
    animations: 'disabled',
  })
  await dialog
    .getByRole('button', { name: 'Skip introduction', exact: true })
    .click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page).toHaveURL(/\/home$/)
  await expect(heading).toBeFocused()
  await replay()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page).toHaveURL(/\/home$/)
  await expect(heading).toBeFocused()
  await page.reload()
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('reduced-motion replay is an accessible still logo and returns to Home', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 320, height: 900 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/home?intro=replay')
  const dialog = page.getByRole('dialog', {
    name: 'RapidRounds introduction',
    exact: true,
  })
  await expect(dialog).toBeVisible()
  await expect(
    dialog.getByAltText('Original RapidRounds metallic logo', { exact: true })
  ).toBeVisible()
  await expect(dialog.locator('video')).toHaveCount(0)
  await expect(
    dialog.getByRole('button', { name: 'Continue to Home', exact: true })
  ).toBeFocused()
  await fits(page)
  await accessible(page)
  await page.screenshot({
    path: testInfo.outputPath('intro-still-320.png'),
    fullPage: true,
    animations: 'disabled',
  })
  await dialog
    .getByRole('button', { name: 'Continue to Home', exact: true })
    .click()
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(/\/home$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
})
