'use client'
import { useEffect, useState } from 'react'
import {
  clinicalReviewChecks,
  type ContentReview,
} from '@/lib/feedback/content-review'
import {
  rapidRounds,
  rapidRoundRevision,
  firstRapidRoundRevision,
  getRapidRound,
} from '@/lib/learning/rapid-rounds'
export function ContentReviewStatus({
  roundId,
  revision,
}: {
  roundId: string
  revision: string
}) {
  const [review, setReview] = useState<ContentReview | null>(null),
    [unavailable, setUnavailable] = useState(false)
  useEffect(() => {
    let active = true
    setReview(null)
    setUnavailable(false)
    void fetch(
      `/api/content-review?round=${encodeURIComponent(roundId)}&revision=${encodeURIComponent(revision)}`,
      { cache: 'no-store' }
    )
      .then(async (r) => {
        if (!r.ok) throw Error()
        const data = await r.json()
        if (active) setReview(data.reviews?.[0] ?? null)
      })
      .catch(() => {
        if (active) setUnavailable(true)
      })
    return () => {
      active = false
    }
  }, [roundId, revision])
  return (
    <div className="content-review-status">
      <p className="quiet-label">
        Revision {revision} ·{' '}
        {review?.verdict === 'reviewed'
          ? `Review recorded by ${review.reviewer_name}, ${review.credentials} · ${new Date(review.created_at).toLocaleDateString()}`
          : review?.verdict === 'needs_changes'
            ? 'Changes requested by the clinical reviewer'
            : unavailable
              ? 'Clinical review status unavailable'
              : 'Clinical review pending'}
      </p>
      {review && (
        <details>
          <summary>Read the clinical review record</summary>
          <p>{review.note}</p>
          <p className="quiet-label">
            The named reviewer recorded this assessment for this exact revision.
            Credentials are supplied by the reviewer.
          </p>
        </details>
      )}
    </div>
  )
}
export function ClinicalReviewPanel() {
  const [roundId, setRoundId] = useState(rapidRounds[0]!.id),
    [revision, setRevision] = useState(rapidRoundRevision),
    [name, setName] = useState(''),
    [credentials, setCredentials] = useState(''),
    [note, setNote] = useState(''),
    [verdict, setVerdict] = useState<'reviewed' | 'needs_changes'>(
      'needs_changes'
    ),
    [checks, setChecks] = useState<Record<string, boolean>>({}),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false),
    [refresh, setRefresh] = useState(0)
  const round = getRapidRound(roundId, revision)!
  async function save() {
    setBusy(true)
    setNotice('')
    try {
      const r = await fetch('/api/content-review', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roundId,
            revision,
            verdict,
            reviewerName: name,
            credentials,
            note,
            checks: Object.fromEntries(
              Object.keys(clinicalReviewChecks).map((k) => [
                k,
                checks[k] ?? false,
              ])
            ),
          }),
        }),
        data = await r.json()
      if (!r.ok) throw Error(data.error ?? 'Review could not be recorded.')
      setNotice('Review recorded for this exact version.')
      setRefresh((n) => n + 1)
    } catch (e) {
      setNotice(
        e instanceof Error ? e.message : 'Review could not be recorded.'
      )
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="clinical-review-panel">
      <h2>Clinical review workspace</h2>
      <p>
        Inspect the whole encounter, keys, alternatives and evidence. Record
        your own review; automated checks do not provide clinical sign-off.
      </p>
      <div className="progress-filters">
        <label>
          Encounter
          <select
            value={roundId}
            onChange={(e) => {
              setRoundId(e.target.value)
              setChecks({})
              setNote('')
            }}
          >
            {rapidRounds.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Revision
          <select
            value={revision}
            onChange={(e) => {
              setRevision(e.target.value)
              setChecks({})
              setNote('')
            }}
          >
            <option>{rapidRoundRevision}</option>
            <option>{firstRapidRoundRevision}</option>
          </select>
        </label>
      </div>
      <ContentReviewStatus
        key={`${roundId}:${revision}:${refresh}`}
        roundId={roundId}
        revision={revision}
      />
      <details>
        <summary>Inspect the encounter and answer keys</summary>
        <p>{round.handoff}</p>
        {round.steps.map((item, i) => (
          <article key={item.id} className="feedback-report">
            <p>
              {i + 1}. {item.id} · {item.bloom} · {item.skill ?? 'Prerequisite'}
            </p>
            <h3>{item.prompt}</h3>
            <p>{item.update}</p>
            <p>Learning outcome: {item.outcome}</p>
            <ul>
              {item.format === 'choice'
                ? item.options.map((o) => (
                    <li key={o.id}>
                      <strong>
                        {o.id === item.correct ? 'KEY: ' : ''}
                        {o.text}
                      </strong>
                      <p>{o.explanation}</p>
                    </li>
                  ))
                : item.rows.map((r) => (
                    <li key={r.id}>
                      <strong>
                        {r.text} —{' '}
                        {r.urgent ? 'Prompt follow-up' : 'No acute change'}
                      </strong>
                      <p>{r.explanation}</p>
                    </li>
                  ))}
            </ul>
            <p>{item.mechanism}</p>
            <p>{item.trace?.reassess ?? item.carryForward}</p>
          </article>
        ))}
        {round.workshop && (
          <article>
            <h3>Scenario-writing comparisons</h3>
            <p>{round.workshop.hypothesis}</p>
            {round.workshop.alternatives.map((a) => (
              <div key={a.id}>
                <p>{a.update}</p>
                <p>
                  {a.effect}: {a.connection}
                </p>
                <p>{a.next}</p>
              </div>
            ))}
          </article>
        )}
        <ul>
          {round.sources.map((s) => (
            <li key={s.url}>
              <a href={s.url} target="_blank" rel="noreferrer">
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </details>
      <fieldset>
        <legend>Review checks</legend>
        {Object.entries(clinicalReviewChecks).map(([key, label]) => (
          <label className="review-check" key={key}>
            <input
              type="checkbox"
              checked={checks[key] ?? false}
              onChange={(e) =>
                setChecks((v) => ({ ...v, [key]: e.target.checked }))
              }
            />
            {label}
          </label>
        ))}
      </fieldset>
      <div className="reviewer-controls">
        <label>
          Your name
          <input
            value={name}
            maxLength={120}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Clinical credentials / role
          <input
            value={credentials}
            maxLength={120}
            onChange={(e) => setCredentials(e.target.value)}
          />
        </label>
        <label>
          Review decision
          <select
            value={verdict}
            onChange={(e) => setVerdict(e.target.value as typeof verdict)}
          >
            <option value="needs_changes">Changes needed</option>
            <option value="reviewed">Reviewed — checks complete</option>
          </select>
        </label>
        <label>
          Review explanation
          <textarea
            rows={4}
            value={note}
            maxLength={2000}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
        <button
          className="rr-button-secondary"
          disabled={
            busy ||
            name.trim().length < 3 ||
            credentials.trim().length < 2 ||
            note.trim().length < 10 ||
            (verdict === 'reviewed' &&
              !Object.keys(clinicalReviewChecks).every((k) => checks[k]))
          }
          onClick={save}
        >
          {busy ? 'Recording…' : 'Record clinical review'}
        </button>
      </div>
      {notice && <p role="status">{notice}</p>}
    </section>
  )
}
