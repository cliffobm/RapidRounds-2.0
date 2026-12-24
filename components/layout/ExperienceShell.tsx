'use client'
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  CloseButton,
  Popover,
  PopoverButton,
  PopoverPanel,
} from '@headlessui/react'
import {
  Home,
  Layers3,
  Stethoscope,
  Zap,
  ChartNoAxesCombined,
  Moon,
  Sun,
  UserRound,
  Settings,
  BookA,
  Menu,
  PlayCircle,
} from 'lucide-react'
import { Logo } from '@/components/ui/Logo'
import BrandIntroduction from '@/components/brand/BrandIntroduction'
import { useTheme } from '@/app/providers'
import { useAuth } from '@/store/useAuth'
import { DATABASE_CONFIGURED } from '@/lib/env'
import { testerPublicPages } from '@/lib/tester-access'
const navigation = [
  { href: '/home', title: 'Home', icon: Home },
  { href: '/rapid-rounds', title: 'Rounds', icon: Layers3 },
  { href: '/practice', title: 'Practice', icon: Zap },
  { href: '/case-room', title: 'Cases', icon: Stethoscope },
  { href: '/progress', title: 'Progress', icon: ChartNoAxesCombined },
]
function NavigationLinks() {
  const pathname = usePathname()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return (
    <>
      {navigation.map(({ href, title, icon: Icon }) => {
        const active =
          mounted &&
          (pathname?.startsWith(href) ||
            (href === '/progress' &&
              /^\/review\/(medication-safety|renal-metabolic|cardiorespiratory-deterioration)$/.test(
                pathname ?? ''
              )) ||
            (href === '/practice' &&
              (pathname?.startsWith('/quiz') ||
                pathname?.startsWith('/quick-check'))) ||
            (href === '/case-room' &&
              (pathname?.startsWith('/evolving') ||
                pathname?.startsWith('/rapid-response') ||
                pathname === '/rr' ||
                pathname?.startsWith('/rr/') ||
                pathname?.startsWith('/scenario'))))
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={`rr-nav-item ${active ? 'is-active' : ''}`}
          >
            <Icon size={20} />
            <span>
              {title === 'Rounds' ? (
                <>
                  <span className="rr-nav-label-long">Rapid Rounds</span>
                  <span className="rr-nav-label-short">Rounds</span>
                </>
              ) : (
                title
              )}
            </span>
          </Link>
        )
      })}
    </>
  )
}
function HeaderActions() {
  const pathname = usePathname()
  const { isDark, toggleTheme } = useTheme()
  const { user } = useAuth()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  return (
    <Popover key={pathname} className="rr-header-actions">
      <PopoverButton
        className="rr-icon-button rr-menu-toggle"
        aria-label="App menu"
      >
        <Menu size={22} aria-hidden="true" />
      </PopoverButton>
      <PopoverPanel
        as="nav"
        className="rr-header-dropdown"
        aria-label="App options"
      >
        <CloseButton
          as="a"
          href="/glossary"
          className="rr-header-menu-item"
          aria-current={
            mounted && pathname === '/glossary' ? 'page' : undefined
          }
        >
          <BookA size={20} aria-hidden="true" />
          <span>Glossary</span>
        </CloseButton>
        <CloseButton
          as="a"
          href="/settings"
          className="rr-header-menu-item"
          aria-current={
            mounted && pathname?.startsWith('/settings') ? 'page' : undefined
          }
        >
          <Settings size={20} aria-hidden="true" />
          <span>Settings</span>
        </CloseButton>
        <CloseButton className="rr-header-menu-item" onClick={toggleTheme}>
          {isDark ? (
            <Sun size={20} aria-hidden="true" />
          ) : (
            <Moon size={20} aria-hidden="true" />
          )}
          <span>{isDark ? 'Use light theme' : 'Use dark theme'}</span>
        </CloseButton>
        {DATABASE_CONFIGURED && (
          <CloseButton
            as="a"
            className="rr-header-menu-item"
            href={mounted && user ? '/account' : '/auth/sign-in'}
            aria-current={
              mounted && pathname === '/account' ? 'page' : undefined
            }
          >
            <UserRound size={20} aria-hidden="true" />
            <span>Your account</span>
          </CloseButton>
        )}
        <CloseButton
          as="a"
          href="/home?intro=replay"
          className="rr-header-menu-item"
        >
          <PlayCircle size={20} aria-hidden="true" />
          <span>Replay introduction</span>
        </CloseButton>
        <p className="rr-header-menu-note">Review edition</p>
      </PopoverPanel>
    </Popover>
  )
}
// The welcome owns Home-only query, authentication and preference subscriptions.
function HomeIntroduction() {
  const pathname = usePathname()
  if (pathname !== '/home') return null
  return (
    <Suspense fallback={null}>
      <BrandIntroduction />
    </Suspense>
  )
}
// Keep browser subscriptions inside the controls. Updating the header must not
// re-render the server page slot while Next is still hydrating its content.
export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const isAuthPage = testerPublicPages.includes(pathname ?? '')
  if (isAuthPage)
    return (
      <div className="rr-app rr-login-app">
        <a href="#main-content" className="rr-skip">
          Skip to content
        </a>
        <header className="rr-topbar">
          <div className="rr-topbar-inner">
            <Logo size="sm" />
          </div>
        </header>
        {children}
      </div>
    )
  return (
    <div className="rr-app">
      <a href="#main-content" className="rr-skip">
        Skip to content
      </a>
      <header className="rr-topbar">
        <div className="rr-topbar-inner">
          <Link
            href="/home"
            className="rr-brand-home"
            aria-label="Rapid Rounds home"
          >
            <Logo size="sm" />
          </Link>
          <nav className="rr-desktop-nav" aria-label="Main navigation">
            <NavigationLinks />
          </nav>
          <HeaderActions />
        </div>
      </header>
      {children}
      <HomeIntroduction />
      <nav className="rr-mobile-nav" aria-label="Mobile navigation">
        <NavigationLinks />
      </nav>
    </div>
  )
}
