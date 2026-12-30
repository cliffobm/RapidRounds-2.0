'use client'
import { lazy, Suspense, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
const RecordsProvider = lazy(() => import('./ProgressRecordsProvider'))

/** Keep the same account record set while moving between learning-record pages.
 * Other app routes do not load or subscribe to this workspace. */
export default function ProgressRecordsBoundary({
  children,
}: {
  children: ReactNode
}) {
  const pathname = usePathname()
  const active =
    pathname === '/progress' ||
    pathname?.startsWith('/progress/') ||
    pathname === '/practice/review' ||
    pathname === '/settings/data'
  return active ? (
    <Suspense
      fallback={
        <div className="rr-experience" role="status">
          Loading your learning…
        </div>
      }
    >
      <RecordsProvider>{children}</RecordsProvider>
    </Suspense>
  ) : (
    children
  )
}
