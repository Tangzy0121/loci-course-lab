import { usePrototype } from '../../app/PrototypeContext'
import type { LearningProject } from '../../types/product'
import { Icon } from '../ui/Icon'

export function ChapterRail({ project }: { project: LearningProject }) {
  const { state, dispatch } = usePrototype()
  return (
    <aside className={state.chapterMenuOpen ? 'chapter-rail is-open' : 'chapter-rail'} aria-label="章节目录">
      <header><div><strong>目录</strong><span>{project.chapters.length} 章</span></div><button type="button" className="icon-button chapter-rail__close" aria-label="关闭目录" onClick={() => dispatch({ type: 'toggle_chapters', open: false })}><Icon name="close" size={18} /></button></header>
      <ol>
        {project.chapters.map((chapter) => {
          const active = chapter.id === state.activeChapterId
          return (
            <li key={chapter.id}>
              <button type="button" className={active ? 'is-active' : ''} aria-current={active ? 'step' : undefined} disabled={chapter.taskState === 'pending'} onClick={() => dispatch({ type: 'set_chapter', chapterId: chapter.id })}>
                <span className="chapter-rail__index">{String(chapter.order + 1).padStart(2, '0')}</span>
                <strong>{chapter.title}</strong>
                <small>{active ? '当前' : chapter.taskState === 'ready' ? '' : chapter.taskState === 'running' ? '生成中' : chapter.taskState === 'failed' ? '失败' : '待生成'}</small>
              </button>
            </li>
          )
        })}
      </ol>
      <footer><button type="button" onClick={() => dispatch({ type: 'screen', screen: 'overview' })}><Icon name="more" size={17} />项目设置</button></footer>
    </aside>
  )
}
