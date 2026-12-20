import { describe, expect, it } from 'vitest'

import { mockProjects } from '../../data/mockData'
import { filterReadingBlocks } from './readingBlocks'

describe('read-only learning blocks', () => {
  it('filters quiz and feynman blocks without mutating the stored chapter', () => {
    const chapter = mockProjects[0].chapters[0]
    const originalTypes = chapter.blocks.map((block) => block.type)
    const visibleTypes = filterReadingBlocks(chapter.blocks).map((block) => block.type)

    expect(visibleTypes).toEqual(['explanation', 'example', 'formula_or_conclusion', 'citation'])
    expect(originalTypes).toContain('quiz')
    expect(originalTypes).toContain('feynman')
    expect(chapter.blocks.map((block) => block.type)).toEqual(originalTypes)
  })
})
