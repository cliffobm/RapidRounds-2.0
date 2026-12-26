'use client'
import { clinicalText } from '@/lib/learning/clinical-language'
import { focusLearningHeading } from '@/lib/learning/focus-heading'
import Link from 'next/link'
import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  ArrowLeft,
  Lightbulb,
  Pause,
  Play,
  Sparkles,
  CheckCircle2,
  Flag,
} from 'lucide-react'
import { useAuth } from '@/store/useAuth'
import {
  rapidRounds,
  getRapidRound,
  roundCategories,
  roundSkills,
  orderRoundOptions,
  rapidRoundRevision,
  roundVariantIds,
  roundReviewReference,
  type RoundVariantId,
  gradeRoundPrompt,
  roundSelectionReady,
  type RapidRound,
  type RoundPrompt,
} from '@/lib/learning/rapid-rounds'
import {
  createRoundSession,
  readRoundSessions,
  submitRoundChoice,
  nextRoundPrompt,
  summarizeRound,
  restoreCompletedRoundAttempt,
  type RapidRoundSession,
} from '@/lib/learning/rapid-round-session'
import ItemFeedback from './ItemFeedback'
import { learningStorage as localStorage } from '@/lib/learning/storage'
import {
  ROUND_SESSIONS_KEY,
  recordRoundCompletion,
  saveRoundCheckpoint,
} from '@/lib/learning/round-history'
import {
  reserveRoundOffer,
  registerRoundStart,
  drawChallenge,
} from '@/lib/learning/round-rotation'
import { getRoundChallenge } from '@/lib/learning/round-challenges'
import {
  nextRoundTarget,
  conceptPractice,
  conceptLabels,
} from '@/lib/learning/rapid-round-path'
import {
  readAttempts,
  historyKey,
  attemptRecordSchema,
} from '@/lib/learning/attempt-history'
import { rapidRoundAttempt } from '@/lib/learning/rapid-round-session'
import { LearningSyncStatus } from './LearnerDataProvider'
import { ContentReviewStatus } from './ContentReview'
import { CHALLENGE_BENCHMARK_ENABLED } from '@/lib/learning/challenge-benchmark-flags'
import ChallengeReasoningCapture from './ChallengeReasoningCapture'
import { getRoundChallengeAtRevision } from '@/lib/learning/challenge-benchmark-catalog'

// Display copy can change without rewriting a saved clinical definition.
const encounterTitle = (round: Pick<RapidRound, 'id' | 'title'>) =>
  round.id === 'the-temperature-can-mislead' ? 'Temperature Check' : round.title

export default function BlueprintRapidRounds({
  initialRoundId = '',
  initialSessionId = '',
  initialRevision = rapidRoundRevision,
  initialVariantId = '',
}: {
  initialRoundId?: string
  initialSessionId?: string
  initialRevision?: string
  initialVariantId?: string
}) {
  const userId = useAuth((s) => s.user?.id)
  return (
    <RoundExperience
      key={userId ?? 'offline'}
      scope={userId ?? 'offline'}
      initialRoundId={initialRoundId}
      initialSessionId={initialSessionId}
      initialRevision={initialRevision}
      initialVariantId={initialVariantId}
    />
  )
}
const duration = (ms: number) =>
  `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`
