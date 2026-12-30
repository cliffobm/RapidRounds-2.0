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

function oldIntroRequests(page: Page) {
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/brand/rapidrounds-intro.mp4'))
      requests.push(request.url())
  })
  return requests
}

for (const width of [320, 390])
  for (const theme of ['light', 'dark'] as const) {
    test(`CSS logo replay supports Skip, Escape and focus isolation at ${width}px in ${theme}`, async ({
      page,
    }, testInfo) => {
      await page.setViewportSize({ width, height: 844 })
      await page.emulateMedia({
        colorScheme: theme,
        reducedMotion: 'no-preference',
      })
      const mediaRequests = oldIntroRequests(page)
      await page.goto('/home')
      const heading = page.getByRole('heading', { level: 1 })
      await expect(heading).toBeVisible()
      await expect(page.getByRole('dialog')).toHaveCount(0)
      const replay = async () => {
        await page
          .getByRole('button', { name: 'App menu', exact: true })
          .click()
        await page
          .getByRole('link', { name: 'Replay introduction', exact: true })
          .click()
        const dialog = page.getByRole('dialog', {
          name: 'RapidRounds introduction',
          exact: true,
        })
        await expect(dialog).toBeVisible()
        await expect(dialog.getByTestId('brand-intro-motion')).toHaveAttribute(
          'data-phase',
          'playing'
        )
        await expect(dialog.getByTestId('brand-intro-logo')).toHaveAttribute(
          'src',
          '/brand/rapidrounds-intro-clean.png'
        )
        expect(
          await dialog
            .getByTestId('brand-intro-logo')
            .evaluate(
              (image: HTMLImageElement) =>
                image.complete && image.naturalWidth > 0
            )
        ).toBe(true)
        await expect(page.locator('.home-dashboard')).toBeAttached()
        await expect(
          page.getByRole('link', { name: 'Start 5', exact: true })
        ).toHaveCount(0)
        expect(
          await page
            .locator('#main-content')
            .evaluate((main) => !!main.closest('[inert], [aria-hidden="true"]'))
        ).toBe(true)
        await expect(dialog.locator('video, audio')).toHaveCount(0)
        return dialog
      }
      const dialog = await replay()
      const skip = dialog.getByRole('button', {
        name: 'Skip introduction',
        exact: true,
      })
      await expect(skip).toBeFocused()
      await skip.press('Tab')
      await expect(skip).toBeFocused()
      await fits(page)
      await page.screenshot({
        path: testInfo.outputPath(`intro-${width}-${theme}.png`),
        animations: 'allow',
      })
      await skip.click()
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
      expect(mediaRequests).toEqual([])
    })
  }

test('CSS welcome shows one ECG, finishes with a clean mark, and opens the mounted Home', async ({
  page,
}, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
  })
  const mediaRequests = oldIntroRequests(page)
  await page.addInitScript(() => {
    const timeline = {
      started: null as number | null,
      completed: null as number | null,
    }
    ;(window as any).__rrIntroTimeline = timeline
    new MutationObserver(() => {
      if (
        timeline.started === null &&
        document.querySelector(
          '[data-testid="brand-intro-motion"][data-phase="playing"]'
        )
      )
        timeline.started = performance.now()
      if (
        timeline.started !== null &&
        timeline.completed === null &&
        !document.querySelector('[role="dialog"]')
      )
        timeline.completed = performance.now()
    }).observe(document, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-phase'],
    })
  })
  await page.goto('/home?intro=replay')
  const dialog = page.getByRole('dialog', {
    name: 'RapidRounds introduction',
    exact: true,
  })
  await expect(dialog.getByTestId('brand-intro-motion')).toHaveAttribute(
    'data-phase',
    'playing'
  )
  const frame = async (target: number, name: string) => {
    const remaining = await page.evaluate(
      (time) =>
        Math.max(
          0,
          time - (performance.now() - (window as any).__rrIntroTimeline.started)
        ),
      target
    )
    if (remaining > 0) await page.waitForTimeout(remaining)
    await expect(dialog).toBeVisible()
    await page.screenshot({
      path: testInfo.outputPath(name),
      animations: 'allow',
    })
  }
  await frame(1100, 'intro-ecg-1100.png')
  await frame(1750, 'intro-clean-1750.png')
  expect(
    await dialog
      .getByTestId('brand-intro-ecg')
      .evaluate((element) => Number(getComputedStyle(element).opacity))
  ).toBeLessThan(0.01)
  expect(
    await dialog
      .getByTestId('brand-intro-glint')
      .evaluate((element) => Number(getComputedStyle(element).opacity))
  ).toBeLessThan(0.01)
  await expect(dialog).toHaveCount(0)
  await expect(page).toHaveURL(/\/home$/)
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(
    page.getByRole('link', { name: 'Start 5', exact: true })
  ).toBeVisible()
  const timeline = await page.evaluate(() => (window as any).__rrIntroTimeline)
  expect(timeline.started).not.toBeNull()
  expect(timeline.completed).not.toBeNull()
  await testInfo.attach('actual-introduction-timeline.json', {
    body: Buffer.from(JSON.stringify(timeline)),
    contentType: 'application/json',
  })
  await page.screenshot({
    path: testInfo.outputPath('home-after-intro.png'),
    animations: 'disabled',
  })
  expect(mediaRequests).toEqual([])
})

