import { webcrypto } from 'node:crypto'
import { IDBFactory } from 'fake-indexeddb'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import ChallengeReasoningCapture from './ChallengeReasoningCapture'
import { ChallengeBenchmarkStore } from '@/lib/learning/challenge-benchmark-store'
import { challengeItemTuple, getCurrentChallengeVersion } from '@/lib/learning/challenge-benchmark-catalog'
import type { ChallengePresentation, InitialChallengeResponse } from '@/lib/learning/challenge-benchmark-model'
import { getRapidRound } from '@/lib/learning/rapid-rounds'
import { createRoundSession } from '@/lib/learning/rapid-round-session'

const { runtime, draw } = vi.hoisted(() => ({
  runtime: { context: null as any, active: true },
  draw: vi.fn(),
}))
vi.mock('./ChallengeBenchmarkProvider', () => ({ useChallengeBenchmark: () => runtime.context }))
vi.mock('./ContentReview', () => ({ ContentReviewStatus: () => null }))
vi.mock('@/lib/learning/round-rotation', () => ({ drawChallenge: draw }))
const item = getCurrentChallengeVersion('challenge:breathing-gas-trend')!
const round = getRapidRound(item.familyId)!
const stores: ChallengeBenchmarkStore[] = []
beforeAll(() => vi.stubGlobal('crypto', webcrypto))
beforeEach(() => {
  runtime.active = true
  draw.mockReset().mockReturnValue(item.itemId)
  localStorage.clear()
})
afterEach(async () => {
  runtime.active = false
  await Promise.all(stores.splice(0).map((store) => store.close()))
  vi.restoreAllMocks()
})
function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => { resolve = done })
  return { promise, resolve }
}
function fixture(canSync = false) {
  const owner = canSync ? crypto.randomUUID() : 'device'
  const store = new ChallengeBenchmarkStore(owner, { indexedDB: new IDBFactory(), databaseName: crypto.randomUUID() })
  stores.push(store)
  runtime.context = {
    owner, store, canSync, generation: 0, notice: '', changed: vi.fn(), sync: vi.fn(async () => {}), isCurrent: () => runtime.active,
  }
  const session = { ...createRoundSession(round.id), complete: true }
  const feedback = vi.fn(() => <p>Verified feedback proof</p>)
  const props = { round, session, onOpenChange: vi.fn(), renderFeedback: feedback }
  return { store, owner, session, feedback, props }
}
async function openUI() {
  const button = await screen.findByRole('button', { name: 'Try a challenge question' })
  await waitFor(() => expect(button).toBeEnabled())
  fireEvent.click(button)
  await screen.findByRole('radio', { name: item.content.options[0]!.text })
}
function choose(id = '1') {
  fireEvent.click(screen.getByRole('radio', { name: item.content.options.find((option) => option.id === id)!.text }))
}
async function original(store: ChallengeBenchmarkStore, presentation: ChallengePresentation, selectedOptionId = '0'): Promise<InitialChallengeResponse> {
  return {
    ...challengeItemTuple(item), schemaVersion: 1, responseId: crypto.randomUUID(), presentationId: presentation.presentationId,
    promptSetVersion: 'rr-reasoning-prompts-1', selectedOptionId, displayedOptionIds: presentation.displayedOptionIds,
    rationale: { cues: { status: 'not_requested' }, explanation: { status: 'not_requested' }, verification: { status: 'not_requested' } },
    confidence: { status: 'omitted' }, priorFamiliarity: 'unreported', help: 'unknown', feedbackState: 'not_available',
    clientSubmittedAt: new Date().toISOString(), ...await store.reserveClock(), source: 'native_v1',
  }
}

