import { signTesterInvitation } from '../lib/tester-invitations'
import { testerEnrollmentCohort } from '../lib/tester-enrollment'
import { safeTesterDestination, TESTER_REVIEW_HOST } from '../lib/tester-access'

/** Run privately with the review server configuration. Never run in CI logs. */
async function main() {
  const argument = (name: string) => {
    const index = process.argv.indexOf(name)
    return index < 0 ? undefined : process.argv[index + 1]
  }
  const days = Number(argument('--days') ?? 14)
  if (!Number.isInteger(days) || days < 1 || days > 30)
    throw new Error('Invalid duration')
  const cohort = testerEnrollmentCohort()
  if (!cohort) throw new Error('Missing cohort')
  const token = await signTesterInvitation({
    cohort,
    expires_at: new Date(Date.now() + days * 86400000).toISOString(),
  })
  const invitation = new URL('/tester-invite', `https://${TESTER_REVIEW_HOST}`)
  invitation.searchParams.set('token', token)
  invitation.searchParams.set(
    'redirectTo',
    safeTesterDestination(argument('--redirectTo'))
  )
  process.stdout.write(invitation.href + '\n')
}
void main().catch(() => {
  process.stderr.write(
    'Invitation not generated. Check the isolated review enrollment configuration and choose 1–30 days.\n'
  )
  process.exitCode = 1
})
