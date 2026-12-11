import { describe, expect, it } from 'vitest'
import {
  reviewEnvelopeSchema, reviewEnvelopeOwnedBy, reviewSnapshot,
  reviewWriteSchema, reviewWriteResponseSchema,
} from './review-cloud-contract'
const owner = '10000000-0000-4000-8000-000000000001'
function snapshot(count = 0) {
  const startedAt = '2026-12-11T10:00:00.000Z'
  const answers = Array.from({ length: count }, (_, i) => ({
    itemId: 'item-' + i, selected: 'A',
    answeredAt: new Date(Date.parse(startedAt) + (i + 1) * 60_000).toISOString(),
  }))
  return { formatVersion: 1, id: 'review:synthetic', ownerId: owner,
    packId: 'medication-safety', revision: 'historical-revision',
    startedAt, updatedAt: answers.at(-1)?.answeredAt ?? startedAt,
    answers, dueAt: count >= 8 ? new Date(Date.parse(answers[7]!.answeredAt) + 86_400_000).toISOString() : null }
}
function envelope() {
  return { formatVersion: 1 as const, packId: 'medication-safety' as const,
    activeRaw: JSON.stringify(snapshot()), archives: [] as {archivedAt:string;raw:string}[] }
}
describe('account-owned review transport', () => {
  it('preserves historical raw bytes without interpreting their answer keys', () => {
    const value = envelope()
    value.activeRaw = ' \n' + JSON.stringify(snapshot()) + '\n'
    value.archives = [{ archivedAt: '2026-12-11T11:00:00Z', raw: 'unreadable historical copy' }]
    const parsed = reviewEnvelopeSchema.parse(value)
    expect(parsed.activeRaw).toBe(value.activeRaw)
    expect(reviewEnvelopeOwnedBy(parsed, owner)).toBe(true)
    expect(reviewSnapshot(parsed.activeRaw)?.revision).toBe('historical-revision')
  })
  it('rejects anonymous/cross-owner active records and readable cross-owner archives', () => {
    for (const ownerId of [null, '', 'someone-else']) {
      const value = envelope()
      value.activeRaw = JSON.stringify({ ...snapshot(), ownerId })
      expect(reviewEnvelopeOwnedBy(value, owner)).toBe(false)
    }
    const value = envelope()
    value.archives = [{ archivedAt: '2026-12-11T11:00:00Z', raw: JSON.stringify({ ownerId: 'other' }) }]
    expect(reviewEnvelopeOwnedBy(value, owner)).toBe(false)
  })
  it('requires exact delayed timing and rejects changed response order or duplicate concepts', () => {
    const waiting = snapshot(8)
    expect(reviewSnapshot(JSON.stringify(waiting))).not.toBeNull()
    expect(reviewSnapshot(JSON.stringify({ ...waiting, dueAt: waiting.updatedAt }))).toBeNull()
    const repeated = snapshot(2)
    repeated.answers[1]!.itemId = repeated.answers[0]!.itemId
    expect(reviewSnapshot(JSON.stringify(repeated))).toBeNull()
    const reversed = snapshot(2)
    reversed.answers[1]!.answeredAt = reversed.startedAt
    expect(reviewSnapshot(JSON.stringify(reversed))).toBeNull()
  })
  it('bounds records and retains unique preserved raw snapshots', () => {
    const value = envelope()
    const entry = { archivedAt: '2026-12-11T11:00:00Z', raw: 'copy' }
    expect(reviewEnvelopeSchema.safeParse({ ...value, archives: [entry,entry] }).success).toBe(false)
    expect(reviewEnvelopeSchema.safeParse({ ...value, archives: Array.from({length:11},(_,i)=>({...entry,raw:String(i)})) }).success).toBe(false)
    expect(reviewEnvelopeSchema.safeParse({ ...value, activeRaw:'x'.repeat(20_001) }).success).toBe(false)
    expect(reviewEnvelopeSchema.safeParse({ ...value, unexpected: true }).success).toBe(false)
  })
  it('requires an explicit owner, bounded version, operation identity and matching pack', () => {
    const input = { expectedOwner: owner, operationId:'20000000-0000-4000-8000-000000000001',
      packId:'medication-safety',version:0,envelope:envelope(),action:'advance' }
    expect(reviewWriteSchema.safeParse(input).success).toBe(true)
    for (const patch of [{expectedOwner:undefined},{version:-1},{operationId:'bad'},
      {packId:'renal-metabolic'},{action:'overwrite'}])
      expect(reviewWriteSchema.safeParse({...input,...patch}).success).toBe(false)
  })
  it('does not label a conflicting write as saved', () => {
    const record={packId:'medication-safety',version:1,envelope:envelope()}
    expect(reviewWriteResponseSchema.safeParse({owner,saved:false,conflict:true,record}).success).toBe(true)
    expect(reviewWriteResponseSchema.safeParse({owner,saved:true,conflict:true,record}).success).toBe(false)
    expect(reviewWriteResponseSchema.safeParse({owner,saved:false,record}).success).toBe(false)
  })
})
