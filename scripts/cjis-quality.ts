import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  compileQualityBank,
  qualityCollections,
} from '../lib/learning/quality-bank-authoring'

const action = process.argv[2] ?? 'check'
const bank = compileQualityBank()
const runtimeFile = resolve('lib/learning/quality-practice.generated.json')
const examplesFile = resolve('cjis/examples/question-v2.examples.json')
const exampleIds = new Set(
  (JSON.parse(readFileSync(examplesFile, 'utf8')) as { id: string }[]).map(
    (q) => q.id
  )
)
const examples = `${JSON.stringify(
  bank.canonical.filter((q) => exampleIds.has(q.id)),
  null,
  2
)}\n`
const generated = `${JSON.stringify(bank.runtime, null, 2)}\n`
if (action === 'generate') {
  writeFileSync(runtimeFile, generated)
  writeFileSync(examplesFile, examples)
} else if (action === 'check') {
  if (readFileSync(runtimeFile, 'utf8').replace(/\r\n/g, '\n') !== generated)
    throw new Error(
      'Generated Practice data is stale. Run npm run cjis:generate.'
    )
  if (readFileSync(examplesFile, 'utf8').replace(/\r\n/g, '\n') !== examples)
    throw new Error('Question examples are stale. Run npm run cjis:generate.')
} else if (action === 'export') {
  const destination = process.argv[3]
  if (!destination)
    throw new Error('Provide a destination JSON file after export.')
  writeFileSync(
    resolve(destination),
    `${JSON.stringify(bank.canonical, null, 2)}\n`
  )
} else throw new Error('Use check, generate, or export <output.json>.')
const flagged = bank.audits.filter((q) => q.flags.length)
console.log(
  JSON.stringify(
    {
      action,
      items: bank.canonical.length,
      topics: qualityCollections.length,
      coverage: qualityCollections.map((collection) => ({
        topic: collection.id,
        ...Object.fromEntries(
          ['foundation', 'challenge', 'advanced'].map((level) => [
            level,
            bank.canonical.filter(
              (q) =>
                q.collection_id === collection.id && q.reasoning_level === level
            ).length,
          ])
        ),
      })),
      errors: 0,
      flagged: flagged.map((q) => ({ id: q.id, flags: q.flags })),
      clinicalReviewRequired: bank.audits.filter(
        (q) => q.requiresClinicalReview
      ).length,
      calibrated: 0,
    },
    null,
    2
  )
)
