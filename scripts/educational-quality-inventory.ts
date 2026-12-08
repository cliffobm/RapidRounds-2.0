import { loadPractice } from '../lib/cjis/practice'
import type { EducationalItem } from '../lib/cjis/educational-quality'
import { practiceLibrary } from '../lib/learning/practice-library'
import { practiceTopics } from '../lib/learning/catalog'
import { guidedCases } from '../lib/learning/cases'
import { evolvingCases } from '../lib/learning/evolving-content'
import {
  questionFor,
  type ReasoningLevel,
} from '../lib/learning/evolving-types'
import { rapidResponseCases } from '../lib/learning/rapid-response-content'
import { allRapidRoundVariants } from '../lib/learning/rapid-rounds'
import { roundChallenges } from '../lib/learning/round-challenges'
import { studyUnits } from '../lib/learning/study'
import { materialStudyTopics } from '../lib/learning/material-study'
import { transferQuestions } from '../lib/learning/worked-examples'
import { sampleScenarios } from '../data/sampleData'
import { mixedPracticeData } from '../lib/learning/mixed-practice'
import { clinicalNarrative } from '../lib/learning/clinical-narrative'
import { readQuestionLiteral } from './read-question-literal'
import { allClinicalCases } from '../lib/learning/case-room'
import { infectionPerfusionCases } from '../lib/learning/clinical-cases/case-room-infection-perfusion-pack'
import { assessmentSafetyCases } from '../lib/learning/clinical-cases/case-room-assessment-safety-pack'
import { cardiopulmonaryCases } from '../lib/learning/clinical-cases/case-room-cardiopulmonary-pack'

const casePackSources = new Map([
  ...infectionPerfusionCases.map(
    (story) => [story.id, 'case-room-infection-perfusion-pack'] as const
  ),
  ...assessmentSafetyCases.map(
    (story) => [story.id, 'case-room-assessment-safety-pack'] as const
  ),
  ...cardiopulmonaryCases.map(
    (story) => [story.id, 'case-room-cardiopulmonary-pack'] as const
  ),
])

type Options = EducationalItem['options']
const strings = (values: string[]): Options =>
  values.map((text, i) => ({ id: String(i), text }))
