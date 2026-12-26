'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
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

type Presentation = { owner: string | null; replay: boolean; sequence: number }
const LOGO_SRC = '/brand/rapidrounds-intro-clean.png'
const INTRO_DURATION = 2200
const LOAD_WATCHDOG = 5000
const clamp = (value: number) => Math.min(1, Math.max(0, value))
const progress = (time: number, start: number, end: number) =>
  clamp((time - start) / (end - start))
const smooth = (value: number) => value * value * (3 - 2 * value)
const easeOut = (value: number) => 1 - Math.pow(1 - value, 3)

/** Direct style updates keep animation frames isolated from Home and React state. */
function drawFrame(element: HTMLDivElement, time: number, still = false) {
  const form = still ? 1 : easeOut(progress(time, 0, 700))
  const glint = progress(time, 1250, 1700)
  const values = {
    '--rr-logo-opacity': form,
    '--rr-logo-scale': 0.96 + 0.04 * form,
    '--rr-logo-offset': `${4 * (1 - form)}px`,
    '--rr-logo-blur': `${4 * (1 - form)}px`,
    '--rr-tagline-opacity': still ? 1 : easeOut(progress(time, 300, 700)),
    '--rr-ecg-offset': 1 - smooth(progress(time, 650, 1250)),
    '--rr-ecg-opacity': still
      ? 0
      : smooth(progress(time, 630, 700)) *
        (1 - smooth(progress(time, 1280, 1500))),
    '--rr-glint-opacity':
      !still && time >= 1250 && time <= 1700
        ? 0.26 * Math.sin(Math.PI * glint)
        : 0,
    '--rr-glint-position': `${100 * (1 - glint)}%`,
    '--rr-welcome-opacity': still
      ? 1
      : 1 - smooth(progress(time, 1950, INTRO_DURATION)),
  }
  for (const [name, value] of Object.entries(values))
    element.style.setProperty(name, String(value))
}

