import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { useState } from 'react'
import ProgressExperience from './ProgressExperience'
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
import { pendingAttempts, pendingCheckpoints, configureCloudCapture, queueCheckpoint, CLOUD_OUTBOX_PREFIX } from '@/lib/learning/cloud-outbox'
import { historyKey, readAttempts } from '@/lib/learning/attempt-history'
const state = vi.hoisted(() => ({
  user: { id: 'a' } as { id: string } | null,
  fetch: vi.fn(),
  pathname: '/home',
}))
vi.mock('@/lib/env', () => ({ DATABASE_CONFIGURED: true }))
vi.mock('@/store/useAuth', () => ({
  useAuth: Object.assign((selector: any) => selector({ user: state.user, loading: false }), {
    getState: () => ({ user: state.user, loading: false }),
    subscribe: () => () => {},
  }),
}))
vi.mock('@/lib/learning/review-cloud-flags', () => ({ REVIEW_LEARNING_SYNC_ENABLED: false }))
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
                owner: 'a', saved: [],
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
          JSON.stringify({ owner: 'a', attempts: [canonical], saved: [], conflicts: [] })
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
    expect(pendingAttempts('a').some((entry) => entry.attempt.id === device.id)).toBe(true)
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
    await screen.findByText('Account sync unavailable · changes kept on this device')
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
            owner: 'a', saved: [{ key, version: 3 }],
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
    await screen.findByText('Progress saved to your account')
    const body = JSON.parse(state.fetch.mock.calls[1]![1].body)
    expect(body.records).toEqual([{ key, value: { index: 2 }, version: 2 }])
    expect(body).toHaveProperty('expectedOwner', 'a')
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
          JSON.stringify({ owner: 'a', saved: [{ key, version: 3 }], conflicts: [] })
        )
      )
    render(
      <LearnerDataProvider>
        <Probe />
      </LearnerDataProvider>
    )
    await screen.findByText('Choose which saved work to continue')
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
    await screen.findByText('Account sync unavailable · changes kept on this device')
    fireEvent.click(
      screen.getByRole('button', { name: 'Retry account saving' })
    )
    await screen.findByText('Progress saved to your account')
    expect(state.fetch).toHaveBeenCalledTimes(2)
  })
  it('keeps device-only saving explicit in compact status and links to the full data tools', async () => {
    hydrateLearningRecord('a', key, '{"index":1}')
    state.fetch.mockResolvedValue(new Response('', { status: 403 }))
    render(
      <LearnerDataProvider>
        <LearningSyncStatus compact />
      </LearnerDataProvider>
    )
    expect(await screen.findByText('Saved on this device only')).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Review saving options' })
    ).toHaveAttribute('href', '/settings/data')
    expect(
      screen.queryByRole('button', { name: 'Check account saving' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Retry account saving' })
    ).not.toBeInTheDocument()
    expect(learningStorage.getItem(key)).toBe('{"index":1}')
    expect(state.fetch).toHaveBeenCalledTimes(1)
    expect(
      state.fetch.mock.calls.some((call) => call[1]?.method === 'POST')
    ).toBe(false)
  })
  it('keeps a checkpoint conflict visible in compact status without inline resolution controls', async () => {
    hydrateLearningRecord('a', key, '{"index":2}')
    localStorage.setItem(
      'rr.learning.sync.v1:a',
      JSON.stringify({
        [key]: { version: 1, hash: checkpointHash('{"index":0}') },
      })
    )
    state.fetch.mockResolvedValue(
      response('a', [{ key, value: { index: 3 }, version: 2 }])
    )
    render(
      <LearnerDataProvider>
        <LearningSyncStatus compact />
      </LearnerDataProvider>
    )
    expect(
      await screen.findByText('Choose which saved work to continue')
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Review saving options' })
    ).toHaveAttribute('href', '/settings/data')
    expect(
      screen.queryByRole('button', { name: 'Use account checkpoint' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Keep this device checkpoint' })
    ).not.toBeInTheDocument()
    expect(learningStorage.getItem(key)).toBe('{"index":2}')
    expect(state.fetch).toHaveBeenCalledTimes(1)
    expect(
      state.fetch.mock.calls.some((call) => call[1]?.method === 'POST')
    ).toBe(false)
  })
  it('keeps an unprovisioned account local without automatic retries until the learner checks saving', async () => {
    vi.useFakeTimers()
    hydrateLearningRecord('a', key, '{"index":1}')
    state.fetch
      .mockResolvedValueOnce(new Response('', { status: 403 }))
      .mockResolvedValueOnce(response())
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ owner: 'a', saved: [{ key, version: 1 }], conflicts: [] })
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
    fireEvent.click(screen.getByRole('button', { name: 'Flush now' }))
    await act(async () => vi.advanceTimersByTimeAsync(0))
    expect(screen.getByText('Progress saved to your account')).toBeInTheDocument()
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
  it('retains the original owned 200 attempts before a newer 200-account cache replaces the visible history', async () => {
    const make = (index: number, month: string) => ({
      id: month + '-' + index, kind: 'practice', contentId: 'fixture',
      title: 'Owned practice', revision: 'fixture-1', level: 'foundation',
      mode: 'check', variant: '', correct: 1, answered: 1, skipped: 0,
      assisted: 0, completedAt: new Date(Date.parse('2026-' + month + '-01T00:00:00.000Z') + index * 60000).toISOString(),
      source: 'tracked', href: '/practice', skills: [],
    })
    const device = Array.from({ length: 200 }, (_, i) => make(i, '01'))
    const account = Array.from({ length: 200 }, (_, i) => make(i, '12'))
    hydrateLearningRecord('a', historyKey, JSON.stringify(device))
    state.fetch.mockImplementation(async (_url, init) => {
      if (init?.method !== 'POST')
        return new Response(JSON.stringify({ owner: 'a', attempts: account, records: [], summary: { attempts: 200, roundIds: [] } }))
      const body = JSON.parse(init.body)
      return new Response(JSON.stringify({ owner: 'a', attempts: body.attempts, saved: [], conflicts: [], summary: { attempts: 400, roundIds: [] } }))
    })
    render(<LearnerDataProvider><Probe /></LearnerDataProvider>)
    await screen.findByText('Progress saved to your account')
    const uploaded = state.fetch.mock.calls.filter((call) => call[1]?.method === 'POST')
      .flatMap((call) => JSON.parse(call[1].body).attempts.map((item: any) => item.id))
    expect(new Set(uploaded)).toEqual(new Set(device.map((item) => item.id)))
    expect(pendingAttempts('a')).toHaveLength(0)
    expect(readAttempts(learningStorage.getItem(historyKey))).toHaveLength(200)
  })
  it('keeps a missing acknowledgment pending and retries once at its durable backoff instead of spinning on 200 OK', async () => {
    vi.useFakeTimers()
    const visible = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible')
    let posts = 0
    state.fetch.mockImplementation(async (_url, init) => {
      if (init?.method !== 'POST') return response()
      posts++
      return new Response(JSON.stringify({ owner: 'a', attempts: [], conflicts: [],
        saved: posts === 1 ? [] : [{ key, version: 1 }] }))
    })
    try {
      render(<LearnerDataProvider><Probe /></LearnerDataProvider>)
      await act(async () => vi.advanceTimersByTimeAsync(0))
      fireEvent.click(screen.getByRole('button', { name: 'Save draft' }))
      await act(async () => vi.advanceTimersByTimeAsync(0))
      expect(posts).toBe(1)
      expect(screen.getByText('Account sync unavailable · changes kept on this device')).toBeInTheDocument()
      await act(async () => vi.advanceTimersByTimeAsync(999))
      expect(posts).toBe(1)
      await act(async () => vi.advanceTimersByTimeAsync(1))
      expect(posts).toBe(2)
      expect(screen.getByText('Progress saved to your account')).toBeInTheDocument()
      await act(async () => vi.advanceTimersByTimeAsync(60000))
      expect(posts).toBe(2)
    } finally { visible.mockRestore() }
  })
  it('surfaces an unreadable durable row instead of announcing that all progress is saved', async () => {
    localStorage.setItem(CLOUD_OUTBOX_PREFIX + 'a:attempt:damaged', '{unreadable exact copy')
    state.fetch.mockImplementation(async () => response())
    render(<LearnerDataProvider><Probe /></LearnerDataProvider>)
    await screen.findByText('Account sync unavailable · changes kept on this device')
    expect(localStorage.getItem(CLOUD_OUTBOX_PREFIX + 'a:attempt:damaged')).toBe('{unreadable exact copy')
    expect(screen.queryByText('Progress saved to your account')).not.toBeInTheDocument()
  })

  it.each(['rr.round-completions.v1', key])('preserves a pending deletion for %s instead of resurrecting an account checkpoint', async (recordKey) => {
    setLearnerScope('a')
    configureCloudCapture('a', true)
    expect(queueCheckpoint('a', recordKey, 'null')).toBe(true)
    localStorage.setItem('rr.learning.sync.v1:a', JSON.stringify({
      [recordKey]: { version: 1, hash: checkpointHash('null') },
    }))
    state.fetch.mockImplementation(async () => response('a', [{
      key: recordKey, value: recordKey === 'rr.round-completions.v1' ? ['completed-on-other-device'] : { index: 3 }, version: 2,
    }]))
    render(<LearnerDataProvider><Probe /></LearnerDataProvider>)
    await screen.findByText('Choose which saved work to continue')
    expect(pendingCheckpoints('a').find((entry) => entry.key === recordKey)?.raw).toBe('null')
    expect(learningStorage.getItem(recordKey)).toBeNull()
    expect(state.fetch.mock.calls.some((call) => call[1]?.method === 'POST')).toBe(false)
  })

  it('shows verified account-saving status on Progress without opening an activity disclosure', async () => {
    state.fetch.mockImplementation(async () => response())
    render(<LearnerDataProvider><ProgressExperience /></LearnerDataProvider>)
    await screen.findByRole('heading', { name: 'Progress', level: 1 })
    const statuses = await screen.findAllByText('Progress saved to your account', { exact: true })
    const visibleStatus = statuses.find((element) => element.closest('details') === null)
    expect(visibleStatus).toBeDefined()
    expect(visibleStatus!).toBeVisible()
    expect(visibleStatus!.closest('.progress-experience')).not.toBeNull()
  })

})
