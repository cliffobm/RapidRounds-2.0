import { expect, test } from '@playwright/test'
import { rapidRounds } from '../lib/learning/rapid-rounds'
import {
  createRoundSession,
  submitRoundChoice,
} from '../lib/learning/rapid-round-session'

test('shared review keeps optional practice available without enabling durable challenge capture', async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const calls: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('/api/challenge-benchmark')) calls.push(r.url())
  })
  const round = rapidRounds[0]!
  let session = createRoundSession(round.id, 'independent')
  for (const step of round.steps)
    session = submitRoundChoice({
      ...session,
      selected:
        step.format === 'choice'
          ? [step.correct]
          : step.rows.map((r) => `${r.id}:${r.urgent ? 'urgent' : 'monitor'}`),
    })
  await page.goto('/case-room/encounters')
  await page.evaluate(
    (saved) =>
      localStorage.setItem('rr.blueprint.rounds.v1', JSON.stringify([saved])),
    session
  )
  await page.goto(`/case-room/encounters?resume=${session.id}`)
  await page
    .getByRole('button', { name: 'Try a challenge question', exact: true })
    .click()
  await expect(
    page.locator('.round-challenge').getByRole('radio').first()
  ).toBeVisible()
  const databaseNames = await page.evaluate(async () =>
    (await indexedDB.databases()).map((d) => d.name)
  )
  expect(
    databaseNames.some((name) => name?.startsWith('rr.challenge-benchmark.v1:'))
  ).toBe(false)
  expect(calls).toEqual([])
  for (const method of ['GET', 'POST']) {
    const response = await request.fetch('/api/challenge-benchmark', {
      method,
      maxRedirects: 0,
    })
    expect(response.status()).toBe(404)
  }
})
