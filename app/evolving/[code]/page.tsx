import { notFound } from 'next/navigation'
import { evolvingCases } from '@/lib/learning/evolving-content'
import EvolvingCaseExperience from '@/components/learning/EvolvingCases'
import ClinicalCaseExperience from '@/components/learning/ClinicalCaseExperience'
import { resolveClinicalCase } from '@/lib/learning/case-room'
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>
  searchParams: Promise<{ revision?: string }>
}) {
  const { code } = await params
  const { revision } = await searchParams
  const clinical = resolveClinicalCase(code, revision)
  if (clinical)
    return (
      <ClinicalCaseExperience
        key={`${clinical.id}:${clinical.revision}`}
        story={clinical}
        latestRevision={resolveClinicalCase(code)?.revision}
      />
    )
  if (revision) notFound()
  const story = evolvingCases.find((item) => item.id === code)
  if (!story) notFound()
  return <EvolvingCaseExperience key={story.id} story={story} />
}
