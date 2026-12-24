'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { usePathname, useSearchParams } from 'next/navigation'
import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle,
} from '@headlessui/react'
import { useAuth } from '@/store/useAuth'
import { usePreferences } from '@/components/settings/PreferencesProvider'
import { brandIntroVisits } from '@/lib/brand-intro'
import styles from './BrandIntroduction.module.css'

type Presentation = { owner: string | null; replay: boolean }

/** Owns only the brand overlay; Home and its saved learning state stay mounted. */
export default function BrandIntroduction() {
  const pathname = usePathname()
  const query = useSearchParams().toString()
  const owner = useAuth((state) => state.user?.id ?? null)
  const loading = useAuth((state) => state.loading)
  const { ready, motionReduced } = usePreferences()
  const [presentation, setPresentation] = useState<Presentation | null>(null)
  const replayHandled = useRef(false)
  const returnFocus = useRef(false)
  const skip = useRef<HTMLButtonElement>(null)
  const video = useRef<HTMLVideoElement>(null)

  const finish = useCallback(() => {
    setPresentation(null)
    returnFocus.current = true
    const url = new URL(window.location.href)
    if (
      url.pathname === '/home' &&
      url.searchParams.get('intro') === 'replay'
    ) {
      url.searchParams.delete('intro')
      // Let Next update its query subscribers and reattach its own navigation
      // markers. Passing those markers back makes Next bypass that update.
      const historyState = { ...window.history.state }
      delete historyState.__NA
      delete historyState._N
      window.history.replaceState(
        historyState,
        '',
        url.pathname + url.search + url.hash
      )
    }
  }, [])

  useEffect(() => {
    if (pathname !== '/home' || loading || !ready) {
      setPresentation(null)
      replayHandled.current = false
      return
    }
    setPresentation((previous) =>
      previous && previous.owner !== owner ? null : previous
    )
    const replay = new URLSearchParams(query).get('intro') === 'replay'
    if (!replay) replayHandled.current = false
    if (replay && !replayHandled.current) {
      replayHandled.current = true
      if (owner) brandIntroVisits.remember(owner)
      setPresentation({ owner, replay: true })
      return
    }
    if (owner && !brandIntroVisits.hasSeen(owner)) {
      // Reduced-motion learners enter Home immediately and are not prompted later.
      if (motionReduced) brandIntroVisits.remember(owner)
      else setPresentation({ owner, replay: false })
    }
  }, [pathname, query, owner, loading, ready, motionReduced])

  const active =
    pathname === '/home' && ready && !loading && presentation?.owner === owner
      ? presentation
      : null

  useEffect(() => {
    if (!active) return
    // Record a committed presentation, not a candidate discarded while account
    // progress is still mounting. Home must actually receive its introduction.
    if (active.owner) brandIntroVisits.remember(active.owner)
    if (motionReduced) {
      if (!active.replay) finish()
      return
    }
    const movie = video.current
    let cancelled = false
    const timeout = window.setTimeout(finish, 7000)
    try {
      const playback = movie?.play()
      if (playback)
        void playback.catch(() => {
          if (!cancelled) finish()
        })
    } catch {
      finish()
    }
    return () => {
      cancelled = true
      window.clearTimeout(timeout)
      movie?.pause()
    }
  }, [active, motionReduced, finish])

  useEffect(() => {
    if (presentation || !returnFocus.current || pathname !== '/home') return
    returnFocus.current = false
    const frame = window.requestAnimationFrame(() => {
      const heading = document.querySelector<HTMLElement>('#main-content h1')
      if (heading) {
        heading.tabIndex = -1
        heading.focus()
      }
    })
    return () => window.cancelAnimationFrame(frame)
  }, [presentation, pathname])

  if (!active) return null
  return (
    <Dialog open onClose={finish} initialFocus={skip} className={styles.dialog}>
      <DialogBackdrop className={styles.backdrop} />
      <div className={styles.viewport}>
        <DialogPanel className={styles.panel}>
          <div className={styles.topline}>
            <span className={styles.kicker}>RAPIDROUNDS</span>
            <button
              ref={skip}
              type="button"
              className={styles.skip}
              onClick={finish}
            >
              {motionReduced ? 'Continue to Home' : 'Skip introduction'}
            </button>
          </div>
          <DialogTitle className={styles.title}>
            RapidRounds introduction
          </DialogTitle>
          <div className={styles.media}>
            {motionReduced ? (
              <Image
                src="/brand/rapidrounds-metallic-soft.webp"
                alt="Original RapidRounds metallic logo"
                width={600}
                height={600}
                sizes="(max-width: 600px) 86vw, 420px"
                priority
              />
            ) : (
              <video
                ref={video}
                src="/brand/rapidrounds-intro.mp4"
                poster="/brand/rapidrounds-metallic-soft.webp"
                autoPlay
                muted
                playsInline
                preload="auto"
                onEnded={finish}
                onError={finish}
                aria-label="Original RapidRounds animated logo"
              />
            )}
          </div>
          <p className={styles.promise}>
            See More. <span>Miss Less.</span>
          </p>
          <p className={styles.signoff}>THINK CLEAR. ACT READY.</p>
          {motionReduced && (
            <p className={styles.note}>Still logo · reduced motion enabled</p>
          )}
        </DialogPanel>
      </div>
    </Dialog>
  )
}