export function educationalQualityInventory(): EducationalItem[] {
  const items: EducationalItem[] = []
  const add = (item: EducationalItem) =>
    items.push(
      ['practice', 'guided-case', 'study-transfer'].includes(item.surface)
        ? { ...item, context: clinicalNarrative(item.context) }
        : item
    )
  for (const story of allClinicalCases)
    for (const variant of story.variants)
      for (const item of variant.items)
        add({
          id: `${story.id}/${variant.id}/${item.id}`,
          surface: 'evolving-case',
          source: `lib/learning/clinical-cases/${casePackSources.get(story.id) ?? story.id}.ts`,
          format:
            item.format === 'plan'
              ? 'plan'
              : item.format === 'single'
                ? 'choice'
                : item.format === 'select-n'
                  ? 'multiple-response'
                  : 'matrix',
          context: `${variant.patient}. ${variant.handoff} ${item.update} ${item.observations.join(' ')}`,
          prompt: item.prompt,
          options:
            item.format === 'plan'
              ? item.slots.flatMap((slot) =>
                  slot.options.map((option) => ({
                    ...option,
                    id: `${slot.id}:${option.id}`,
                    text: `${slot.label}: ${option.text}`,
                  }))
                )
              : item.format === 'matrix'
                ? item.rows.flatMap((row) =>
                    item.columns.map((col) => ({
                      id: `${row.id}:${col.id}`,
                      text: `${row.text}: ${col.text}`,
                    }))
                  )
                : item.options,
          correct:
            item.format === 'plan'
              ? item.slots.flatMap((slot) =>
                  slot.accepted.map((id) => `${slot.id}:${id}`)
                )
              : item.format === 'matrix'
                ? item.rows.map((row) => `${row.id}:${row.correct}`)
                : item.format === 'single'
                  ? [item.correct]
                  : item.correct,
          rationale: `${item.reasoning}\n${item.format === 'plan' ? [...item.slots.flatMap((slot) => [slot.rationale, ...slot.options.map((option) => option.rationale)]), ...item.links.map((link) => link.rationale)].join('\n') : item.format === 'matrix' ? item.rows.map((row) => row.rationale).join('\n') : item.options.map((o) => o.rationale).join('\n')}\n${item.debrief}`,
          ...(item.format === 'plan'
            ? {
                planRubric: {
                  slots: item.slots,
                  links: item.links,
                  examples: item.examples,
                  ...(item.artifact ? { artifact: item.artifact } : {}),
                },
              }
            : {}),
        })
  for (const q of practiceLibrary)
    add({
      id: q.id,
      surface: 'practice',
      source: 'lib/learning/quality-practice.generated.json',
      format: 'choice',
      context: q.context,
      prompt: q.prompt,
      options: q.options,
      correct: q.correct,
      rationale: q.options.map((o) => o.explanation).join('\n'),
    })
  for (const topic of practiceTopics)
    for (const q of loadPractice(topic.key).items)
      add({
        id: q.id,
        surface: 'legacy-quiz',
        source: `qbank/banks/${topic.key}.testbank.json + lib/learning/authored-questions.ts`,
        format: 'choice',
        context: q.stem,
        prompt: q.prompt,
        options: q.options,
        correct: [q.correct_option_id],
        rationale: q.explanations?.join('\n') ?? q.rationaleText,
      })
  for (const story of guidedCases)
    story.stages.forEach((q, i) =>
      add({
        id: `${story.id}/${i + 1}`,
        surface: 'guided-case',
        source:
          'lib/learning/cases.ts + case-coaching.ts + additional-cases.ts',
        format: 'choice',
        context: `${story.patient}. ${q.update}`,
        prompt: q.prompt,
        options: strings(q.options),
        correct: [String(q.correct)],
        rationale: q.explanations?.join('\n') ?? q.rationale,
      })
    )
  for (const story of evolvingCases)
    for (const path of story.paths)
      path.frames.forEach((frame, i) => {
        for (const level of [
          'foundation',
          'challenge',
          'advanced',
        ] as ReasoningLevel[]) {
          const q = questionFor(frame, level)
          add({
            id: `${story.id}/${path.id}/${i + 1}/${level}`,
            surface: 'evolving-case',
            source:
              'lib/learning/evolving-content.ts + complex-cases-*.ts + material-cases.ts',
            format: q.correct.length > 1 ? 'multiple-response' : 'choice',
            context: `${path.patient}. ${path.history} ${frame.update} Observation trend: ${JSON.stringify(path.frames.slice(0, i + 1).map(({ observation: { note: _note, ...values } }) => values))}`,
            prompt: q.prompt,
            options: q.options,
            correct: q.correct,
            rationale: q.options.map((o) => o.explanation).join('\n'),
          })
        }
      })
  for (const story of rapidResponseCases)
    for (const stage of story.stages)
      add({
        id: `${story.id}/${stage.id}`,
        surface: 'rapid-response',
        source:
          'lib/learning/rapid-response-content.ts + rapid-response-quality.ts',
        format:
          stage.question.correct.length > 1 ? 'multiple-response' : 'choice',
        context: `${stage.update} ${stage.observations.join(' ')} ${stage.pulseContext ?? ''}`,
        prompt: stage.question.prompt,
        options: stage.question.options,
        correct: stage.question.correct,
        rationale: stage.question.options.map((o) => o.explanation).join('\n'),
      })
  for (const round of allRapidRoundVariants) {
    const baseline = round.summary?.baseline
      .map((value) => `${value.label}: ${value.value}`)
      .join('; ')
    for (const step of round.steps)
      add({
        id: `${round.id}/${step.id}`,
        surface: 'blueprint-round',
        source: 'lib/learning/rapid-rounds-content.ts',
        format: step.format,
        context: `${round.patient}. ${round.handoff}${baseline ? ` Baseline: ${baseline}.` : ''} ${step.update}`,
        prompt: step.prompt,
        options:
          step.format === 'choice'
            ? step.options
            : step.rows.map((r) => ({ id: r.id, text: r.text })),
        correct:
          step.format === 'choice'
            ? [step.correct]
            : step.rows.filter((r) => r.urgent).map((r) => r.id),
        rationale: `${step.brief} ${step.mechanism}\n${step.format === 'choice' ? step.options.map((o) => o.explanation).join('\n') : step.rows.map((row) => row.explanation).join('\n')}`,
      })
    // The current UI replaces the legacy clue question with the workshop when
    // present. Each counterfactual is a distinct classification decision. The
    // learner's free writing is ungraded and has no authored answer key.
    if (round.workshop)
      for (const alternative of round.workshop.alternatives)
        add({
          id: `${round.id}/${round.variantId}/workshop/${alternative.id}`,
          surface: 'blueprint-workshop',
          source:
            'lib/learning/rapid-round-refinements.ts + rapid-round-variations.ts',
          format: 'choice',
          context: `Working explanation: ${round.workshop.hypothesis}\n${alternative.update}`,
          prompt: 'How does it change the working explanation?',
          options: [
            { id: 'supports', text: 'Supports it' },
            { id: 'challenges', text: 'Challenges it' },
          ],
          correct: [alternative.effect],
          rationale: `${alternative.connection} A next assessment: ${alternative.next}`,
        })
    else
      add({
        id: `${round.id}/${round.variantId}/clue`,
        surface: 'blueprint-clue',
        source: 'lib/learning/rapid-rounds-content.ts',
        format: 'choice',
        context: `${round.patient}. ${round.handoff}`,
        prompt: round.clue.prompt,
        options: round.clue.options,
        correct: [round.clue.correct],
        rationale: round.clue.takeaway,
      })
  }
  // Challenges supply their own patient presentation and are shared across the
  // ten variants in a family. Inventory their 20 exact definitions once rather
  // than incorrectly multiplying the same questions by every presentation.
  for (const challenge of roundChallenges)
    add({
      id: challenge.id,
      surface: 'round-challenge',
      source: 'lib/learning/round-challenges.ts',
      format: 'choice',
      context: challenge.update,
      prompt: challenge.prompt,
      options: challenge.options,
      correct: [challenge.correct],
      rationale: `${challenge.mechanism}\n${challenge.options.map((o) => o.explanation).join('\n')}`,
    })
  for (const unit of studyUnits)
    for (const phase of ['pre', 'post'] as const) {
      const q = unit[phase]
      add({
        id: `${unit.id}/${phase}`,
        surface: 'study-check',
        source: 'lib/learning/study.ts',
        format: 'choice',
        context: '',
        prompt: q.prompt,
        options: strings(q.options),
        correct: [String(q.correct)],
        rationale: q.rationale,
      })
    }
  for (const topic of materialStudyTopics)
    topic.sections.forEach((section, i) =>
      add({
        id: `${topic.id}/${i + 1}`,
        surface: 'clinical-study-check',
        source: 'lib/learning/material-study.ts',
        format: 'choice',
        context: `${section.body} ${section.example}`,
        prompt: section.check.prompt,
        options: strings(section.check.options),
        correct: [String(section.check.correct)],
        rationale: section.check.rationale,
      })
    )
  transferQuestions.forEach((q, i) =>
    add({
      id: `${q.pillar}/${i + 1}`,
      surface: 'study-transfer',
      source: 'lib/learning/worked-examples.ts',
      format: 'choice',
      context: q.context,
      prompt: q.prompt,
      options: strings(q.options),
      correct: [String(q.correct)],
      rationale: q.rationale,
    })
  )
  for (const story of sampleScenarios)
    for (const q of story.content.questions) {
      const options = q.options ?? []
      const answers = Array.isArray(q.correct_answer)
        ? q.correct_answer
        : [q.correct_answer]
      add({
        id: `${story.id}/${q.id}`,
        surface: 'sample-scenario-fallback',
        source: 'data/sampleData.ts',
        format:
          q.type === 'priority'
            ? 'priority'
            : q.type === 'text'
              ? 'text'
              : 'choice',
        context: `${story.content.history} ${story.content.presentation} ${JSON.stringify(story.content.vital_signs)}`,
        prompt: q.question,
        options: strings(options),
        correct: answers.map((a) => String(options.indexOf(a))),
        rationale: q.explanation,
      })
    }
  for (const q of mixedPracticeData.questions)
    add({
      id: q.id,
      surface: 'prototype-mixed-practice',
      source: 'lib/learning/mixed-practice.ts',
      format: q.type === 'multi_select' ? 'multiple-response' : 'choice',
      context: '',
      prompt: q.question,
      options: q.options,
      correct: q.correctAnswers,
      rationale: `${q.explanation} ${q.rationale.full}`,
    })
  type PrototypeQuestion = {
    id: string
    type: string
    question: string
    options: Options
    correctAnswers: string[]
    explanation: string
    rationale?: { full: string }
  }
  const adaptiveFile = 'app/test/adaptive/page.tsx'
  for (const q of readQuestionLiteral(
    adaptiveFile,
    'adaptiveQuestions'
  ) as PrototypeQuestion[])
    add({
      id: q.id,
      surface: 'prototype-adaptive',
      source: adaptiveFile,
      format: q.type === 'multi_select' ? 'multiple-response' : 'choice',
      context: '',
      prompt: q.question,
      options: q.options,
      correct: q.correctAnswers,
      rationale: q.explanation,
    })
  const scenarioFile = 'app/test/[slug]/page.tsx'
  const prototypes = readQuestionLiteral(
    scenarioFile,
    'mockScenarios'
  ) as Record<string, { scenarios: unknown[]; questions: PrototypeQuestion[] }>
  for (const [slug, set] of Object.entries(prototypes))
    for (const q of set.questions)
      add({
        id: `${slug}/${q.id}`,
        surface: 'prototype-topic-test',
        source: scenarioFile,
        format:
          q.type === 'multi_select'
            ? 'multiple-response'
            : q.type === 'drag_to_order'
              ? 'priority'
              : 'choice',
        context: JSON.stringify(set.scenarios),
        prompt: q.question,
        options: q.options,
        correct: q.correctAnswers,
        rationale: `${q.explanation} ${q.rationale?.full ?? ''}`,
      })
  const flippedFile = 'app/flipped/page.tsx'
  const checkpoint = readQuestionLiteral(flippedFile, 'mockCheckpoint') as {
    id: string
    questions: {
      id: string
      question: string
      type: string
      options?: string[]
      correctAnswer: string
      explanation: string
    }[]
  }
  for (const q of checkpoint.questions) {
    const options = strings(
      q.type === 'true_false' ? ['True', 'False'] : (q.options ?? [])
    )
    add({
      id: `${checkpoint.id}/${q.id}`,
      surface: 'prototype-flipped-check',
      source: flippedFile,
      format: 'choice',
      context: '',
      prompt: q.question,
      options,
      correct: [
        options.find((o) => o.text === q.correctAnswer)?.id ?? 'missing',
      ],
      rationale: q.explanation,
    })
  }
  const ids = items.map((q) => `${q.surface}:${q.id}`)
  if (new Set(ids).size !== ids.length)
    throw new Error('Audit inventory identifiers must be unique')
  return items
}
