export type CheckpointReceipt = { version: number; hash: string }
export function checkpointLabel(key: string) {
  if (key === 'rr.round-rotation.v1')
    return 'patient selection and shuffle history'
  if (key === 'rr.blueprint.rounds.v1') return 'Rapid Round checkpoints'
  if (key === 'rapidrounds-practice-sessions-v1') return 'focused practice'
  if (key === 'rapidrounds-rapid-response-v1') return 'Rapid Response cases'
  if (key.includes('study')) return 'study activities'
  if (key.includes('evolving')) return 'an evolving case'
  if (key.includes('quick')) return 'a quick check'
  if (key.startsWith('rapidrounds-session-v1:case:'))
    return `the ${key.split(':').pop()!.replace(/-/g, ' ')} case`
  return 'a saved learning activity'
}
export function checkpointHash(raw: string) {
  let hash = 2166136261
  for (let i = 0; i < raw.length; i++)
    hash = Math.imul(hash ^ raw.charCodeAt(i), 16777619)
  return `${raw.length}:${hash >>> 0}`
}
export function checkpointDecision(
  local: string | null,
  remote: string,
  version: number,
  receipt?: CheckpointReceipt
) {
  if (local === null || local === remote) return 'account' as const
  if (receipt?.version === version) return 'device' as const
  if (receipt && checkpointHash(local) === receipt.hash)
    return 'account' as const
  return 'conflict' as const
}
