'use client'
import { useState } from 'react'
import { useChallengeBenchmark } from './ChallengeBenchmarkProvider'
import { useAuth } from '@/store/useAuth'
import {
  challengeAuditCsv,
  fetchChallengeAudit,
} from '@/lib/learning/challenge-benchmark-export'
import { getArchivedChallenge } from '@/lib/learning/challenge-benchmark-catalog'

function download(value: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([value], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export default function ChallengeAuditExport() {
  const capture = useChallengeBenchmark()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const exportHistory = async (format: 'json' | 'csv') => {
    if (busy || !capture.isCurrent()) return
    setBusy(true)
    setNotice('')
    try {
      if (capture.canSync) {
        await capture.sync()
        const result = await fetchChallengeAudit({
          owner: capture.owner,
          activeOwner: () => useAuth.getState().user?.id ?? null,
        })
        const [pending, conflicts] = await Promise.all([
          capture.store.pending(),
          capture.store.conflicts(),
        ])
        if (!capture.isCurrent()) return
        const audit = {
          ...result,
          pendingDeviceOperations: pending.length,
          quarantinedDeviceOperations: conflicts.length,
          syncComplete: pending.length === 0 && conflicts.length === 0,
        }
        download(
          format === 'json'
            ? JSON.stringify(audit, null, 2)
            : challengeAuditCsv(result.rows, audit),
          `rapidrounds-challenge-account.${format}`,
          format === 'json' ? 'application/json' : 'text/csv;charset=utf-8'
        )
        setNotice(
          audit.syncComplete
            ? 'All account pages were exported under one watermark.'
            : 'Account pages exported. Pending or conflicted device evidence remains separate; this is not a fully synchronized record.'
        )
      } else {
        const evidence = await capture.store.listEvidence()
        if (!capture.isCurrent()) return
        download(
          JSON.stringify(
            {
              schemaVersion: 1,
              scope: 'device_challenge_copy',
              accountHistoryComplete: false,
              evidence,
              items: evidence.map((value) =>
                getArchivedChallenge(value.presentation)
              ),
              limitations: [
                'This device copy is not complete account history.',
                'Clinical, key and reasoning-anchor reviews remain pending.',
              ],
            },
            null,
            2
          ),
          'rapidrounds-challenge-device.json',
          'application/json'
        )
        setNotice('Device copy exported. It is not complete account history.')
      }
    } catch (error) {
      if (capture.isCurrent())
        setNotice(
          error instanceof Error
            ? error.message
            : 'History could not be exported. No partial account export was created.'
        )
    } finally {
      if (capture.isCurrent()) setBusy(false)
    }
  }
  return (
    <details className="challenge-audit-export">
      <summary>Challenge history export</summary>
      <p className="quiet-label">
        Your original evidence and versions. Account exports include
        acknowledged records; unsent device evidence remains separate. Clinical
        ratings and longitudinal reports are not available yet.
      </p>
      <button
        className="text-link"
        disabled={busy}
        onClick={() => void exportHistory('json')}
      >
        {capture.canSync
          ? 'Export account challenge history (JSON)'
          : 'Export this device’s challenge copy (JSON)'}
      </button>
      {capture.canSync && (
        <button
          className="text-link"
          disabled={busy}
          onClick={() => void exportHistory('csv')}
        >
          Export account challenge history (CSV)
        </button>
      )}
      {notice && <p role="status">{notice}</p>}
    </details>
  )
}
