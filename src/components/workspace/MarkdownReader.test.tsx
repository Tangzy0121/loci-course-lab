import { isValidElement } from 'react'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'

import { parseChapterMarkdown } from '../../markdown/parseMarkdown'
import type { SourceAnchor } from '../../types/product'
import { MarkdownReader } from './MarkdownReader'

const anchor = (id: string): SourceAnchor => ({
  id,
  documentId: 'doc-1',
  location: 'p.1',
  excerpt: '摘录',
  precision: 'exact',
})

function collectSourceMarkClicks(node: ReactNode, found: Array<() => void>): void {
  if (Array.isArray(node)) {
    node.forEach((child) => collectSourceMarkClicks(child, found))
    return
  }
  if (!isValidElement(node)) return
  const props = node.props as { className?: string; onClick?: () => void; children?: ReactNode }
  if (props.className === 'source-mark' && props.onClick) {
    found.push(props.onClick)
  }
  collectSourceMarkClicks(props.children, found)
}

describe('markdown chapter reader', () => {
  it('renders blocks as a continuous article flow', () => {
    const nodes = parseChapterMarkdown('## 标题\n\n第一段。\n\n- 要点一\n\n> 引用\n\n| a |\n| --- |\n| 1 |\n\n```python\nx = 1\n```\n\n$$E = mc^2$$')
    const html = renderToStaticMarkup(<MarkdownReader nodes={nodes} anchors={[]} onOpenSource={() => undefined} />)

    expect(html).toContain('<div class="md-reader">')
    expect(html).toContain('<h2 class="md-heading md-heading--2">标题</h2>')
    expect(html).toContain('<p class="md-paragraph">第一段。</p>')
    expect(html).toContain('<ul class="md-list">')
    expect(html).toContain('<blockquote class="md-quote">引用</blockquote>')
    expect(html).toContain('<div class="md-table-wrap"><table class="md-table">')
    expect(html).toContain('<th>a</th>')
    expect(html).toContain('<div class="md-code-wrap"><pre class="md-code" data-language="python"><code>x = 1</code></pre></div>')
    expect(html).toContain('<div class="md-formula-wrap"><p class="md-formula">E = mc^2</p></div>')
  })

  it('renders inline styles and math as escaped React text nodes', () => {
    const nodes = parseChapterMarkdown('**粗** *斜* `码` $E=mc^2$ 这里有 <b>HTML</b>')
    const html = renderToStaticMarkup(<MarkdownReader nodes={nodes} anchors={[]} onOpenSource={() => undefined} />)

    expect(html).toContain('<strong>粗</strong>')
    expect(html).toContain('<em>斜</em>')
    expect(html).toContain('<code class="md-inline-code">码</code>')
    expect(html).toContain('<span class="md-math">E=mc^2</span>')
    expect(html).toContain('&lt;b&gt;HTML&lt;/b&gt;')
    expect(html).not.toContain('<b>HTML</b>')
  })

  it('renders a known sourceId as a clickable source-mark button that calls onOpenSource', () => {
    const nodes = parseChapterMarkdown('结论。[来源 C1]')
    const html = renderToStaticMarkup(<MarkdownReader nodes={nodes} anchors={[anchor('C1')]} onOpenSource={() => undefined} />)
    expect(html).toContain('<button type="button" class="source-mark">来源 C1</button>')

    const opened: string[] = []
    const tree = MarkdownReader({ nodes, anchors: [anchor('C1')], onOpenSource: (anchorId) => opened.push(anchorId) })
    const clicks: Array<() => void> = []
    collectSourceMarkClicks(tree, clicks)
    expect(clicks).toHaveLength(1)
    clicks[0]()
    expect(opened).toEqual(['C1'])
  })

  it('renders an unknown sourceId as literal text, not a button', () => {
    const nodes = parseChapterMarkdown('结论。[来源 C99]')
    const html = renderToStaticMarkup(<MarkdownReader nodes={nodes} anchors={[anchor('C1')]} onOpenSource={() => undefined} />)

    expect(html).toContain('[来源 C99]')
    expect(html).not.toContain('source-mark')
  })
})
