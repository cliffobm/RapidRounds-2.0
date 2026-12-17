import Link from 'next/link'
import { practiceFocusRecommendations } from '@/lib/learning/practice-focus'
import type { UnifiedPracticeSession } from '@/lib/learning/practice-session'

export default function PracticeNextFocus({
  session,
}: {
  session: UnifiedPracticeSession
}) {
  const { topics, skills } = practiceFocusRecommendations(session)
  if (!topics.length && !skills.length) return null
  return (
    <section
      className="practice-next-focus"
      aria-labelledby="practice-next-focus-title"
    >
      <h2 id="practice-next-focus-title">Your next focus</h2>
      <p>Revisit decisions from this set.</p>
      <div className="practice-focus-grid">
        {topics.map((topic) => (
          <article key={`topic-${topic.id}`} className="practice-focus-card">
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
        {skills.map((skill) => (
          <article key={`skill-${skill.id}`} className="practice-focus-card">
            <span className="quiet-label">Decision skill</span>
            <h3>{skill.title}</h3>
            {skill.mixedLevels && <p className="quiet-label">Mixed levels</p>}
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
      <details>
        <summary>How these suggestions work</summary>
        <p>
          Suggestions follow missed answers in this set. A short round does not
          establish a topic weakness or clinical competence. Repeated guided
          practice is kept separate from independent evidence.
        </p>
      </details>
    </section>
  )
}
