import BlueprintRapidRounds from '@/components/learning/BlueprintRapidRounds'
import { rapidRoundRevision } from '@/lib/learning/rapid-rounds-model'
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    case?: string
    resume?: string
    revision?: string
    variant?: string
  }>
}) {
  const params = await searchParams
  return (
    <BlueprintRapidRounds
      key={`${params.resume ?? ''}:${params.case ?? ''}:${params.revision ?? ''}:${params.variant ?? ''}`}
      initialRoundId={params.case ?? ''}
      initialSessionId={params.resume ?? ''}
      initialRevision={params.revision ?? rapidRoundRevision}
      initialVariantId={params.variant ?? ''}
    />
  )
}
