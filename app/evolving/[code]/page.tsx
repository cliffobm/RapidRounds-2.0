import { notFound } from 'next/navigation'
import { evolvingCases } from '@/lib/learning/evolving-content'
import EvolvingCaseExperience from '@/components/learning/EvolvingCases'
import ClinicalCaseExperience from '@/components/learning/ClinicalCaseExperience'
import { allClinicalCases } from '@/lib/learning/case-room'
export default async function Page({
  params,
}: {
  params: Promise<{ code: string }>
}) {
  const { code } = await params
  const clinical = allClinicalCases.find((item) => item.id === code)
  if (clinical)
    return <ClinicalCaseExperience key={clinical.id} story={clinical} />
  const story = evolvingCases.find((item) => item.id === code)
  if (!story) notFound()
  return <EvolvingCaseExperience key={story.id} story={story} />
}
