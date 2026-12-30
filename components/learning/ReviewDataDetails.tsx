import { CHALLENGE_BENCHMARK_ENABLED } from '@/lib/learning/challenge-benchmark-flags'

/** Safe before sign-in: describes boundaries without claiming an active account. */
export default function ReviewDataDetails() {
  return (
    <details>
      <summary>About your review data</summary>
      <p>
        Your sign-in email and optional registration name belong to your
        account. When account saving is available, learning responses, scores,
        supported checkpoints and recovery copies are stored to let you resume
        and review your practice. The browser also keeps a working copy and
        pending updates. Check the saving status before clearing browser data.
      </p>
      <p>
        Learning history is tied to the signed-in account. Authorized service
        administrators operate the review infrastructure. Learning access does
        not grant access to another tester’s history, feedback membership or
        clinical-review approval. Do not enter identifiable client information.
      </p>
      <p>
        {CHALLENGE_BENCHMARK_ENABLED
          ? 'Challenge capture has a separate gate and saving status; ordinary account progress does not establish that a challenge record was accepted.'
          : 'Challenge/benchmark capture is disabled in this build. Account progress saving does not enable it.'}
      </p>
      <p>
        This pilot has no published fixed retention period or self-service
        account deletion. Contact the organizer who sent your invitation to
        confirm retention or request removal of account learning records and
        identity. Use that existing private contact route; do not send a
        password, invitation link or client details. Ask for confirmation of
        what was removed. Signing out, clearing browser data and exporting are
        not account deletion.
      </p>
    </details>
  )
}
