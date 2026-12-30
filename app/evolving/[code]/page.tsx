import { notFound } from 'next/navigation'
import { evolvingCases } from '@/lib/learning/evolving-content'
import EvolvingCaseExperience from '@/components/learning/EvolvingCases'
import ClinicalCaseExperience from '@/components/learning/ClinicalCaseExperience'
import { resolveClinicalCase } from '@/lib/learning/case-room'
import { reviewPackIdSchema } from '@/lib/learning/review-cloud-contract'
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>
  searchParams: Promise<{
    revision?: string
    afterReview?: string
    attempt?: string
  }>
}) {
  const { code } = await params
  const { revision, afterReview, attempt } = await searchParams
  if (
    attempt !== undefined &&
    (typeof attempt !== 'string' || !attempt.length || attempt.length > 240)
  )
    notFound()
  const review = reviewPackIdSchema.safeParse(afterReview)
  const clinical = resolveClinicalCase(code, revision)
  if (clinical)
    return (
      <ClinicalCaseExperience
        key={`${clinical.id}:${clinical.revision}`}
        story={clinical}
        latestRevision={resolveClinicalCase(code)?.revision}
        afterReview={review.success ? review.data : undefined}
        attemptId={attempt}
      />
    )
  if (revision || attempt !== undefined) notFound()
  const story = evolvingCases.find((item) => item.id === code)
  if (!story) notFound()
  return <EvolvingCaseExperience key={story.id} story={story} />
}
