'use client'
import { clinicalText } from '@/lib/learning/clinical-language'
import { learningStorage as localStorage } from '@/lib/learning/storage'
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowRight, Search } from 'lucide-react'
import {
  findPracticeCollection,
  getPracticeQuestion,
  practiceCollections,
  practiceLibrary,
  practicePool,
  type PracticeLevel,
  type UnifiedPracticeQuestion,
} from '@/lib/learning/practice-library'
import {
  createPracticeSession,
  PRACTICE_SESSIONS_KEY,
  practiceAttemptRecord,
  practiceOptionSeed,
  practiceSessionHref,
  readPracticeSessions,
  savePracticeSession,
  type UnifiedPracticeSession,
} from '@/lib/learning/practice-session'
import { recordAttempt } from '@/lib/learning/attempt-history'
import { matchesAnswer, orderedOptions } from '@/lib/learning/evolving-types'
import { summarizePractice } from '@/lib/learning/practice-result'
import { contentSources } from '@/lib/learning/sources'
import InlineReferenceText from './InlineReferenceText'
import { PracticeScore, QuestionExplanation } from './PracticeFeedback'
import { clinicalNarrative } from '@/lib/learning/clinical-narrative'
import ItemFeedback from './ItemFeedback'
import {
  remediationPacks,
  remediationHref,
} from '@/lib/learning/remediation-packs'
import { getRemediationRecommendation } from '@/lib/learning/remediation-recommendations'
import { pillars, type PillarId } from '@/lib/learning/pillars'
import RapidRoundSetup from './RapidRoundSetup'
import PracticeNextFocus from './PracticeNextFocus'
import { practiceFocusRecommendations } from '@/lib/learning/practice-focus'
import { ResultNextStep, openResultReview } from './LearningResultSummary'
import resultStyles from './LearningResultSummary.module.css'

export type UnifiedPracticeProps = {
  surface?: 'practice' | 'rapid-rounds'
  initialSkill?: PillarId | undefined
  initialCollection?: string
  initialMode?: 'guided' | 'check'
  initialCount?: 5 | 10
  initialLevel?: PracticeLevel | 'all'
  initialSessionId?: string
}

function QuestionContext({
  question,
  references,
  onLookup,
}: {
  question: UnifiedPracticeQuestion
  references: boolean
  onLookup?: (() => void) | undefined
}) {
  if (!question.context) return null
  return (
    <div className="patient-context">
      <p>
        {references ? (
          <InlineReferenceText
            text={clinicalNarrative(question.context)}
            onLookup={onLookup}
          />
        ) : (
          clinicalNarrative(question.context)
        )}
      </p>
    </div>
  )
}

