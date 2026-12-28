import { describe, expect, it } from 'vitest'
import { currentContentInventory, contentInventory } from './content-inventory'
import { caseRoomCases, archivedClinicalCases } from './case-room'
import { practiceLibrary, PRACTICE_LIBRARY_REVISION } from './practice-library'

describe('learner-facing current inventory', () => {
  it('counts the actual current question bank and each collection exactly once', () => {
    expect(currentContentInventory.questionCount).toBe(practiceLibrary.length)
    expect(currentContentInventory.practiceRevision).toBe(
      PRACTICE_LIBRARY_REVISION
    )
    expect(
      currentContentInventory.collections.reduce(
        (n, collection) => n + collection.count,
        0
      )
    ).toBe(practiceLibrary.length)
    expect(
      new Set(currentContentInventory.collections.map((c) => c.id)).size
    ).toBe(new Set(practiceLibrary.map((q) => q.collectionId)).size)
    expect(currentContentInventory.practiceCoverage.questionCount).toBe(
      practiceLibrary.length
    )
  })

  it('lists the Case Room editions, not frozen historical copies or earlier formats', () => {
    expect(
      currentContentInventory.cases.map((c) => [c.id, c.revision])
    ).toEqual(caseRoomCases.map((c) => [c.id, c.revision]))
    for (const archived of archivedClinicalCases) {
      if (
        caseRoomCases.some(
          (current) =>
            current.id === archived.id && current.revision === archived.revision
        )
      )
        continue
      expect(
        currentContentInventory.cases.some(
          (current) =>
            current.id === archived.id && current.revision === archived.revision
        )
      ).toBe(false)
    }
  })

  it('keeps authored courses and decision counts distinct from family count', () => {
    expect(currentContentInventory.courseCount).toBe(
      caseRoomCases.reduce((n, story) => n + story.variants.length, 0)
    )
    expect(currentContentInventory.caseDecisionCount).toBe(
      caseRoomCases
        .flatMap((story) => story.variants)
        .reduce((n, course) => n + course.items.length, 0)
    )
    expect(currentContentInventory.courseCount).toBeGreaterThan(
      currentContentInventory.cases.length
    )
  })

  it('picks up a new collection without requiring a separate manually maintained catalog', () => {
    const newQuestion = {
      ...practiceLibrary[0]!,
      id: 'inventory-regression-new',
      collectionId: 'new-topic',
      collectionTitle: 'New topic',
    }
    const inventory = contentInventory([newQuestion], [], 'fixture-revision')
    expect(inventory.collections).toEqual([
      { id: 'new-topic', title: 'New topic', count: 1 },
    ])
    expect(inventory.questionCount).toBe(1)
    expect(inventory.practiceRevision).toBe('fixture-revision')
    expect(inventory.cases).toEqual([])
  })
})
