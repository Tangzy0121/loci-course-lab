import { useEffect, useRef } from 'react'
import { usePrototype } from '../app/PrototypeContext'
import { Button } from '../components/ui/Button'
import { Icon } from '../components/ui/Icon'
import { ChapterRail } from '../components/workspace/ChapterRail'
import { ChapterSummary } from '../components/workspace/ChapterSummary'
import { LearningBlockView } from '../components/workspace/LearningBlocks'
import { MarkdownReader } from '../components/workspace/MarkdownReader'
import { parseChapterMarkdown } from '../markdown/parseMarkdown'
import { filterReadingBlocks } from '../components/workspace/readingBlocks'
import { OriginalReader } from '../components/workspace/OriginalReader'

export function WorkspacePage() {
  const { state, activeProject, dispatch, readingPositions } = usePrototype()
  const chapter = activeProject.chapters.find((entry) => entry.id === state.activeChapterId) ?? activeProject.chapters[0]
  const readingBlocks = filterReadingBlocks(chapter.blocks)
  const isMarkdownChapter = chapter.contentFormat === 'markdown-v1' && (chapter.contentMarkdown?.trim().length ?? 0) > 0
  const chapterSourceIds = new Set(chapter.sourceIds ?? chapter.blocks.flatMap((block) => block.sourceIds))
  const chapterAnchors = activeProject.anchors.filter((anchor) => chapterSourceIds.has(anchor.id))
  const heroAnchorId = chapterAnchors[0]?.id
  const originalAnchor = activeProject.anchors.find((anchor) => anchor.id === state.originalAnchorId)
  const readerRef = useRef<HTMLElement>(null)
  const positionKey = JSON.stringify([activeProject.id, chapter.id])
  useEffect(() => {
    if (readerRef.current) readerRef.current.scrollTop = state.workspaceMode === 'book' ? readingPositions.get(positionKey) ?? 0 : 0
  }, [positionKey, state.workspaceMode, readingPositions])
  const openChat = () => {
    const selection = window.getSelection()
    const text = selection?.anchorNode?.parentElement?.closest('.reader') ? selection.toString() : ''
    dispatch({ type: 'open_chat', scope: 'chapter', label: chapter.title, selection: text })
  }
  return (
    <div className="immersive-page workspace-page workspace-page--reading">
      <header className="immersive-header" aria-label={activeProject.title}>
        <button type="button" className="icon-button" aria-label="返回学习库" onClick={() => dispatch({ type: 'navigate', destination: 'library' })}><Icon name="back" /></button>
        <div className="workspace-mode-tabs" role="tablist" aria-label="阅读内容">
          <button type="button" role="tab" aria-selected={state.workspaceMode === 'book'} onClick={() => dispatch({ type: 'show_book' })}>学习书</button>
          <button type="button" role="tab" aria-selected={state.workspaceMode === 'original'} onClick={() => dispatch({ type: 'show_original' })}>原件</button>
        </div>
        <button type="button" className="icon-button" aria-label="打开章节目录" onClick={() => dispatch({ type: 'toggle_chapters', open: true })}><Icon name="list" /></button>
      </header>
      <div className="workspace-layout">
        <ChapterRail project={activeProject} />
        <main className="workspace-main" ref={readerRef} onScroll={event => {
          if (state.workspaceMode === 'book') readingPositions.set(positionKey, event.currentTarget.scrollTop)
        }}>
          {state.workspaceMode === 'original' ? <OriginalReader project={activeProject} targetAnchor={originalAnchor} /> :
          <article className="reader">
            <header className="chapter-hero">
              <h1>{chapter.title}</h1>
              {heroAnchorId ? <p>来源范围：{chapter.sourceRange}</p> : null}
            </header>
            {chapter.taskState === 'running' ? <section className="chapter-state"><span className="chapter-state__pulse"><Icon name="spark" size={25} /></span><p className="eyebrow">正在生成</p><h2>这一章还在组织内容</h2><p>已有章节和学习记录不受影响。你可以离开，完成后会在学习库出现项目通知。</p><Button variant="secondary" onClick={() => dispatch({ type: 'set_chapter', chapterId: activeProject.chapters.find((entry) => entry.taskState === 'ready')?.id ?? chapter.id })}>阅读已有章节</Button></section> : chapter.taskState === 'failed' ? <section className="chapter-state chapter-state--failed"><span><Icon name="warning" size={25} /></span><p className="eyebrow">部分可用</p><h2>这一章生成失败了</h2><p>已有内容、笔记和学习证据都已保留。重试只从当前失败阶段继续。</p><Button variant="primary" icon="refresh" onClick={() => dispatch({ type: 'retry_project' })}>重新生成本章</Button></section> : isMarkdownChapter ? <><MarkdownReader nodes={parseChapterMarkdown(chapter.contentMarkdown ?? '')} anchors={[]} onOpenSource={() => undefined} /><ChapterSummary chapter={chapter} project={activeProject} /></> : chapter.contentFormat === 'markdown-v1' || chapter.blocks.length === 0 ? <section className="chapter-state"><span className="chapter-state__pulse"><Icon name="spark" size={25} /></span><p className="eyebrow">正在校验</p><h2>正文即将发布</h2><p>完整文章会在来源与结构校验通过后一次显示。</p></section> : <><div className="learning-blocks">{readingBlocks.map((block) => <LearningBlockView key={block.id} block={block} />)}</div><ChapterSummary chapter={chapter} project={activeProject} /></>}
          </article>}
        </main>
        <nav className="workspace-bottom-bar" aria-label="学习书工具">
          <button type="button" id="workspace-ask" onClick={openChat}>提问</button>
          <button type="button" onClick={() => dispatch({ type: 'screen', screen: 'review' })}>复习</button>
        </nav>
      </div>
    </div>
  )
}
