import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import ProgressExperience from './ProgressExperience'
import { setLearnerScope } from '@/lib/learning/storage'
import {
  newRemediationSession,
  saveRemediationSession,
} from '@/lib/learning/remediation-pathway'

const state = vi.hoisted(() => ({ user: { id: 'a' } as { id: string } | null }))
vi.mock('@/store/useAuth', () => ({
  useAuth: Object.assign(
    (selector: (value: typeof state) => unknown) => selector(state),
    { getState: () => state }
  ),
}))
vi.mock('./LearnerDataProvider', () => ({
  useLearningSync: () => ({ summary: { attempts: 1 }, importAvailable: false }),
  LearningSyncStatus: () => null,
}))
vi.mock('@/lib/learning/progress', () => ({
  readProgress: () => ({
    attempts: [
      {
        id: 'first',
        kind: 'practice',
        contentId: 'all',
        title: 'Practice',
        revision: '1',
        level: 'foundation',
        mode: 'check',
        variant: '',
        correct: 1,
        answered: 1,
        skipped: 0,
        assisted: 0,
        completedAt: '2026-12-10T10:00:00.000Z',
        source: 'tracked',
        href: '/practice',
        skills: [],
      },
    ],
    unfinished: [],
    storageUnavailable: false,
  }),
}))
beforeEach(() => {
  localStorage.clear()
  state.user = { id: 'a' }
  setLearnerScope('a')
})
afterEach(() => {
  setLearnerScope(null)
  vi.unstubAllGlobals()
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockRestore()
})
describe('owner-bound progress exports', () => {
  it('includes all three browser-only pathways for the initiating account', async () => {
    for (const packId of [
      'medication-safety',
      'renal-metabolic',
      'cardiorespiratory-deterioration',
    ] as const)
      expect(
        saveRemediationSession(packId, newRemediationSession(packId))
      ).toBe(true)
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({ owner: 'a', attempts: [], hasMore: false }),
            { status: 200 }
          )
      )
    )
    let blob: Blob | undefined
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn((value: Blob) => {
        blob = value
        return 'blob:owner-progress'
      }),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<ProgressExperience />)
    fireEvent.click(screen.getByRole('button', { name: 'Export progress' }))
    await waitFor(() => expect(blob).toBeDefined())
    const text = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.readAsText(blob!)
    })
    const output = JSON.parse(text)
    expect(
      output.browserOnlyReviews.map(
        (review: { packId: string }) => review.packId
      )
    ).toEqual([
      'medication-safety',
      'renal-metabolic',
      'cardiorespiratory-deterioration',
    ])
    expect(
      output.browserOnlyReviews.every(
        (review: { session: { ownerId: string } }) =>
          review.session.ownerId === 'a'
      )
    ).toBe(true)
    expect(output.browserOnlyReview.ownerId).toBe('a')
    Reflect.deleteProperty(URL, 'createObjectURL')
    Reflect.deleteProperty(URL, 'revokeObjectURL')
  })
  it.each(['b', null])(
    'cancels when account changes to %s while a response is in flight',
    async (owner) => {
      let finish!: (value: Response) => void
      vi.stubGlobal(
        'fetch',
        vi.fn(
          () =>
            new Promise<Response>((resolve) => {
              finish = resolve
            })
        )
      )
      const create = vi.fn()
      Object.defineProperty(URL, 'createObjectURL', {
        configurable: true,
        value: create,
      })
      const click = vi
        .spyOn(HTMLAnchorElement.prototype, 'click')
        .mockImplementation(() => {})
      render(<ProgressExperience />)
      fireEvent.click(screen.getByRole('button', { name: 'Export progress' }))
      state.user = owner ? { id: owner } : null
      setLearnerScope(owner)
      await act(async () =>
        finish(
          new Response(
            JSON.stringify({ owner: 'a', attempts: [], hasMore: false }),
            { status: 200 }
          )
        )
      )
      await waitFor(() =>
        expect(
          screen.getByText(/complete export could not be prepared/)
        ).toBeInTheDocument()
      )
      expect(create).not.toHaveBeenCalled()
      expect(click).not.toHaveBeenCalled()
      expect(document.querySelector('a[download]')).toBeNull()
      Reflect.deleteProperty(URL, 'createObjectURL')
    }
  )
  it('checks current Auth even before the learner scope catches up with logout', async () => {
    let finish!: (value: Response) => void
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise<Response>((resolve) => {
            finish = resolve
          })
      )
    )
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => {})
    render(<ProgressExperience />)
    fireEvent.click(screen.getByRole('button', { name: 'Export progress' }))
    state.user = null
    await act(async () =>
      finish(
        new Response(
          JSON.stringify({ owner: 'a', attempts: [], hasMore: false }),
          { status: 200 }
        )
      )
    )
    expect(click).not.toHaveBeenCalled()
    expect(
      screen.getByText(/complete export could not be prepared/)
    ).toBeInTheDocument()
  })
})
