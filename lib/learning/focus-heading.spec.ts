import { afterEach, describe, expect, it, vi } from 'vitest'
import { focusLearningHeading } from './focus-heading'

afterEach(() => {
  document.body.replaceChildren()
  vi.restoreAllMocks()
})

describe('learning heading visibility', () => {
  it('remeasures the expanded sticky header before scrolling a completed view', () => {
    document.body.innerHTML =
      '<div class="rr-app"><header class="rr-topbar"></header><h1 tabindex="-1">Round</h1></div>'
    const header = document.querySelector('.rr-topbar')!
    const heading = document.querySelector('h1')!
    let height = 61
    vi.spyOn(header, 'getBoundingClientRect').mockImplementation(
      () => ({ height }) as DOMRect
    )
    const focus = vi.spyOn(heading, 'focus')
    const scroll = vi.fn(() => {
      // The scroll clearance must already cover the currently rendered header,
      // including after controls return on completion at a narrow viewport.
      expect(parseFloat(heading.style.scrollMarginBlockStart)).toBeGreaterThan(
        height
      )
    })
    heading.scrollIntoView = scroll
    focusLearningHeading(heading)
    expect(heading.style.scrollMarginBlockStart).toBe('100px')
    height = 133.5
    focusLearningHeading(heading)
    expect(heading.style.scrollMarginBlockStart).toBe('150px')
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true })
    expect(scroll).toHaveBeenCalledTimes(2)
    expect(scroll).toHaveBeenLastCalledWith({ block: 'start' })
  })
  it('keeps the CSS fallback and keyboard focus when no shell header is available', () => {
    const heading = document.createElement('h1')
    heading.tabIndex = -1
    document.body.append(heading)
    heading.style.scrollMarginBlockStart = '100px'
    heading.scrollIntoView = vi.fn()
    focusLearningHeading(heading)
    expect(heading.style.scrollMarginBlockStart).toBe('100px')
    expect(document.activeElement).toBe(heading)
    expect(() => focusLearningHeading(null)).not.toThrow()
  })
})
