export type CheckpointReceipt = { version: number; hash: string }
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
