export type LearningSavingState =
  | 'device'
  | 'loading'
  | 'saving'
  | 'saved'
  | 'offline'
  | 'conflict'

/** Describe the live delivery state, not just whether cloud saving was built in. */
export function learningSavingExplanation({
  state,
  reviewState,
  needsAttention = false,
}: {
  state: LearningSavingState
  reviewState: LearningSavingState
  needsAttention?: boolean
}) {
  if (state === 'device')
    return 'New work in this session is saved on this device only. It will not automatically appear in another browser. Check account saving before switching devices.'
  if (state === 'loading')
    return 'Account progress is loading. Wait for the saving status before assuming that work from another device is available here.'
  if (state === 'conflict')
    return 'This device and your account have different saved work. Open Your data to choose which work to continue; do not assume the versions have merged.'
  if (state === 'offline')
    return 'Account saving is unavailable. Pending changes are kept on this device. Reconnect and retry account saving before switching devices or clearing browser data.'
  if (state === 'saving')
    return 'Changes are being sent to your account. Keep this browser open until the status confirms saving; pending work still depends on this device.'
  if (needsAttention)
    return 'Account saving is connected, but some records need attention. Review the notices in Your data before switching devices or clearing browser data.'
  if (reviewState === 'device')
    return 'Supported learning results and checkpoints are saved to your account. Focused reviews currently remain on this device. Use the same account and review website address to retrieve account progress.'
  if (reviewState !== 'saved')
    return 'Ordinary learning progress is saved to your account, but focused reviews have not finished syncing. Review their saving status in Your data before switching devices or clearing browser data.'
  return 'Supported learning results, checkpoints and focused reviews are saved to your account. Use the same account and review website address to continue on another device.'
}
