import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST } from './route'
import { rapidRoundRevision } from '@/lib/learning/rapid-rounds-model'
const { identity } = vi.hoisted(() => ({ identity: vi.fn() }))
vi.mock('@/lib/feedback/server', () => ({ feedbackIdentity: identity }))
const review = {
  roundId: 'a-change-in-breathing',
  revision: rapidRoundRevision,
  verdict: 'reviewed',
  reviewerName: 'Test reviewer',
  credentials: 'RN educator',
  note: 'Reviewed the original fictional case and its evidence.',
  checks: {
    scope: true,
    key: true,
    mechanism: true,
    alternatives: true,
    evidence: true,
    accessibility: true,
  },
}
const request = (body: unknown = review) =>
  new NextRequest('https://review.example/api/content-review', {
    method: 'POST',
    headers: {
      origin: 'https://review.example',
      'content-type': 'application/json',
    },
    body: JSON.stringify(body),
  })
beforeEach(() => identity.mockReset())
describe('accountable clinical review', () => {
  it('requires protected reviewer membership even for a signed-in invited learner', async () => {
    const insert = vi.fn()
    identity.mockResolvedValue({
      client: { from: () => ({ insert }) },
      user: { id: 'learner' },
      reviewer: false,
      status: 200,
    })
    expect((await POST(request())).status).toBe(403)
    expect(insert).not.toHaveBeenCalled()
  })
  it('rejects incomplete sign-off and revisions that have no published content', async () => {
    const insert = vi.fn()
    identity.mockResolvedValue({
      client: { from: () => ({ insert }) },
      user: { id: 'reviewer' },
      reviewer: true,
      status: 200,
    })
    for (const value of [
      { ...review, checks: { ...review.checks, evidence: false } },
      { ...review, revision: 'unknown' },
      { ...review, reviewer_id: 'forged' },
      { ...review, roundId: `${review.roundId}:v11` },
    ])
      expect((await POST(request(value))).status).toBe(400)
    expect(insert).not.toHaveBeenCalled()
  })
  it('records the verified reviewer and exact inspected version without updating older records', async () => {
    const insert = vi.fn(() => ({
      select: () => ({
        single: async () => ({ data: { id: 'review-id' }, error: null }),
      }),
    }))
    identity.mockResolvedValue({
      client: { from: () => ({ insert }) },
      user: { id: 'verified-reviewer' },
      reviewer: true,
      status: 200,
    })
    expect((await POST(request())).status).toBe(201)
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        reviewer_id: 'verified-reviewer',
        round_id: `${review.roundId}:v01`,
        revision: rapidRoundRevision,
        reviewer_name: 'Test reviewer',
        checks: review.checks,
      })
    )
    expect(
      (await POST(request({ ...review, roundId: `${review.roundId}:v02` })))
        .status
    ).toBe(201)
    expect(insert).toHaveBeenLastCalledWith(
      expect.objectContaining({ round_id: `${review.roundId}:v02` })
    )
  })
})
