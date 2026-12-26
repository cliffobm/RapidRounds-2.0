import { expect, test } from '@playwright/test'

test('shared review exposes the configured app login on a phone without a Vercel login', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  const response = await page.goto('/tester-login')
  expect(response?.status()).toBe(200)
  await expect(
    page.getByRole('heading', { name: 'Tester sign in', exact: true })
  ).toBeVisible()
  await expect(page.getByLabel('Email', { exact: true })).toBeEnabled()
  await expect(page.getByLabel('Password', { exact: true })).toBeEnabled()
  await expect(
    page.getByText('Tester login is not connected yet.')
  ).toHaveCount(0)
  expect(new URL(page.url()).pathname).toBe('/tester-login')
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth
    )
  ).toBe(true)
  await page.screenshot({
    path: 'test-results/live-review/login-mobile.png',
    fullPage: true,
  })
  expect(errors).toEqual([])
})

test('anonymous access remains gated and durable challenge requests are disabled', async ({
  request,
}) => {
  for (const path of [
    '/home',
    '/practice',
    '/rapid-rounds',
    '/case-room',
    '/case-room/encounters',
    '/feedback',
    '/progress',
    '/progress/topics',
    '/progress/history',
    '/practice/review',
    '/settings/data',
  ]) {
    const response = await request.get(path, { maxRedirects: 0 })
    expect([302, 303, 307, 308]).toContain(response.status())
    const target = new URL(response.headers().location, response.url())
    expect(target.origin).toBe(new URL(response.url()).origin)
    expect(target.pathname).toBe('/tester-login')
    expect(response.headers()['cache-control']).toMatch(/no-store/i)
  }
  for (const method of ['GET', 'POST']) {
    const response = await request.fetch('/api/challenge-benchmark', {
      method,
      maxRedirects: 0,
    })
    expect(response.status()).toBe(503)
    expect(await response.json()).toMatchObject({
      error: 'Cloud endpoints are unavailable in the tester review edition',
    })
  }
  const image = await request.get(
    '/_next/image?url=%2Fbrand%2Frapidrounds-metallic.png&w=256&q=75'
  )
  expect(image.status()).toBe(200)
  expect(image.headers()['content-type']).toMatch(/^image\//)
})

// This public brand plate must not require an Auth/membership round trip.
// Learning pages and cloud challenge endpoints remain gated above.
test('the approved welcome logo is publicly readable without changing review admission', async ({
  request,
}) => {
  for (const method of ['GET', 'HEAD']) {
    const response = await request.fetch('/brand/rapidrounds-intro-clean.png', {
      method,
      maxRedirects: 0,
    })
    expect(response.status()).toBe(200)
    expect(response.headers()['content-type']).toMatch(/^image\/png/)
  }
})
