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
const originalDecode = Object.getOwnPropertyDescriptor(
  HTMLImageElement.prototype,
  'decode'
)
const decode = vi.fn<() => Promise<void>>()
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
  decode.mockReset().mockResolvedValue(undefined)
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    configurable: true,
    writable: true,
    value: decode,
  })
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.useRealTimers()
  vi.restoreAllMocks()
  if (originalDecode)
    Object.defineProperty(HTMLImageElement.prototype, 'decode', originalDecode)
  else Reflect.deleteProperty(HTMLImageElement.prototype, 'decode')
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

const motion = () => screen.getByTestId('brand-intro-motion')
const logo = () => screen.getByTestId('brand-intro-logo') as HTMLImageElement
async function loadLogo() {
  Object.defineProperty(logo(), 'naturalWidth', {
    configurable: true,
    value: 1254,
  })
  await act(async () => {
    fireEvent.load(logo())
    await Promise.resolve()
  })
}
function escape() {
  fireEvent.keyDown(document, { key: 'Escape', code: 'Escape', bubbles: true })
}

describe('first Home brand introduction', () => {
  it('waits for preferences and settled authentication, then animates only after the clean logo loads on Home', async () => {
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
    await shown()
    expect(motion()).toHaveAttribute('data-phase', 'loading')
    expect(logo()).toHaveAttribute('src', '/brand/rapidrounds-intro-clean.png')
    expect(logo()).toHaveAccessibleName(/RapidRounds/)
    expect(document.querySelector('video, audio')).toBeNull()
    expect(
      screen.getByRole('button', { name: 'Skip introduction' })
    ).toBeVisible()
    await loadLogo()
    expect(motion()).toHaveAttribute('data-phase', 'playing')
    expect(screen.getByTestId('brand-intro-ecg')).toHaveAttribute(
      'aria-hidden',
      'true'
    )
    expect(screen.getByTestId('brand-intro-glint')).toHaveAttribute(
      'aria-hidden',
      'true'
    )
    expect(
      document.querySelector('input[aria-label="Home draft"]')
    ).toHaveValue('Retained draft')
  })
  it('does not consume the first visit when progress hydration discards an unopened Home candidate', async () => {
    const owner = view.user!.id
    function ProgressHydration() {
      const [hydrating, setHydrating] = useState(false)
      useEffect(() => setHydrating(true), [])
      return hydrating ? <p>Loading account progress</p> : <Home />
    }
    const transient = render(<ProgressHydration />)
    expect(screen.getByText('Loading account progress')).toBeVisible()
    expect(introduction()).toBeNull()
    expect(screen.queryByTestId('brand-intro-motion')).toBeNull()
    expect(localStorage.getItem(brandIntroSeenKey(owner))).toBeNull()
    transient.unmount()
    render(<Home />)
    await shown()
    await loadLogo()
    expect(motion()).toHaveAttribute('data-phase', 'playing')
    expect(localStorage.getItem(brandIntroSeenKey(owner))).toBe('1')
  })
  it('skips immediately, restores Home focus, and never automatically repeats for that account on the device', async () => {
    const owner = view.user!.id
    const ui = render(<Home />)
    await shown()
    // Skip remains available even before the image finishes loading.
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
  it('honors a stored receipt from an earlier visit before creating an animation', () => {
    localStorage.setItem(brandIntroSeenKey(view.user!.id), '1')
    render(<Home />)
    expect(introduction()).toBeNull()
    expect(screen.queryByTestId('brand-intro-motion')).toBeNull()
  })
  it('focuses Skip and returns keyboard focus to Home after Escape', async () => {
    render(<Home />)
    await shown()
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Skip introduction' })
      ).toHaveFocus()
    )
    escape()
    await waitFor(() => expect(introduction()).toBeNull())
    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Home' })).toHaveFocus()
    )
  })
  it('finishes 2.2 seconds after successful image loading without an animationend event', async () => {
    vi.useFakeTimers()
    render(<Home />)
    expect(motion()).toHaveAttribute('data-phase', 'loading')
    act(() => vi.advanceTimersByTime(1000))
    expect(introduction()).not.toBeNull()
    await loadLogo()
    expect(motion()).toHaveAttribute('data-phase', 'playing')
    act(() => vi.advanceTimersByTime(2199))
    expect(introduction()).not.toBeNull()
    act(() => vi.advanceTimersByTime(1))
    expect(introduction()).toBeNull()
    await act(async () => vi.advanceTimersByTime(32))
    expect(screen.getByRole('heading', { name: 'Home' })).toHaveFocus()
    expect(screen.getByLabelText('Home draft')).toHaveValue('Retained draft')
  })
  it('suppresses automatic motion and offers a still logo for an explicit reduced-motion replay', async () => {
    view.motionReduced = true
    const ui = render(<Home />)
    expect(introduction()).toBeNull()
    expect(localStorage.getItem(brandIntroSeenKey(view.user!.id))).toBe('1')
    view.query = 'intro=replay'
    window.history.replaceState({}, '', '/home?intro=replay')
    ui.rerender(<Home />)
    await shown()
    expect(motion()).toHaveAttribute('data-phase', 'still')
    expect(logo()).toHaveAccessibleName(/RapidRounds/)
    expect(document.querySelector('video, audio')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Continue to Home' }))
    expect(introduction()).toBeNull()
    expect(new URL(window.location.href).searchParams.has('intro')).toBe(false)
  })
  it('leaves an explicit still replay open for the learner instead of applying motion timers', async () => {
    vi.useFakeTimers()
    view.motionReduced = true
    view.query = 'intro=replay'
    window.history.replaceState({}, '', '/home?intro=replay')
    render(<Home />)
    expect(motion()).toHaveAttribute('data-phase', 'still')
    await loadLogo()
    act(() => vi.advanceTimersByTime(10000))
    expect(introduction()).not.toBeNull()
    expect(motion()).toHaveAttribute('data-phase', 'still')
    fireEvent.click(screen.getByRole('button', { name: 'Continue to Home' }))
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
    escape()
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
  it('does not animate for anonymous visitors but allows an explicit replay on Home', async () => {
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
    await loadLogo()
    expect(motion()).toHaveAttribute('data-phase', 'playing')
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
  it('remembers a dismissal in the tab when device storage is unavailable', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    const ui = render(<Home />)
    await shown()
    fireEvent.click(screen.getByRole('button', { name: 'Skip introduction' }))
    expect(introduction()).toBeNull()
    ui.unmount()
    render(<Home />)
    expect(introduction()).toBeNull()
    expect(screen.getByLabelText('Home draft')).toHaveValue('Retained draft')
  })
  it('releases Home when the logo fails and leaves the seen preference intact', async () => {
    render(<Home />)
    await shown()
    fireEvent.error(logo())
    expect(introduction()).toBeNull()
    expect(screen.getByLabelText('Home draft')).toHaveValue('Retained draft')
    expect(localStorage.getItem(brandIntroSeenKey(view.user!.id))).toBe('1')
  })
  it('releases Home when decoding the loaded logo fails', async () => {
    decode.mockRejectedValue(new Error('decode failed'))
    render(<Home />)
    await shown()
    await loadLogo()
    expect(introduction()).toBeNull()
    expect(screen.getByLabelText('Home draft')).toHaveValue('Retained draft')
    expect(localStorage.getItem(brandIntroSeenKey(view.user!.id))).toBe('1')
  })
  it('ignores an outgoing account decode rejection after the next account starts its animation', async () => {
    let rejectFirst!: (reason: Error) => void
    decode.mockImplementationOnce(
      () =>
        new Promise<void>((_, reject) => {
          rejectFirst = reject
        })
    )
    const ui = render(<Home />)
    await shown()
    await loadLogo()
    view.user = { id: 'intro-next-after-pending-owner' }
    ui.rerender(<Home />)
    await shown()
    await loadLogo()
    expect(motion()).toHaveAttribute('data-phase', 'playing')
    await act(async () => rejectFirst(new Error('old decode failed')))
    expect(introduction()).not.toBeNull()
    expect(motion()).toHaveAttribute('data-phase', 'playing')
    fireEvent.click(screen.getByRole('button', { name: 'Skip introduction' }))
  })
  it('does not let an unmounted presentation decode failure alter a later replay URL', async () => {
    let rejectOld!: (reason: Error) => void
    decode.mockImplementationOnce(
      () =>
        new Promise<void>((_, reject) => {
          rejectOld = reject
        })
    )
    const first = render(<Home />)
    await shown()
    await loadLogo()
    first.unmount()
    window.history.replaceState(
      {},
      '',
      '/home?source=menu&intro=replay#current'
    )
    view.query = 'source=menu&intro=replay'
    render(<Home />)
    await shown()
    await loadLogo()
    expect(motion()).toHaveAttribute('data-phase', 'playing')
    await act(async () => rejectOld(new Error('unmounted decode failed')))
    expect(
      window.location.pathname + window.location.search + window.location.hash
    ).toBe('/home?source=menu&intro=replay#current')
    expect(introduction()).not.toBeNull()
    expect(motion()).toHaveAttribute('data-phase', 'playing')
    fireEvent.click(screen.getByRole('button', { name: 'Skip introduction' }))
  })
  it('cancels the outgoing account completion timer before the next account begins', async () => {
    vi.useFakeTimers()
    const ui = render(<Home />)
    await loadLogo()
    act(() => vi.advanceTimersByTime(1000))
    view.user = { id: 'intro-next-after-running-owner' }
    ui.rerender(<Home />)
    await loadLogo()
    act(() => vi.advanceTimersByTime(1200))
    expect(introduction()).not.toBeNull()
    expect(motion()).toHaveAttribute('data-phase', 'playing')
    act(() => vi.advanceTimersByTime(1000))
    expect(introduction()).toBeNull()
  })
  it('closes automatic motion immediately if reduced motion is enabled during playback', async () => {
    const ui = render(<Home />)
    await loadLogo()
    expect(motion()).toHaveAttribute('data-phase', 'playing')
    view.motionReduced = true
    ui.rerender(<Home />)
    await waitFor(() => expect(introduction()).toBeNull())
    view.motionReduced = false
    ui.rerender(<Home />)
    expect(introduction()).toBeNull()
  })
  it('has a five-second fallback when the logo never finishes loading', () => {
    vi.useFakeTimers()
    render(<Home />)
    expect(motion()).toHaveAttribute('data-phase', 'loading')
    act(() => vi.advanceTimersByTime(4999))
    expect(introduction()).not.toBeNull()
    act(() => vi.advanceTimersByTime(1))
    expect(introduction()).toBeNull()
    expect(screen.getByLabelText('Home draft')).toHaveValue('Retained draft')
  })
})
