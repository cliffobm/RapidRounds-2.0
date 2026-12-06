import {
  challengeOperationSchema,
  type ChallengeOperation,
} from './challenge-benchmark-model'
import { getArchivedChallenge } from './challenge-benchmark-catalog'

export type ChallengeAuditRow = {
  recordType: 'operation' | 'conflict'
  operation?: ChallengeOperation
  conflict?: unknown
  serverSequence: string
  receivedAt: string
  canonicalHash: string
  choiceScores?: unknown[]
}
export async function fetchChallengeAudit(options: {
  owner: string
  activeOwner: () => string | null
  fetch?: typeof fetch
  signal?: AbortSignal
}) {
  const fetcher = options.fetch ?? fetch
  const active = () =>
    options.activeOwner() === options.owner && !options.signal?.aborted
  const rows: ChallengeAuditRow[] = []
  const cursors = new Set<string>()
  let cursor: string | null = null
  let asOf: string | null = null
  for (let page = 0; page < 10_000; page++) {
    if (!active())
      throw Error('The active account changed. No export was created.')
    const query = new URLSearchParams({ limit: '200' })
    if (cursor) query.set('cursor', cursor)
    const response = await fetcher(`/api/challenge-benchmark?${query}`, {
      cache: 'no-store',
      headers: { 'X-RR-Challenge-Owner': options.owner },
      ...(options.signal ? { signal: options.signal } : {}),
    })
    const data = await response.json()
    if (!active())
      throw Error('The active account changed. No export was created.')
    if (
      !response.ok ||
      data.owner !== options.owner ||
      !Array.isArray(data.rows) ||
      typeof data.asOf !== 'string' ||
      !/^\d+$/.test(data.asOf)
    )
      throw Error(
        'Complete account history is unavailable. A partial export was not created.'
      )
    if (asOf !== null && data.asOf !== asOf)
      throw Error('The history watermark changed. Retry the export.')
    asOf = data.asOf
    for (const value of data.rows) {
      if (
        !value ||
        !['operation', 'conflict'].includes(value.recordType) ||
        !/^\d+$/.test(value.serverSequence) ||
        BigInt(value.serverSequence) > BigInt(asOf!) ||
        typeof value.canonicalHash !== 'string'
      )
        throw Error('The account history could not be validated.')
      if (value.recordType === 'operation')
        challengeOperationSchema.parse(value.operation)
      rows.push(value)
    }
    if (data.nextCursor === null)
      return {
        schemaVersion: 1,
        scope: 'account_challenge_capture_audit',
        owner: options.owner,
        asOf: asOf!,
        historyComplete: true,
        generatedAt: new Date().toISOString(),
        rows,
        items: [
          ...new Map(
            rows
              .filter((row) => row.operation && row.operation.type !== 'event')
              .map((row) => {
                const payload = row.operation!.payload
                const item =
                  'itemId' in payload
                    ? getArchivedChallenge(payload)
                    : undefined
                if (!item)
                  throw Error(
                    'A historical item version is unavailable. No complete export was created.'
                  )
                return [
                  `${item.itemId}:${item.contentVersion}:${item.keyVersion}`,
                  item,
                ] as const
              })
          ).values(),
        ],
        limitations: [
          'Clinical/key and rubric/anchor review remain pending.',
          'Faculty ratings, report snapshots and longitudinal aggregate reporting are not implemented in this storage milestone.',
        ],
      }
    if (typeof data.nextCursor !== 'string' || cursors.has(data.nextCursor))
      throw Error(
        'History pagination did not advance. No complete export was created.'
      )
    cursor = data.nextCursor
    cursors.add(data.nextCursor)
  }
  throw Error(
    'This history exceeds the export request limit. No complete export was created.'
  )
}

function csvCell(value: unknown) {
  let text =
    value === null || value === undefined
      ? ''
      : typeof value === 'string'
        ? value
        : JSON.stringify(value)
  if (/^[\u0000-\u0020]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text))
    text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}
export function challengeAuditCsv(
  rows: readonly ChallengeAuditRow[],
  context: {
    asOf?: string
    syncComplete?: boolean
    pendingDeviceOperations?: number
    quarantinedDeviceOperations?: number
  } = {}
): string {
  const headers = [
    'account_watermark',
    'sync_complete',
    'pending_device_operations',
    'quarantined_device_operations',
    'record_type',
    'operation_id',
    'operation_type',
    'presentation_id',
    'item_id',
    'content_version',
    'key_version',
    'source',
    'selected_option_id',
    'cues',
    'explanation',
    'verification',
    'confidence',
    'server_sequence',
    'received_at',
    'canonical_hash',
    'lossless_record_json',
  ]
  const values = rows.map((row) => {
    const op = row.operation
    const p = op?.payload
    const response = op?.type === 'response' ? op.payload : null
    return [
      context.asOf,
      context.syncComplete,
      context.pendingDeviceOperations,
      context.quarantinedDeviceOperations,
      row.recordType,
      op?.id,
      op?.type,
      p?.presentationId,
      p && 'itemId' in p ? p.itemId : null,
      p && 'contentVersion' in p ? p.contentVersion : null,
      p && 'keyVersion' in p ? p.keyVersion : null,
      p && 'source' in p ? p.source : null,
      response?.selectedOptionId,
      ...(['cues', 'explanation', 'verification'] as const).map((key) =>
        response?.rationale[key].status === 'captured'
          ? (response.rationale[key] as { value: string }).value
          : response?.rationale[key].status
      ),
      response?.confidence.status === 'captured'
        ? response.confidence.value
        : response?.confidence.status,
      row.serverSequence,
      row.receivedAt,
      row.canonicalHash,
      row,
    ]
      .map(csvCell)
      .join(',')
  })
  return [headers.map(csvCell).join(','), ...values].join('\r\n')
}
