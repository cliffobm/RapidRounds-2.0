/** Measure after the new view commits: completing a round can restore a taller,
 * wrapped sticky header before its heading is brought into view. */
export function focusLearningHeading(heading: HTMLElement | null) {
  if (!heading) return
  const header = heading.closest('.rr-app')?.querySelector('.rr-topbar')
  const height = header?.getBoundingClientRect().height
  if (height && Number.isFinite(height))
    heading.style.scrollMarginBlockStart = `${Math.max(100, Math.ceil(height) + 16)}px`
  heading.focus({ preventScroll: true })
  heading.scrollIntoView?.({ block: 'start' })
}