export default function UnifiedPractice({
  surface = 'practice',
  initialSkill,
  initialCollection = 'all',
  initialMode = surface === 'rapid-rounds' ? 'check' : 'guided',
  initialCount = 5,
  initialLevel = surface === 'rapid-rounds' ? 'challenge' : 'all',
  initialSessionId = '',
}: UnifiedPracticeProps) {
  const router = useRouter()
  const [skill, setSkill] = useState<PillarId | undefined>(initialSkill)
  const [collectionId, setCollectionId] = useState(
    findPracticeCollection(initialCollection)?.id ?? 'all'
  )
  const [mode, setMode] = useState<'guided' | 'check'>(initialMode)
  const [count, setCount] = useState<5 | 10>(initialCount)
  const [level, setLevel] = useState<PracticeLevel | 'all'>(
    ['all', 'foundation', 'challenge', 'advanced'].includes(initialLevel)
      ? initialLevel
      : 'all'
  )
  const [showTopics, setShowTopics] = useState(
    !findPracticeCollection(initialCollection)
  )
  const [showAllTopics, setShowAllTopics] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All areas')
  const [session, setSession] = useState<UnifiedPracticeSession | null>(null)
  const [saved, setSaved] = useState<UnifiedPracticeSession[]>([])
  const [loaded, setLoaded] = useState(false)
  const [notice, setNotice] = useState('')
  const [reviewFilter, setReviewFilter] = useState<'all' | 'incorrect'>('all')
  const heading = useRef<HTMLHeadingElement>(null)
  const topicButton = useRef<HTMLButtonElement>(null)
  const focusHeading = useRef(false)

  useEffect(() => {
    try {
      const stored = readPracticeSessions(
        localStorage.getItem(PRACTICE_SESSIONS_KEY)
      )
      setSaved(
        stored.filter(
          (entry) =>
            !entry.complete && (entry.surface ?? 'practice') === surface
        )
      )
      if (initialSessionId) {
        const current = stored.find((entry) => entry.id === initialSessionId)
        if (current) setSession(current)
        else
          setNotice(
            'This saved attempt is unavailable or its content has changed. You can start a new practice session.'
          )
      }
    } catch {
      setNotice(
        'Saved progress is unavailable in this browser. You can practice during this visit.'
      )
    }
    setLoaded(true)
  }, [initialSessionId, surface])

  useEffect(() => {
    if (!loaded || !session) return
    if (!savePracticeSession(session))
      setNotice(
        'Progress could not be saved on this device. Keep this page open to continue.'
      )
    if (session.complete && !recordAttempt(practiceAttemptRecord(session)))
      setNotice(
        'Your results are shown below, but this attempt could not be added to your progress history.'
      )
  }, [session, loaded])

  useEffect(() => {
    if (focusHeading.current) {
      heading.current?.focus()
      focusHeading.current = false
    }
  }, [session?.id, session?.index, session?.complete])

  const rapid = session
    ? session.surface === 'rapid-rounds'
    : surface === 'rapid-rounds'
  const pool = practicePool(
    rapid ? 'all' : collectionId,
    level,
    rapid ? undefined : skill
  )
  const collection = findPracticeCollection(collectionId)
  const categories = [
    ...new Set(practiceCollections.map((entry) => entry.category)),
  ]
  const visibleCollections = practiceCollections.filter(
    (entry) =>
      (category === 'All areas' || entry.category === category) &&
      `${entry.title} ${entry.category}`
        .toLowerCase()
        .includes(search.trim().toLowerCase())
  )
  const filteredTopics = search.trim() !== '' || category !== 'All areas'
  const displayedCollections =
    showAllTopics || filteredTopics
      ? visibleCollections
      : visibleCollections.slice(0, 6)
  const question = session
    ? getPracticeQuestion(session.ids[session.index]!, session.revision)!
    : null
  const answer = session?.answers[session.index]
  const resultFocus = session?.complete
    ? practiceFocusRecommendations(session)
    : null
  const resultReviews = session?.complete
    ? remediationPacks.filter(
        (pack) =>
          getRemediationRecommendation(pack.id, [
            practiceAttemptRecord(session),
          ]) !== null
      )
    : []

  const change = (patch: Partial<UnifiedPracticeSession>) =>
    setSession((previous) =>
      previous
        ? { ...previous, ...patch, updatedAt: new Date().toISOString() }
        : null
    )
  const chooseCollection = (id: string) => {
    setCollectionId(id)
    if (
      practicePool(id, level, skill).length < 10 &&
      practicePool(id, level, skill).length >= 5
    )
      setCount(5)
    setShowTopics(false)
    setSearch('')
    setCategory('All areas')
    topicButton.current?.focus()
  }
  const start = () => {
    const next = createPracticeSession({
      mode,
      collectionId,
      level,
      count,
      surface,
      ...(skill ? { skill } : {}),
    })
    if (!next) return
    const persisted = savePracticeSession(next)
    focusHeading.current = true
    setSession(next)
    setNotice(
      persisted
        ? ''
        : 'Progress could not be saved. Keep this page open to continue.'
    )
    if (persisted) {
      const href = practiceSessionHref(next)
      // The original quiz entry is a different route. Load the stored session
      // at its canonical address rather than leaving a question on /quiz when
      // a client transition does not commit.
      if (window.location.pathname === '/quiz') window.location.replace(href)
      else router.replace(href, { scroll: false })
    }
  }
  const submit = () => {
    if (!session || !session.selected || answer) return
    const answers = [
      ...session.answers,
      { selected: session.selected, assisted: session.assisted },
    ]
    if (session.mode === 'guided') change({ answers })
    else {
      focusHeading.current = true
      change({
        answers,
        index:
          session.index === session.ids.length - 1
            ? session.index
            : session.index + 1,
        selected: '',
        assisted: false,
        complete: session.index === session.ids.length - 1,
      })
    }
  }
  const next = () => {
    if (!session || !answer) return
    focusHeading.current = true
    change(
      session.index === session.ids.length - 1
        ? { complete: true }
        : { index: session.index + 1, selected: '', assisted: false }
    )
  }
  const setupAgain = () => {
    if (!session) return
    setCollectionId(session.collectionId)
    setMode(session.mode)
    setSkill(session.skill)
    setCount(session.ids.length === 10 ? 10 : 5)
    const nextLevel = session.level === 'unclassified' ? 'all' : session.level
    setLevel(nextLevel)
    setSession(null)
    setReviewFilter('all')
    setNotice('')
    focusHeading.current = true
    router.replace(
      session.surface === 'rapid-rounds'
        ? `/rapid-rounds?count=${session.ids.length}&level=${nextLevel}`
        : `/practice?collection=${encodeURIComponent(session.collectionId)}&mode=${session.mode}&count=${session.ids.length}&level=${nextLevel}${session.skill ? `&skill=${session.skill}` : ''}`,
      { scroll: false }
    )
  }

  return (
    <div
      className="rr-experience unified-practice page-enter"
      data-learning-active={Boolean(session && !session.complete)}
    >
      <p className="eyebrow">
        {rapid ? 'QUICK CLINICAL QUESTIONS' : 'PRACTICE'}
      </p>
      <h1 tabIndex={-1} ref={heading}>
        {session?.complete
          ? 'Your results'
          : session
            ? rapid
              ? 'Rapid Rounds'
              : session.title
            : rapid
              ? 'Rapid Rounds'
              : 'Practice your next decision'}
      </h1>
      {notice ? (
        <p className="practice-notice" role="status">
          {notice}
        </p>
      ) : null}
      {!loaded ? (
        <p>Loading saved practice…</p>
      ) : !session && rapid ? (
        <RapidRoundSetup
          count={count}
          level={level}
          available={pool.length}
          saved={saved}
          onCount={setCount}
          onLevel={setLevel}
          onStart={start}
        />
      ) : !session ? (
        <>
          <p className="intro-copy">
            Focus on a topic or mix your practice. Then choose your feedback
            style and five or ten questions.
          </p>
          <div className="quick-launch">
            <Link className="text-link" href="/practice/review">
              Review plan →
            </Link>
          </div>
          {saved.length ? (
            <section
              className="practice-resume"
              aria-labelledby="practice-resume-title"
            >
              <h2 id="practice-resume-title">Continue practice</h2>
              {saved.slice(0, 3).map((entry) => (
                <Link
                  key={entry.id}
                  className="rr-button-secondary"
                  href={practiceSessionHref(entry)}
                >
                  {clinicalText(entry.title ?? '')} ·{' '}
                  {entry.mode === 'guided' ? 'Guided' : 'Check'} · Question{' '}
                  {entry.index + 1} of {entry.ids.length}
                </Link>
              ))}
            </section>
          ) : null}
          <section className="practice-setup" aria-label="Set up practice">
            {skill && (
              <div className="practice-skill-focus">
                <p>
                  Focus:{' '}
                  <strong>
                    {clinicalText(
                      pillars.find((p) => p.id === skill)!.title ?? ''
                    )}
                  </strong>
                </p>
                <button
                  className="text-link"
                  onClick={() => setSkill(undefined)}
                >
                  Clear skill focus
                </button>
              </div>
            )}
            <fieldset>
              <legend>Topic</legend>
              <div className="practice-topic-selection">
                <div>
                  <span className="practice-topic-label">Selected topic</span>
                  <strong>{collection?.title ?? 'Mixed topics'}</strong>
                  <p>
                    {collection
                      ? 'Every question comes from this topic.'
                      : 'Questions from across all clinical areas.'}
                  </p>
                </div>
                <button
                  ref={topicButton}
                  className="rr-button-secondary"
                  aria-expanded={showTopics}
                  aria-controls="practice-topic-options"
                  onClick={() => setShowTopics(!showTopics)}
                >
                  {showTopics ? 'Done choosing' : 'Change topic'}
                </button>
              </div>
              {showTopics ? (
                <div
                  className="practice-topic-options"
                  id="practice-topic-options"
                >
                  <label className="rr-search">
                    <Search size={18} aria-hidden="true" />
                    <span className="sr-only">Search practice topics</span>
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Find a topic"
                    />
                  </label>
                  <div
                    className="filter-row"
                    aria-label="Filter clinical areas"
                  >
                    {['All areas', ...categories].map((value) => (
                      <button
                        key={value}
                        className={`filter-chip ${category === value ? 'is-active' : ''}`}
                        aria-pressed={category === value}
                        onClick={() => setCategory(value)}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                  <div className="practice-topic-grid">
                    <button
                      className={`practice-topic-card ${collectionId === 'all' ? 'is-selected' : ''}`}
                      aria-pressed={collectionId === 'all'}
                      onClick={() => chooseCollection('all')}
                    >
                      <small>Across clinical areas</small>
                      <strong>Mixed topics</strong>
                      <span>{practiceLibrary.length} questions</span>
                    </button>
                    {displayedCollections.map((entry) => (
                      <button
                        key={entry.id}
                        className={`practice-topic-card ${collectionId === entry.id ? 'is-selected' : ''}`}
                        aria-pressed={collectionId === entry.id}
                        onClick={() => chooseCollection(entry.id)}
                      >
                        <small>{entry.category}</small>
                        <strong>{clinicalText(entry.title ?? '')}</strong>
                        <span>{entry.count} questions</span>
                      </button>
                    ))}
                  </div>
                  {!filteredTopics && visibleCollections.length > 6 ? (
                    <button
                      className="practice-topic-more text-link"
                      aria-expanded={showAllTopics}
                      onClick={() => setShowAllTopics(!showAllTopics)}
                    >
                      {showAllTopics
                        ? 'Show fewer topics'
                        : `View all ${practiceCollections.length} topics`}
                    </button>
                  ) : null}
                  {!visibleCollections.length ? (
                    <p role="status">
                      No topics match. Try a different search or area.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </fieldset>
            <fieldset>
              <legend>Feedback style</legend>
              <div className="practice-mode-grid">
                {(['guided', 'check'] as const).map((value) => (
                  <button
                    key={value}
                    className={`practice-mode ${mode === value ? 'is-selected' : ''}`}
                    aria-pressed={mode === value}
                    onClick={() => setMode(value)}
                  >
                    <strong>{value === 'guided' ? 'Guided' : 'Check'}</strong>
                    <span>
                      {value === 'guided'
                        ? 'Feedback after each answer'
                        : 'Results after the last question'}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend>Questions</legend>
              <div className="filter-row">
                {([5, 10] as const).map((value) => (
                  <button
                    key={value}
                    className={`filter-chip ${count === value ? 'is-active' : ''}`}
                    aria-pressed={count === value}
                    disabled={pool.length < value}
                    onClick={() => setCount(value)}
                  >
                    {value} questions
                  </button>
                ))}
              </div>
            </fieldset>
            <details className="practice-customize">
              <summary>Customize reasoning level</summary>
              <fieldset>
                <legend className="sr-only">Reasoning level</legend>
                <div className="filter-row">
                  {(
                    ['all', 'foundation', 'challenge', 'advanced'] as const
                  ).map((value) => (
                    <button
                      key={value}
                      className={`filter-chip ${level === value ? 'is-active' : ''}`}
                      aria-pressed={level === value}
                      onClick={() => {
                        setLevel(value)
                        if (
                          practicePool(collectionId, value, skill).length <
                            10 &&
                          practicePool(collectionId, value, skill).length >= 5
                        )
                          setCount(5)
                      }}
                    >
                      {value === 'all'
                        ? 'All levels'
                        : value[0]!.toUpperCase() + value.slice(1)}
                    </button>
                  ))}
                </div>
              </fieldset>
              <fieldset>
                <legend>Decision skill</legend>
                <div className="filter-row">
                  <button
                    type="button"
                    className={`filter-chip ${!skill ? 'is-active' : ''}`}
                    aria-pressed={!skill}
                    onClick={() => setSkill(undefined)}
                  >
                    All skills
                  </button>
                  {pillars.map((pillar) => (
                    <button
                      key={pillar.id}
                      type="button"
                      className={`filter-chip ${skill === pillar.id ? 'is-active' : ''}`}
                      aria-pressed={skill === pillar.id}
                      onClick={() => {
                        setSkill(pillar.id)
                        const available = practicePool(
                          collectionId,
                          level,
                          pillar.id
                        ).length
                        if (available >= 5 && available < 10) setCount(5)
                      }}
                    >
                      {clinicalText(pillar.title ?? '')}
                    </button>
                  ))}
                </div>
              </fieldset>
              <p>
                Each topic offers Foundation, Challenge and Advanced questions.
                Levels reflect authored reasoning demands and are not calibrated
                measures of difficulty.
              </p>
            </details>
            <p className="practice-availability" role="status">
              {pool.length} questions available
              {level !== 'all' ? ' at this level' : ''}.
              {pool.length < count
                ? ' Choose all topics or broaden the reasoning level to start.'
                : ''}
            </p>
            {pool.length < count ? (
              <button
                className="text-link"
                onClick={() => {
                  setCollectionId('all')
                  setLevel('all')
                }}
              >
                {skill
                  ? 'Practice this skill across topics and levels'
                  : 'Use all topics and levels'}
              </button>
            ) : null}
            <button
              className="rr-button"
              disabled={pool.length < count}
              onClick={start}
            >
              Start {count}-question{' '}
              {mode === 'guided' ? 'guided practice' : 'check'}{' '}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </section>
          <p className="review-note">
            Draft educational questions · Clinical review pending
          </p>
        </>
      ) : session.complete ? (
        <>
          <p>
            {clinicalText(session.title ?? '')} ·{' '}
            {session.mode === 'guided' ? 'Guided practice' : 'Knowledge check'}{' '}
            · {session.ids.length} questions
          </p>
          <PracticeScore
            noun="questions"
            label={rapid ? 'ROUND SCORE' : 'PRACTICE SCORE'}
            mode={
              session.mode === 'guided'
                ? 'Guided practice'
                : 'Independent practice'
            }
            result={summarizePractice(
              session.answers.map((entry, index) => ({
                correct:
                  entry.selected !== null &&
                  matchesAnswer(
                    getPracticeQuestion(session.ids[index]!, session.revision)!,
                    [entry.selected]
                  ),
                skipped: entry.selected === null,
                assisted: entry.assisted,
              }))
            )}
          />
          <div className={resultStyles.reviewToolbar}>
            <a
              className="rr-button-secondary"
              href="#practice-review-title"
              onClick={() => openResultReview('practice-review-title')}
            >
              Review answers & rationales →
            </a>
          </div>
          <PracticeNextFocus session={session} />
          {!resultFocus?.topics.length && !resultFocus?.skills.length && (
            <ResultNextStep
              title="Your next learning step"
              description="Apply the reasoning to new questions."
              href={
                rapid
                  ? '/rapid-rounds?count=5'
                  : `/practice?collection=${encodeURIComponent(session.collectionId)}&mode=guided&count=5`
              }
              actionLabel={
                rapid ? 'Start another round →' : 'Practice another set →'
              }
            />
          )}
          {resultReviews.length > 0 && (
            <details className={resultStyles.moreOptions}>
              <summary>Focused reviews</summary>
              <div className="learning-optional-review">
                {resultReviews.map((pack) => (
                  <p key={pack.id}>
                    <a href={remediationHref(pack.id)} className="text-link">
                      Review {pack.title.toLowerCase()} →
                    </a>
                  </p>
                ))}
              </div>
            </details>
          )}
          <section
            aria-labelledby="practice-review-title"
            className="practice-review"
          >
            <h2 id="practice-review-title" tabIndex={-1}>
              Question review
            </h2>
            <div className="filter-row" aria-label="Filter question review">
              {(['all', 'incorrect'] as const).map((value) => (
                <button
                  key={value}
                  className={`filter-chip ${reviewFilter === value ? 'is-active' : ''}`}
                  aria-pressed={reviewFilter === value}
                  onClick={() => setReviewFilter(value)}
                >
                  {value === 'all' ? 'All questions' : 'Incorrect only'}
                </button>
              ))}
            </div>
            {session.ids.map((id, index) => {
              const item = getPracticeQuestion(id, session.revision)!
              const response = session.answers[index]!
              const correct =
                response.selected !== null &&
                matchesAnswer(item, [response.selected])
              if (
                reviewFilter === 'incorrect' &&
                (correct || response.selected === null)
              )
                return null
              return (
                <details
                  className="decision-review"
                  key={`${id}:${reviewFilter}`}
                  open={reviewFilter === 'incorrect'}
                >
                  <summary>
                    <span className="decision-review-title">
                      <span className="decision-number">{index + 1}</span>
                      <span>{clinicalText(item.collectionTitle ?? '')}</span>
                    </span>
                    <span
                      className="decision-outcome"
                      data-outcome={
                        response.selected === null
                          ? 'unanswered'
                          : correct
                            ? 'correct'
                            : 'incorrect'
                      }
                    >
                      {response.selected === null
                        ? 'Not answered'
                        : correct
                          ? 'Correct'
                          : 'Incorrect'}
                    </span>
                  </summary>
                  <div className="decision-review-body">
                    <QuestionContext question={item} references={false} />
                    <h3 className="review-question">
                      {clinicalText(item.prompt ?? '')}
                    </h3>
                    {response.selected === null ? (
                      <p>
                        No answer was submitted. This question is excluded from
                        the score.
                      </p>
                    ) : (
                      <QuestionExplanation
                        question={item}
                        selected={[response.selected]}
                      />
                    )}
                    {response.assisted ? (
                      <p className="quiet-label">
                        Reference support used · No points deducted
                      </p>
                    ) : null}
                    <ItemFeedback
                      item={{
                        activity: 'practice',
                        itemId: item.id,
                        revision: session.revision,
                        prompt: item.prompt,
                        patientContext: item.context ?? '',
                        selected:
                          response.selected === null ? [] : [response.selected],
                        phase: 'after',
                      }}
                    />
                  </div>
                </details>
              )
            })}
            {reviewFilter === 'incorrect' &&
            session.answers.every(
              (entry, index) =>
                entry.selected === null ||
                matchesAnswer(
                  getPracticeQuestion(session.ids[index]!, session.revision)!,
                  [entry.selected]
                )
            ) ? (
              <p>No incorrect answers in this attempt.</p>
            ) : null}
          </section>
          <div className="practice-actions">
            <button className="rr-button" onClick={setupAgain}>
              {rapid ? 'Start another round' : 'Start another practice'}
            </button>
            <Link href="/case-room" className="rr-button-secondary">
              {rapid ? 'Try a Case Challenge' : 'Choose a case'}
            </Link>
          </div>
        </>
      ) : question ? (
        <section
          className="practice-question-panel"
          aria-label="Current practice question"
        >
          <div className="question-meta">
            <span>
              {rapid
                ? 'Rapid Round'
                : session.mode === 'guided'
                  ? 'Guided practice'
                  : 'Knowledge check'}
            </span>
            <span>
              Question {session.index + 1} of {session.ids.length}
            </span>
          </div>
          <div
            className="practice-progress"
            role="progressbar"
            aria-label="Questions completed"
            aria-valuemin={0}
            aria-valuemax={session.ids.length}
            aria-valuenow={
              session.mode === 'guided' ? session.answers.length : session.index
            }
          >
            <span
              style={{
                width: `${(session.answers.length / session.ids.length) * 100}%`,
              }}
            />
          </div>
          <p className="quiet-label">
            {clinicalText(question.collectionTitle ?? '')}
          </p>
          <QuestionContext
            question={question}
            references={session.mode === 'guided'}
            onLookup={!answer ? () => change({ assisted: true }) : undefined}
          />
          <fieldset className="scenario-question">
            <legend>
              {session.mode === 'guided' ? (
                <InlineReferenceText
                  text={question.prompt}
                  onLookup={
                    !answer ? () => change({ assisted: true }) : undefined
                  }
                />
              ) : (
                clinicalText(question.prompt)
              )}
            </legend>
            <p>Choose one response.</p>
            <div className="answer-list">
              {orderedOptions(
                question,
                practiceOptionSeed(session.id, session.index)
              ).map((option, index) => (
                <label
                  key={option.id}
                  className={`answer-option ${session.selected === option.id ? 'is-chosen' : ''}`}
                >
                  <input
                    type="radio"
                    name={`practice-${session.id}-${session.index}`}
                    value={option.id}
                    checked={session.selected === option.id}
                    disabled={Boolean(answer)}
                    onChange={() => change({ selected: option.id })}
                  />
                  <span className="answer-letter" aria-hidden="true">
                    {session.selected === option.id
                      ? '✓'
                      : String.fromCharCode(65 + index)}
                  </span>
                  <span>{clinicalText(option.text ?? '')}</span>
                </label>
              ))}
            </div>
          </fieldset>
          {answer ? (
            <>
              <p className="sr-only" role="status">
                Answer saved.{' '}
                {answer.selected === null
                  ? 'Not answered.'
                  : matchesAnswer(question, [answer.selected])
                    ? 'Correct.'
                    : 'Incorrect.'}
              </p>
              {answer.selected === null ? (
                <p>
                  No answer was submitted. This question is excluded from your
                  score.
                </p>
              ) : (
                <QuestionExplanation
                  question={question}
                  selected={[answer.selected]}
                  variant="brief"
                />
              )}
              <button className="rr-button" onClick={next}>
                {session.index === session.ids.length - 1
                  ? 'View results'
                  : 'Next question'}
              </button>
            </>
          ) : (
            <button
              className="rr-button"
              disabled={!session.selected}
              onClick={submit}
            >
              {session.mode === 'check' &&
              session.index === session.ids.length - 1
                ? rapid
                  ? 'Submit round'
                  : 'Submit check'
                : session.mode === 'check'
                  ? 'Save and continue'
                  : 'Submit answer'}
            </button>
          )}
          {session.assisted ? (
            <p className="quiet-label">
              Reference support used for this question.
            </p>
          ) : null}
          <ItemFeedback
            item={{
              activity: 'practice',
              itemId: question.id,
              revision: session.revision,
              prompt: question.prompt,
              patientContext: question.context ?? '',
              selected:
                answer?.selected === null
                  ? []
                  : answer?.selected
                    ? [answer.selected]
                    : session.selected
                      ? [session.selected]
                      : [],
              phase: answer ? 'after' : 'before',
            }}
          />
          {session.mode === 'guided' && answer ? (
            <details className="practice-customize">
              <summary>Question sources & review status</summary>
              <p>Question reference: {question.id}</p>
              <p>
                {question.origin === 'legacy'
                  ? 'Imported practice question'
                  : 'Authored practice question'}{' '}
                · Clinical review pending · Revision {question.revision}
              </p>
              {question.sources.map((source) => (
                <p key={source}>
                  <a
                    href={contentSources[source].url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {contentSources[source].title} ↗
                  </a>
                </p>
              ))}
            </details>
          ) : null}
          <p className="review-note">Time away does not affect your score.</p>
        </section>
      ) : null}
    </div>
  )
}
