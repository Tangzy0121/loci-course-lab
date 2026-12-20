import { useState, useSyncExternalStore } from 'react'
import { usePrototype } from '../app/PrototypeContext'
import { ImmersiveHeader } from '../components/shell/ImmersiveHeader'
import { Button } from '../components/ui/Button'

export function ReviewPage() {
  const { state, activeProject, dispatch, reviewMocks } = usePrototype()
  const store = reviewMocks.context(activeProject.id)
  const snapshot = useSyncExternalStore(store.subscribe, store.snapshot, store.snapshot)
  const chapters = activeProject.chapters.filter((chapter) => chapter.taskState === 'ready')
  const [chapterId, setChapterId] = useState(chapters.find((chapter) => chapter.id === state.activeChapterId)?.id ?? chapters[0]?.id ?? '')
  const [setup, setSetup] = useState(!snapshot.session)
  const [fail, setFail] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [feedbackId, setFeedbackId] = useState('')
  const chapter = chapters.find((entry) => entry.id === chapterId)
  const batches = snapshot.batches.filter((batch) => batch.chapterId === chapterId)
  const latest = batches[batches.length - 1]
  const session = snapshot.session
  const current = session?.questions.find((question) => session.answers[question.id] === undefined)
  const feedback = session?.questions.find((question) => question.id === feedbackId)
  const question = feedback ?? current
  const active = !!current
  const saved = Object.keys(session?.answers ?? {}).length
  const back = () => dispatch({ type: 'screen', screen: 'workspace' })

  return <div className="immersive-page review-page">
    <ImmersiveHeader title="短复习" meta={activeProject.title} backTo="workspace" />
    <main className="review-layout">
      <p className="eyebrow">原型演示 · 不连接出题服务</p>
      <header className="review-progress"><h1>{session ? `${saved} / ${session.questions.length}` : '这次没有到期复习'}</h1></header>
      <Button variant="secondary" onClick={() => setSetup(!setup)}>{setup ? '收起章节出题' : '章节出题与历史题目'}</Button>
      {setup ? <section className="review-setup">
        <h2>{active ? '未完成的复习已保留' : '按章复习'}</h2>
        <p>选择已生成章节。出题与重新出题保留正文、阅读位置和旧作答。</p>
        <label className="field">复习章节<select value={chapterId} disabled={snapshot.generating} onChange={(event) => setChapterId(event.target.value)}>
          {chapters.map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
        </select></label>
        {!chapters.length && <p>还没有可出题章节，请先完成正文生成。</p>}
        <details><summary>状态演示</summary><label><input type="checkbox" checked={fail} onChange={(event) => setFail(event.target.checked)} />演示出题失败</label></details>
        {snapshot.generating && <p role="status">正在出题，可以先回到学习书。</p>}
        {latest?.status === 'failed' && <p role="alert">出题失败，可以重试；已有题目与作答保留。</p>}
        <Button disabled={!chapter || snapshot.generating} onClick={() => { if (chapter) void store.generate(activeProject, chapter, fail, latest?.status === 'ready') }}>
          {snapshot.generating ? '出题中…' : latest?.status === 'failed' ? '重试出题' : latest?.status === 'ready' ? '重新出题' : '为本章出题'}
        </Button>
        {active && <><p>开始另一批题目前，请先完成当前复习。</p><Button variant="secondary" onClick={() => setSetup(false)}>继续未完成复习</Button></>}
        <div className="review-batches">{batches.filter((batch) => batch.status === 'ready').map((batch, index) =>
          <Button key={batch.id} variant="secondary" disabled={active} onClick={() => { store.open(batch); setFeedbackId(''); setSelected(null); setSetup(false) }}>第 {index + 1} 批 · {batch.questions.length} 道题</Button>)}</div>
        {snapshot.history.map((entry, index) => <details key={index}><summary>历史复习 · {Object.keys(entry.answers).length}/{entry.questions.length} 已答</summary>
          {entry.questions.map((question) => <p key={question.id}>{question.question}<br />{entry.answers[question.id] === question.answer ? '与资料一致' : '仍需巩固'} · {question.feedback}</p>)}
        </details>)}
      </section> : question && session ? <section className="review-card">
        <header><span>章节小测</span><strong>{snapshot.batches.find((batch) => batch.id === session.batchId)?.title}</strong></header><h2>{question.question}</h2>
        {!feedback ? <><div className="review-options">{question.options.map((option, index) =>
          <button key={index} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}>{selected === index ? '● ' : '○ '}{option}</button>)}</div>
          <footer><Button variant="ghost" onClick={back}>先结束</Button><Button disabled={selected === null} onClick={() => {
            if (selected !== null) { store.submit(question.id, selected); setFeedbackId(question.id) }
          }}>提交判断</Button></footer></> : <div className="review-feedback"><div><strong>{session.answers[question.id] === question.answer ? '已保存回答 · 与资料一致' : '已保存回答 · 还需巩固'}</strong><p>{question.feedback}</p></div>
          <Button onClick={() => { setFeedbackId(''); setSelected(null) }}>{current ? '下一项' : '查看结果'}</Button></div>}
      </section> : session ? <section className="review-complete"><h2>这次复习已完成</h2><p>已保存 {saved} 条原型作答。正式章节小测首版暂不影响掌握状态或到期安排。</p><Button onClick={back}>返回学习书</Button></section> : <p>无到期项也可以明确触发章节出题。</p>}
      <Button variant="ghost" onClick={back}>返回学习书</Button>
    </main>
  </div>
}
