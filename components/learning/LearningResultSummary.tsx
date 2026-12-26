'use client'

import type { ReactNode, Ref } from 'react'
import styles from './LearningResultSummary.module.css'

export type ResultStat = { label: string; value: ReactNode }

/** Presentation only: callers supply their existing score and next destination. */
export default function LearningResultSummary({
  percentage,
  label = 'Practice score',
  detail,
  stats = [],
  mode,
  children,
  headingRef,
  headingLevel = 2,
  ariaLabel = 'Practice result',
  className = '',
}: {
  percentage: number | null
  label?: string
  detail: ReactNode
  stats?: ResultStat[]
  mode?: string
  children?: ReactNode
  headingRef?: Ref<HTMLHeadingElement>
  headingLevel?: 1 | 2 | 3
  ariaLabel?: string
  className?: string
}) {
  const Heading = headingLevel === 1 ? 'h1' : headingLevel === 3 ? 'h3' : 'h2'
  return (
    <section
      className={`${styles.summary} ${className}`}
      aria-label={ariaLabel}
    >
      <div className={styles.scoreRow}>
        <div className={styles.scoreMain}>
          {mode && <p className={styles.mode}>{mode}</p>}
          <Heading
            ref={headingRef}
            tabIndex={headingRef ? -1 : undefined}
            className={styles.heading}
          >
            <span
              className={`${styles.value} practice-score-value`}
              data-empty={percentage === null ? true : undefined}
            >
              {percentage === null ? 'No scored decisions' : `${percentage}%`}
            </span>
            <span className="sr-only"> · </span>
            <span className={styles.label}>{label}</span>
          </Heading>
          <p className={styles.detail}>{detail}</p>
        </div>
        {stats.length > 0 && (
          <dl className={styles.stats}>
            {stats.map((stat) => (
              <div key={stat.label}>
                <dt>{stat.label}</dt>
                <dd>{stat.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {children}
    </section>
  )
}

export function ResultNextStep({
  title,
  description,
  href,
  actionLabel,
  children,
  titleId,
}: {
  title: string
  description?: ReactNode
  href: string
  actionLabel: ReactNode
  children?: ReactNode
  titleId?: string
}) {
  return (
    <section
      className={styles.next}
      aria-labelledby={titleId}
      aria-label={titleId ? undefined : title}
    >
      <div className={styles.nextHeading}>
        <span className={styles.nextIcon} aria-hidden="true">
          ↗
        </span>
        <div>
          <h2 id={titleId}>{title}</h2>
          {description && <p>{description}</p>}
        </div>
      </div>
      <a className="rr-button rr-button-mint" href={href}>
        {actionLabel}
      </a>
      {children}
    </section>
  )
}

/** A result link opens its disclosure before the browser follows the anchor. */
export function openResultReview(id: string) {
  const target = document.getElementById(id)
  if (!target) return
  for (
    let parent: HTMLElement | null = target;
    parent;
    parent = parent.parentElement
  ) {
    if (parent instanceof HTMLDetailsElement) parent.open = true
  }
  const focus =
    target instanceof HTMLDetailsElement
      ? target.querySelector('summary')
      : target
  if (focus instanceof HTMLElement) focus.focus({ preventScroll: true })
}
