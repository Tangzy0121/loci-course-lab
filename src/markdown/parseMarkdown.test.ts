import { describe, expect, it } from 'vitest'

import cases from '../../docs/client/markdown/parser-cases.json'
import { parseChapterMarkdown } from './parseMarkdown'

describe('chapter-markdown-v1 parser: shared cases (docs/client/markdown/parser-cases.json)', () => {
  for (const sharedCase of cases.cases) {
    it(sharedCase.name, () => {
      expect(parseChapterMarkdown(sharedCase.markdown)).toEqual(sharedCase.expect)
    })
  }
})

describe('chapter-markdown-v1 parser: contract §6 edge rulings', () => {
  it('separator cells need at least one dash, otherwise the table downgrades to a paragraph', () => {
    expect(parseChapterMarkdown('| a |\n| : |\n| 1 |')).toEqual([
      { kind: 'paragraph', children: [{ kind: 'text', text: '| a |\n| : |\n| 1 |' }] },
    ])
  })

  it('paragraph collection is not interrupted by heading/list/quote-looking lines', () => {
    expect(parseChapterMarkdown('开头\n## 不是标题\n- 不是列表\n> 不是引用')).toEqual([
      { kind: 'paragraph', children: [{ kind: 'text', text: '开头\n## 不是标题\n- 不是列表\n> 不是引用' }] },
    ])
  })

  it('empty bold/italic/code stay literal text', () => {
    expect(parseChapterMarkdown('****')).toEqual([
      { kind: 'paragraph', children: [{ kind: 'text', text: '****' }] },
    ])
    expect(parseChapterMarkdown('x ** y')).toEqual([
      { kind: 'paragraph', children: [{ kind: 'text', text: 'x ** y' }] },
    ])
    expect(parseChapterMarkdown('x `` y')).toEqual([
      { kind: 'paragraph', children: [{ kind: 'text', text: 'x `` y' }] },
    ])
  })

  it('bold and italic may pair across newlines; code and math may not', () => {
    expect(parseChapterMarkdown('**加\n粗** 与 `未\n闭合` 与 $未\n闭合$')).toEqual([
      {
        kind: 'paragraph',
        children: [
          { kind: 'bold', text: '加\n粗' },
          { kind: 'text', text: ' 与 `未\n闭合` 与 $未\n闭合$' },
        ],
      },
    ])
  })

  it('heading content keeps extra leading spaces untrimmed', () => {
    expect(parseChapterMarkdown('##  保留前导空格')).toEqual([
      { kind: 'heading', level: 2, children: [{ kind: 'text', text: ' 保留前导空格' }] },
    ])
  })

  it('tolerates empty and whitespace-only input', () => {
    expect(parseChapterMarkdown('')).toEqual([])
    expect(parseChapterMarkdown('  \n\n \t ')).toEqual([])
  })
})
