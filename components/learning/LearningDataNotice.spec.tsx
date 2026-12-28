import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LearningDataNotice from './LearningDataNotice'

const view = vi.hoisted(() => ({
  state: 'saved',
  reviewState: 'saved',
  notice: '',
  reviewNotice: '',
}))
vi.mock('./LearnerDataProvider', () => ({ useLearningSync: () => view }))

describe('saving-state accessibility', () => {
  beforeEach(() => {
    Object.assign(view, {
      state: 'saved',
      reviewState: 'saved',
      notice: '',
      reviewNotice: '',
    })
  })

  it('announces unavailable account saving instead of retaining a saved claim', () => {
    const { rerender } = render(<LearningDataNotice />)
    expect(screen.getByRole('status')).toHaveTextContent(
      'saved to your account'
    )
    view.state = 'offline'
    rerender(<LearningDataNotice />)
    expect(screen.getByRole('status')).toHaveTextContent(
      'Pending changes are kept on this device'
    )
    expect(screen.getByRole('status')).not.toHaveTextContent(
      'are saved to your account'
    )
  })

  it('allows the data page to use its existing live saving status without a duplicate announcement', () => {
    render(<LearningDataNotice linkToData={false} announceStatus={false} />)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(
      screen.getByText(
        /Supported learning results, checkpoints and focused reviews/
      )
    ).toBeVisible()
  })
})
