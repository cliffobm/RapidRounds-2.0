import { SUPABASE_CONFIG } from '@/lib/env'

const isolatedOrigin = 'https://ztjudfbsvwqnmqqgkknn.supabase.co'
function isolatedReviewOrigin() {
  try {
    const url = new URL(SUPABASE_CONFIG.url)
    return url.origin === isolatedOrigin && url.pathname === '/' &&
      !url.username && !url.password && !url.search && !url.hash
  } catch { return false }
}
export const REVIEW_LEARNING_SYNC_ENABLED =
  process.env.NEXT_PUBLIC_RR_REVIEW_LEARNING_SYNC === 'true' &&
  isolatedReviewOrigin()

export function reviewLearningSyncEnabled() {
  return REVIEW_LEARNING_SYNC_ENABLED &&
    process.env.RR_REVIEW_LEARNING_SYNC === 'true'
}
