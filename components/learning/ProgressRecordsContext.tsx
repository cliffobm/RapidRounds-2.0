'use client'
import { createContext, useContext } from 'react'
import type { AttemptRecord } from '@/lib/learning/attempt-history'
import type { ProgressSnapshot } from '@/lib/learning/progress'

export type ProgressRecords = {
  owner: string | null
  snapshot: ProgressSnapshot
  allAttempts: AttemptRecord[]
  loaded: boolean
  historyBusy: boolean
  historyEnd: boolean
  historyNotice: string
  loadEarlier: () => Promise<void>
  exportProgress: () => Promise<void>
  exportNotice: string
  owns: () => boolean
}
export const ProgressRecordsContext = createContext<ProgressRecords | null>(
  null
)
export const useOptionalProgressRecords = () =>
  useContext(ProgressRecordsContext)
export function useProgressRecords() {
  const records = useOptionalProgressRecords()
  if (!records)
    throw new Error(
      'Progress records are unavailable outside the learning workspace'
    )
  return records
}
