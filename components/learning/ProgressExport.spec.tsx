import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import ProgressExperience from './ProgressExperience'
import { configureCloudCapture, enqueueAttempt, CLOUD_OUTBOX_PREFIX } from '@/lib/learning/cloud-outbox'
vi.mock('@/lib/learning/review-cloud-flags', () => ({ REVIEW_LEARNING_SYNC_ENABLED: false }))
import { setLearnerScope } from '@/lib/learning/storage'
import {
  newRemediationSession,
  saveRemediationSession,
} from '@/lib/learning/remediation-pathway'

const objectUrlDescriptors = {
  createObjectURL: Object.getOwnPropertyDescriptor(URL, 'createObjectURL'),
  revokeObjectURL: Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL'),
}

const state = vi.hoisted(() => ({ user: { id: 'a' } as { id: string } | null }))
vi.mock('@/store/useAuth', () => ({
  useAuth: Object.assign(
    (selector: (value: typeof state) => unknown) => selector(state),
    { getState: () => state, subscribe: () => () => {} }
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
  configureCloudCapture('a', true)
})
afterEach(async () => {
  try {
    const create = URL.createObjectURL
    if (vi.isMockFunction(create) && create.mock.calls.length) {
      // Export releases each URL after its download has started. Keep the
      // fixture installed until that real timer finishes, including on failure.
      await waitFor(
        () => expect(URL.revokeObjectURL).toHaveBeenCalledTimes(create.mock.calls.length),
        { timeout: 3000 }
      )
    }
  } finally {
    setLearnerScope(null)
    configureCloudCapture(null, false)
    vi.unstubAllGlobals()
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockRestore()
    for (const name of ['createObjectURL', 'revokeObjectURL'] as const) {
      const descriptor = objectUrlDescriptors[name]
      if (descriptor) Object.defineProperty(URL, name, descriptor)
      else Reflect.deleteProperty(URL, name)
    }
  }
})
describe('owner-bound progress exports', () => {
  it('includes all three exact pathway copies for the initiating account', async () => {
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
    render(<ProgressExperience view="data" />)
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
      render(<ProgressExperience view="data" />)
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
      expect(screen.queryByText(/export is ready/)).not.toBeInTheDocument()
      expect(create).not.toHaveBeenCalled()
      expect(click).not.toHaveBeenCalled()
      expect(document.querySelector('a[download]')).toBeNull()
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
    render(<ProgressExperience view="data" />)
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
    expect(screen.queryByText(/export is ready/)).not.toBeInTheDocument()
  })
  it('exports retained attempts beyond the 200-item view plus exact unreadable outbox text while offline', async () => {
    for (let index = 0; index < 240; index++)
      expect(enqueueAttempt('a', {
        id: 'pending-' + index, kind: 'practice', contentId: 'fixture',
        title: 'Pending practice', revision: 'fixture-1', level: 'foundation',
        mode: 'check', variant: '', correct: 1, answered: 1, skipped: 0,
        assisted: 0, completedAt: '2026-12-11T12:00:00.000Z',
        source: 'tracked', href: '/practice', skills: [],
      })).toBe(true)
    const damagedKey = CLOUD_OUTBOX_PREFIX + 'a:attempt:damaged'
    localStorage.setItem(damagedKey, '{exact unreadable pending text')
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 503 })))
    let blob: Blob | undefined
    Object.defineProperty(URL, 'createObjectURL', { configurable: true,
      value: vi.fn((value: Blob) => { blob = value; return 'blob:offline-progress' }) })
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, value: vi.fn() })
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    render(<ProgressExperience view="data" />)
    fireEvent.click(screen.getByRole('button', { name: 'Export progress' }))
    await waitFor(() => expect(blob).toBeDefined())
    const raw = await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result))
      reader.readAsText(blob!)
    })
    const output = JSON.parse(raw)
    expect(output.pendingActivity).toHaveLength(240)
    expect(output.attempts).toHaveLength(241)
    expect(output.attempts.some((attempt: { id: string }) => attempt.id === 'pending-239')).toBe(true)
    expect(output.rawPendingWrites.find((entry: { key: string }) => entry.key === damagedKey).raw).toBe('{exact unreadable pending text')
    expect(output.pendingDataUnreadable).toBe(true)
    expect(output.accountExportComplete).toBe(false)
  })

})
