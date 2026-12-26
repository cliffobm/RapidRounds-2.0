import Link from 'next/link'
import { ArrowRight, BookOpen, Layers3, Zap } from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import ContinueLearning from './ContinueLearning'
import { rapidRoundsBrand as brand } from '@/lib/brand'

export default function HomeExperience() {
  return (
    <div className="rr-experience home-experience home-dashboard page-enter">
      <section className="home-brand-strip" aria-label="RapidRounds">
        <div>
          <h1>
            {brand.headline[0]} <em>{brand.headline[1]}</em>
          </h1>
          <p>Clinical judgment. One decision at a time.</p>
        </div>
        <Logo size="sm" showText={false} />
      </section>

      <section className="home-round-launch" aria-labelledby="home-round-title">
        <div className="home-round-copy">
          <span className="eyebrow">
            <Zap size={16} aria-hidden="true" /> YOUR NEXT ROUND
          </span>
          <h2 id="home-round-title">Rapid Rounds</h2>
          <p>Five or ten clinical questions.</p>
        </div>
        <div className="home-round-actions" aria-label="Choose round length">
          <Link
            href="/rapid-rounds?count=5"
            className="rr-button rr-button-mint"
          >
            Start 5 <ArrowRight size={18} aria-hidden="true" />
          </Link>
          <Link href="/rapid-rounds?count=10" className="rr-button-secondary">
            Start 10 <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <details className="home-round-details">
          <summary>How it works</summary>
          <p>
            Choose a level, answer a mixed set, then practice the decisions you
            want to strengthen.
          </p>
        </details>
      </section>

      <ContinueLearning />

      <section className="home-next-steps" aria-label="Build on your round">
        <article className="home-next-card tone-mint">
          <Zap size={25} aria-hidden="true" />
          <h2>Practice</h2>
          <p>Focus on a topic or decision skill.</p>
          <Link href="/practice" className="text-link">
            Choose a focus <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <details className="home-mode-details">
            <summary>Details</summary>
            <p>
              Follow a recommendation from your round or select a topic.
              Explanations help you work through each decision.
            </p>
          </details>
        </article>
        <article className="home-next-card tone-violet">
          <Layers3 size={25} aria-hidden="true" />
          <h2>Case Room</h2>
          <p>Put your reasoning together.</p>
          <Link href="/case-room" className="text-link">
            Choose a case <ArrowRight size={17} aria-hidden="true" />
          </Link>
          <details className="home-mode-details">
            <summary>Details</summary>
            <p>
              Follow a changing client story. Choose explanations after each
              decision or review at the end.
            </p>
          </details>
        </article>
      </section>

      <div className="home-reference-links">
        <Link href="/study" className="text-link">
          <BookOpen size={18} aria-hidden="true" /> Study the why
        </Link>
        <Link href="/progress" className="text-link">
          Your progress <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
      <p className="review-note">
        <Link href="/content-review">Educational review edition</Link> ·
        Clinical review pending. Practice results do not establish clinical
        competence.
      </p>
    </div>
  )
}