describe('challenge capture preserves evidence at the UI boundary', () => {
  it('AUTO-04 makes no stem or answer choices available until the prompt transaction commits', async () => {
    const { store, props } = fixture()
    const committed = deferred<void>()
    const realOpen = store.openPresentation.bind(store)
    vi.spyOn(store, 'openPresentation').mockImplementation(async (...args) => { await committed.promise; return realOpen(...args) })
    render(<ChallengeReasoningCapture {...props} />)
    const button = await screen.findByRole('button', { name: 'Try a challenge question' })
    await waitFor(() => expect(button).toBeEnabled())
    fireEvent.click(button)
    await waitFor(() => expect(store.openPresentation).toHaveBeenCalledTimes(1))
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(screen.queryByText(item.content.update)).not.toBeInTheDocument()
    expect(await store.listEvidence()).toEqual([])
    await act(async () => committed.resolve())
    await screen.findByRole('radio', { name: item.content.options[0]!.text })
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved on this device'))
    const evidence = (await store.listEvidence())[0]!
    expect(evidence.events.map((event) => event.eventType)).toEqual(['prompt_available'])
    expect(evidence.initialResponse).toBeNull()
    expect((await store.pending())).toHaveLength(2)
  })
  it('AUTO-09 failed opening hides content and requires an explicit unrecorded practice path', async () => {
    const { store, props, feedback } = fixture()
    vi.spyOn(store, 'openPresentation').mockRejectedValue(Error('Simulated durable storage failure'))
    render(<ChallengeReasoningCapture {...props} />)
    const button = await screen.findByRole('button', { name: 'Try a challenge question' })
    await waitFor(() => expect(button).toBeEnabled())
    fireEvent.click(button)
    await screen.findByRole('alert')
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
    expect(feedback).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Practice without recording' }))
    choose('1')
    fireEvent.click(screen.getByRole('button', { name: 'Explore the challenge' }))
    await screen.findByText('Verified feedback proof')
    expect(screen.getByRole('status')).toHaveTextContent('Unrecorded practice · not saved')
    expect(await store.listEvidence()).toEqual([])
    expect(await store.pending()).toEqual([])
  })
  it('AUTO-05 freezes the first wrong answer and keeps a corrected choice as a practice event', async () => {
    const { store, props } = fixture()
    render(<ChallengeReasoningCapture {...props} />)
    await openUI()
    choose('1')
    fireEvent.change(screen.getByLabelText(/How confident/), { target: { value: '80' } })
    fireEvent.click(screen.getByRole('button', { name: 'Explore the challenge' }))
    await screen.findByText('Verified feedback proof')
    const first = (await store.listEvidence())[0]!.initialResponse!
    expect(first.selectedOptionId).toBe('1')
    expect(first.confidence).toEqual({ status: 'captured', value: 80 })
    fireEvent.click(screen.getByRole('button', { name: 'Revisit this challenge' }))
    choose('0')
    fireEvent.click(screen.getByRole('button', { name: 'Explore the challenge' }))
    await screen.findByText('Verified feedback proof')
    const evidence = (await store.listEvidence())[0]!
    expect(evidence.initialResponse).toEqual(first)
    expect(evidence.events.some((event) => event.eventType === 'practice_response' && event.payload.selectedOptionId === '0')).toBe(true)
  })
  it('AUTO-10 preserves a frozen response when feedback intent fails and reveals feedback only after its successful retry', async () => {
    const { store, props, feedback } = fixture()
    const append = store.appendEvent.bind(store)
    let failFeedback = true
    vi.spyOn(store, 'appendEvent').mockImplementation(async (event) => {
      if (event.eventType === 'feedback_available' && failFeedback) throw Error('Feedback intent not saved')
      return append(event)
    })
    const submit = vi.spyOn(store, 'submitInitial')
    render(<ChallengeReasoningCapture {...props} />)
    await openUI(); choose('1')
    fireEvent.click(screen.getByRole('button', { name: 'Explore the challenge' }))
    await screen.findByText('Feedback intent not saved')
    expect(feedback).not.toHaveBeenCalled()
    const first = (await store.listEvidence())[0]!.initialResponse!
    expect(first.selectedOptionId).toBe('1')
    failFeedback = false
    fireEvent.click(screen.getByRole('button', { name: 'Show saved response feedback' }))
    await screen.findByText('Verified feedback proof')
    expect(submit).toHaveBeenCalledTimes(1)
    expect((await store.listEvidence())[0]!.initialResponse).toEqual(first)
    expect((await store.listEvidence())[0]!.events.some((event) => event.eventType === 'feedback_available')).toBe(true)
  })
  it('AUTO-03 does not draw a replacement while account binding recovery is pending or has failed', async () => {
    const { props } = fixture(true)
    const recovery = deferred<Response>()
    vi.stubGlobal('fetch', vi.fn(() => recovery.promise))
    render(<ChallengeReasoningCapture {...props} />)
    expect(screen.getByRole('button', { name: 'Try a challenge question' })).toBeDisabled()
    expect(draw).not.toHaveBeenCalled()
    await act(async () => recovery.resolve(Response.json({ error: 'Unavailable' }, { status: 503 })))
    await screen.findByRole('button', { name: 'Retry original challenge lookup' })
    expect(draw).not.toHaveBeenCalled()
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
  })
  it('AUTO-15 ignores a delayed account lookup after the capture is unmounted', async () => {
    const { props, store } = fixture(true)
    const recovery = deferred<Response>()
    vi.stubGlobal('fetch', vi.fn(() => recovery.promise))
    const append = vi.spyOn(store, 'appendEvent')
    const view = render(<ChallengeReasoningCapture {...props} />)
    view.unmount()
    await act(async () => recovery.resolve(Response.json({ owner: runtime.context.owner, binding: null })))
    expect(draw).not.toHaveBeenCalled()
    expect(append).not.toHaveBeenCalled()
    expect(await store.pending()).toEqual([])
  })
  it('AUTO-12 does not fall back to a second account answer after another tab froze the original locally', async () => {
    const { props, owner, store, feedback } = fixture(true)
    const fetcher = vi.fn(async () => Response.json({ owner, binding: null }))
    vi.stubGlobal('fetch', fetcher)
    render(<ChallengeReasoningCapture {...props} />)
    await openUI(); choose('1')
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('draft not yet submitted'))
    const presentation = (await store.listEvidence())[0]!.presentation
    const earlier = await original(store, presentation, '2')
    await store.submitInitial(earlier)
    fireEvent.click(screen.getByRole('button', { name: 'Explore the challenge' }))
    await screen.findByText('An original challenge record already exists. It has not been replaced.')
    expect(feedback).not.toHaveBeenCalled()
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect((await store.listEvidence())[0]!.initialResponse).toEqual(earlier)
  })
  it('never labels the latest draft saved while an older queued write has completed but the latest write remains pending', async () => {
    const { props, store } = fixture()
    const first = deferred<void>(), second = deferred<void>()
    const save = store.saveDraft.bind(store)
    let writes = 0
    vi.spyOn(store, 'saveDraft').mockImplementation(async (id, value) => {
      writes++
      await (writes === 1 ? first.promise : second.promise)
      return save(id, value)
    })
    render(<ChallengeReasoningCapture {...props} />)
    await openUI()
    choose('1')
    await waitFor(() => expect(store.saveDraft).toHaveBeenCalledTimes(1))
    fireEvent.change(screen.getByLabelText(/How confident/), { target: { value: '80' } })
    await act(async () => first.resolve())
    await waitFor(() => expect(store.saveDraft).toHaveBeenCalledTimes(2))
    expect(screen.getByRole('status')).toHaveTextContent('Saving draft on this device')
    await act(async () => second.resolve())
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('draft not yet submitted'))
    expect((await store.listEvidence())[0]!.draft?.confidence).toBe(80)
  })
  it('AUTO-28 preserves a selected-only legacy checkpoint as unknown original evidence and records later choices only as practice', async () => {
    const { props, owner, store } = fixture(true)
    props.session.challengeId = item.itemId
    props.session.challengeSelected = '1'
    props.session.challengeFirst = null
    props.session.challengeChecked = false
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ owner, binding: null })))
    render(<ChallengeReasoningCapture {...props} />)
    await screen.findByRole('radio', { name: item.content.options[0]!.text })
    choose('0')
    fireEvent.click(screen.getByRole('button', { name: 'Explore the challenge' }))
    await screen.findByText('Verified feedback proof')
    const evidence = (await store.listEvidence())[0]!
    expect(evidence.presentation.source).toBe('legacy_checkpoint_import')
    expect(evidence.initialResponse).toBeNull()
    expect(evidence.events.map((event) => event.eventType)).toContain('practice_response')
    expect(evidence.events.map((event) => event.eventType)).toContain('historical_content_view')
    expect(evidence.events.some((event) => event.eventType === 'prompt_available')).toBe(false)
    expect(draw).not.toHaveBeenCalled()
  })
})
