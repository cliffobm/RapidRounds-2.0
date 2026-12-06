import archive from './challenge-benchmark-archive.2026-12-03.2.json'
import type { RoundCategory, RoundChallenge } from './rapid-rounds-model'
import {
  CHALLENGE_PROMPT_SET_VERSION,
  challengeOperationSchema,
  type ChallengeItemTuple,
} from './challenge-benchmark-model'

export const CHALLENGE_SOURCE_COMMIT =
  '8f9e4fb0a8204b76258a183519a6528b60b32925' as const
export const CHALLENGE_CONTENT_VERSION = '2026-12-03.2' as const
export const CHALLENGE_KEY_VERSION = '2026-12-03.2-key-1' as const
export const CHALLENGE_BANK_VERSION = CHALLENGE_CONTENT_VERSION

type DeepReadonly<T> = T extends (infer Entry)[]
  ? readonly DeepReadonly<Entry>[]
  : T extends object
    ? { readonly [Key in keyof T]: DeepReadonly<T[Key]> }
    : T

export type ArchivedChallengeItem = DeepReadonly<
  ChallengeItemTuple & {
    schemaVersion: 1
    lineageId: string
    promptSetVersion: typeof CHALLENGE_PROMPT_SET_VERSION
    familyId: string
    category: RoundCategory
    sourceCommit: string
    content: RoundChallenge
    sources: { title: string; url: string }[]
  }
>

function freeze<T>(value: T): DeepReadonly<T> {
  if (value !== null && typeof value === 'object') {
    for (const entry of Object.values(value)) freeze(entry)
    Object.freeze(value)
  }
  return value as DeepReadonly<T>
}

// This file imports the pinned JSON, never the current live challenge array.
// A future revision appends an archive and retains this tuple and key forever.
export const archivedChallengeVersions: readonly ArchivedChallengeItem[] =
  freeze(archive.items as unknown as ArchivedChallengeItem[])

type ArchiveReference = Pick<
  ChallengeItemTuple,
  'itemId' | 'contentVersion' | 'keyVersion'
> &
  Partial<Pick<ChallengeItemTuple, 'bankVersion' | 'contentHash'>>

export function getArchivedChallenge(
  tuple: ArchiveReference
): ArchivedChallengeItem | undefined {
  return archivedChallengeVersions.find(
    (entry) =>
      entry.itemId === tuple.itemId &&
      entry.contentVersion === tuple.contentVersion &&
      entry.keyVersion === tuple.keyVersion &&
      (tuple.bankVersion === undefined ||
        entry.bankVersion === tuple.bankVersion) &&
      (tuple.contentHash === undefined ||
        entry.contentHash === tuple.contentHash)
  )
}

export function getCurrentChallengeVersion(
  itemId: string
): ArchivedChallengeItem | undefined {
  return getArchivedChallenge({
    itemId,
    contentVersion: CHALLENGE_CONTENT_VERSION,
    keyVersion: CHALLENGE_KEY_VERSION,
  })
}

export function getRoundChallengeAtRevision(
  itemId: string,
  revision: string
): RoundChallenge | undefined {
  const entry = archivedChallengeVersions.find(
    (item) => item.itemId === itemId && item.bankVersion === revision
  )
  return entry === undefined
    ? undefined
    : (structuredClone(entry.content) as RoundChallenge)
}

export function challengeItemTuple(
  item: ArchivedChallengeItem
): ChallengeItemTuple {
  return {
    itemId: item.itemId,
    contentVersion: item.contentVersion,
    keyVersion: item.keyVersion,
    bankVersion: item.bankVersion,
    contentHash: item.contentHash,
  }
}

// Error strings describe structure only; no submitted rationale is echoed.
export function validateChallengeOperation(value: unknown): string[] {
  const result = challengeOperationSchema.safeParse(value)
  if (!result.success)
    return result.error.issues.map(
      (issue) => `${issue.path.join('.') || 'operation'}: ${issue.message}`
    )
  const operation = result.data
  if (operation.type === 'event') return []
  const item = getArchivedChallenge(operation.payload)
  if (item === undefined) return ['Unknown or altered archived challenge tuple']
  const ids = new Set(item.content.options.map((option) => option.id))
  if (operation.payload.displayedOptionIds.some((id) => !ids.has(id)))
    return ['Displayed option identities do not match the archived item']
  if (operation.type === 'presentation') {
    if (operation.payload.roundId !== item.familyId)
      return ['Challenge does not belong to the supplied round family']
    if (operation.payload.revision !== item.bankVersion)
      return [
        'The supplied core context does not match this archived bank version',
      ]
  } else if (!ids.has(operation.payload.selectedOptionId)) {
    return ['Selected option identity does not exist in the archived item']
  }
  return []
}