for (const preference of ['OS', 'app'] as const) {
  test(`${preference} reduced motion uses an accessible still replay with no automatic animation`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width: 320, height: 900 })
    await page.emulateMedia({
      reducedMotion: preference === 'OS' ? 'reduce' : 'no-preference',
    })
    const mediaRequests = oldIntroRequests(page)
    if (preference === 'app') {
      await page.goto('/settings')
      await page.getByRole('checkbox', { name: /Reduce motion/ }).check()
    }
    await page.goto('/home')
    await expect(page.locator('html')).toHaveAttribute('data-rr-motion', 'true')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByRole('button', { name: 'App menu', exact: true }).click()
    await page
      .getByRole('link', { name: 'Replay introduction', exact: true })
      .click()
    const dialog = page.getByRole('dialog', {
      name: 'RapidRounds introduction',
      exact: true,
    })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByTestId('brand-intro-motion')).toHaveAttribute(
      'data-phase',
      'still'
    )
    await expect(dialog.getByTestId('brand-intro-logo')).toBeVisible()
    await expect(dialog.getByTestId('brand-intro-ecg')).toBeHidden()
    await expect(dialog.getByTestId('brand-intro-glint')).toBeHidden()
    await expect(dialog.locator('video, audio')).toHaveCount(0)
    await expect(
      dialog.getByRole('button', { name: 'Continue to Home', exact: true })
    ).toBeFocused()
    await fits(page)
    await accessible(page)
    await page.screenshot({
      path: testInfo.outputPath(`intro-still-320-${preference}.png`),
      animations: 'disabled',
    })
    await dialog
      .getByRole('button', { name: 'Continue to Home', exact: true })
      .click()
    await expect(dialog).toHaveCount(0)
    await expect(page).toHaveURL(/\/home$/)
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    expect(mediaRequests).toEqual([])
  })
}

for (const failure of ['request', 'decode'] as const) {
  test(`a failed logo ${failure} releases Home without loading the old movie`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    const mediaRequests = oldIntroRequests(page)
    if (failure === 'request')
      await page.route('**/brand/rapidrounds-intro-clean.png', (route) =>
        route.abort('failed')
      )
    else
      await page.addInitScript(() => {
        const decode = HTMLImageElement.prototype.decode
        HTMLImageElement.prototype.decode = function () {
          if (this.getAttribute('src') === '/brand/rapidrounds-intro-clean.png')
            return Promise.reject(new Error('Test image decode failure'))
          return decode.call(this)
        }
      })
    await page.goto('/home?intro=replay')
    await expect(page).toHaveURL(/\/home$/)
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await expect(
      page.getByRole('link', { name: 'Start 5', exact: true })
    ).toBeVisible()
    expect(mediaRequests).toEqual([])
  })
}
