import { usePrototype } from '../../app/PrototypeContext'
import { useLocalPrefs } from '../../data/localPrefs'
import { Icon } from '../ui/Icon'

const scopeLabels = {
  learning_overview: '学习概况',
  library: '学习库',
  project: '当前学习书',
  chapter: '当前章节',
  concept: '当前概念',
  selection: '选中文字',
} as const

export function ChatPanel() {
  const { state, activeProject, dispatch } = usePrototype()
  const { sourceHints } = useLocalPrefs()
  const draft = state.chat.draft
  const setDraft = (value: string) => dispatch({ type: 'chat_draft', value })

  if (!state.chat.open) return null

  const close = () => {
    dispatch({ type: 'close_chat' })
  }

  const submit = () => {
    if (!draft.trim()) return
    dispatch({ type: 'send_chat', body: draft.trim() })
    setDraft('')
  }

  return (
    <>
      <button className="overlay-scrim chat-scrim" type="button" aria-label="关闭 Chat" onClick={close} />
      <aside className="chat-panel" role="dialog" aria-modal="true" aria-labelledby="chat-title" onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); close() } }}>
        <header className="overlay-header">
          <div><p><Icon name="spark" size={14} />学习助手</p><h2 id="chat-title">{state.chat.label}</h2>
            <button type="button" className="scope-chip" aria-label={`当前作用域:${scopeLabels[state.chat.scope]},点击切换`} onClick={() => dispatch({ type: 'open_chat', scope: state.chat.scope === 'chapter' ? 'project' : 'chapter', label: state.chat.scope === 'chapter' ? activeProject.title : activeProject.chapters.find(c => c.id === state.activeChapterId)?.title ?? '当前章节' })}>范围:{scopeLabels[state.chat.scope]}<Icon name="chevron" size={13} /></button>
          </div>
          <button type="button" className="icon-button" aria-label="关闭 Chat" onClick={close}><Icon name="close" size={19} /></button>
        </header>
        {state.chat.selection && <div className="chat-selection"><p>选中的正文：{state.chat.selection}</p><button type="button" aria-label="移除选文" onClick={() => dispatch({ type: 'clear_chat_selection' })}>移除</button></div>}
        <div className="chat-messages" aria-live="polite">
          {state.chat.messages.map((message) => (
            <article key={message.id} className={`chat-message chat-message--${message.role}`}>
              <p>{message.body}</p>
              {message.supplement && <small>补充说明 · 不来自当前资料</small>}
              {sourceHints && message.sourceIds && <div className="chat-citations">{message.sourceIds.map((sourceId, index) => <button key={sourceId} type="button" onClick={() => dispatch({ type: 'show_original', anchorId: sourceId })}>来源 {index + 1}</button>)}</div>}
            </article>
          ))}

        </div>
        <footer className="chat-composer">
          <textarea rows={2} aria-label="提问内容" maxLength={2000} value={draft} placeholder={`基于${state.chat.label}提问…`} onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit() } }} />
          <button type="button" aria-label="发送问题" disabled={!draft.trim()} onClick={submit}><Icon name="arrow" size={18} /></button>
        </footer>
      </aside>
    </>
  )
}
