import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import LearnerDataProvider, {
  useLearningSync,
  LearningSyncStatus,
} from './LearnerDataProvider'
import {
  hydrateLearningRecord,
  learnerStorage,
  learningStorage,
  setLearnerScope,
  remediationRecordKey,
} from '@/lib/learning/storage'
import { checkpointHash } from '@/lib/learning/sync-checkpoint'
import {
  createRoundSession,
  submitRoundChoice,
  rapidRoundAttempt,
} from '@/lib/learning/rapid-round-session'
import { rapidRounds } from '@/lib/learning/rapid-rounds'
import { historyKey, readAttempts } from '@/lib/learning/attempt-history'
const state = vi.hoisted(() => ({
  user: { id: 'a' } as { id: string } | null,
  fetch: vi.fn(),
  pathname: '/home',
}))
vi.mock('@/lib/env', () => ({ DATABASE_CONFIGURED: true }))
vi.mock('@/store/useAuth', () => ({
  useAuth: (selector: any) => selector({ user: state.user, loading: false }),
}))
vi.mock('next/navigation', () => ({ usePathname: () => state.pathname }))
const key = 'rapidrounds-session-v1:case:tavr'
const response = (owner = 'a', records: unknown[] = []) =>
  new Response(
    JSON.stringify({
      owner,
      attempts: [],
      records,
      summary: { attempts: 0, roundIds: [] },
    }),
    { status: 200, headers: { 'content-type': 'application/json' } }
  )
