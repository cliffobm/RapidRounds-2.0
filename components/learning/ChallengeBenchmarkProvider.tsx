'use client'

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useAuth } from '@/store/useAuth'
import { CHALLENGE_BENCHMARK_ENABLED } from '@/lib/learning/challenge-benchmark-flags'
import { ChallengeBenchmarkStore } from '@/lib/learning/challenge-benchmark-store'
import { flushChallengeOutbox } from '@/lib/learning/challenge-benchmark-sync'

type Context = {
  owner: string
  store: ChallengeBenchmarkStore
  canSync: boolean
  generation: number
  notice: string
  changed: () => void
  sync: () => Promise<void>
  isCurrent: () => boolean
}
const CaptureContext = createContext<Context | null>(null)
export const useChallengeBenchmark = () => {
  const value = useContext(CaptureContext)
  if (!value) throw Error('Challenge capture is not enabled')
  return value
}

function OwnerJournal({
  owner,
  children,
}: {
  owner: string
  children: ReactNode
}) {
  const store = useMemo(() => new ChallengeBenchmarkStore(owner), [owner])
  const [generation, setGeneration] = useState(0)
  const [notice, setNotice] = useState('')
  const busy = useRef(false)
  const active = useRef(true)
  const controller = useRef(new AbortController())
  const currentOwner = () => useAuth.getState().user?.id ?? 'device'
  const isCurrent = () => active.current && currentOwner() === owner
  const sync = async () => {
    if (owner === 'device' || busy.current || !isCurrent()) return
    busy.current = true
    try {
      const result = await flushChallengeOutbox(store, {
        activeOwner: currentOwner,
        signal: controller.current.signal,
      })
      if (!isCurrent()) return
      setNotice(
        result.notice ??
          (result.state === 'conflict'
            ? 'A different original record was saved by another device. Both candidates are retained for review.'
            : '')
      )
      setGeneration((value) => value + 1)
    } finally {
      busy.current = false
    }
  }
  const syncRef = useRef(sync)
  syncRef.current = sync
  useEffect(() => {
    active.current = true
    controller.current = new AbortController()
    const online = () => void syncRef.current()
    const interval = window.setInterval(online, 2500)
    window.addEventListener('online', online)
    void syncRef.current()
    return () => {
      active.current = false
      controller.current.abort()
      window.clearInterval(interval)
      window.removeEventListener('online', online)
      void store.close()
    }
  }, [store])
  return (
    <CaptureContext.Provider
      value={{
        owner,
        store,
        canSync: owner !== 'device',
        generation,
        notice,
        sync,
        isCurrent,
        changed: () => {
          if (!isCurrent()) return
          setGeneration((value) => value + 1)
          void syncRef.current()
        },
      }}
    >
      {children}
    </CaptureContext.Provider>
  )
}

export default function ChallengeBenchmarkProvider({
  children,
}: {
  children: ReactNode
}) {
  const owner = useAuth((state) => state.user?.id) ?? 'device'
  if (!CHALLENGE_BENCHMARK_ENABLED) return <>{children}</>
  return (
    <OwnerJournal key={owner} owner={owner}>
      {children}
    </OwnerJournal>
  )
}
