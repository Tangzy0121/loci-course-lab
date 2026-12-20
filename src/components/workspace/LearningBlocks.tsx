import type { LearningBlock } from '../../types/product'
import { Icon } from '../ui/Icon'

export function LearningBlockView({ block }: { block: LearningBlock }) {
  if (block.type === 'quiz' || block.type === 'feynman') return null

  if (block.type === 'explanation') return (
    <section className="learning-block learning-block--explanation" id={block.id}>
      <header><p className="block-kicker">讲解</p><h3>{block.title}</h3></header>
      <p>{block.body}</p>
      <div className="key-point"><i aria-hidden="true" /><div><strong>关键判断</strong><span>{block.keyPoint}</span></div></div>
    </section>
  )

  if (block.type === 'example') return (
    <section className="learning-block learning-block--example" id={block.id}>
      <header><p className="block-kicker">示例</p><h3>{block.title}</h3></header>
      <p>{block.scenario}</p><div className="takeaway"><span>从例子带走</span><strong>{block.takeaway}</strong></div>
    </section>
  )

  if (block.type === 'formula_or_conclusion') return (
    <section className="learning-block learning-block--conclusion" id={block.id}>
      <header><p className="block-kicker">{block.formula ? '公式与结论' : '关键结论'}</p><h3>{block.title}</h3></header>
      {block.formula && <code>{block.formula}</code>}<p>{block.body}</p>
    </section>
  )

  return (
    <figure className="learning-block learning-block--citation" id={block.id}>
      <Icon name="quote" size={22} /><blockquote>{block.excerpt}</blockquote><figcaption>{block.title}</figcaption>
    </figure>
  )
}