/** Owns only the brand overlay; Home and its saved learning state stay mounted. */
export default function BrandIntroduction() {
  const pathname = usePathname()
  const query = useSearchParams().toString()
  const owner = useAuth((state) => state.user?.id ?? null)
  const loading = useAuth((state) => state.loading)
  const { ready, motionReduced } = usePreferences()
  const [presentation, setPresentation] = useState<Presentation | null>(null)
  const [assetReady, setAssetReady] = useState<Presentation | null>(null)
  const sequence = useRef(0)
  const replayHandled = useRef(false)
  const returnFocus = useRef(false)
  const skip = useRef<HTMLButtonElement>(null)
  const motion = useRef<HTMLDivElement>(null)
  const mounted = useRef(true)
  const lifecycle = useRef(0)

  const finish = useCallback(() => {
    if (!mounted.current) return
    setPresentation(null)
    returnFocus.current = true
    const url = new URL(window.location.href)
    if (
      url.pathname === '/home' &&
      url.searchParams.get('intro') === 'replay'
    ) {
      url.searchParams.delete('intro')
      // Let Next update its query subscribers and reattach navigation markers.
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
    const open = (replay: boolean) => {
      setAssetReady(null)
      setPresentation({ owner, replay, sequence: ++sequence.current })
    }
    const replay = new URLSearchParams(query).get('intro') === 'replay'
    if (!replay) replayHandled.current = false
    if (replay && !replayHandled.current) {
      replayHandled.current = true
      open(true)
      return
    }
    if (owner && !brandIntroVisits.hasSeen(owner)) {
      // Reduced-motion learners enter Home immediately and are not prompted later.
      if (motionReduced) brandIntroVisits.remember(owner)
      else open(false)
    }
  }, [pathname, query, owner, loading, ready, motionReduced])

  const active =
    pathname === '/home' && ready && !loading && presentation?.owner === owner
      ? presentation
      : null
  const activeRef = useRef(active)
  activeRef.current = active

  useEffect(() => {
    mounted.current = true
    lifecycle.current += 1
    activeRef.current = active
    return () => {
      mounted.current = false
      lifecycle.current += 1
      activeRef.current = null
    }
    // A new effect generation also invalidates work from Strict Mode cleanup.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!active) return
    // Remember committed presentations, never candidates discarded by hydration.
    if (active.owner) brandIntroVisits.remember(active.owner)
    if (motionReduced) {
      if (!active.replay) finish()
      else if (motion.current) drawFrame(motion.current, 0, true)
      return
    }
    const run = active
    let cancelled = false
    const watchdog = window.setTimeout(() => {
      if (!cancelled && activeRef.current === run) finish()
    }, LOAD_WATCHDOG)
    return () => {
      cancelled = true
      window.clearTimeout(watchdog)
    }
  }, [active, motionReduced, finish])

  useEffect(() => {
    if (!active || motionReduced || assetReady !== active || !motion.current)
      return
    const run = active
    const element = motion.current
    const started = performance.now()
    let cancelled = false
    let completed = false
    let frame = 0
    const complete = () => {
      if (cancelled || completed || activeRef.current !== run) return
      completed = true
      finish()
    }
    const tick = (now: number) => {
      if (cancelled || completed || activeRef.current !== run) return
      const elapsed = Math.max(0, now - started)
      drawFrame(element, Math.min(elapsed, INTRO_DURATION))
      if (elapsed >= INTRO_DURATION) complete()
      else frame = window.requestAnimationFrame(tick)
    }
    drawFrame(element, 0)
    frame = window.requestAnimationFrame(tick)
    // Completion does not depend on CSS animation events or an active rAF loop.
    const completion = window.setTimeout(complete, INTRO_DURATION)
    return () => {
      cancelled = true
      window.cancelAnimationFrame(frame)
      window.clearTimeout(completion)
    }
  }, [active, assetReady, motionReduced, finish])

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
  const run = active
  const phase = motionReduced
    ? 'still'
    : assetReady === active
      ? 'playing'
      : 'loading'
  return (
    <Dialog open onClose={finish} initialFocus={skip} className={styles.dialog}>
      <div
        key={active.sequence}
        ref={motion}
        className={styles.motion}
        data-testid="brand-intro-motion"
        data-phase={phase}
        data-duration-ms={INTRO_DURATION}
      >
        <DialogBackdrop className={styles.backdrop} />
        <div className={styles.viewport}>
          <DialogPanel className={styles.panel}>
            <button
              ref={skip}
              type="button"
              className={styles.skip}
              onClick={finish}
            >
              {motionReduced ? 'Continue to Home' : 'Skip introduction'}
            </button>
            <DialogTitle className={styles.title}>
              RapidRounds introduction
            </DialogTitle>
            <div className={styles.brandStage}>
              <div className={styles.logoWell}>
                <div className={styles.logoReveal}>
                  <img
                    data-testid="brand-intro-logo"
                    className={styles.logo}
                    src={LOGO_SRC}
                    alt="RapidRounds metallic RR logo"
                    width={1254}
                    height={1254}
                    loading="eager"
                    decoding="async"
                    onLoad={(event) => {
                      const image = event.currentTarget
                      const generation = lifecycle.current
                      const owns = () =>
                        mounted.current &&
                        lifecycle.current === generation &&
                        activeRef.current === run
                      const failed = () => {
                        if (owns()) finish()
                      }
                      if (!image.naturalWidth) {
                        failed()
                        return
                      }
                      const loaded = () => {
                        if (owns()) setAssetReady(run)
                      }
                      try {
                        if (typeof image.decode === 'function')
                          void image.decode().then(loaded, failed)
                        else loaded()
                      } catch {
                        failed()
                      }
                    }}
                    onError={() => {
                      if (mounted.current && activeRef.current === run) finish()
                    }}
                  />
                  <div
                    data-testid="brand-intro-glint"
                    className={styles.glint}
                    aria-hidden="true"
                  />
                </div>
                <svg
                  data-testid="brand-intro-ecg"
                  className={styles.ecg}
                  viewBox="0 0 320 100"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path
                    data-testid="brand-intro-ecg-path"
                    pathLength={1}
                    d="M0 52 H80 Q89 52 94 47 Q98 44 103 49 L108 52 H128 L138 58 L146 23 L156 82 L165 52 H189 Q202 34 216 52 H320"
                  />
                </svg>
              </div>
              <p className={styles.promise}>
                See More. <span>Miss Less.</span>
              </p>
              {motionReduced && (
                <p className={styles.note}>
                  Still logo · reduced motion enabled
                </p>
              )}
            </div>
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  )
}