function RoundExperience({
  scope,
  initialRoundId,
  initialSessionId,
  initialRevision,
  initialVariantId,
}: {
  scope: string
  initialRoundId: string
  initialSessionId: string
  initialRevision: string
  initialVariantId: string
}) {
  const storageKey = ROUND_SESSIONS_KEY
  const requestedRevision = getRapidRound(initialRoundId, initialRevision)
    ? initialRevision
    : rapidRoundRevision
  const [contentRevision, setContentRevision] = useState(requestedRevision)
  const [variantId, setVariantId] = useState<RoundVariantId>(
    roundVariantIds.includes(initialVariantId as RoundVariantId) &&
      (requestedRevision === rapidRoundRevision || initialVariantId === 'v01')
      ? (initialVariantId as RoundVariantId)
      : 'v01'
  )
  const [roundId, setRoundId] = useState(
    getRapidRound(initialRoundId)?.id ?? rapidRounds[0]!.id
  )
  const [mode, setMode] = useState<'guided' | 'independent'>('guided')
  const [budget, setBudget] = useState<number | null>(null)
  const [session, setSession] = useState<RapidRoundSession | null>(null)
  const latest = useRef<RapidRoundSession | null>(null)
  latest.current = session
  const [saved, setSaved] = useState<RapidRoundSession[]>([])
  const [ready, setReady] = useState(false)
  const [notice, setNotice] = useState('')
  const [reportOpen, setReportOpen] = useState(false)
  const [clueOpen, setClueOpen] = useState(false)
  const [challengeOpen, setChallengeOpen] = useState(false)
  const [showClock, setShowClock] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const focusNext = useRef(false)
  useEffect(() => {
    try {
      const records = readRoundSessions(localStorage.getItem(storageKey))
      setSaved(records)
      records.filter((s) => s.complete).forEach(recordRoundCompletion)
      const completed = readAttempts(localStorage.getItem(historyKey)).find(
        (a) => a.id === `rapid-round:${initialSessionId}`
      )
      const unfinished = [...records]
        .filter(
          (s) =>
            !s.complete && (!initialRoundId || s.roundId === initialRoundId)
        )
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0]
      const resumed =
        records.find((s) => s.id === initialSessionId) ??
        (completed ? restoreCompletedRoundAttempt(completed) : null) ??
        (!initialSessionId && !initialVariantId ? unfinished : null)
      if (resumed) {
        setSession(resumed)
        setRoundId(resumed.roundId)
        setVariantId(resumed.variantId)
      } else if (initialSessionId && scope !== 'offline') {
        setNotice('Loading the original completed round from your account…')
        let active = true
        void fetch(
          `/api/learning-progress?attempt=${encodeURIComponent(`rapid-round:${initialSessionId}`)}`,
          { cache: 'no-store' }
        )
          .then(async (r) => {
            const data = await r.json()
            if (!active) return
            const parsed = attemptRecordSchema.safeParse(data.attempt)
            const original = parsed.success
              ? restoreCompletedRoundAttempt(parsed.data)
              : null
            if (!r.ok || data.owner !== scope || !original)
              throw Error(
                data.error ??
                  'That round has no saved original-response detail.'
              )
            setSession(original)
            setRoundId(original.roundId)
            setVariantId(original.variantId)
            setNotice('')
          })
          .catch((error) => {
            if (active)
              setNotice(
                error instanceof Error
                  ? error.message
                  : 'That round could not be opened.'
              )
          })
        setReady(true)
        return () => {
          active = false
        }
      } else if (initialSessionId)
        setNotice(
          'That saved round is unavailable on this device. You can start a new encounter.'
        )
      else if (requestedRevision === rapidRoundRevision && !initialVariantId) {
        const offer = reserveRoundOffer(initialRoundId || undefined)
        setRoundId(offer.roundId)
        setVariantId(offer.variantId)
      }
    } catch {
      setNotice(
        'Browser storage is unavailable. You can still practice during this visit.'
      )
    }
    setReady(true)
    return undefined
  }, [storageKey, initialSessionId])
  useEffect(() => {
    if (!ready || !session) return
    try {
      saveRoundCheckpoint(session)
    } catch {
      setNotice(
        'Progress is available in this visit, but could not be saved on this device.'
      )
    }
  }, [ready, session, storageKey])
  useEffect(() => {
    const original = () => {
      setSession((current) => {
        if (!current?.complete) return current
        try {
          const attempt = readAttempts(localStorage.getItem(historyKey)).find(
              (a) => a.id === `rapid-round:${current.id}`
            ),
            restored = attempt ? restoreCompletedRoundAttempt(attempt) : null
          if (
            restored &&
            JSON.stringify(restored.answers) !== JSON.stringify(current.answers)
          ) {
            setNotice(
              'Another device completed this attempt first. These are the original responses saved to your account.'
            )
            return {
              ...current,
              variantId: restored.variantId,
              roundId: restored.roundId,
              revision: restored.revision,
              answers: restored.answers,
              selected: restored.selected,
              assisted: restored.assisted,
              completedAt: restored.completedAt,
              elapsedMs: restored.elapsedMs,
              updatedAt: restored.updatedAt,
            }
          }
        } catch {}
        return current
      })
    }
    window.addEventListener('rapidrounds-progress', original)
    return () => window.removeEventListener('rapidrounds-progress', original)
  }, [])
  useEffect(() => {
    if (focusNext.current) {
      focusLearningHeading(heading.current)
      focusNext.current = false
    }
  }, [session?.id, session?.index, session?.complete])
  const answered = session ? session.answers.length > session.index : false
  useEffect(() => {
    if (
      !session ||
      session.complete ||
      session.paused ||
      answered ||
      reportOpen
    )
      return
    let last = performance.now()
    const tick = window.setInterval(() => {
      const now = performance.now(),
        delta = Math.max(0, Math.min(2000, Math.round(now - last)))
      last = now
      if (document.visibilityState !== 'visible') return
      setSession((s) => {
        if (!s || s.complete || s.paused) return s
        const elapsedMs = Math.min(86400000, s.elapsedMs + delta)
        const expired = s.budgetMs !== null && elapsedMs >= s.budgetMs
        return {
          ...s,
          elapsedMs,
          paused: expired,
          exceeded: s.exceeded || expired,
        }
      })
    }, 1000)
    return () => window.clearInterval(tick)
  }, [session?.id, session?.paused, session?.complete, answered, reportOpen])
  useEffect(() => {
    const pause = (event: Event) => {
      if (document.visibilityState === 'hidden' || event.type === 'pagehide') {
        const current = latest.current
        if (current && !current.complete) {
          const paused = {
            ...current,
            paused: true,
            updatedAt: new Date().toISOString(),
          }
          try {
            saveRoundCheckpoint(paused)
          } catch {}
          latest.current = paused
          setSession(paused)
        }
      }
    }
    document.addEventListener('visibilitychange', pause)
    window.addEventListener('pagehide', pause)
    return () => {
      document.removeEventListener('visibilitychange', pause)
      window.removeEventListener('pagehide', pause)
    }
  }, [])
  const round = getRapidRound(
    session?.roundId ?? roundId,
    session?.revision ?? contentRevision,
    session?.variantId ?? variantId
  )!
  const item = session ? round.steps[session.index]! : null
  const answer = session?.answers[session.index]
  const selectedSaved = [...saved]
    .reverse()
    .find(
      (s) =>
        !s.complete &&
        s.roundId === roundId &&
        s.variantId === variantId &&
        s.revision === contentRevision
    )
  const commit = (next: RapidRoundSession) => {
    latest.current = next
    try {
      saveRoundCheckpoint(next)
    } catch {
      setNotice(
        'Your current work is open, but browser storage could not save it. Keep this page open.'
      )
    }
    setSession(next)
  }
  const patch = (v: Partial<RapidRoundSession>) => {
    const current = latest.current
    if (current)
      commit({ ...current, ...v, updatedAt: new Date().toISOString() })
  }
  const start = () => {
    focusNext.current = true
    setClueOpen(false)
    setReportOpen(false)
    setShowClock(budget !== null)
    if (selectedSaved) {
      commit({ ...selectedSaved, paused: false })
      window.history.replaceState(
        null,
        '',
        `/case-room/encounters?resume=${selectedSaved.id}`
      )
      return
    }
    const created = createRoundSession(
      round.id,
      mode,
      budget,
      contentRevision,
      variantId
    )
    commit(created)
    registerRoundStart(created)
    window.history.replaceState(
      null,
      '',
      `/case-room/encounters?resume=${created.id}`
    )
  }
  const leave = (concept?: string | null) => {
    if (session) {
      try {
        saveRoundCheckpoint({
          ...session,
          paused: !session.complete,
          updatedAt: session.complete
            ? session.updatedAt
            : new Date().toISOString(),
        })
      } catch {}
      setSaved((v) => [
        ...v.filter((s) => s.id !== session.id),
        { ...session, paused: !session.complete },
      ])
    }
    latest.current = null
    setSession(null)
    setReportOpen(false)
    setClueOpen(false)
    if (session && !session.complete) {
      setContentRevision(session.revision)
      setRoundId(session.roundId)
      setVariantId(session.variantId)
    } else {
      setContentRevision(rapidRoundRevision)
      try {
        const offer = reserveRoundOffer(undefined, concept)
        setRoundId(offer.roundId)
        setVariantId(offer.variantId)
      } catch {}
    }
    window.history.replaceState(null, '', '/case-room/encounters')
  }
  const itemReport = (
    prompt: RoundPrompt,
    selected: string[],
    phase: 'before' | 'after'
  ) => ({
    itemId: prompt.id,
    revision: session!.revision,
    activity: 'rapid-round' as const,
    prompt: prompt.prompt,
    patientContext: `${round.handoff}\n${prompt.update}\n${prompt.format === 'choice' ? prompt.options.map((o) => `${selected.includes(o.id) ? 'Selected' : 'Option'}: ${o.text}`).join('\n') : prompt.rows.map((r) => `${r.text} — ${selected.includes(`${r.id}:urgent`) ? 'Prompt follow-up selected' : selected.includes(`${r.id}:monitor`) ? 'No acute change selected' : 'Not classified'}`).join('\n')}${phase === 'after' ? `\nExplanation shown: ${prompt.mechanism}` : ''}`,
    selected,
    phase,
  })
  return (
    <div
      className={clsx('rr-experience', 'blueprint-rounds', {
        'blueprint-rounds-active':
          session && (!session.complete || challengeOpen),
      })}
    >
      {(!session || session.complete) && (
        <div className="round-toplinks">
          <Link href="/home" className="text-link">
            <ArrowLeft size={16} /> Home
          </Link>
          <div>
            <Link href="/case-room">Case Room</Link>
            <Link href="/blueprint">Learning blueprint</Link>
            <Link href="/feedback">
              <Flag size={15} /> Your feedback
            </Link>
          </div>
        </div>
      )}
      {(!session || session.complete) && <LearningSyncStatus />}
      {!ready ? (
        <p role="status">Preparing your saved client and next presentation…</p>
      ) : !session ? (
        <>
          <section className="round-welcome">
            <p className="eyebrow">CASE ROOM</p>
            <h1>Client encounters</h1>
            <p>One client. Four decisions.</p>
            <div className="round-recommended">
              <span className="round-pill">
                <Sparkles size={15} /> Start here
              </span>
              <h2>{encounterTitle(round)}</h2>
              <details className="encounter-details">
                <summary>About this encounter</summary>
                <p>{clinicalText(round.focus)}</p>
              </details>
              <p className="quiet-label">
                {clinicalText(round.patient ?? '')} · About 4–5 minutes plus
                your debrief · Your pace
              </p>
              <fieldset className="round-mode">
                <legend>How would you like to practice?</legend>
                {(['guided', 'independent'] as const).map((value) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="round-mode"
                      checked={mode === value}
                      onChange={() => setMode(value)}
                    />
                    <span>
                      <strong>
                        {value === 'guided'
                          ? 'Guided round'
                          : 'Independent round'}
                      </strong>
                      <small>
                        {value === 'guided'
                          ? 'Hints available. Understand each decision as you go.'
                          : 'Make your decisions first, then explore the explanations.'}
                      </small>
                    </span>
                  </label>
                ))}
              </fieldset>
              <details className="round-timing-setup">
                <summary>Add an optional time target</summary>
                <label>
                  Time target
                  <select
                    value={budget ?? ''}
                    onChange={(e) =>
                      setBudget(e.target.value ? Number(e.target.value) : null)
                    }
                  >
                    <option value="">No countdown</option>
                    <option value="300000">5 minutes</option>
                    <option value="480000">8 minutes</option>
                  </select>
                </label>
                <p className="quiet-label">
                  You can pause or continue without a limit. Time and accuracy
                  stay separate.
                </p>
              </details>
              <button
                type="button"
                className="rr-button rr-button-mint"
                disabled={!ready}
                onClick={start}
              >
                {selectedSaved
                  ? 'Continue saved round'
                  : `Start ${mode === 'guided' ? 'guided' : 'independent'} round`}{' '}
                <ArrowRight size={18} />
              </button>
            </div>
          </section>
          {saved.some((s) => !s.complete) && (
            <section className="round-resume">
              <h2>Pick up where you paused</h2>
              {saved
                .filter((s) => !s.complete)
                .slice(-3)
                .reverse()
                .map((s) => (
                  <button
                    key={s.id}
                    className="rr-button-secondary"
                    onClick={() => {
                      focusNext.current = true
                      commit({ ...s, paused: true })
                      window.history.replaceState(
                        null,
                        '',
                        `/case-room/encounters?resume=${s.id}`
                      )
                    }}
                  >
                    {clinicalText(
                      getRapidRound(s.roundId, s.revision, s.variantId)
                        ?.title ?? ''
                    )}{' '}
                    · Prompt {s.index + 1}
                  </button>
                ))}
            </section>
          )}
          <details className="round-catalog">
            <summary>Choose another client</summary>
            <div className="round-catalog-grid">
              {rapidRounds.map((r) => (
                <button
                  key={r.id}
                  className={r.id === round.id ? 'is-selected' : ''}
                  onClick={() => {
                    const paused = [...saved]
                      .reverse()
                      .find((s) => s.roundId === r.id && !s.complete)
                    if (paused) {
                      commit({ ...paused, paused: true })
                      window.history.replaceState(
                        null,
                        '',
                        `/case-room/encounters?resume=${paused.id}`
                      )
                    } else {
                      const offer = reserveRoundOffer(r.id)
                      setRoundId(r.id)
                      setVariantId(offer.variantId)
                      setContentRevision(rapidRoundRevision)
                    }
                  }}
                  aria-pressed={r.id === round.id}
                >
                  <small>{clinicalText(r.patient ?? '')}</small>
                  <strong>{encounterTitle(r)}</strong>
                  <span>{clinicalText(r.focus)}</span>
                  {saved.some((s) => s.roundId === r.id && s.complete) && (
                    <small>Encounter completed</small>
                  )}
                </button>
              ))}
            </div>
          </details>
          <p className="review-note">
            Original educational cases for newly licensed nurses · Your first
            responses stay attached to the content version you used
          </p>
          <ContentReviewStatus
            roundId={roundReviewReference(round.id, contentRevision, variantId)}
            revision={contentRevision}
          />
        </>
      ) : session.complete ? (
        <>
          <p className="eyebrow">
            ROUND COMPLETE ·{' '}
            {session.mode === 'guided'
              ? 'GUIDED PRACTICE'
              : 'INDEPENDENT PRACTICE'}
          </p>
          <h1 ref={heading} tabIndex={-1}>
            Take the next connection with you.
          </h1>
          <RoundDebrief round={round} session={session} />
          {round.challenges?.length ? (
            <RoundChallengeActivity
              key={session.id}
              round={round}
              session={session}
              patch={patch}
              onOpenChange={setChallengeOpen}
            />
          ) : null}
          <section className="round-build">
            <span className="round-pill">
              <Sparkles size={16} /> Optional extra
            </span>
            <h2>Build the next clue</h2>
            <p>
              Use the idea from this encounter to challenge a working
              explanation.
            </p>
            <button
              className="rr-button-secondary"
              onClick={() => setClueOpen(!clueOpen)}
              aria-expanded={clueOpen}
            >
              {clueOpen ? 'Close activity' : 'Try the clue challenge'}
            </button>
            {clueOpen && round.workshop ? (
              <ScenarioWorkshop round={round} session={session} patch={patch} />
            ) : (
              clueOpen && (
                <>
                  <fieldset className="scenario-question">
                    <legend>{clinicalText(round.clue.prompt ?? '')}</legend>
                    <div className="answer-list">
                      {orderRoundOptions(
                        round.clue.options,
                        `${session.id}:clue`,
                        session.revision
                      ).map((o) => (
                        <label
                          className={`answer-option ${session.clueSelected === o.id ? 'is-chosen' : ''}`}
                          key={o.id}
                        >
                          <input
                            type="radio"
                            name="clue"
                            checked={session.clueSelected === o.id}
                            disabled={session.clueChecked}
                            onChange={() => patch({ clueSelected: o.id })}
                          />
                          <span>{clinicalText(o.text ?? '')}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {session.clueChecked ? (
                    <div className="round-coaching" role="status">
                      <h3>
                        {session.clueSelected === round.clue.correct
                          ? 'That clue challenges the explanation.'
                          : 'Try weighing the new evidence.'}
                      </h3>
                      <p>
                        {clinicalText(
                          round.clue.options.find(
                            (o) => o.id === session.clueSelected
                          )?.explanation ?? ''
                        )}
                      </p>
                      <p>
                        <strong>A fitting clue:</strong>{' '}
                        {clinicalText(
                          round.clue.options.find(
                            (o) => o.id === round.clue.correct
                          )!.text ?? ''
                        )}
                      </p>
                      <p>{clinicalText(round.clue.takeaway)}</p>
                      <button
                        className="text-link"
                        onClick={() =>
                          patch({ clueChecked: false, clueSelected: null })
                        }
                      >
                        Try again
                      </button>
                    </div>
                  ) : (
                    <button
                      className="rr-button-secondary"
                      disabled={session.clueSelected === null}
                      onClick={() =>
                        patch({
                          clueChecked: true,
                          clueFirst: session.clueFirst ?? session.clueSelected,
                        })
                      }
                    >
                      Check the clue
                    </button>
                  )}
                  <p className="quiet-label">
                    This optional activity is separate from the four first
                    responses. Retries do not replace your first choice.
                  </p>
                  <ItemFeedback
                    item={{
                      itemId: `${round.id}:clue`,
                      activity: 'rapid-round',
                      revision: session.revision,
                      prompt: round.clue.prompt,
                      patientContext: round.handoff,
                      selected:
                        session.clueSelected === null
                          ? []
                          : [session.clueSelected],
                      phase: session.clueChecked ? 'after' : 'before',
                    }}
                  />
                </>
              )
            )}
          </section>
          <div className="round-next">
            <button
              className="rr-button rr-button-mint"
              onClick={() => {
                const concept = nextRoundTarget(
                  [rapidRoundAttempt(session)],
                  round.id
                ).concept
                leave(concept)
              }}
            >
              Meet another client <ArrowRight size={18} />
            </button>
            <button className="rr-button-secondary" onClick={() => leave()}>
              Choose an encounter
            </button>
            <Link className="text-link" href="/study">
              Explore a reasoning skill
            </Link>
          </div>
          <p className="round-next-reason">
            {nextRoundTarget([rapidRoundAttempt(session)], round.id).reason}
          </p>
          <section className="round-full-review">
            <h2>Review each prompt</h2>
            {round.steps.map((p, i) => (
              <details key={p.id}>
                <summary>
                  {i + 1}. {clinicalText(p.prompt ?? '')}
                </summary>
                <RoundExplanation
                  item={p}
                  selected={session.answers[i]!.selected}
                  skipped={session.answers[i]!.skipped}
                />
                <ItemFeedback
                  item={itemReport(p, session.answers[i]!.selected, 'after')}
                />
              </details>
            ))}
          </section>
          <RoundSources round={round} revision={session.revision} />
        </>
      ) : item ? (
        <>
          <header className="round-active-heading">
            <div>
              <p className="eyebrow">{clinicalText(round.patient ?? '')}</p>
              <h1 ref={heading} tabIndex={-1}>
                {encounterTitle(round)}
              </h1>
            </div>
            <button className="text-link" onClick={() => leave()}>
              Save and leave
            </button>
          </header>
          <div
            className="blueprint-round-progress"
            role="list"
            aria-label={`Prompt ${session.index + 1} of 4`}
          >
            {round.steps.map((_, i) => (
              <span
                key={i}
                role="listitem"
                aria-current={i === session.index ? 'step' : undefined}
                className={
                  i < session.answers.length
                    ? 'is-done'
                    : i === session.index
                      ? 'is-current'
                      : ''
                }
              >
                {i < session.answers.length ? (
                  <CheckCircle2 size={16} />
                ) : (
                  i + 1
                )}
                <small>
                  {['Notice', 'Connect', 'Choose', 'Reconsider'][i]}
                </small>
              </span>
            ))}
          </div>
          <div className="round-clock">
            {(showClock || session.budgetMs !== null) && (
              <span>
                {session.budgetMs === null
                  ? `Active time ${duration(session.elapsedMs)}`
                  : `Time target ${duration(Math.max(0, session.budgetMs - session.elapsedMs))}`}
              </span>
            )}
            {session.budgetMs === null && (
              <button
                className="text-link"
                onClick={() => setShowClock(!showClock)}
              >
                {showClock ? 'Hide elapsed time' : 'Show elapsed time'}
              </button>
            )}
            <button
              type="button"
              className="text-link"
              onClick={() =>
                patch({
                  paused: !session.paused,
                  budgetMs:
                    session.paused &&
                    session.budgetMs !== null &&
                    session.elapsedMs >= session.budgetMs
                      ? null
                      : session.budgetMs,
                })
              }
            >
              {session.paused ? <Play size={15} /> : <Pause size={15} />}
              {session.paused ? 'Resume' : 'Pause'}
            </button>
            {reportOpen && <small>Clock paused while writing feedback</small>}
            {answered && <small>Clock paused for explanation</small>}
          </div>
          {session.paused ? (
            <section className="round-pause" aria-label="Round paused">
              <h2>
                {session.budgetMs !== null &&
                session.elapsedMs >= session.budgetMs
                  ? 'Your time target is reached.'
                  : 'Your client encounter is paused.'}
              </h2>
              <p>Your choices are kept. Take the time you need.</p>
              <button
                className="rr-button"
                onClick={() =>
                  patch({
                    paused: false,
                    budgetMs:
                      session.budgetMs !== null &&
                      session.elapsedMs >= session.budgetMs
                        ? null
                        : session.budgetMs,
                  })
                }
              >
                {session.budgetMs !== null &&
                session.elapsedMs >= session.budgetMs
                  ? 'Continue without a countdown'
                  : 'Resume round'}
              </button>
            </section>
          ) : (
            <>
              {round.summary && (
                <section
                  className="round-patient-summary"
                  aria-label="Client baseline"
                >
                  <dl>
                    {round.summary.baseline.map((v) => (
                      <div key={v.label}>
                        <dt>{clinicalText(v.label ?? '')}</dt>
                        <dd>{v.value}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              )}
              <details className="round-handoff">
                <summary>Client history</summary>
                <p>{clinicalText(round.handoff ?? '')}</p>
              </details>
              <section className="round-decision">
                <p className="eyebrow">
                  {item.skill === null
                    ? 'KNOWLEDGE WARM-UP'
                    : `DECISION ${session.index + 1}`}{' '}
                  · {clinicalText(roundCategories[item.category].title ?? '')}
                </p>
                <div className="round-update">
                  <p>{clinicalText(item.update ?? '')}</p>
                </div>
                <RoundInput
                  item={item}
                  selected={session.selected}
                  disabled={Boolean(answer)}
                  seed={`${session.id}:${session.index}`}
                  revision={session.revision}
                  onChange={(selected) => patch({ selected })}
                />
                {!answer && session.mode === 'guided' && (
                  <div className="round-hint">
                    <button
                      type="button"
                      className="text-link"
                      onClick={() => patch({ assisted: true })}
                    >
                      <Lightbulb size={17} />{' '}
                      {session.assisted
                        ? 'Thinking prompt'
                        : 'Use a thinking prompt'}
                    </button>
                    {session.assisted && <p>{item.hint}</p>}
                  </div>
                )}
                {answer ? (
                  <>
                    <div className="round-coaching" role="status">
                      <h2>
                        {answer.skipped
                          ? 'Warm-up skipped'
                          : gradeRoundPrompt(item, answer.selected) === 1
                            ? 'That fits the situation.'
                            : 'Let’s connect the clues.'}
                      </h2>
                      {answer.skipped ? (
                        <p>
                          You can return to this prerequisite explanation in the
                          debrief.
                        </p>
                      ) : (
                        <RoundExplanation
                          item={item}
                          selected={answer.selected}
                          compact
                        />
                      )}
                    </div>
                    <button
                      className="rr-button rr-button-mint"
                      disabled={reportOpen}
                      onClick={() => {
                        focusNext.current = true
                        setReportOpen(false)
                        latest.current &&
                          commit(nextRoundPrompt(latest.current))
                      }}
                    >
                      {session.index === 3
                        ? 'Take your takeaway'
                        : 'Next client update'}{' '}
                      <ArrowRight size={17} />
                    </button>
                  </>
                ) : (
                  <div className="question-actions">
                    <button
                      className="rr-button rr-button-mint"
                      disabled={
                        reportOpen ||
                        !roundSelectionReady(item, session.selected)
                      }
                      onClick={() => {
                        focusNext.current = session.mode === 'independent'
                        latest.current &&
                          commit(submitRoundChoice(latest.current))
                      }}
                    >
                      {session.mode === 'guided'
                        ? 'Explore this decision'
                        : 'Save decision'}{' '}
                      <ArrowRight size={17} />
                    </button>
                    {item.skill === null && (
                      <button
                        className="text-link"
                        disabled={reportOpen}
                        onClick={() =>
                          latest.current &&
                          commit(submitRoundChoice(latest.current, true))
                        }
                      >
                        Skip this warm-up
                      </button>
                    )}
                  </div>
                )}
                <ItemFeedback
                  item={itemReport(
                    item,
                    answer?.selected ?? session.selected,
                    answer ? 'after' : 'before'
                  )}
                  onOpenChange={setReportOpen}
                />
              </section>
            </>
          )}
        </>
      ) : null}
      {notice && (
        <p role="status" className="practice-notice">
          {notice}
        </p>
      )}
    </div>
  )
}
function RoundInput({
  item,
  selected,
  disabled,
  seed,
  revision,
  onChange,
}: {
  item: RoundPrompt
  selected: string[]
  disabled: boolean
  seed: string
  revision: string
  onChange: (v: string[]) => void
}) {
  return (
    <fieldset className="scenario-question round-question">
      <legend>{clinicalText(item.prompt ?? '')}</legend>
      {item.format === 'choice' ? (
        <>
          <p>Choose one response.</p>
          <div className="answer-list">
            {orderRoundOptions(item.options, seed, revision).map((o, i) => (
              <label
                key={o.id}
                className={`answer-option ${selected.includes(o.id) ? 'is-chosen' : ''}`}
              >
                <input
                  type="radio"
                  name={item.id}
                  checked={selected.includes(o.id)}
                  disabled={disabled}
                  onChange={() => onChange([o.id])}
                />
                <span className="answer-letter" aria-hidden="true">
                  {String.fromCharCode(65 + i)}
                </span>
                <span>{clinicalText(o.text ?? '')}</span>
              </label>
            ))}
          </div>
        </>
      ) : (
        <>
          <p>
            Classify every finding. “No acute change” applies only to the
            information in that row.
          </p>
          <div className="round-matrix">
            {item.rows.map((row) => (
              <fieldset key={row.id}>
                <legend>{clinicalText(row.text ?? '')}</legend>
                <div>
                  {(['urgent', 'monitor'] as const).map((v) => (
                    <label
                      key={v}
                      className={
                        selected.includes(`${row.id}:${v}`) ? 'is-chosen' : ''
                      }
                    >
                      <input
                        type="radio"
                        name={`${item.id}:${row.id}`}
                        checked={selected.includes(`${row.id}:${v}`)}
                        disabled={disabled}
                        onChange={() =>
                          onChange([
                            ...selected.filter(
                              (s) => !s.startsWith(`${row.id}:`)
                            ),
                            `${row.id}:${v}`,
                          ])
                        }
                      />
                      {v === 'urgent' ? 'Prompt follow-up' : 'No acute change'}
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
        </>
      )}
    </fieldset>
  )
}
function RoundExplanation({
  item,
  selected,
  skipped = false,
  compact = false,
}: {
  item: RoundPrompt
  selected: string[]
  skipped?: boolean
  compact?: boolean
}) {
  const credit = skipped ? null : gradeRoundPrompt(item, selected)
  return (
    <div className="round-explanation">
      <p>{clinicalText(item.brief)}</p>
      {item.format === 'choice' && selected.length > 0 && (
        <p className="round-selected-explanation">
          <strong>
            {selected[0] === item.correct
              ? 'Your connection:'
              : 'Why your choice needs another look:'}
          </strong>{' '}
          {clinicalText(
            item.options.find((o) => o.id === selected[0])?.explanation ?? ''
          )}
        </p>
      )}
      {item.format === 'matrix' && credit !== null && (
        <p className="quiet-label">
          {credit * item.rows.length} of {item.rows.length} classifications
          match. Each row contributes equally to this prompt.
        </p>
      )}
      {!compact && (
        <p className="quiet-label">
          {skipped
            ? 'Not answered; excluded from response totals.'
            : `First response: ${credit === 1 ? 'matches the key' : credit === 0 ? 'needs review' : 'partially matches the key'}`}
        </p>
      )}
      <details open={!compact}>
        <summary>Understand the why</summary>
        {item.trace ? (
          <dl className="round-reasoning-trace">
            {(
              [
                ['Normal physiology', item.trace.normal],
                ['What changed', item.trace.change],
                ['Connect the findings', item.trace.findings],
                ['Why this decision', item.trace.decision],
                ['What to reassess', item.trace.reassess],
              ] as const
            ).map(([label, text]) => (
              <div key={label}>
                <dt>{clinicalText(label ?? '')}</dt>
                <dd>{clinicalText(text)}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p>{clinicalText(item.mechanism)}</p>
        )}
        {item.format === 'choice' ? (
          <ul className="round-option-review">
            {item.options.map((o) => (
              <li key={o.id}>
                <strong>
                  {o.id === item.correct
                    ? 'Best response'
                    : selected.includes(o.id)
                      ? 'Your response'
                      : 'Alternative'}
                  : {clinicalText(o.text ?? '')}
                </strong>
                <p>{clinicalText(o.explanation ?? '')}</p>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="round-option-review">
            {item.rows.map((row) => (
              <li key={row.id}>
                <strong>
                  {clinicalText(row.text ?? '')} —{' '}
                  {row.urgent ? 'Prompt follow-up' : 'No acute change'}
                </strong>
                <p>{clinicalText(row.explanation ?? '')}</p>
              </li>
            ))}
          </ul>
        )}
        <p>
          <strong>Carry this forward:</strong> {clinicalText(item.carryForward)}
        </p>
      </details>
    </div>
  )
}
function RoundDebrief({
  round,
  session,
}: {
  round: RapidRound
  session: RapidRoundSession
}) {
  const result = summarizeRound(session),
    decisions = result.filter((r) => r.item.skill !== null)
  const connected = decisions.filter((r) => r.credit === 1),
    revisit = decisions.filter((r) => r.credit !== 1)
  const responded = result.filter((r) => r.credit !== null)
  return (
    <section className="round-debrief" aria-label="Your learning takeaway">
      <div className="round-debrief-lead">
        <CheckCircle2 size={30} />
        <div>
          <p className="eyebrow">{encounterTitle(round)}</p>
          <h2>
            {revisit.length === 0
              ? 'You connected this client’s changing story.'
              : 'You have a clear next practice target.'}
          </h2>
          <p>{clinicalText(round.focus)}</p>
        </div>
      </div>
      {connected.length > 0 && (
        <div>
          <h3>What your responses showed</h3>
          <ul>
            {connected.map((r) => (
              <li key={r.item.id}>{r.item.outcome}</li>
            ))}
          </ul>
        </div>
      )}
      {revisit.length > 0 && (
        <div className="round-next-focus">
          <h3>Your next focus</h3>
          <p>{clinicalText(revisit[0]!.item.carryForward)}</p>
          <p>
            Explore the explanation below, then try the idea with another
            client.
          </p>
          {revisit[0]?.item.concept &&
            conceptPractice[revisit[0].item.concept] && (
              <div className="question-actions">
                <Link
                  className="rr-button-secondary"
                  href={`/practice?collection=${conceptPractice[revisit[0].item.concept]!.collection}&count=5&mode=guided`}
                >
                  Practice: {conceptLabels[revisit[0].item.concept]} →
                </Link>
                <Link
                  className="text-link"
                  href={`/study?pillar=${conceptPractice[revisit[0].item.concept]!.pillar}`}
                >
                  Study this reasoning skill →
                </Link>
              </div>
            )}
        </div>
      )}
      <p className="quiet-label">
        {session.mode === 'guided'
          ? 'Guided responses include the explanations seen earlier in this encounter.'
          : 'Independent responses were made before answer explanations.'}{' '}
        {session.answers.filter((a) => a.assisted).length} thinking prompts
        used. Warm-ups and the optional clue activity stay separate from
        judgment decisions.
      </p>
      <details className="round-response-details">
        <summary>View first-response details</summary>
        <p>
          {responded.filter((r) => r.credit === 1).length} of {responded.length}{' '}
          answered prompts fully matched the key.{' '}
          {result.filter((r) => r.answer?.skipped).length} warm-ups skipped.
        </p>
        <p>
          Prompt credit:{' '}
          {responded.reduce((n, r) => n + (r.credit ?? 0), 0).toFixed(2)} of{' '}
          {responded.length}. A matrix is one prompt worth one point; its four
          rows contribute 0.25 each. These are practice response details, not a
          pass/fail grade.
        </p>
        <p>
          Active decision time: {duration(session.elapsedMs)}.{' '}
          {session.exceeded
            ? 'You continued after the optional target; no points were deducted.'
            : 'Time does not change response credit.'}
        </p>
      </details>
    </section>
  )
}
function RoundChallengeActivity({
  round,
  session,
  patch,
  onOpenChange,
}: {
  round: RapidRound
  session: RapidRoundSession
  patch: (value: Partial<RapidRoundSession>) => void
  onOpenChange: (open: boolean) => void
}) {
  if (CHALLENGE_BENCHMARK_ENABLED)
    return (
      <ChallengeReasoningCapture
        key={session.id}
        round={round}
        session={session}
        onOpenChange={onOpenChange}
        renderFeedback={(item, selected) => (
          <RoundExplanation item={item} selected={[selected]} />
        )}
      />
    )
  return (
    <LegacyRoundChallengeActivity
      round={round}
      session={session}
      patch={patch}
      onOpenChange={onOpenChange}
    />
  )
}
function LegacyRoundChallengeActivity({
  round,
  session,
  patch,
  onOpenChange,
}: {
  round: RapidRound
  session: RapidRoundSession
  patch: (value: Partial<RapidRoundSession>) => void
  onOpenChange: (open: boolean) => void
}) {
  const [open, setOpen] = useState(session.challengeId !== null)
  const challenge = session.challengeId
    ? getRoundChallengeAtRevision(session.challengeId, session.revision)
    : null
  useEffect(() => {
    onOpenChange(open && !session.challengeChecked)
    return () => onOpenChange(false)
  }, [open, session.challengeChecked, onOpenChange])
  return (
    <section
      className="round-build round-challenge"
      aria-label="Optional challenge question"
    >
      <span className="round-pill">CHALLENGE · EXTRA REASONING</span>
      <h2>Want a tougher decision?</h2>
      <p>
        Untangle competing clues, timelines and partial responses. This optional
        question stays separate from your four-prompt round.
      </p>
      <button
        className="rr-button-secondary"
        aria-expanded={open}
        onClick={() => {
          if (!challenge) {
            const id = drawChallenge(
              round.id,
              round.challenges!.map((c) => c.id)
            )
            patch({ challengeId: id })
          }
          setOpen(!open)
        }}
      >
        {open
          ? 'Close challenge'
          : challenge
            ? 'Reopen challenge'
            : 'Try a challenge question'}
      </button>
      {open && challenge && (
        <div className="challenge-question">
          <h3>{clinicalText(challenge.title ?? '')}</h3>
          <div className="round-update">
            <p>{clinicalText(challenge.update ?? '')}</p>
          </div>
          <RoundInput
            item={challenge}
            selected={
              session.challengeSelected ? [session.challengeSelected] : []
            }
            disabled={session.challengeChecked}
            seed={`${session.id}:${challenge.id}`}
            revision={session.revision}
            onChange={(v) => patch({ challengeSelected: v[0] ?? null })}
          />
          {session.challengeChecked ? (
            <div className="round-coaching">
              <h3>
                {session.challengeSelected === challenge.correct
                  ? 'That interpretation accounts for the clues.'
                  : 'Here is the connection to examine.'}
              </h3>
              <RoundExplanation
                item={challenge}
                selected={
                  session.challengeSelected ? [session.challengeSelected] : []
                }
              />
              <p className="quiet-label">
                Your first challenge response is kept separately. It does not
                change the completed round’s credit.
              </p>
              <button
                className="text-link"
                onClick={() =>
                  patch({ challengeChecked: false, challengeSelected: null })
                }
              >
                Revisit this challenge
              </button>
            </div>
          ) : (
            <button
              className="rr-button rr-button-mint"
              disabled={session.challengeSelected === null}
              onClick={() =>
                patch({
                  challengeChecked: true,
                  challengeFirst:
                    session.challengeFirst ?? session.challengeSelected,
                })
              }
            >
              Explore the challenge
            </button>
          )}
          <ItemFeedback
            item={{
              itemId: challenge.id,
              revision: session.revision,
              activity: 'rapid-round',
              prompt: challenge.prompt,
              patientContext:
                challenge.update +
                '\n' +
                challenge.options
                  .map(
                    (o) =>
                      `${o.id === session.challengeSelected ? 'Selected' : 'Option'}: ${o.text}`
                  )
                  .join('\n') +
                (session.challengeChecked
                  ? '\nExplanation shown: ' + challenge.mechanism
                  : ''),
              selected: session.challengeSelected
                ? [session.challengeSelected]
                : [],
              phase: session.challengeChecked ? 'after' : 'before',
            }}
          />
        </div>
      )}
      <p className="quiet-label">
        Difficulty reflects the authored reasoning demands. It is not a
        calibrated difficulty estimate. There are no time penalties.
      </p>
    </section>
  )
}
function ScenarioWorkshop({
  round,
  session,
  patch,
}: {
  round: RapidRound
  session: RapidRoundSession
  patch: (value: Partial<RapidRoundSession>) => void
}) {
  const workshop = round.workshop!,
    alternative = workshop.alternatives.find(
      (a) => a.id === session.workshopVariant
    )
  return (
    <div className="scenario-workshop">
      <p>
        <strong>Working explanation:</strong> {workshop.hypothesis}
      </p>
      <fieldset disabled={session.workshopRevealed}>
        <legend>1. Choose a different client update</legend>
        {workshop.alternatives.map((a) => (
          <label className="workshop-choice" key={a.id}>
            <input
              type="radio"
              name="workshop-variant"
              checked={session.workshopVariant === a.id}
              onChange={() => patch({ workshopVariant: a.id })}
            />
            {clinicalText(a.label ?? '')}
          </label>
        ))}
      </fieldset>
      {alternative && (
        <>
          <blockquote>{clinicalText(alternative.update ?? '')}</blockquote>
          <fieldset disabled={session.workshopRevealed}>
            <legend>2. How does it change the working explanation?</legend>
            {(['supports', 'challenges'] as const).map((effect) => (
              <label className="workshop-choice" key={effect}>
                <input
                  type="radio"
                  name="workshop-effect"
                  checked={session.workshopEffect === effect}
                  onChange={() => patch({ workshopEffect: effect })}
                />
                {effect === 'supports' ? 'Supports it' : 'Challenges it'}
              </label>
            ))}
          </fieldset>
          <label className="workshop-writing">
            3. Write your own next clue for a fictional client. Explain what it
            would change and what you would reassess.
            <textarea
              rows={4}
              maxLength={1200}
              value={session.workshopText}
              disabled={session.workshopRevealed}
              onChange={(e) => patch({ workshopText: e.target.value })}
            />
          </label>
          {session.workshopRevealed ? (
            <section className="round-coaching">
              <h3>Compare your reasoning</h3>
              <p>
                <strong>Your interpretation:</strong>{' '}
                {session.workshopEffect === 'supports'
                  ? 'Supports'
                  : 'Challenges'}{' '}
                the working explanation.
              </p>
              <p>
                <strong>Authored interpretation:</strong> This update{' '}
                {alternative.effect} it. {alternative.connection}
              </p>
              <p>
                <strong>A next assessment:</strong> {alternative.next}
              </p>
              <p>
                Read your own clue again: does it fit the physiology, change the
                explanation for a reason, and lead to a specific reassessment?
              </p>
              <p className="quiet-label">
                Your writing is a self-comparison, with no automatic grade or
                predicted client outcome. It does not change the four first
                responses.
              </p>
            </section>
          ) : (
            <button
              className="rr-button-secondary"
              disabled={
                !session.workshopEffect ||
                session.workshopText.trim().length < 20
              }
              onClick={() => patch({ workshopRevealed: true })}
            >
              Compare with the authored reasoning
            </button>
          )}
          <ItemFeedback
            item={{
              itemId: `${round.id}:clue`,
              revision: session.revision,
              activity: 'rapid-round',
              prompt: 'Build the next clue: ' + workshop.hypothesis,
              patientContext: alternative.update,
              selected: session.workshopEffect
                ? [alternative.id, session.workshopEffect]
                : [alternative.id],
              phase: session.workshopRevealed ? 'after' : 'before',
            }}
          />
        </>
      )}
      <p className="quiet-label">
        Your fictional draft stays with this encounter. Use “Suggest a change”
        if you want to send an idea to a reviewer.
      </p>
    </div>
  )
}
function RoundSources({
  round,
  revision,
}: {
  round: RapidRound
  revision: string
}) {
  return (
    <details className="round-sources">
      <summary>Evidence behind this encounter</summary>
      <ul>
        {round.sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noreferrer">
              {s.title}
            </a>
          </li>
        ))}
      </ul>
      <p className="quiet-label">
        Original fictional practice case. Local protocols and the stated client
        context govern the authored decisions.
      </p>
      <ContentReviewStatus
        roundId={roundReviewReference(round.id, revision, round.variantId)}
        revision={revision}
      />
    </details>
  )
}
