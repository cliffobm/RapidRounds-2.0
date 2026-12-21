import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useAuth } from '@/store/useAuth'
import { setLearnerScope } from '@/lib/learning/storage'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import ProgressRecordsBoundary from './ProgressRecordsBoundary'
import { useOptionalProgressRecords } from './ProgressRecordsContext'

const state = vi.hoisted(() => ({ path: '/progress', read: vi.fn() }))
vi.mock('next/navigation', () => ({ usePathname: () => state.path }))
vi.mock('@/lib/learning/progress', () => ({ readProgress: state.read }))
vi.mock('./LearnerDataProvider', () => ({
  useLearningSync: () => ({ summary: { attempts: 2 }, reviewState: 'saved' }),
}))
vi.mock('@/lib/learning/review-cloud-flags', () => ({
  REVIEW_LEARNING_SYNC_ENABLED: false,
}))

function attempt(id: string): AttemptRecord {
  return {
    id,
    kind: 'practice',
    contentId: 'all',
    title: id,
    revision: '1',
    level: 'challenge',
    mode: 'check',
    variant: '',
    correct: 4,
    answered: 5,
    skipped: 0,
    assisted: 0,
    completedAt: '2026-12-20T12:00:00.000Z',
    source: 'tracked',
    href: '/practice',
    skills: [],
  }
}
function Probe() {
  const records = useOptionalProgressRecords()
  if (!records) return <p>Outside records</p>
  return (
    <>
      <p>
        {records.loaded
          ? records.allAttempts.map((item) => item.id).join(',')
          : 'Waiting'}
      </p>
      <button onClick={() => void records.loadEarlier()}>Load</button>
    </>
  )
}
const workspace = () => (
  <ProgressRecordsBoundary>
    <Probe />
  </ProgressRecordsBoundary>
)
beforeEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  state.path = '/progress'
  setLearnerScope('owner-a')
  useAuth.setState({ user: { id: 'owner-a' } as any, loading: false })
  state.read.mockReset().mockReturnValue({
    attempts: [attempt('recent-a')],
    unfinished: [],
    storageUnavailable: false,
  })
})

describe('shared progress records', () => {
  it('keeps loaded account history across Overview, Topics, History, Review plan and Your data', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({
        owner: 'owner-a',
        attempts: [attempt('earlier-a')],
        hasMore: false,
      }),
    } as Response)
    const view = render(workspace())
    await screen.findByText('recent-a')
    fireEvent.click(screen.getByRole('button', { name: 'Load' }))
    await screen.findByText('recent-a,earlier-a')
    for (const path of [
      '/progress/topics',
      '/progress/history',
      '/practice/review',
      '/settings/data',
      '/progress',
    ]) {
      state.path = path
      view.rerender(workspace())
      await screen.findByText('recent-a,earlier-a')
    }
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(state.read).toHaveBeenCalledTimes(1)
  })

  it('discards a late previous-account response and never shows its records to the new owner', async () => {
    let complete!: (value: Response) => void
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      () =>
        new Promise((resolve) => {
          complete = resolve
        })
    )
    render(workspace())
    await screen.findByText('recent-a')
    fireEvent.click(screen.getByRole('button', { name: 'Load' }))
    state.read.mockReturnValue({
      attempts: [attempt('recent-b')],
      unfinished: [],
      storageUnavailable: false,
    })
    await act(async () => {
      setLearnerScope('owner-b')
      useAuth.setState({ user: { id: 'owner-b' } as any })
    })
    await screen.findByText('recent-b')
    await act(async () =>
      complete({
        ok: true,
        json: async () => ({
          owner: 'owner-a',
          attempts: [attempt('private-old-a')],
          hasMore: false,
        }),
      } as Response)
    )
    expect(screen.queryByText(/private-old-a|recent-a/)).not.toBeInTheDocument()
    expect(screen.getByText('recent-b')).toBeInTheDocument()
  })

  it('does not load or subscribe to records on unrelated pages', async () => {
    state.path = '/home'
    const view = render(workspace())
    expect(screen.getByText('Outside records')).toBeInTheDocument()
    expect(state.read).not.toHaveBeenCalled()
    state.path = '/progress'
    view.rerender(workspace())
    await screen.findByText('recent-a')
    state.path = '/practice'
    view.rerender(workspace())
    expect(screen.getByText('Outside records')).toBeInTheDocument()
    const reads = state.read.mock.calls.length
    await act(async () =>
      window.dispatchEvent(new Event('rapidrounds-progress'))
    )
    await waitFor(() => expect(state.read).toHaveBeenCalledTimes(reads))
  })
})
