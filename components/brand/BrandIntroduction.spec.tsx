import { useEffect, useState } from 'react'
import {
  cleanup,
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import BrandIntroduction from './BrandIntroduction'
import { brandIntroSeenKey } from '@/lib/brand-intro'

const view = vi.hoisted(() => ({
  pathname: '/home',
  query: '',
  ready: true,
  motionReduced: false,
  loading: false,
  user: { id: 'intro-owner-0' } as { id: string } | null,
}))
vi.mock('next/navigation', () => ({
  usePathname: () => view.pathname,
  useSearchParams: () => new URLSearchParams(view.query),
}))
vi.mock('@/store/useAuth', () => ({
  useAuth: (
    selector: (value: {
      user: { id: string } | null
      loading: boolean
    }) => unknown
  ) => selector({ user: view.user, loading: view.loading }),
}))
vi.mock('@/components/settings/PreferencesProvider', () => ({
  usePreferences: () => ({
    ready: view.ready,
    motionReduced: view.motionReduced,
  }),
}))
let number = 0
beforeEach(() => {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  )
  localStorage.clear()
  window.history.replaceState({}, '', '/home')
  Object.assign(view, {
    pathname: '/home',
    query: '',
    ready: true,
    motionReduced: false,
    loading: false,
    user: { id: `intro-owner-${++number}` },
  })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.restoreAllMocks()
})
function Home() {
  return (
    <>
      <main id="main-content">
        <h1>Home</h1>
        <input aria-label="Home draft" defaultValue="Retained draft" />
      </main>
      <BrandIntroduction />
    </>
  )
}
const introduction = () =>
  screen.queryByRole('dialog', { name: 'RapidRounds introduction' })
async function shown() {
  return screen.findByRole('dialog', { name: 'RapidRounds introduction' })
}

