import { redirect } from 'next/navigation'
import UnifiedPractice from '@/components/learning/UnifiedPractice'
import '../practice.css'
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    case?: string
    resume?: string
    revision?: string
    variant?: string
    session?: string
    count?: string
    level?: string
  }>
}) {
  const params = await searchParams
  // Preserve published patient-encounter links and pinned saved attempts.
  if (params.case || params.resume || params.revision || params.variant) {
    const query = new URLSearchParams()
    for (const key of ['case', 'resume', 'revision', 'variant'] as const)
      if (params[key]) query.set(key, params[key]!.slice(0, 240))
    redirect(`/case-room/encounters?${query}`)
  }
  const level =
    (['foundation', 'challenge', 'advanced'] as const).find(
      (value) => value === params.level
    ) ?? 'challenge'
  return (
    <UnifiedPractice
      key={`round:${params.session ?? ''}:${params.count ?? ''}:${level}`}
      surface="rapid-rounds"
      initialMode="check"
      initialCollection="all"
      initialCount={params.count === '10' ? 10 : 5}
      initialLevel={level}
      initialSessionId={params.session?.slice(0, 100) ?? ''}
    />
  )
}
