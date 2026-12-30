import { test, expect } from '@playwright/test'
import { clinicalText } from '../lib/learning/clinical-language'
import { historyKey, readAttempts } from '../lib/learning/attempt-history'
import {
  createPracticeSession,
  practiceAttemptRecord,
  readPracticeSessions,
  PRACTICE_SESSIONS_KEY,
  type UnifiedPracticeSession,
} from '../lib/learning/practice-session'
import { getPracticeQuestion } from '../lib/learning/practice-library'

for (const width of [320, 390]) {
  test(`new questions support a resumable focused set and visible comparison at ${width}px`, async ({
    page,
  }) => {
    test.setTimeout(90_000)
    await page.setViewportSize({ width, height: 900 })
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const sessions: UnifiedPracticeSession[] = []
    for (let day = 1; day <= 4; day++) {
      const session = createPracticeSession({
        collectionId: 'cardiorespiratory-deterioration',
        level: 'advanced',
        skill: 'evaluate_outcomes',
        mode: 'check',
        count: 5,
        id: `browser-progress-${width}-${day}`,
        now: `2026-12-${day + 20}T12:00:00.000Z`,
        previousSessions: sessions,
        previousAttempts: sessions.map((session) =>
          practiceAttemptRecord(session)
        ),
      })!
      session.answers = session.ids.map((id) => {
        const question = getPracticeQuestion(id)!
        return {
          selected:
            day > 2
              ? question.correct[0]!
              : question.options.find(
                  (option) => !question.correct.includes(option.id)
                )!.id,
          assisted: false,
        }
      })
      session.complete = true
      session.index = 4
      session.selected = session.answers[4]!.selected!
      sessions.push(session)
    }
    expect(new Set(sessions.flatMap((session) => session.ids)).size).toBe(20)
    await page.addInitScript(
      ({ key, attempts }) => {
        if (!localStorage.getItem(key))
          localStorage.setItem(key, JSON.stringify(attempts))
      },
      {
        key: historyKey,
        attempts: sessions.map((session) => practiceAttemptRecord(session)),
      }
    )
    expect(
      readAttempts(
        JSON.stringify(
          sessions.map((session) => practiceAttemptRecord(session))
        )
      )
    ).toHaveLength(4)
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await page.goto('/progress/topics')
    const topic = page.locator(
      '#progress-topic-cardiorespiratory-deterioration'
    )
    await expect(topic).toContainText('Improving')
    await expect(topic).toContainText('20 of 45')
    await topic
      .getByText('Evidence and decision skills', { exact: true })
      .click()
    await expect(topic).toContainText(
      'earlier work 10 decisions in 2 sessions; recent work 10 decisions in 2 sessions'
    )
    await expect(topic).toContainText('Earlier: 0%')
    await expect(topic).toContainText('recent: 100%')
    await page.getByText('Compare practice over time', { exact: true }).click()
    const links = page.locator('a[href*="mode=check&count=5&level="]')
    await expect(links).toHaveCount(6)
    await page
      .getByRole('link', {
        name: 'Cardiorespiratory deterioration · Challenge · Analyze cues →',
        exact: true,
      })
      .click()
    await expect(page).toHaveURL(
      /collection=cardiorespiratory-deterioration&mode=check&count=5&level=challenge&skill=analyze_cues/
    )
    await page
      .getByRole('button', { name: 'Start 5 questions', exact: true })
      .click()
    await expect(page).toHaveURL(/\/practice\?session=[a-zA-Z0-9_-]+$/)
    const sessionId = new URL(page.url()).searchParams.get('session')!
    const currentSession = async () => {
      const raw = await page.evaluate(
        (key) => localStorage.getItem(key),
        PRACTICE_SESSIONS_KEY
      )
      return readPracticeSessions(raw).find((item) => item.id === sessionId)
    }
    await expect.poll(async () => (await currentSession())?.index).toBe(0)
    for (let index = 0; index < 5; index++) {
      const session = (await currentSession())!
      expect(session.level).toBe('challenge')
      expect(session.skill).toBe('analyze_cues')
      const question = getPracticeQuestion(
        session.ids[index]!,
        session.revision
      )!
      expect(question.id).toMatch(/^v2-/)
      const answer = question.options.find((option) =>
        question.correct.includes(option.id)
      )!
      await page
        .getByRole('radio', {
          name: clinicalText(answer.text ?? ''),
          exact: true,
        })
        .check()
      await page
        .getByRole('button', {
          name: index === 4 ? 'Finish and review' : 'Save and continue',
          exact: true,
        })
        .click()
      await expect
        .poll(async () => {
          const saved = await currentSession()
          return {
            index: saved?.index,
            complete: saved?.complete,
            answers: saved?.answers.length,
          }
        })
        .toEqual({
          index: Math.min(index + 1, 4),
          complete: index === 4,
          answers: index + 1,
        })
      if (index === 0) {
        await page.reload()
        expect(new URL(page.url()).searchParams.get('session')).toBe(sessionId)
      }
    }
    await expect(
      page.getByRole('region', { name: 'Practice result', exact: true })
    ).toContainText('5 of 5 questions correct')
    await expect(
      page.getByRole('region', { name: 'Practice result', exact: true })
    ).toContainText('100%')
    await expect(page.locator('.rr-experience')).toHaveCSS('opacity', '1')
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true)
    await page.addScriptTag({ path: require.resolve('axe-core/axe.min.js') })
    expect(
      await page.evaluate(async () =>
        (
          await (window as any).axe.run(document, {
            runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] },
          })
        ).violations.map((item: any) => item.id)
      )
    ).toEqual([])
    await page.screenshot({
      path: `test-results/review-ui/progress-bank-${width}.png`,
      fullPage: true,
      animations: 'disabled',
    })
    expect(errors).toEqual([])
  })
}
