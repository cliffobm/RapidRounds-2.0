import '@testing-library/jest-dom'
import { expect, afterEach, vi } from 'vitest'
import { cleanup } from '@testing-library/react'

// user-event leaves getter-only focus/blur methods on a reused jsdom prototype.
// React Aria (used by Headless UI) wraps focus by assignment on import. Preserve
// the active implementation while restoring the writable browser descriptor so
// isolated suites remain compatible when they share a single Vitest fork.
for (const method of ['focus', 'blur'] as const) {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, method)
  if (descriptor?.configurable && descriptor.get && !descriptor.set) {
    Object.defineProperty(HTMLElement.prototype, method, {
      configurable: true,
      enumerable: descriptor.enumerable,
      writable: true,
      value: HTMLElement.prototype[method],
    })
  }
}

// Cleanup after each test
afterEach(() => {
  cleanup()
})

// Mock window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(), // deprecated
    removeListener: vi.fn(), // deprecated
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

// Mock IntersectionObserver
global.IntersectionObserver = vi.fn().mockImplementation((callback) => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
  thresholds: [],
  root: null,
  rootMargin: '',
}))

// Mock ResizeObserver
global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(),
  unobserve: vi.fn(),
  disconnect: vi.fn(),
}))

// Mock Framer Motion
vi.mock('framer-motion', () => ({
  motion: {
    div: 'div',
    button: 'button',
    circle: 'circle',
  },
  AnimatePresence: ({ children }: { children: React.ReactNode }) => children,
  useAnimation: () => ({}),
}))

// Mock next/navigation
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => '/',
}))

// Mock react-swipeable
vi.mock('react-swipeable', () => ({
  useSwipeable: () => ({}),
}))

// Extend expect with custom matchers
expect.extend({
  toBeAccessible: (received) => {
    // Custom accessibility matcher
    const hasAriaLabel = received.getAttribute('aria-label')
    const hasRole = received.getAttribute('role')
    const hasTabIndex = received.getAttribute('tabindex') !== null
    
    const isAccessible = hasAriaLabel || hasRole || hasTabIndex
    
    return {
      message: () => `Expected element to be accessible (have aria-label, role, or tabindex)`,
      pass: isAccessible,
    }
  },
})


