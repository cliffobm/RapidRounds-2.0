import { beforeEach, describe, it, expect } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import ClinicalStudy from './ClinicalStudy'
import { materialStudyTopics } from '@/lib/learning/material-study'
import {
  clinicalStudyKey,
  clinicalStudyRevision,
} from '@/lib/learning/clinical-study-session'
import { clinicalText } from '@/lib/learning/clinical-language'
import { readProgress } from '@/lib/learning/progress'
import { PreferencesProvider } from '@/components/settings/PreferencesProvider'
beforeEach(() => localStorage.clear())
const topic = materialStudyTopics[0]!
const open = () =>
  render(
    <PreferencesProvider>
      <ClinicalStudy topic={topic} />
    </PreferencesProvider>
  )
describe('clinical topic lessons', () => {
  it('uses client terminology in worked examples and clear waking language in options and saved feedback without changing the lesson revision', async () => {
    const original = JSON.stringify(topic)
    const revision = clinicalStudyRevision(topic)
    let view = open()
    expect(
      await screen.findByText(clinicalText(topic.sections[0]!.example))
    ).toBeInTheDocument()
    expect(
      screen.queryByText(topic.sections[0]!.example)
    ).not.toBeInTheDocument()
    fireEvent.click(
      screen.getByRole('radio', {
        name: topic.sections[0]!.check.options[
          topic.sections[0]!.check.correct
        ]!,
        exact: true,
      })
    )
    fireEvent.click(screen.getByRole('button', { name: 'Check answer' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next section' }))
    const option = 'New difficulty waking with slow, shallow breathing'
    fireEvent.click(screen.getByRole('radio', { name: option, exact: true }))
    fireEvent.click(screen.getByRole('button', { name: 'Check answer' }))
    const key = clinicalStudyKey(topic.id)
    const saved = localStorage.getItem(key)!
    expect(JSON.parse(saved)).toMatchObject({
      revision,
      index: 1,
      answers: [1, 2],
      draft: 2,
    })
    view.unmount()
    view = open()
    expect(
      await screen.findByRole('radio', { name: option, exact: true })
    ).toBeChecked()
    expect(screen.getByRole('status')).toHaveTextContent(
      `Correct answer: ${option}`
    )
    expect(localStorage.getItem(key)).toBe(saved)
    expect(JSON.stringify(topic)).toBe(original)
    expect(clinicalStudyRevision(topic)).toBe(revision)
    view.unmount()
  })

  it('restores a selected draft and a confirmed answer after leaving the lesson', async () => {
    let view = open()
    const text = topic.sections[0]!.check.options[1]!
    fireEvent.click(
      await screen.findByRole('radio', { name: text, exact: true })
    )
    view.unmount()
    view = open()
    expect(
      await screen.findByRole('radio', { name: text, exact: true })
    ).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Check answer' }))
    view.unmount()
    open()
    expect(await screen.findByRole('status')).toHaveTextContent(
      topic.sections[0]!.check.rationale
    )
    expect(
      screen.getByRole('radio', { name: text, exact: true })
    ).toBeDisabled()
  })
  it('records the actual lesson result once and restarts without rewriting earlier history', async () => {
    open()
    for (const [index, section] of topic.sections.entries()) {
      fireEvent.click(
        await screen.findByRole('radio', {
          name: clinicalText(section.check.options[section.check.correct]!),
          exact: true,
        })
      )
      fireEvent.click(screen.getByRole('button', { name: 'Check answer' }))
      fireEvent.click(
        screen.getByRole('button', {
          name: index === 2 ? 'View lesson results' : 'Next section',
        })
      )
    }
    expect(
      await screen.findByRole('region', { name: 'Clinical study result' })
    ).toHaveTextContent('100%')
    const first = readProgress().attempts.find((a) => a.kind === 'study')!
    expect(first).toMatchObject({ correct: 3, answered: 3 })
    fireEvent.click(screen.getByRole('button', { name: 'Restart lesson' }))
    expect(readProgress().attempts.find((a) => a.id === first.id)).toEqual(
      first
    )
    expect(
      JSON.parse(localStorage.getItem(clinicalStudyKey(topic.id))!).complete
    ).toBe(false)
    expect(
      readProgress().unfinished.some(
        (a) => a.href === `/study/topics/${topic.id}`
      )
    ).toBe(true)
  })
})
