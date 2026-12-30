import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import ReviewedPracticeEntry from './ReviewedPracticeEntry'
import { contentRevision, learningStoragePrefix } from '@/lib/learning/sessions'
import { loadPractice } from '@/lib/cjis/practice'
import {
  learningDataEvent,
  learningStorage,
  learnerStorage,
  setLearnerScope,
} from '@/lib/learning/storage'

const viewer = vi.hoisted(() => ({ owner: null as string | null }))
vi.mock('next/link', () => ({
  default: ({ children, href }: { children: ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}))
vi.mock('@/store/useAuth', () => ({
  useAuth: (select: (state: { user: { id: string } | null }) => unknown) =>
    select({ user: viewer.owner ? { id: viewer.owner } : null }),
}))
vi.mock('@/components/learning/UnifiedPractice', () => ({
  default: ({ initialCollection = 'all' }: { initialCollection?: string }) => (
    <section aria-label="Current questions">{initialCollection}</section>
  ),
}))
vi.mock('./PracticeExperience', () => ({
  default: ({ initialBank }: { initialBank: string }) => (
    <section aria-label="Saved questions">{initialBank}</section>
  ),
}))
const key = learningStoragePrefix + 'practice:acute_mi'
const raw = () =>
  JSON.stringify({
    revision: contentRevision(loadPractice('acute_mi')),
    state: {
      index: 0,
      responses: [],
      finished: false,
      roundNumber: 0,
      definitionUses: 0,
    },
  })
beforeEach(() => {
  localStorage.clear()
  viewer.owner = null
  setLearnerScope(null)
})
afterEach(() => vi.restoreAllMocks())

describe('reviewed entry and saved question editions', () => {
  it('opens the reviewed topic for a fresh bank link without creating an old checkpoint', async () => {
    render(<ReviewedPracticeEntry initialBank="acute_mi" />)
    expect(
      await screen.findByRole('region', { name: 'Current questions' })
    ).toHaveTextContent('acute_mi')
    expect(localStorage.getItem(key)).toBeNull()
    expect(screen.queryByRole('region', { name: 'Saved questions' })).toBeNull()
  })
  it('keeps a valid saved edition and its exact bytes when switching to updated questions', async () => {
    const saved = raw()
    localStorage.setItem(key, saved)
    render(<ReviewedPracticeEntry initialBank="acute_mi" />)
    expect(
      await screen.findByRole('region', { name: 'Saved questions' })
    ).toBeVisible()
    fireEvent.click(
      screen.getByRole('button', { name: 'Use updated questions →' })
    )
    expect(
      screen.getByRole('region', { name: 'Current questions' })
    ).toHaveTextContent('acute_mi')
    expect(localStorage.getItem(key)).toBe(saved)
    expect(screen.queryByRole('region', { name: 'Saved questions' })).toBeNull()
  })
  it('preserves an invalid old copy for recovery while allowing updated practice', async () => {
    const saved = '{"unreadable":"original bytes"'
    localStorage.setItem(key, saved)
    render(<ReviewedPracticeEntry initialBank="acute_mi" />)
    expect(
      await screen.findByRole('region', { name: 'Current questions' })
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Open Your data →' })
    ).toHaveAttribute('href', '/settings/data')
    expect(localStorage.getItem(key)).toBe(saved)
  })
  it('does not expose another account’s saved edition', async () => {
    viewer.owner = 'first-owner'
    setLearnerScope(viewer.owner)
    const saved = raw()
    learningStorage.setItem(key, saved)
    const view = render(<ReviewedPracticeEntry initialBank="acute_mi" />)
    expect(
      await screen.findByRole('region', { name: 'Saved questions' })
    ).toBeVisible()
    viewer.owner = 'second-owner'
    setLearnerScope(viewer.owner)
    view.rerender(<ReviewedPracticeEntry initialBank="acute_mi" />)
    expect(
      await screen.findByRole('region', { name: 'Current questions' })
    ).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Saved questions' })).toBeNull()
    expect(learnerStorage('first-owner').getItem(key)).toBe(saved)
  })
  it('waits for the requested owner scope and does not replace active practice after a late restore', async () => {
    viewer.owner = 'first-owner'
    render(<ReviewedPracticeEntry initialBank="acute_mi" />)
    expect(screen.getByRole('status')).toHaveTextContent('Preparing practice')
    await act(async () => {
      setLearnerScope(viewer.owner)
      window.dispatchEvent(new Event(learningDataEvent))
    })
    expect(
      await screen.findByRole('region', { name: 'Current questions' })
    ).toBeVisible()
    await act(async () => {
      learningStorage.setItem(key, raw())
      window.dispatchEvent(new Event(learningDataEvent))
    })
    expect(
      screen.getByRole('region', { name: 'Current questions' })
    ).toBeVisible()
    expect(screen.queryByRole('region', { name: 'Saved questions' })).toBeNull()
  })
  it('keeps the current edition usable when old storage cannot be read', async () => {
    vi.spyOn(learningStorage, 'getItem').mockImplementation(() => {
      throw new Error('storage unavailable')
    })
    render(<ReviewedPracticeEntry initialBank="acute_mi" />)
    expect(
      await screen.findByRole('region', { name: 'Current questions' })
    ).toBeVisible()
    expect(screen.getByRole('status')).toHaveTextContent(
      'Saved work needs recovery'
    )
  })
})
