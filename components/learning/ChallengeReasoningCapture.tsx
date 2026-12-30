'use client'

import { clinicalText } from '@/lib/learning/clinical-language'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useChallengeBenchmark } from './ChallengeBenchmarkProvider'
import { ContentReviewStatus } from './ContentReview'
import {
  challengeItemTuple,
  getArchivedChallenge,
  getCurrentChallengeVersion,
} from '@/lib/learning/challenge-benchmark-catalog'
import {
  CHALLENGE_PROMPT_SET_VERSION,
  sha256Canonical,
  type Captured,
  type ChallengeEvent,
  type ChallengeOperation,
  type ChallengePresentation,
  type InitialChallengeResponse,
} from '@/lib/learning/challenge-benchmark-model'
import type {
  ChallengeDraft,
  ChallengeEvidence,
  ChallengeSaveStatus,
} from '@/lib/learning/challenge-benchmark-store'
import { ImmutableChallengeConflict } from '@/lib/learning/challenge-benchmark-store'
import { drawChallenge } from '@/lib/learning/round-rotation'
import {
  orderRoundOptions,
  roundReviewReference,
  type RapidRound,
  type RoundChallenge,
} from '@/lib/learning/rapid-rounds'
import type { RapidRoundSession } from '@/lib/learning/rapid-round-session'
import { buildLegacyChallengeImport } from '@/lib/learning/challenge-benchmark-legacy'
import ChallengeAuditExport from './ChallengeAuditExport'

const emptyDraft = (): ChallengeDraft => ({
  selectedOptionId: null,
  rationale: { cues: '', explanation: '', verification: '' },
  captureReasoning: false,
  confidence: null,
  priorFamiliarity: 'unreported',
  help: 'unknown',
})
const prompts = {
  cues: 'Which findings support your interpretation, including a competing clue?',
  explanation: 'Why is the closest alternative weaker?',
  verification:
    'What finding or check would change your interpretation, and how?',
} as const
const capturedText = (value: string, offered: boolean): Captured<string> =>
  !offered
    ? { status: 'not_requested' }
    : value.trim()
      ? { status: 'captured', value }
      : { status: 'omitted' }
type ExposureClass = 'unknown' | 'repeat' | 'ambiguous'

function operation(
  type: ChallengeOperation['type'],
  payload: ChallengeOperation['payload'],
  dependencies: string[] = []
): ChallengeOperation {
  const p = payload as ChallengePresentation &
    InitialChallengeResponse &
    ChallengeEvent
  const id =
    type === 'presentation'
      ? p.presentationId
      : type === 'response'
        ? p.responseId
        : p.eventId
  return {
    id,
    type,
    payload,
    dependsOn: [
      ...new Set([
        ...(type !== 'presentation' && p.presentationId
          ? [p.presentationId]
          : []),
        ...(p.predecessorEventId ? [p.predecessorEventId] : []),
        ...dependencies,
      ]),
    ].filter((value) => value !== id),
  } as ChallengeOperation
}