describe('first Home brand introduction', () => {
  it('waits for preferences and settled authentication and only plays on Home', async () => {
    view.ready = false
    view.loading = true
    const ui = render(<Home />)
    expect(introduction()).toBeNull()
    view.ready = true
    ui.rerender(<Home />)
    expect(introduction()).toBeNull()
    view.loading = false
    view.pathname = '/practice'
    ui.rerender(<Home />)
    expect(introduction()).toBeNull()
    view.pathname = '/home'
    ui.rerender(<Home />)
    const dialog = await shown()
    const movie = dialog.querySelector('video')!
    expect(movie).toHaveAttribute('src', '/brand/rapidrounds-intro.mp4')
    expect(movie.muted).toBe(true)
    expect(movie).toHaveAttribute('playsinline')
    expect(
      screen.getByRole('button', { name: 'Skip introduction' })
    ).toBeVisible()
    expect(
      document.querySelector('input[aria-label="Home draft"]')
    ).toHaveValue('Retained draft')
  })
  it('does not consume the first visit when progress hydration discards an unopened Home candidate', async () => {
    const owner = view.user!.id
    function ProgressHydration() {
      const [hydrating, setHydrating] = useState(false)
      // A parent can enter a loading view after its child first checks eligibility,
      // before the queued introduction has committed its actual presentation.
      useEffect(() => setHydrating(true), [])
      return hydrating ? <p>Loading account progress</p> : <Home />
    }
    const transient = render(<ProgressHydration />)
    expect(screen.getByText('Loading account progress')).toBeVisible()
    expect(introduction()).toBeNull()
    expect(document.querySelector('video')).toBeNull()
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
    expect(localStorage.getItem(brandIntroSeenKey(owner))).toBeNull()
    transient.unmount()

    render(<Home />)
    const dialog = await shown()
    expect(dialog.querySelector('video')).toHaveAttribute(
      'src',
      '/brand/rapidrounds-intro.mp4'
    )
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
    expect(localStorage.getItem(brandIntroSeenKey(owner))).toBe('1')
  })
  it('skips immediately, restores Home focus, and never automatically repeats for that account', async () => {
    const owner = view.user!.id
    const ui = render(<Home />)
    await shown()
    fireEvent.click(screen.getByRole('button', { name: 'Skip introduction' }))
    expect(introduction()).toBeNull()
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Home' })).toHaveFocus()
    )
    expect(localStorage.getItem(brandIntroSeenKey(owner))).toBe('1')
    expect(screen.getByLabelText('Home draft')).toHaveValue('Retained draft')
    ui.unmount()
    const again = render(<Home />)
    expect(introduction()).toBeNull()
    view.pathname = '/practice'
    again.rerender(<Home />)
    view.pathname = '/home'
    again.rerender(<Home />)
    expect(introduction()).toBeNull()
  })
  it('closes with Escape and on the original video ending', async () => {
    const ui = render(<Home />)
    await shown()
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Skip introduction' })
      ).toHaveFocus()
    )
    fireEvent.keyDown(document, {
      key: 'Escape',
      code: 'Escape',
      bubbles: true,
    })
    await waitFor(() => expect(introduction()).toBeNull())
    view.user = { id: 'intro-ending-owner' }
    ui.rerender(<Home />)
    const dialog = await shown()
    fireEvent.ended(dialog.querySelector('video')!)
    expect(introduction()).toBeNull()
  })
  it('suppresses automatic motion and offers a still logo for an explicit replay', async () => {
    view.motionReduced = true
    const ui = render(<Home />)
    expect(introduction()).toBeNull()
    expect(localStorage.getItem(brandIntroSeenKey(view.user!.id))).toBe('1')
    view.query = 'intro=replay'
    window.history.replaceState({}, '', '/home?intro=replay')
    ui.rerender(<Home />)
    const dialog = await shown()
    expect(dialog.querySelector('video')).toBeNull()
    expect(
      screen.getByRole('img', { name: 'Original RapidRounds metallic logo' })
    ).toBeVisible()
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Continue to Home' }))
    expect(introduction()).toBeNull()
    expect(new URL(window.location.href).searchParams.has('intro')).toBe(false)
  })
  it('cleans replay navigation without Next bypass markers and allows a second keyboard-dismissed replay', async () => {
    const replayUrl = '/home?source=menu&intro=replay#start'
    const customState = { reviewSource: 'app-menu' }
    window.history.replaceState(
      { __NA: true, _N: true, ...customState },
      '',
      replayUrl
    )
    view.query = new URL(window.location.href).searchParams.toString()
    const replace = vi.spyOn(window.history, 'replaceState')
    const ui = render(<Home />)
    await shown()
    fireEvent.click(screen.getByRole('button', { name: 'Skip introduction' }))
    expect(introduction()).toBeNull()
    expect(replace).toHaveBeenLastCalledWith(
      customState,
      '',
      '/home?source=menu#start'
    )
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Home' })).toHaveFocus()
    )
    // Next updates useSearchParams after the public history call. Model that
    // transition here; the browser test exercises Next's actual subscription.
    view.query = new URL(window.location.href).searchParams.toString()
    ui.rerender(<Home />)
    expect(introduction()).toBeNull()

    window.history.replaceState(
      { __NA: true, _N: true, ...customState },
      '',
      replayUrl
    )
    view.query = new URL(window.location.href).searchParams.toString()
    ui.rerender(<Home />)
    await shown()
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Skip introduction' })
      ).toHaveFocus()
    )
    fireEvent.keyDown(document, {
      key: 'Escape',
      code: 'Escape',
      bubbles: true,
    })
    await waitFor(() => expect(introduction()).toBeNull())
    expect(replace).toHaveBeenLastCalledWith(
      customState,
      '',
      '/home?source=menu#start'
    )
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Home' })).toHaveFocus()
    )
  })
  it('does not show an automatic introduction to anonymous visitors but allows manual replay on Home', async () => {
    view.user = null
    const ui = render(<Home />)
    expect(introduction()).toBeNull()
    view.query = 'intro=replay'
    view.pathname = '/practice'
    ui.rerender(<Home />)
    expect(introduction()).toBeNull()
    view.pathname = '/home'
    ui.rerender(<Home />)
    await shown()
    fireEvent.click(screen.getByRole('button', { name: 'Skip introduction' }))
    expect(introduction()).toBeNull()
    expect(localStorage.length).toBe(0)
  })
  it('keeps each account independent and discards an outgoing account presentation', async () => {
    const first = view.user!.id
    const ui = render(<Home />)
    await shown()
    view.user = { id: 'intro-distinct-owner' }
    ui.rerender(<Home />)
    await shown()
    expect(localStorage.getItem(brandIntroSeenKey(first))).toBe('1')
    expect(localStorage.getItem(brandIntroSeenKey(view.user.id))).toBe('1')
    view.user = null
    ui.rerender(<Home />)
    expect(introduction()).toBeNull()
    view.user = { id: first }
    ui.rerender(<Home />)
    expect(introduction()).toBeNull()
  })
  it('releases Home when a video fails and leaves the seen preference intact', async () => {
    render(<Home />)
    const dialog = await shown()
    fireEvent.error(dialog.querySelector('video')!)
    expect(introduction()).toBeNull()
    expect(screen.getByLabelText('Home draft')).toHaveValue('Retained draft')
    expect(localStorage.getItem(brandIntroSeenKey(view.user!.id))).toBe('1')
  })
  it('releases Home when the browser rejects autoplay', async () => {
    vi.mocked(HTMLMediaElement.prototype.play).mockRejectedValueOnce(
      new Error('autoplay denied')
    )
    render(<Home />)
    await waitFor(() =>
      expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
    )
    await waitFor(() => expect(introduction()).toBeNull())
    expect(screen.getByLabelText('Home draft')).toHaveValue('Retained draft')
  })
  it('ignores an outgoing account play rejection after the next account starts its introduction', async () => {
    let rejectFirst!: (reason: Error) => void
    vi.mocked(HTMLMediaElement.prototype.play).mockImplementationOnce(
      () =>
        new Promise<void>((_, reject) => {
          rejectFirst = reject
        })
    )
    const ui = render(<Home />)
    await shown()
    view.user = { id: 'intro-next-after-pending-owner' }
    ui.rerender(<Home />)
    await shown()
    await act(async () => rejectFirst(new Error('old media stopped')))
    expect(introduction()).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Skip introduction' }))
  })
  it('has a bounded fallback if media never finishes loading', async () => {
    vi.useFakeTimers()
    render(<Home />)
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalled()
    act(() => vi.advanceTimersByTime(7500))
    expect(introduction()).toBeNull()
    expect(screen.getByLabelText('Home draft')).toHaveValue('Retained draft')
  })
})
