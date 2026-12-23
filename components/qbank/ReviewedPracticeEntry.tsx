'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { BankKey } from '@/qbank/banks'
import { useAuth } from '@/store/useAuth'
import {
  currentLearnerScope,
  learningDataEvent,
  learningStorage,
} from '@/lib/learning/storage'
import { learningStoragePrefix } from '@/lib/learning/sessions'
import { readLegacyPracticeSession } from '@/lib/learning/legacy-sessions'
import UnifiedPractice from '@/components/learning/UnifiedPractice'
import LegacyPractice from './PracticeExperience'

/** Fresh links use reviewed questions; saved editions retain their original keys. */
export default function ReviewedPracticeEntry({
  initialBank = '',
}: {
  initialBank?: BankKey | ''
}) {
  const owner = useAuth((state) => state.user?.id ?? null)
  if (!initialBank) return <UnifiedPractice />
  return (
    <ScopedPracticeEntry
      key={`${owner ?? 'device'}:${initialBank}`}
      bank={initialBank}
      owner={owner}
    />
  )
}

function ScopedPracticeEntry({
  bank,
  owner,
}: {
  bank: BankKey
  owner: string | null
}) {
  const [edition, setEdition] = useState<'loading' | 'saved' | 'current'>(
    'loading'
  )
  const [recovery, setRecovery] = useState(false)
  useEffect(() => {
    let resolved = false
    const read = () => {
      if (resolved || currentLearnerScope() !== owner) return
      try {
        const raw = learningStorage.getItem(
          learningStoragePrefix + `practice:${bank}`
        )
        const saved = readLegacyPracticeSession(raw, bank)
        setRecovery(raw !== null && !saved)
        setEdition(saved ? 'saved' : 'current')
      } catch {
        setRecovery(true)
        setEdition('current')
      }
      // Late cloud events must not replace a round already started here.
      resolved = true
    }
    read()
    window.addEventListener(learningDataEvent, read)
    return () => window.removeEventListener(learningDataEvent, read)
  }, [bank, owner])

  if (edition === 'loading') return <p role="status">Preparing practice…</p>
  return (
    <>
      {edition === 'saved' ? (
        <aside className="rr-experience" aria-label="Saved question edition">
          <p className="quiet-label">
            Saved edition · Your original answers are kept.
          </p>
          <button className="text-link" onClick={() => setEdition('current')}>
            Use updated questions →
          </button>
        </aside>
      ) : recovery ? (
        <aside className="rr-experience" role="status">
          Saved work needs recovery.{' '}
          <Link href="/settings/data">Open Your data →</Link>
        </aside>
      ) : null}
      {edition === 'saved' ? (
        <LegacyPractice initialBank={bank} />
      ) : (
        <UnifiedPractice
          initialCollection={bank}
          initialMode="guided"
          initialCount={5}
        />
      )}
    </>
  )
}
