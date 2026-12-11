import 'server-only'
import { feedbackClient, feedbackIdentity } from '@/lib/feedback/server'
import { isAdmittedTester } from '@/lib/tester-enrollment'
import { reviewLearningSyncEnabled } from './review-cloud-flags'

/** Learning access never grants feedback, reviewer, subscription or admin rights. */
export async function learningIdentity() {
  if (!reviewLearningSyncEnabled()) return feedbackIdentity()
  const client = await feedbackClient()
  if (!client) return { client: null, user: null, status: 503 } as const
  const { data: { user }, error } = await client.auth.getUser()
  if (error || !user || user.is_anonymous)
    return { client: null, user: null, status: 401 } as const
  if (!isAdmittedTester(user))
    return { client: null, user: null, status: 403 } as const
  const member = await client.from('rr_learning_members')
    .select('user_id,expires_at').eq('user_id', user.id).maybeSingle()
  if (member.error) return { client: null, user: null, status: 503 } as const
  if (!member.data || (member.data.expires_at &&
    Date.parse(member.data.expires_at) <= Date.now()))
    return { client: null, user: null, status: 403 } as const
  return { client, user, status: 200 } as const
}
