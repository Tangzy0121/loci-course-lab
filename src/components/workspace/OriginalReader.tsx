import { useEffect, useMemo, useState } from 'react'
import type { LearningProject, SourceAnchor } from '../../types/product'

type Source = NonNullable<LearningProject['sources']>[number]

const positions = new Map<string, { page: number; offset: number }>()

function initialPage(anchor: SourceAnchor | undefined): number {
  const match = anchor?.location.match(/\d+/u)
  return match ? Math.max(1, Number(match[0])) : 1
}

export function OriginalReader({ project, targetAnchor }: {
  project: LearningProject
  targetAnchor?: SourceAnchor
}) {
  const sources = project.sources ?? [{ ...project.source, version: 1 }]
  const initial = sources.find((source) => source.id === targetAnchor?.documentId) ?? sources[0]
  const [sourceId, setSourceId] = useState(initial.id)
  const source = sources.find((item) => item.id === sourceId) ?? initial
  const key = `${source.id}:v${source.version ?? 1}`
  const stored = positions.get(key)
  const [page, setPage] = useState(targetAnchor?.documentId === source.id ? initialPage(targetAnchor) : stored?.page ?? 1)
  const pageCount = Number(source.units.match(/\d+/u)?.[0] ?? 1)
  const matchingAnchors = useMemo(() => project.anchors.filter((anchor) => anchor.documentId === source.id), [project.anchors, source.id])

  useEffect(() => {
    positions.set(key, { page, offset: window.scrollY })
  }, [key, page])

  function selectSource(next: Source) {
    positions.set(key, { page, offset: window.scrollY })
    const nextStored = positions.get(`${next.id}:v${next.version ?? 1}`)
    setSourceId(next.id)
    setPage(nextStored?.page ?? 1)
  }

  return (
    <section className="original-reader" aria-label="完整原件阅读器">
      {sources.length > 1 && <div className="original-reader__sources" role="tablist" aria-label="资料">
        {sources.map((item) => <button key={item.id} type="button" role="tab" aria-selected={item.id === source.id} onClick={() => selectSource(item)}>{item.name}</button>)}
      </div>}
      <header className="original-reader__header">
        <div><h1>{source.name}</h1><p>{source.format === 'PDF' ? 'PDF 演示摘录，版式、图表与公式不在课程原型中核验' : source.format === 'DOCX' ? '原文文本，版式可能与原文件不同' : `版本 ${source.version ?? 1}`}</p></div>
        <button type="button" className="original-reader__open" disabled title="课程原型未接入文件系统">原文件未接入</button>
      </header>
      <article className="original-reader__text">
        <p className="eyebrow">演示摘录 · {source.format === 'PDF' ? `原文文本 · 第 ${page} 页` : source.format === 'DOCX' ? '原文文本 · 第 1 段' : 'Markdown 原文'}</p>
        <p>{matchingAnchors.find((anchor) => anchor.location.includes(String(page)))?.excerpt ?? '监督学习依赖带标签样本提供反馈。损失函数描述预测与目标之间的差异，优化过程据此更新参数。'}</p>
        <h2>核查与应用</h2><p>训练数据上的拟合不能替代独立评估。阅读时应同时记录定义、适用条件和来源位置。</p>
        {source.format === 'PDF' && <nav aria-label="PDF 页码"><button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))}>上一页</button><span>{page}/{pageCount}</span><button type="button" onClick={() => setPage((value) => Math.min(pageCount, value + 1))}>下一页</button></nav>}
      </article>
    </section>
  )
}
