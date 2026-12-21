import { clinicalText } from '../lib/learning/clinical-language'
import { expect, test } from '@playwright/test'
import {
  rapidRounds,
  getRapidRound,
  firstRapidRoundRevision,
} from '../lib/learning/rapid-rounds'
import { createRoundSession } from '../lib/learning/rapid-round-session'

for (const story of rapidRounds) {
  test(`revised encounter completes, writes a clue and preserves first responses: ${story.id}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 393, height: 800 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto(`/case-room/encounters?case=${story.id}&variant=v01`)
    await page.getByRole('radio', { name: /Independent round/ }).check()
    await page
      .getByRole('button', { name: 'Start independent round', exact: true })
      .click()
    await expect(page.getByText(/Active time \d/)).toHaveCount(0)
    await expect(
      page.getByRole('region', { name: 'Client baseline' })
    ).toBeVisible()
    await expect(page.locator('.round-handoff')).not.toHaveAttribute('open', '')
    for (const prompt of story.steps) {
      if (prompt.format === 'choice')
        await page
          .getByRole('radio', {
            name: clinicalText(
              prompt.options.find((o) => o.id === prompt.correct)!.text ?? ''
            ),
            exact: true,
          })
          .check()
      else
        for (const row of prompt.rows)
          await page
            .getByRole('group', {
              name: clinicalText(row.text ?? ''),
              exact: true,
            })
            .getByRole('radio', {
              name: row.urgent ? 'Prompt follow-up' : 'No acute change',
              exact: true,
            })
            .check()
      await page
        .getByRole('button', { name: 'Save decision', exact: true })
        .click()
    }
    await expect(
      page.getByRole('heading', {
        name: 'Take the next connection with you.',
        exact: true,
      })
    ).toBeVisible()
    await expect(
      page.getByText('4 of 4 answered prompts fully matched the key.', {
        exact: false,
      })
    ).toHaveCount(1)
    const before = await page.evaluate(
      () => JSON.parse(localStorage.getItem('rr.blueprint.rounds.v1')!)[0]
    )
    await page
      .getByRole('button', { name: 'Try the clue challenge', exact: true })
      .click()
    const alternate = story.workshop!.alternatives[0]!
    await page
      .getByRole('radio', { name: alternate.label, exact: true })
      .check()
    await page
      .getByRole('radio', { name: 'Challenges it', exact: true })
      .check()
    const writing =
      'A new change after the intervention would make me compare the physiology, review the timing and reassess the whole patient.'
    await page.getByRole('textbox').fill(writing)
    await page
      .getByRole('button', {
        name: 'Compare with the authored reasoning',
        exact: true,
      })
      .click()
    await expect(
      page.getByRole('heading', { name: 'Compare your reasoning' })
    ).toBeVisible()
    await expect(page.getByRole('textbox')).toBeDisabled()
    const after = await page.evaluate(
      () => JSON.parse(localStorage.getItem('rr.blueprint.rounds.v1')!)[0]
    )
    expect(after.answers).toEqual(before.answers)
    expect(after.completedAt).toEqual(before.completedAt)
    await page.goto(`/case-room/encounters?resume=${after.id}`)
    await page
      .getByRole('button', { name: 'Try the clue challenge', exact: true })
      .click()
    await expect(page.getByRole('textbox')).toHaveValue(writing)
    await expect(page.getByRole('textbox')).toBeDisabled()
    if (story.id === 'a-change-in-breathing') {
      await page.evaluate(() =>
        localStorage.removeItem('rr.blueprint.rounds.v1')
      )
      await page.goto(`/case-room/encounters?resume=${after.id}`)
      await expect(
        page.getByRole('heading', {
          name: 'Take the next connection with you.',
          exact: true,
        })
      ).toBeVisible()
      await expect(
        page.getByText('4 of 4 answered prompts fully matched the key.', {
          exact: false,
        })
      ).toHaveCount(1)
    }
    await page.goto('/progress/history')
    await expect(
      page.locator('.progress-result').filter({ hasText: story.title })
    ).toHaveCount(1)
    // Earlier patient encounters retain their own history panel, separate
    // from the current mixed-question Rapid Rounds.
    await expect(
      page.getByText('1 of 10 encounter groups explored')
    ).not.toBeVisible()
    await page.getByText('Client encounters', { exact: true }).click()
    await expect(
      page.getByText('1 of 10 encounter groups explored')
    ).toBeVisible()
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
  })
}

test('refresh preserves a selected draft through the saved round URL', async ({
  page,
}) => {
  await page.goto(
    '/case-room/encounters?case=a-change-in-breathing&variant=v01'
  )
  await page
    .getByRole('button', { name: 'Start guided round', exact: true })
    .click()
  await expect(page).toHaveURL(/\/case-room\/encounters\?resume=[0-9a-f-]{36}$/)
  const row = rapidRounds[0]!.steps[0]!
  if (row.format !== 'matrix') throw Error('Matrix fixture expected')
  await page
    .getByRole('group', {
      name: clinicalText(row.rows[0]!.text ?? ''),
      exact: true,
    })
    .getByRole('radio', { name: 'Prompt follow-up', exact: true })
    .check()
  await page.reload()
  await page.getByRole('button', { name: 'Resume round', exact: true }).click()
  await expect(
    page
      .getByRole('group', {
        name: clinicalText(row.rows[0]!.text ?? ''),
        exact: true,
      })
      .getByRole('radio', { name: 'Prompt follow-up', exact: true })
  ).toBeChecked()
  await page
    .getByRole('button', { name: 'Save and leave', exact: true })
    .click()
  await expect(page).toHaveURL(/\/case-room\/encounters$/)
})

test('an earlier pilot resumes with its original matrix key and can be reviewed without rescoring', async ({
  page,
}) => {
  const old = getRapidRound(
    'the-target-is-not-the-whole-story',
    firstRapidRoundRevision
  )!
  const session = createRoundSession(
    old.id,
    'independent',
    null,
    firstRapidRoundRevision
  )
  await page.addInitScript(
    (value) =>
      localStorage.setItem(
        'rr.blueprint.rounds.v1:offline',
        JSON.stringify([value])
      ),
    session
  )
  await page.goto(`/case-room/encounters?resume=${session.id}`)
  await page.getByRole('button', { name: 'Resume round', exact: true }).click()
  for (const prompt of old.steps) {
    if (prompt.format === 'choice')
      await page
        .getByRole('radio', {
          name: clinicalText(
            prompt.options.find((o) => o.id === prompt.correct)!.text ?? ''
          ),
          exact: true,
        })
        .check()
    else
      for (const row of prompt.rows)
        await page
          .getByRole('group', {
            name: clinicalText(row.text ?? ''),
            exact: true,
          })
          .getByRole('radio', {
            name: row.urgent ? 'Prompt follow-up' : 'No acute change',
            exact: true,
          })
          .check()
    await page
      .getByRole('button', { name: 'Save decision', exact: true })
      .click()
  }
  await expect(
    page.getByText('4 of 4 answered prompts fully matched the key.', {
      exact: false,
    })
  ).toHaveCount(1)
  await page
    .locator('.round-full-review > details')
    .last()
    .locator('summary')
    .first()
    .click()
  await expect(
    page.getByText(
      'The team reports a worsening respiratory acidosis on repeat blood gas.',
      { exact: false }
    )
  ).toBeVisible()
  const stored = await page.evaluate(
    () => JSON.parse(localStorage.getItem('rr.blueprint.rounds.v1')!)[0]
  )
  expect(stored.revision).toBe(firstRapidRoundRevision)
})

test('a missed ventilation concept recommends a contrasting patient and specific follow-up', async ({
  page,
}) => {
  const story = getRapidRound('the-target-is-not-the-whole-story')!
  await page.goto(`/case-room/encounters?case=${story.id}&variant=v01`)
  await page.getByRole('radio', { name: /Independent round/ }).check()
  await page.getByRole('button', { name: 'Start independent round' }).click()
  for (const prompt of story.steps) {
    if (prompt.format === 'choice')
      await page
        .getByRole('radio', {
          name: clinicalText(
            prompt.options.find(
              (o) => o.id === (prompt.id === 'target-2' ? '1' : prompt.correct)
            )!.text ?? ''
          ),
          exact: true,
        })
        .check()
    else
      for (const row of prompt.rows)
        await page
          .getByRole('group', {
            name: clinicalText(row.text ?? ''),
            exact: true,
          })
          .getByRole('radio', {
            name: row.urgent ? 'Prompt follow-up' : 'No acute change',
            exact: true,
          })
          .check()
    await page
      .getByRole('button', { name: 'Save decision', exact: true })
      .click()
  }
  await expect(
    page.getByRole('link', {
      name: /Practice: Separate oxygenation from ventilation/,
    })
  ).toHaveAttribute(
    'href',
    '/practice?collection=pulm_template&count=5&mode=guided'
  )
  await page
    .getByRole('button', { name: 'Meet another client', exact: false })
    .click()
  await expect(page.locator('.round-recommended h2')).toHaveText(
    'Comfortable—or too sedated?'
  )
})