export default function ChallengeReasoningCapture({
  round,
  session,
  onOpenChange,
  renderFeedback,
}: {
  round: RapidRound
  session: RapidRoundSession
  onOpenChange: (open: boolean) => void
  renderFeedback: (item: RoundChallenge, selected: string) => ReactNode
}) {
  const capture = useChallengeBenchmark()
  const [evidence, setEvidence] = useState<ChallengeEvidence | null>(null)
  const current = useRef<ChallengeEvidence | null>(null)
  current.current = evidence
  const [lookup, setLookup] = useState<'loading' | 'ready' | 'failed'>(
    'loading'
  )
  const [open, setOpen] = useState(false)
  const [feedback, setFeedback] = useState(false)
  const [practice, setPractice] = useState(false)
  const [unrecorded, setUnrecorded] = useState(false)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState<ChallengeSaveStatus>('not-saved')
  const [draftSave, setDraftSave] = useState<
    'idle' | 'pending' | 'saved' | 'failed'
  >('idle')
  const [exposure, setExposure] = useState<ExposureClass>('unknown')
  const [draft, setDraft] = useState<ChallengeDraft>(emptyDraft)
  const draftRef = useRef(draft)
  const writes = useRef(Promise.resolve())
  const draftWriteVersion = useRef(0)
  const opening = useRef<{
    presentation: ChallengePresentation
    event: ChallengeEvent
  } | null>(null)
  const onlineOnly = useRef(false)
  const lifecycle = useRef({ active: true, sessionId: session.id })
  const isActive = () =>
    lifecycle.current.active &&
    lifecycle.current.sessionId === session.id &&
    capture.isCurrent()
  const fallbackClock = useRef({
    deviceId: crypto.randomUUID(),
    deviceSequence: 0,
    predecessorEventId: null as string | null,
  })
  const archived = evidence
    ? getArchivedChallenge(evidence.presentation)
    : undefined
  const challenge = useMemo(
    () =>
      archived
        ? (JSON.parse(JSON.stringify(archived.content)) as RoundChallenge)
        : null,
    [archived]
  )

  const stamp = async () => {
    try {
      return await capture.store.reserveClock()
    } catch {
      return {
        ...fallbackClock.current,
        deviceSequence: ++fallbackClock.current.deviceSequence,
      }
    }
  }
  const accountWrite = async (operations: ChallengeOperation[]) => {
    if (!capture.canSync || !isActive())
      throw Error(
        'This evidence has not been saved. Retry saving, or choose unrecorded practice.'
      )
    const response = await fetch('/api/challenge-benchmark', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-RR-Challenge-Owner': capture.owner,
      },
      body: JSON.stringify({ operations }),
      cache: 'no-store',
    })
    const data = await response.json()
    if (!isActive())
      throw Error(
        'The active account changed. Reopen this challenge in its own account.'
      )
    if (response.status === 409)
      throw Error(
        'The account has a different original record. Reopen the saved challenge to review the conflict; no original answer was replaced.'
      )
    if (
      !response.ok ||
      data.owner !== capture.owner ||
      !Array.isArray(data.acknowledgments) ||
      data.acknowledgments.length !== operations.length
    )
      throw Error(
        'Account saving is unavailable. Retry saving, or choose unrecorded practice.'
      )
    for (const op of operations) {
      const ack = data.acknowledgments.find(
        (entry: { operationId: string }) => entry.operationId === op.id
      )
      if (!ack || ack.canonicalHash !== (await sha256Canonical(op)))
        throw Error('The saved record could not be verified.')
    }
    onlineOnly.current = true
    setStatus('saved-account')
  }
  const append = async (
    eventType: ChallengeEvent['eventType'],
    value: ChallengeEvidence,
    payload: ChallengeEvent['payload'] = {}
  ) => {
    const event: ChallengeEvent = {
      schemaVersion: 1,
      eventId: crypto.randomUUID(),
      presentationId: value.presentation.presentationId,
      offerId: null,
      eventType,
      payload,
      ...(await stamp()),
      clientOccurredAt: new Date().toISOString(),
    }
    try {
      await capture.store.appendEvent(event)
    } catch (error) {
      if (error instanceof ImmutableChallengeConflict) throw error
      if (!capture.canSync) throw error
      await accountWrite([
        operation(
          'event',
          event,
          eventType === 'feedback_available' && value.initialResponse
            ? [value.initialResponse.responseId]
            : []
        ),
      ])
    }
    fallbackClock.current.predecessorEventId = event.eventId
    const next = { ...value, events: [...value.events, event] }
    if (isActive()) {
      setEvidence(next)
      capture.changed()
    }
    return next
  }
  const observedExposure = async (
    value: ChallengeEvidence
  ): Promise<ExposureClass> => {
    if (value.presentation.source === 'legacy_checkpoint_import')
      return 'unknown'
    const previous = (await capture.store.listEvidence()).filter(
      (entry) =>
        entry.presentation.itemId === value.presentation.itemId &&
        entry.presentation.presentationId !== value.presentation.presentationId
    )
    if (
      previous.some(
        (entry) =>
          entry.presentation.deviceId === value.presentation.deviceId &&
          entry.presentation.deviceSequence < value.presentation.deviceSequence
      )
    )
      return 'repeat'
    return previous.some(
      (entry) => entry.presentation.deviceId !== value.presentation.deviceId
    )
      ? 'ambiguous'
      : 'unknown'
  }
  const show = async (
    value: ChallengeEvidence,
    knownExposure?: ExposureClass
  ) => {
    const next = await append(
      value.initialResponse ? 'historical_content_view' : 'resume',
      value
    )
    const checkedExposure =
      knownExposure ??
      (await observedExposure(next).catch(() => 'unknown' as const))
    if (!isActive()) return
    setEvidence(next)
    const savedDraft = next.draft ?? emptyDraft()
    draftRef.current = savedDraft
    setDraft(savedDraft)
    setDraftSave(next.draft ? 'saved' : 'idle')
    setFeedback(next.initialResponse !== null)
    setPractice(
      next.presentation.source === 'legacy_checkpoint_import' &&
        next.initialResponse === null
    )
    setExposure(checkedExposure)
    setOpen(true)
  }
  const load = async () => {
    setLookup('loading')
    setNotice('')
    try {
      let local: ChallengeEvidence | null = null
      let accountExposure: ExposureClass | undefined
      try {
        local = await capture.store.getByBinding(session.id)
      } catch {}
      if (capture.canSync) {
        try {
          const response = await fetch(
            `/api/challenge-benchmark?coreSessionId=${encodeURIComponent(session.id)}&slot=optional_challenge`,
            {
              cache: 'no-store',
              headers: { 'X-RR-Challenge-Owner': capture.owner },
            }
          )
          const data = await response.json()
          if (
            !response.ok ||
            data.owner !== capture.owner ||
            !Object.prototype.hasOwnProperty.call(data, 'binding')
          )
            throw Error('The original account challenge could not be checked.')
          if (!isActive()) return
          if (
            ['repeat', 'unknown', 'ambiguous'].includes(
              data.exposure?.exactItemExposure
            )
          )
            accountExposure = data.exposure.exactItemExposure
          if (data.binding !== null) {
            try {
              await capture.store.hydrateOperations(
                data.operations,
                data.watermark
              )
              local = await capture.store.getByBinding(session.id)
            } catch {
              if (!data.presentation)
                throw Error('The original challenge is unavailable.')
              local = {
                presentation: data.presentation,
                initialResponse: data.initialResponse ?? null,
                events: data.events ?? [],
                draft: local?.draft ?? null,
              }
              onlineOnly.current = true
            }
          }
        } catch (error) {
          if (!local) throw error
          setNotice(
            'The device copy is available. Account recovery is temporarily unavailable.'
          )
        }
      }
      if (
        (!local ||
          (local.presentation.source === 'legacy_checkpoint_import' &&
            !local.initialResponse)) &&
        session.challengeId &&
        capture.canSync
      ) {
        const imported = await buildLegacyChallengeImport(
          capture.owner,
          session
        )
        if (!imported)
          throw Error(
            'This older challenge has no demonstrable archived key. Its original checkpoint has been kept; a replacement will not be drawn here.'
          )
        try {
          local = await capture.store.importLegacy(imported)
        } catch (error) {
          if (error instanceof ImmutableChallengeConflict) throw error
          if (!capture.canSync) throw error
          await accountWrite([
            operation('presentation', imported.presentation),
            ...(imported.initialResponse
              ? [operation('response', imported.initialResponse)]
              : []),
          ])
          local = {
            presentation: imported.presentation,
            initialResponse: imported.initialResponse,
            events: [],
            draft: null,
          }
        }
      }
      if (!local && session.challengeId && !capture.canSync)
        throw Error(
          'This earlier device challenge needs an explicit account history claim. Its checkpoint has been kept; no new challenge will be drawn.'
        )
      if (!isActive()) return
      setEvidence(local)
      setLookup('ready')
      if (local) await show(local, accountExposure)
    } catch (error) {
      if (!isActive()) return
      setLookup('failed')
      setNotice(
        error instanceof Error
          ? error.message
          : 'The original challenge could not be recovered. No new item has been drawn.'
      )
    }
  }
  useEffect(() => {
    lifecycle.current = { active: true, sessionId: session.id }
    void load()
    return () => {
      lifecycle.current.active = false
    }
  }, [capture.store, session.id])
  useEffect(() => {
    onOpenChange(open && !feedback)
    return () => onOpenChange(false)
  }, [open, feedback, onOpenChange])
  useEffect(() => {
    let active = true
    if (evidence && !onlineOnly.current)
      void capture.store
        .status(evidence.presentation.presentationId)
        .then((value) => {
          if (active && isActive()) setStatus(value)
        })
        .catch(() => {
          if (active) setStatus('not-saved')
        })
    return () => {
      active = false
    }
  }, [capture.generation, capture.store, evidence?.presentation.presentationId])

  const openChallenge = async () => {
    if (busy || lookup !== 'ready') return
    if (open) {
      setOpen(false)
      return
    }
    setBusy(true)
    setNotice('')
    try {
      if (evidence) {
        await show(evidence, exposure)
        return
      }
      if (!opening.current) {
        const id =
          session.challengeId ??
          drawChallenge(
            round.id,
            round.challenges!.map((item) => item.id)
          )
        const item = getCurrentChallengeVersion(id)
        if (!item || item.bankVersion !== session.revision)
          throw Error('This challenge requires its original archived version.')
        const presentationId = crypto.randomUUID()
        let historyBoundary: ChallengePresentation['historyBoundary'] = {
          startedAt: null,
          priorExposure: 'unknown',
        }
        let historyWatermark: string | null = null
        try {
          historyBoundary = await capture.store.historyBoundary()
          historyWatermark = await capture.store.watermark()
        } catch {}
        const presentation: ChallengePresentation = {
          ...challengeItemTuple(item),
          schemaVersion: 1,
          presentationId,
          coreSessionId: session.id,
          roundId: session.roundId,
          revision: session.revision,
          variantId: session.variantId,
          coreMode: session.mode,
          coreRationaleViewed: null,
          context: 'post_core_debrief',
          selectionSource: 'ordinary_bag',
          slot: 'optional_challenge',
          retestOf: null,
          displayedOptionIds: orderRoundOptions(
            [...item.content.options],
            `${session.id}:${id}`,
            session.revision
          ).map((option) => option.id),
          ...(await stamp()),
          clientOpenedAt: new Date().toISOString(),
          historyBoundary,
          historyWatermark,
          source: 'native_v1',
        }
        const event: ChallengeEvent = {
          schemaVersion: 1,
          eventId: crypto.randomUUID(),
          presentationId,
          offerId: null,
          eventType: 'prompt_available',
          payload: {},
          ...(await stamp()),
          clientOccurredAt: new Date().toISOString(),
        }
        opening.current = { presentation, event }
      }
      const { presentation, event } = opening.current
      let saved: ChallengeEvidence
      try {
        saved = await capture.store.openPresentation(presentation, event)
      } catch (error) {
        if (error instanceof ImmutableChallengeConflict) throw error
        if (!capture.canSync) throw error
        await accountWrite([
          operation('presentation', presentation),
          operation('event', event),
        ])
        saved = {
          presentation,
          initialResponse: null,
          events: [event],
          draft: null,
        }
      }
      const checkedExposure = await observedExposure(saved).catch(
        () => 'unknown' as const
      )
      if (!isActive()) return
      setEvidence(saved)
      setExposure(checkedExposure)
      setOpen(true)
      setFeedback(false)
      capture.changed()
    } catch (error) {
      setStatus(
        error instanceof ImmutableChallengeConflict ? 'conflict' : 'not-saved'
      )
      setNotice(
        error instanceof Error
          ? error.message
          : 'The challenge has not been saved. Retry before opening.'
      )
    } finally {
      if (isActive()) setBusy(false)
    }
  }
  const updateDraft = (patch: Partial<ChallengeDraft>) => {
    const next = { ...draftRef.current, ...patch }
    draftRef.current = next
    setDraft(next)
    if (!evidence || evidence.initialResponse || practice || unrecorded) return
    setDraftSave('pending')
    const version = ++draftWriteVersion.current
    writes.current = writes.current
      .catch(() => {})
      .then(async () => {
        try {
          await capture.store.saveDraft(
            evidence.presentation.presentationId,
            next
          )
          if (isActive() && draftWriteVersion.current === version) {
            setDraftSave(onlineOnly.current ? 'failed' : 'saved')
            capture.changed()
          }
        } catch {
          if (isActive() && draftWriteVersion.current === version) {
            setDraftSave('failed')
            setNotice(
              'This draft is not saved on the device. Keep this page open; submitting will also try account storage.'
            )
          }
        }
      })
  }
  const submit = async () => {
    if (
      !evidence ||
      !(
        draftRef.current.selectedOptionId ??
        (!practice ? evidence.initialResponse?.selectedOptionId : null)
      ) ||
      busy
    )
      return
    setBusy(true)
    setNotice('')
    try {
      await writes.current
      let saved = evidence
      if (practice || unrecorded) {
        if (!unrecorded)
          saved = await append('practice_response', evidence, {
            selectedOptionId: draftRef.current.selectedOptionId!,
          })
      } else if (!evidence.initialResponse) {
        const d = draftRef.current
        const response: InitialChallengeResponse = {
          ...challengeItemTuple(getArchivedChallenge(evidence.presentation)!),
          schemaVersion: 1,
          responseId: crypto.randomUUID(),
          presentationId: evidence.presentation.presentationId,
          promptSetVersion: CHALLENGE_PROMPT_SET_VERSION,
          selectedOptionId: d.selectedOptionId!,
          displayedOptionIds: evidence.presentation.displayedOptionIds,
          rationale: {
            cues: capturedText(d.rationale.cues, d.captureReasoning),
            explanation: capturedText(
              d.rationale.explanation,
              d.captureReasoning
            ),
            verification: capturedText(
              d.rationale.verification,
              d.captureReasoning
            ),
          },
          confidence:
            d.confidence === null
              ? { status: 'omitted' }
              : { status: 'captured', value: d.confidence },
          priorFamiliarity: d.priorFamiliarity,
          help: d.help,
          feedbackState: 'not_available',
          clientSubmittedAt: new Date().toISOString(),
          ...(await stamp()),
          source: 'native_v1',
        }
        let original: InitialChallengeResponse
        try {
          original = await capture.store.submitInitial(response)
        } catch (error) {
          if (error instanceof ImmutableChallengeConflict) throw error
          if (!capture.canSync) throw error
          await accountWrite([operation('response', response)])
          original = response
        }
        saved = { ...evidence, initialResponse: original }
        if (!isActive()) return
        setEvidence(saved)
      }
      // A separate durable intent must succeed before any authored explanation
      // is rendered. A failed intent leaves the already frozen answer intact.
      if (!unrecorded)
        saved = await append(
          saved.initialResponse
            ? 'feedback_available'
            : 'historical_content_view',
          saved
        )
      if (!isActive()) return
      setEvidence(saved)
      setFeedback(true)
      capture.changed()
    } catch (error) {
      setFeedback(false)
      if (error instanceof ImmutableChallengeConflict) {
        setStatus('conflict')
        const original = await capture.store
          .getByBinding(session.id)
          .catch(() => null)
        if (original && isActive()) setEvidence(original)
      }
      setNotice(
        error instanceof Error
          ? error.message
          : 'Feedback is waiting for a durable save. Your original answer is retained if its save completed.'
      )
    } finally {
      if (isActive()) setBusy(false)
    }
  }
  const selected =
    practice || unrecorded
      ? draft.selectedOptionId
      : (evidence?.initialResponse?.selectedOptionId ?? draft.selectedOptionId)
  return (
    <section
      className="round-build round-challenge"
      aria-label="Optional challenge question"
    >
      <span className="round-pill">CHALLENGE · EXTRA REASONING</span>
      <h2>Want a tougher decision?</h2>
      <p>
        Optional, untimed practice. The original response stays separate from
        your four-prompt round.
      </p>
      <p role="status" className="quiet-label" aria-live="polite">
        {busy
          ? 'Saving challenge evidence…'
          : unrecorded
            ? 'Unrecorded practice · not saved'
            : lookup === 'loading'
              ? 'Checking the original challenge…'
              : !evidence?.initialResponse && draftSave === 'pending'
                ? 'Saving draft on this device…'
                : !evidence?.initialResponse && draftSave === 'failed'
                  ? 'Draft not saved'
                  : !evidence?.initialResponse && draftSave === 'saved'
                    ? 'Saved on this device—draft not yet submitted'
                    : {
                        'saved-account': 'Saved to account',
                        'saved-device': capture.canSync
                          ? 'Saved on this device—awaiting sync'
                          : 'Saved on this device—sign in to sync',
                        conflict: 'Conflict needs review',
                        'not-saved':
                          evidence || opening.current
                            ? 'Not saved'
                            : 'No challenge opened',
                      }[status]}
      </p>
      {notice && <p role="alert">{notice}</p>}
      {capture.notice && <p className="quiet-label">{capture.notice}</p>}
      {lookup === 'failed' ? (
        <button className="rr-button-secondary" onClick={() => void load()}>
          Retry original challenge lookup
        </button>
      ) : (
        <button
          className="rr-button-secondary"
          disabled={busy || lookup === 'loading'}
          aria-expanded={open}
          onClick={() => void openChallenge()}
        >
          {open
            ? 'Close challenge'
            : evidence
              ? 'Reopen challenge'
              : 'Try a challenge question'}
        </button>
      )}
      {status === 'not-saved' && (evidence || opening.current) && notice && (
        <button
          className="text-link"
          onClick={() => {
            const pending =
              evidence ??
              (opening.current
                ? {
                    presentation: opening.current.presentation,
                    initialResponse: null,
                    events: [],
                    draft: null,
                  }
                : null)
            if (!pending) return
            setEvidence(pending)
            setUnrecorded(true)
            setOpen(true)
            setFeedback(false)
            setNotice(
              'This visit is unrecorded practice. It is excluded from captured evidence and complete exposure history cannot be claimed.'
            )
          }}
        >
          Practice without recording
        </button>
      )}
      {open && challenge && evidence && (
        <div className="challenge-question">
          <h3>{clinicalText(challenge.title ?? '')}</h3>
          <ContentReviewStatus
            roundId={roundReviewReference(
              evidence.presentation.roundId,
              evidence.presentation.revision,
              evidence.presentation.variantId
            )}
            revision={evidence.presentation.revision}
          />
          <p className="quiet-label">
            Item/key and reasoning-anchor review pending.{' '}
            {evidence.presentation.source === 'legacy_checkpoint_import'
              ? 'Imported history · original timing, help and rationale are unknown.'
              : 'Prompted, post-debrief practice · prior exposure unknown.'}{' '}
            Reasoning is not automatically graded.
          </p>
          <p className="quiet-label">
            {exposure === 'repeat'
              ? 'Repeat practice—prior item exposure recorded.'
              : exposure === 'ambiguous'
                ? 'Exposure order unresolved—earlier exposure unknown.'
                : 'Reference response—earlier exposure unknown.'}
          </p>
          <div className="round-update">
            <p>{clinicalText(challenge.update ?? '')}</p>
          </div>
          <fieldset
            className="challenge-choices"
            disabled={
              busy ||
              feedback ||
              (evidence.initialResponse !== null && !practice)
            }
          >
            <legend>{clinicalText(challenge.prompt ?? '')}</legend>
            {evidence.presentation.displayedOptionIds.map((id) => {
              const option = challenge.options.find((value) => value.id === id)!
              return (
                <label key={id} className="round-choice">
                  <input
                    type="radio"
                    name={`benchmark-${evidence.presentation.presentationId}`}
                    checked={selected === id}
                    onChange={() => updateDraft({ selectedOptionId: id })}
                  />{' '}
                  <span>{clinicalText(option.text ?? '')}</span>
                </label>
              )
            })}
          </fieldset>
          {!feedback && !practice && !evidence.initialResponse && (
            <div className="challenge-capture-fields">
              <details
                onToggle={(event) => {
                  if (
                    event.currentTarget.open &&
                    !draftRef.current.captureReasoning
                  )
                    updateDraft({ captureReasoning: true })
                }}
              >
                <summary>Record my reasoning (optional)</summary>
                <p className="quiet-label">
                  Brief answers are enough. Grammar and writing polish are not
                  scored. Use fictional information; do not enter client
                  identifiers.
                </p>
                {(Object.keys(prompts) as (keyof typeof prompts)[]).map(
                  (key) => (
                    <label key={key}>
                      {prompts[key]}
                      <textarea
                        maxLength={400}
                        rows={3}
                        value={draft.rationale[key]}
                        onChange={(event) =>
                          updateDraft({
                            rationale: {
                              ...draftRef.current.rationale,
                              [key]: event.target.value,
                            },
                          })
                        }
                      />
                    </label>
                  )
                )}
              </details>
              <label>
                How confident are you that your selected interpretation is
                correct? (optional)
                <select
                  value={draft.confidence ?? ''}
                  onChange={(event) =>
                    updateDraft({
                      confidence:
                        event.target.value === ''
                          ? null
                          : Number(event.target.value),
                    })
                  }
                >
                  <option value="">Not reported</option>
                  {Array.from({ length: 11 }, (_, index) => index * 10).map(
                    (value) => (
                      <option key={value} value={value}>
                        {value}%
                      </option>
                    )
                  )}
                </select>
              </label>
              <label>
                Have you seen this challenge before? (optional)
                <select
                  value={draft.priorFamiliarity}
                  onChange={(event) =>
                    updateDraft({
                      priorFamiliarity: event.target
                        .value as ChallengeDraft['priorFamiliarity'],
                    })
                  }
                >
                  <option value="unreported">Not reported</option>
                  <option value="no">No</option>
                  <option value="yes">Yes</option>
                  <option value="unsure">Unsure</option>
                </select>
              </label>
              <label>
                Help used for this response (optional)
                <select
                  value={draft.help}
                  onChange={(event) =>
                    updateDraft({
                      help: event.target.value as ChallengeDraft['help'],
                    })
                  }
                >
                  <option value="unknown">Not reported</option>
                  <option value="none_reported">No help reported</option>
                  <option value="hint">Hint</option>
                  <option value="external">External help</option>
                  <option value="multiple">More than one source</option>
                </select>
              </label>
            </div>
          )}
          {feedback ? (
            <div className="round-coaching">
              {selected && renderFeedback(challenge, selected)}
              <p className="quiet-label">
                The original response is frozen. A corrected practice choice
                never replaces it or changes the core result.
              </p>
              <button
                className="text-link"
                onClick={() => {
                  setPractice(true)
                  setFeedback(false)
                  updateDraft({ selectedOptionId: null })
                }}
              >
                Revisit this challenge
              </button>
              {evidence.initialResponse && (
                <details>
                  <summary>View my original response</summary>
                  <p>
                    {clinicalText(
                      challenge.options.find(
                        (value) =>
                          value.id ===
                          evidence.initialResponse!.selectedOptionId
                      )?.text ?? ''
                    )}
                  </p>
                  {(Object.keys(prompts) as (keyof typeof prompts)[]).map(
                    (key) => (
                      <p key={key}>
                        <strong>{prompts[key]}</strong>
                        <br />
                        {evidence.initialResponse!.rationale[key].status ===
                        'captured'
                          ? (
                              evidence.initialResponse!.rationale[key] as {
                                value: string
                              }
                            ).value
                          : 'Not captured'}
                      </p>
                    )
                  )}
                  <p>
                    Confidence:{' '}
                    {evidence.initialResponse.confidence.status === 'captured'
                      ? `${evidence.initialResponse.confidence.value}%`
                      : 'Not reported'}
                  </p>
                  <p className="quiet-label">
                    Content {evidence.presentation.contentVersion} · key{' '}
                    {evidence.presentation.keyVersion} · presentation{' '}
                    {evidence.presentation.presentationId}
                  </p>
                </details>
              )}
            </div>
          ) : (
            <button
              className="rr-button rr-button-mint"
              disabled={busy || !selected}
              onClick={() => void submit()}
            >
              {evidence.initialResponse && !practice
                ? 'Show saved response feedback'
                : 'Explore the challenge'}
            </button>
          )}
        </div>
      )}
      {evidence && <ChallengeAuditExport />}
    </section>
  )
}
