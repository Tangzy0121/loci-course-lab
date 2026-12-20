import type { LearningBlock } from '../../types/product'

export function filterReadingBlocks(blocks: LearningBlock[]): LearningBlock[] {
  return blocks.filter((block) => !['quiz', 'flash_cards', 'feynman'].includes(block.type))
}
