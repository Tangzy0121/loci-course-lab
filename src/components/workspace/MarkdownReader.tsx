/**
 * chapter-markdown-v1 阅读器:把 MdBlock[] 渲染成连续文章流(合同 §5 排版语义)。
 * 段落不包卡片;表格/代码/公式过宽时容器局部横向滚动,页面不横移;
 * source 节点命中当前章锚点 → 可点标记(走 onOpenSource),否则字面文本 [来源 X]。
 * 一律走 React 文本节点(天然转义),不使用 dangerouslySetInnerHTML。
 */
import { Fragment } from 'react'
import type { ReactNode } from 'react'
import type { MdBlock, MdInline } from '../../markdown/parseMarkdown'
import type { SourceAnchor } from '../../types/product'

interface MarkdownReaderProps {
  nodes: MdBlock[]
  /** 当前章可用来源锚点;未命中的 source 节点按字面文本渲染。 */
  anchors: SourceAnchor[]
  onOpenSource: (anchorId: string) => void
}

function renderInline(
  node: MdInline,
  key: number,
  knownSourceIds: Set<string>,
  onOpenSource: (anchorId: string) => void,
): ReactNode {
  switch (node.kind) {
    case 'bold':
      return <strong key={key}>{node.text}</strong>
    case 'italic':
      return <em key={key}>{node.text}</em>
    case 'code':
      return <code key={key} className="md-inline-code">{node.text}</code>
    case 'math':
      return <span key={key} className="md-math">{node.text}</span>
    case 'source':
      if (knownSourceIds.has(node.sourceId)) {
        return (
          <button key={key} type="button" className="source-mark" onClick={() => onOpenSource(node.sourceId)}>
            来源 {node.sourceId}
          </button>
        )
      }
      return <Fragment key={key}>{`[来源 ${node.sourceId}]`}</Fragment>
    default:
      return <Fragment key={key}>{node.text}</Fragment>
  }
}

function renderInlines(children: MdInline[], knownSourceIds: Set<string>, onOpenSource: (anchorId: string) => void): ReactNode[] {
  return children.map((node, index) => renderInline(node, index, knownSourceIds, onOpenSource))
}

function renderBlock(
  block: MdBlock,
  index: number,
  knownSourceIds: Set<string>,
  onOpenSource: (anchorId: string) => void,
): ReactNode {
  const key = `md-${index}-${block.kind}`
  switch (block.kind) {
    case 'heading':
      if (block.level === 2) {
        return <h2 key={key} className="md-heading md-heading--2">{renderInlines(block.children, knownSourceIds, onOpenSource)}</h2>
      }
      return <h3 key={key} className="md-heading md-heading--3">{renderInlines(block.children, knownSourceIds, onOpenSource)}</h3>
    case 'paragraph':
      return <p key={key} className="md-paragraph">{renderInlines(block.children, knownSourceIds, onOpenSource)}</p>
    case 'list': {
      const items = block.items.map((item, itemIndex) => (
        <li key={itemIndex}>{renderInlines(item, knownSourceIds, onOpenSource)}</li>
      ))
      if (block.ordered) {
        return <ol key={key} className="md-list md-list--ordered">{items}</ol>
      }
      return <ul key={key} className="md-list">{items}</ul>
    }
    case 'quote':
      return <blockquote key={key} className="md-quote">{renderInlines(block.children, knownSourceIds, onOpenSource)}</blockquote>
    case 'table':
      return (
        <div key={key} className="md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>{block.header.map((cell, cellIndex) => <th key={cellIndex}>{renderInlines(cell, knownSourceIds, onOpenSource)}</th>)}</tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={rowIndex}>{row.map((cell, cellIndex) => <td key={cellIndex}>{renderInlines(cell, knownSourceIds, onOpenSource)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'code':
      return (
        <div key={key} className="md-code-wrap">
          <pre className="md-code" data-language={block.language ?? undefined}><code>{block.text}</code></pre>
        </div>
      )
    case 'formula':
      return (
        <div key={key} className="md-formula-wrap">
          <p className="md-formula">{block.text}</p>
        </div>
      )
  }
}

export function MarkdownReader({ nodes, anchors, onOpenSource }: MarkdownReaderProps) {
  const knownSourceIds = new Set(anchors.map((anchor) => anchor.id))
  return (
    <div className="md-reader">
      {nodes.map((block, index) => renderBlock(block, index, knownSourceIds, onOpenSource))}
    </div>
  )
}
