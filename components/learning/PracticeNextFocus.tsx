import Link from 'next/link'
import { practiceFocusRecommendations } from '@/lib/learning/practice-focus'
import type { UnifiedPracticeSession } from '@/lib/learning/practice-session'
import { ResultNextStep } from './LearningResultSummary'
import styles from './LearningResultSummary.module.css'

export default function PracticeNextFocus({
  session,
}: {
  session: UnifiedPracticeSession
}) {
  const { topics, skills } = practiceFocusRecommendations(session)
  if (!topics.length && !skills.length) return null
  const primary = topics[0] ?? skills[0]!
  const primaryIsTopic = topics.length > 0
  const otherTopics = primaryIsTopic ? topics.slice(1) : topics
  const otherSkills = primaryIsTopic ? skills : skills.slice(1)
  return (
    <ResultNextStep
      title="Your next focus"
      titleId="practice-next-focus-title"
      description={
        <>
          {primary.title} · {primary.correct} of {primary.answered} correct
        </>
      }
      href={primary.href}
      actionLabel={
        <>
          {primaryIsTopic ? 'Practice this topic' : 'Practice this skill'}{' '}
          <span className="sr-only">— {primary.title}</span> →
        </>
      }
    >
      {(otherTopics.length > 0 || otherSkills.length > 0) && (
        <details className={styles.moreOptions}>
          <summary>More practice options</summary>
          <div className="practice-focus-grid">
            {otherTopics.map((topic) => (
              <article
                key={`topic-${topic.id}`}
                className="practice-focus-card"
              >
                <span className="quiet-label">Topic</span>
                <h3>{topic.title}</h3>
                <p>
                  {topic.correct} of {topic.answered} correct in this set
                </p>
                <Link className="text-link" href={topic.href}>
                  Practice this topic{' '}
                  <span className="sr-only">— {topic.title}</span> →
                </Link>
              </article>
            ))}
            {otherSkills.map((skill) => (
              <article
                key={`skill-${skill.id}`}
                className="practice-focus-card"
              >
                <span className="quiet-label">Decision skill</span>
                <h3>{skill.title}</h3>
                {skill.mixedLevels && (
                  <p className="quiet-label">Mixed levels</p>
                )}
                <p>
                  {skill.correct} of {skill.answered} correct in this set
                </p>
                <Link className="text-link" href={skill.href}>
                  Practice this skill{' '}
                  <span className="sr-only">
                    — {skill.title}
                    {skill.mixedLevels ? ', mixed levels' : ''}
                  </span>{' '}
                  →
                </Link>
              </article>
            ))}
          </div>
        </details>
      )}
      <details className={styles.moreOptions}>
        <summary>How these suggestions work</summary>
        <p>
          Suggestions follow missed answers in this set, not a competency grade.
          Guided and independent attempts remain separate.
        </p>
      </details>
    </ResultNextStep>
  )
}
