import type { Page } from '@playwright/test'
import type { BankKey } from '../qbank/banks'
import { loadPractice, recordPracticeResponse } from '../lib/cjis/practice'
import {
  contentRevision,
  learningStoragePrefix,
} from '../lib/learning/sessions'

/** A genuine original-edition checkpoint, used only to exercise archived work. */
export function legacyPracticeFixture(bankKey: BankKey, answered = 0) {
  const bank = loadPractice(bankKey)
  const responses = bank.items
    .slice(0, answered)
    .map((item) =>
      recordPracticeResponse(item, bank.version, item.correct_option_id, 1200)
    )
  return {
    key: learningStoragePrefix + `practice:${bankKey}`,
    raw: JSON.stringify({
      revision: contentRevision(bank),
      state: {
        index: answered,
        responses,
        finished: false,
        roundNumber: 0,
        definitionUses: 0,
      },
    }),
  }
}

export async function seedLegacyPractice(
  page: Page,
  bankKey: BankKey,
  answered = 0
) {
  const fixture = legacyPracticeFixture(bankKey, answered)
  await page.addInitScript(({ key, raw }) => {
    if (localStorage.getItem(key) === null) localStorage.setItem(key, raw)
  }, fixture)
  return fixture
}
