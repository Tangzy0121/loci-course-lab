import { usePrototype } from '../../app/PrototypeContext'
import type { Chapter, LearningBlock, LearningProject } from '../../types/product'
import { Button } from '../ui/Button'

function takeaway(chapter: Chapter): string {
  const summary = chapter.summary?.trim()
  if (summary) return summary

  const conclusion = chapter.blocks.find((block): block is Extract<LearningBlock, { type: 'formula_or_conclusion' }> =>
    block.type === 'formula_or_conclusion' && block.body.trim().length > 0)
  if (conclusion) return conclusion.body

  const explanation = chapter.blocks.find((block): block is Extract<LearningBlock, { type: 'explanation' }> =>
    block.type === 'explanation' && block.keyPoint.trim().length > 0)
  return explanation?.keyPoint ?? chapter.objective
}

export function ChapterSummary({ chapter, project }: { chapter: Chapter; project: LearningProject }) {
  const { dispatch } = usePrototype()
  const nextChapter = project.chapters.find((entry) => entry.order === chapter.order + 1)
  return (
    <section className="chapter-summary" aria-labelledby="chapter-summary-title">
      <header><p className="block-kicker">本章小结</p><h2 id="chapter-summary-title">{takeaway(chapter)}</h2></header>
      {nextChapter && nextChapter.taskState !== 'running' && <Button variant="accent" iconAfter="arrow" onClick={() => dispatch({ type: 'set_chapter', chapterId: nextChapter.id })}>{nextChapter.taskState === 'ready' ? '继续下一章' : '生成下一章'}</Button>}
    </section>
  )
}