function Probe() {
  const sync = useLearningSync()
  return (
    <>
      <p>Owned workspace</p>
      <output aria-label="Account attempt total">
        {sync.summary?.attempts ?? 'Unknown'}
      </output>
      <LearningSyncStatus />
      <button
        onClick={() => {
          learningStorage.setItem(key, JSON.stringify({ index: 2 }))
        }}
      >
        Save draft
      </button>
      <button onClick={sync.retry}>Flush now</button>
    </>
  )
}
function AccountCheckpoint() {
  const [index, setIndex] = useState(
    () => JSON.parse(learningStorage.getItem(key) ?? '{"index":0}').index
  )
  return (
    <>
      <output aria-label="Saved checkpoint">{index}</output>
      <button
        onClick={() => {
          learningStorage.setItem(key, JSON.stringify({ index: index + 1 }))
          setIndex(index + 1)
        }}
      >
        Next decision
      </button>
    </>
  )
}
beforeEach(() => {
  localStorage.clear()
  setLearnerScope(null)
  state.user = { id: 'a' }
  state.pathname = '/home'
  state.fetch.mockReset()
  vi.stubGlobal('fetch', state.fetch)
})
afterEach(() => {
  setLearnerScope(null)
  vi.useRealTimers()
  vi.unstubAllGlobals()
})
describe('learner data lifecycle', () => {
  it.each([
    'medication-safety',
    'renal-metabolic',
    'cardiorespiratory-deterioration',
  ] as const)(
    'never uploads %s browser-only review checkpoints or archives, including after local changes',
    async (packId) => {
      const active = remediationRecordKey(packId)
      const archive = remediationRecordKey(packId, true)
      hydrateLearningRecord('a', active, '{"private":"active"}')
      hydrateLearningRecord('a', archive, '[{"private":"archive"}]')
      state.fetch.mockImplementation(async (_url, init) =>
        init?.method === 'POST'
          ? new Response(
              JSON.stringify({
                saved: [],
                summary: { attempts: 0, roundIds: [] },
              }),
              { status: 200 }
            )
          : response()
      )
      render(
        <LearnerDataProvider>
          <Probe />
        </LearnerDataProvider>
      )
      await screen.findByText('Owned workspace')
      await act(async () => {
        learningStorage.setItem(active, '{"private":"changed"}')
        learningStorage.setItem(archive, '[]')
      })
      fireEvent.click(screen.getByRole('button', { name: 'Flush now' }))
      expect(
        state.fetch.mock.calls.some((call) => call[1]?.method === 'POST')
      ).toBe(false)
      fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))
      fireEvent.click(screen.getByRole('button', { name: 'Flush now' }))
      await waitFor(() =>
        expect(
          state.fetch.mock.calls.some((call) => call[1]?.method === 'POST')
        ).toBe(true)
      )
      for (const call of state.fetch.mock.calls) {
        expect(call[1]?.body ?? '').not.toContain(active)
        expect(call[1]?.body ?? '').not.toContain(archive)
        expect(call[1]?.body ?? '').not.toContain('private')
      }
    }
  )
  it.each(['/tester-register', '/tester-enroll', '/auth/sign-in'])(
    'renders public auth page %s before a learner has an account',
    async (pathname) => {
      state.user = null
      state.pathname = pathname
      render(
        <LearnerDataProvider>
          <Probe />
        </LearnerDataProvider>
      )
      expect(screen.getByText('Owned workspace')).toBeInTheDocument()
      expect(
        screen.queryByText('Sign in to open your saved rounds.')
      ).not.toBeInTheDocument()
      expect(state.fetch).not.toHaveBeenCalled()
    }
  )
  it('keeps lookalike registration paths behind the learner guard', async () => {
    state.user = null
    state.pathname = '/tester-register/unknown'
    render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await waitFor(() =>
      expect(
        screen.getByText('Sign in to open your saved rounds.')
      ).toBeInTheDocument()
    )
    expect(screen.queryByText('Owned workspace')).not.toBeInTheDocument()
  })
  it('keeps the first account completion canonical when another device submits different responses for the same attempt', async () => {
    let session = createRoundSession(rapidRounds[0]!.id, 'independent')
    for (const p of rapidRounds[0]!.steps)
      session = submitRoundChoice({
        ...session,
        selected:
          p.format === 'choice'
            ? [p.correct]
            : p.rows.map((r) => `${r.id}:${r.urgent ? 'urgent' : 'monitor'}`),
      })
    const canonical = rapidRoundAttempt(session),
      device = rapidRoundAttempt({
        ...session,
        answers: session.answers.map((a, i) =>
          i === 0
            ? {
                ...a,
                selected: ['0:monitor', '1:monitor', '2:monitor', '3:monitor'],
              }
            : a
        ),
      })
    hydrateLearningRecord('a', historyKey, JSON.stringify([device]))
    state.fetch
      .mockResolvedValueOnce(response())
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ attempts: [canonical], saved: [], conflicts: [] })
        )
      )
    render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await screen.findByText('Owned workspace')
    fireEvent.click(screen.getByRole('button', { name: 'Flush now' }))
    await waitFor(() =>
      expect(
        readAttempts(learningStorage.getItem(historyKey))[0]?.responses
      ).toEqual(canonical.responses)
    )
    expect(
      readAttempts(learningStorage.getItem(historyKey))[0]?.credit
    ).toEqual(canonical.credit)
  })
  it('clears the previous account summary when the next account cannot load', async () => {
    state.fetch
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            owner: 'a',
            attempts: [],
            records: [],
            summary: { attempts: 37, roundIds: ['a-change-in-breathing'] },
          })
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Unavailable' }), { status: 503 })
      )
    const view = render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await waitFor(() =>
      expect(screen.getByLabelText('Account attempt total')).toHaveTextContent(
        '37'
      )
    )
    state.user = { id: 'b' }
    view.rerender(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await screen.findByText('Account sync unavailable · device mode')
    expect(screen.getByLabelText('Account attempt total')).toHaveTextContent(
      'Unknown'
    )
  })
  it('hydrates an account before mounting learning controls without claiming shared device history', async () => {
    localStorage.setItem(key, JSON.stringify({ index: 99 }))
    let finish!: (r: Response) => void
    state.fetch.mockReturnValue(
      new Promise<Response>((resolve) => {
        finish = resolve
      })
    )
    render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    expect(screen.queryByText('Owned workspace')).not.toBeInTheDocument()
    await act(async () =>
      finish(response('a', [{ key, value: { index: 1 }, version: 3 }]))
    )
    expect(await screen.findByText('Owned workspace')).toBeInTheDocument()
    expect(learnerStorage('a').getItem(key)).toBe('{"index":1}')
    expect(learnerStorage(null).getItem(key)).toBe('{"index":99}')
  })
  it('does not let a late response from the previous account write into the next account', async () => {
    let finish!: (r: Response) => void
    state.fetch
      .mockImplementationOnce(
        () =>
          new Promise<Response>((resolve) => {
            finish = resolve
          })
      )
      .mockResolvedValueOnce(
        response('b', [{ key, value: { index: 3 }, version: 1 }])
      )
    const view = render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    state.user = { id: 'b' }
    view.rerender(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await screen.findByText('Owned workspace')
    await act(async () =>
      finish(response('a', [{ key, value: { index: 1 }, version: 1 }]))
    )
    expect(learningStorage.getItem(key)).toBe('{"index":3}')
    expect(learnerStorage('a').getItem(key)).toBeNull()
  })
  it('queues local changes with the server checkpoint version and acknowledges only confirmed saves', async () => {
    state.fetch
      .mockResolvedValueOnce(
        response('a', [{ key, value: { index: 1 }, version: 2 }])
      )
      .mockResolvedValue(
        new Response(
          JSON.stringify({
            saved: [{ key, version: 3 }],
            conflicts: [],
            summary: { attempts: 0, roundIds: [] },
          })
        )
      )
    render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await screen.findByText('Owned workspace')
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    expect(screen.getByText('Saving to your account…')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Flush now' }))
    await screen.findByText('Saved to your account')
    const body = JSON.parse(state.fetch.mock.calls[1]![1].body)
    expect(body.records).toEqual([{ key, value: { index: 2 }, version: 2 }])
    expect(body).not.toHaveProperty('user_id')
  })
  it('requires a checkpoint choice when both devices changed instead of silently overwriting', async () => {
    hydrateLearningRecord('a', key, '{"index":2}')
    localStorage.setItem(
      'rr.learning.sync.v1:a',
      JSON.stringify({
        [key]: { version: 1, hash: checkpointHash('{"index":0}') },
      })
    )
    state.fetch
      .mockResolvedValueOnce(
        response('a', [{ key, value: { index: 3 }, version: 2 }])
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ saved: [{ key, version: 3 }], conflicts: [] })
        )
      )
    render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await screen.findByText('The account has a different checkpoint')
    expect(learningStorage.getItem(key)).toBe('{"index":2}')
    expect(state.fetch).toHaveBeenCalledTimes(1)
    fireEvent.click(
      screen.getByRole('button', { name: 'Keep this device checkpoint' })
    )
    await waitFor(() => expect(state.fetch).toHaveBeenCalledTimes(2))
    expect(JSON.parse(state.fetch.mock.calls[1]![1].body).records[0]).toEqual({
      key,
      value: { index: 2 },
      version: 2,
    })
  })
  it('can recover a failed bootstrap rather than leaving an empty device permanently offline', async () => {
    state.fetch
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'Unavailable' }), { status: 503 })
      )
      .mockResolvedValueOnce(response())
    render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await screen.findByText('Account sync unavailable · device mode')
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry account saving' })
    )
    await screen.findByText('Saved to your account')
    expect(state.fetch).toHaveBeenCalledTimes(2)
  })
  it('keeps an unprovisioned account local without automatic retries until the learner checks saving', async () => {
    vi.useFakeTimers()
    hydrateLearningRecord('a', key, '{"index":1}')
    state.fetch
      .mockResolvedValueOnce(new Response('', { status: 403 }))
      .mockResolvedValueOnce(response())
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ saved: [{ key, version: 1 }], conflicts: [] })
        )
      )
    render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await act(async () => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByText('Owned workspace')).toBeInTheDocument()
    expect(screen.getByText('Device progress')).toBeInTheDocument()
    expect(
      screen.getByText(/Progress stays with this account in this browser/)
    ).toBeInTheDocument()
    expect(learningStorage.getItem(key)).toBe('{"index":1}')

    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    await act(async () => {
      window.dispatchEvent(new Event('online'))
      await vi.advanceTimersByTimeAsync(10000)
    })
    expect(learningStorage.getItem(key)).toBe('{"index":2}')
    expect(screen.getByText('Device progress')).toBeInTheDocument()
    expect(state.fetch).toHaveBeenCalledTimes(1)
    expect(
      state.fetch.mock.calls.some((call) => call[1]?.method === 'POST')
    ).toBe(false)

    fireEvent.click(
      screen.getByRole('button', { name: 'Check account saving' })
    )
    await act(async () => vi.advanceTimersByTimeAsync(0))
    expect(state.fetch).toHaveBeenCalledTimes(2)
    fireEvent.click(screen.getByRole('button', { name: 'Flush now' }))
    await act(async () => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByText('Saved to your account')).toBeInTheDocument()
    expect(state.fetch).toHaveBeenCalledTimes(3)
    expect(JSON.parse(state.fetch.mock.calls[2]![1].body).records).toEqual([
      { key, value: { index: 2 }, version: 0 },
    ])
  })
  it('stops automatic saves after a previously provisioned account returns 403', async () => {
    vi.useFakeTimers()
    state.fetch
      .mockResolvedValueOnce(response())
      .mockResolvedValue(new Response('', { status: 403 }))
    render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await act(async () => vi.advanceTimersByTimeAsync(0))
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    fireEvent.click(screen.getByRole('button', { name: 'Flush now' }))
    await act(async () => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByText('Device progress')).toBeInTheDocument()
    expect(screen.getByLabelText('Account attempt total')).toHaveTextContent(
      'Unknown'
    )
    fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))
    await act(async () => {
      window.dispatchEvent(new Event('online'))
      await vi.advanceTimersByTimeAsync(10000)
    })
    expect(state.fetch).toHaveBeenCalledTimes(2)
    expect(learningStorage.getItem(key)).toBe('{"index":2}')
  })
  it('restores only the current account checkpoint across switching, logout and reload in device mode', async () => {
    hydrateLearningRecord('a', key, '{"index":1}')
    hydrateLearningRecord('b', key, '{"index":3}')
    state.fetch.mockImplementation(
      async () => new Response('', { status: 403 })
    )
    const workspace = () => (
      <LearnerDataProvider>
        <AccountCheckpoint />
      </LearnerDataProvider>
    )
    const view = render(workspace())
    await screen.findByRole('button', { name: 'Next decision' })
    expect(screen.getByLabelText('Saved checkpoint')).toHaveTextContent('1')
    fireEvent.click(screen.getByRole('button', { name: 'Next decision' }))

    state.user = { id: 'b' }
    view.rerender(workspace())
    await waitFor(() =>
      expect(screen.getByLabelText('Saved checkpoint')).toHaveTextContent('3')
    )
    fireEvent.click(screen.getByRole('button', { name: 'Next decision' }))
    expect(learnerStorage('a').getItem(key)).toBe('{"index":2}')
    expect(learnerStorage('b').getItem(key)).toBe('{"index":4}')

    state.user = null
    view.rerender(workspace())
    await screen.findByText('Sign in to open your saved rounds.')
    expect(screen.queryByLabelText('Saved checkpoint')).not.toBeInTheDocument()
    state.user = { id: 'a' }
    view.rerender(workspace())
    await waitFor(() =>
      expect(screen.getByLabelText('Saved checkpoint')).toHaveTextContent('2')
    )
    view.unmount()
    render(workspace())
    await screen.findByRole('button', { name: 'Next decision' })
    expect(screen.getByLabelText('Saved checkpoint')).toHaveTextContent('2')
    expect(learnerStorage('b').getItem(key)).toBe('{"index":4}')
  })
})
