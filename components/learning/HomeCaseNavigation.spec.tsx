import { beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import HomeExperience from './HomeExperience'
import ContinueLearning from './ContinueLearning'
import { RoundsLobby } from './RoundsExperience'
import { learningStorage, setLearnerScope } from '@/lib/learning/storage'

const { progress } = vi.hoisted(() => ({
  progress: {
    unfinished: [] as {
      id: string
      kind: string
      title: string
      href: string
    }[],
    storageUnavailable: false,
  },
}))
vi.mock('@/lib/learning/progress', () => ({ readProgress: () => progress }))

beforeEach(() => {
  window.localStorage.clear()
  setLearnerScope(null)
  progress.unfinished = []
  progress.storageUnavailable = false
})

describe('Home and Case Room navigation', () => {
  it('makes mixed rounds the primary action and leaves optional mode explanations collapsed', () => {
    render(<HomeExperience />)
    expect(screen.getByRole('link', { name: 'Start 5' })).toHaveAttribute(
      'href',
      '/rapid-rounds?count=5'
    )
    expect(screen.getByRole('link', { name: 'Start 10' })).toHaveAttribute(
      'href',
      '/rapid-rounds?count=10'
    )
    expect(screen.getByRole('link', { name: 'Choose a case' })).toHaveAttribute(
      'href',
      '/case-room'
    )
    expect(
      screen.getByRole('link', { name: 'Choose a focus' })
    ).toHaveAttribute('href', '/practice')
    expect(screen.getByRole('link', { name: 'Study the why' })).toHaveAttribute(
      'href',
      '/study'
    )
    expect(
      screen.getByText('How it works').closest('details')
    ).not.toHaveAttribute('open')
    expect(
      screen.queryByText(/presentations per scenario/)
    ).not.toBeInTheDocument()
    expect(screen.queryByText(/YOUR NEXT RAPID ROUND/)).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: /six pillars/i })
    ).not.toBeInTheDocument()
  })

  it('keeps a saved legacy encounter reachable after removing the old Home recommendation', async () => {
    learningStorage.setItem('rr.blueprint.rounds.v1', '[]')
    progress.unfinished = [
      {
        id: 'kept-encounter',
        kind: 'rapid-round',
        title: 'Saved patient',
        href: '/rapid-rounds?resume=kept-encounter',
      },
    ]
    render(<ContinueLearning />)
    expect(
      await screen.findByRole('link', { name: 'Continue: Saved patient →' })
    ).toHaveAttribute('href', '/rapid-rounds?resume=kept-encounter')
    expect(
      screen.getByRole('link', { name: 'View all progress →' })
    ).toHaveAttribute('href', '/progress')
  })

  it('shows just the most recent unfinished activity without losing access to the rest', async () => {
    learningStorage.setItem('rapidrounds-practice-sessions-v1', '[]')
    progress.unfinished = [
      {
        id: 'newest',
        kind: 'practice',
        title: 'Recent round',
        href: '/practice?session=newest',
      },
      {
        id: 'older',
        kind: 'case',
        title: 'Earlier case',
        href: '/evolving/earlier',
      },
    ]
    render(<ContinueLearning />)
    expect(
      await screen.findByRole('link', { name: 'Continue: Recent round →' })
    ).toBeVisible()
    expect(
      screen.queryByRole('link', { name: /Continue: Earlier case/ })
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'View all progress (2 unfinished) →' })
    ).toBeVisible()
  })

  it('clears a previous continuation when account-scoped learning records disappear', async () => {
    learningStorage.setItem('rapidrounds-practice-sessions-v1', '[]')
    progress.unfinished = [
      {
        id: 'old-owner',
        kind: 'practice',
        title: 'Previous owner',
        href: '/practice?session=old-owner',
      },
    ]
    render(<ContinueLearning />)
    expect(
      await screen.findByRole('link', { name: /Continue: Previous owner/ })
    ).toBeVisible()
    await act(async () => {
      progress.unfinished = []
      learningStorage.removeItem('rapidrounds-practice-sessions-v1')
      window.dispatchEvent(new Event('rapidrounds-progress'))
    })
    await waitFor(() =>
      expect(
        screen.queryByRole('link', { name: /Continue: Previous owner/ })
      ).not.toBeInTheDocument()
    )
  })

  it('keeps patient encounters under Case Room and finds other cases directly through search', async () => {
    render(<RoundsLobby />)
    expect(
      screen.getByRole('heading', { name: 'Case Room', level: 1 })
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: /Short patient encounters/ })
    ).toHaveAttribute('href', '/case-room/encounters')
    expect(
      screen.getByText('About the cases').closest('details')
    ).not.toHaveAttribute('open')
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search cases' }), {
      target: { value: 'unmatchable-term-xyz' },
    })
    expect(screen.getByRole('status')).toHaveTextContent('No matching cases')
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search cases' }), {
      target: { value: 'neuro' },
    })
    await waitFor(() =>
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    )
    expect(
      screen.getByRole('heading', { name: 'Matching cases' })
    ).toBeVisible()
  })
})
