import { describe, expect, it } from 'vitest'
import { allClinicalCaseVersions } from './case-room'
import {
  clinicalCaseAttempt,
  newClinicalCaseSession,
} from './clinical-case-session'

describe('existing account-history payload compatibility', () => {
  it('keeps every shipped Case Room variant below the existing 30,000-character database bound', () => {
    for (const story of allClinicalCaseVersions)
      for (const variant of story.variants) {
        const answers = variant.items.map((item) =>
          item.format === 'plan'
            ? item.examples[0]!
            : item.format === 'matrix'
              ? item.rows.map((row) => `${row.id}:${row.correct}`)
              : item.format === 'select-n'
                ? item.correct
                : [item.correct]
        )
        const session = {
          ...newClinicalCaseSession(variant.id),
          started: true,
          complete: true,
          index: answers.length - 1,
          answers,
          selected: answers.at(-1)!,
          updatedAt: '2026-12-11T12:00:00.000Z',
        }
        const record = clinicalCaseAttempt(story, session, session.updatedAt)
        // Pretty JSON has more whitespace than Postgres jsonb::text, making this
        // a conservative size check without connecting to or changing a database.
        expect(
          JSON.stringify(record, null, 1).length,
          `${story.id}/${story.revision}/${variant.id}`
        ).toBeLessThanOrEqual(30_000)
      }
  })
})
