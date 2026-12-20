/**
 * chapter-markdown-v1 受控解析器(真源:docs/client/markdown/parser-contract.md,双端共享;
 * 与 entry/src/main/ets/loci/workspace/MarkdownParser.ets 对同一输入产出完全相同的节点树)。
 * 纯函数,对任何输入不抛异常;所有畸形输入按合同 §2/§3 降级为字面段落。
 * 对齐证据:parseMarkdown.test.ts 跑 docs/client/markdown/parser-cases.json 全部用例。
 */

export type MdInline =
  /** text/bold/italic/code/math 的原文(verbatim,不递归解析)。 */
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'italic'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'math'; text: string }
  /** 来源锚点编号;是否可点由渲染层判定。 */
  | { kind: 'source'; sourceId: string }

export type MdBlock =
  /** level 只允许 2 或 3。 */
  | { kind: 'heading'; level: 2 | 3; children: MdInline[] }
  | { kind: 'paragraph'; children: MdInline[] }
  /** 每个 item 一条行内数组;v1 不支持嵌套列表。 */
  | { kind: 'list'; ordered: boolean; items: MdInline[][] }
  | { kind: 'quote'; children: MdInline[] }
  /** header 为一行;rows 每行同结构;每个元素是一个单元格的行内数组。 */
  | { kind: 'table'; header: MdInline[][]; rows: MdInline[][][] }
  /** language 无标注为 null;text 不含首尾围栏行,末尾不补换行。 */
  | { kind: 'code'; language: string | null; text: string }
  /** display v1 恒为 true(块级);行内数学用 math 节点。 */
  | { kind: 'formula'; text: string; display: true }

function isAlnumChar(ch: string): boolean {
  const code = ch.charCodeAt(0)
  // 合同 §3 规则 5 / §6 裁定 7:来源编号字符集 [A-Za-z0-9-](含连字符,fixture 锚点 id 用)
  return (code >= 48 && code <= 57) || (code >= 65 && code <= 90) || (code >= 97 && code <= 122) || code === 45
}

/**
 * 行内解析(合同 §3):按优先级从左到右扫描,先匹配先消费;节点内容不递归解析。
 * 相邻 text 由扫描缓冲天然合并。
 */
export function parseInline(text: string): MdInline[] {
  const nodes: MdInline[] = []
  let buf = ''
  const flush = (): void => {
    if (buf.length > 0) {
      nodes.push({ kind: 'text', text: buf })
      buf = ''
    }
  }
  let i = 0
  while (i < text.length) {
    const ch = text.charAt(i)
    // 1. `…` → code(不支持多反引号围栏,不跨 \n,内容非空)
    if (ch === '`') {
      let j = i + 1
      while (j < text.length && text.charAt(j) !== '`' && text.charAt(j) !== '\n') {
        j += 1
      }
      if (j < text.length && text.charAt(j) === '`' && j > i + 1) {
        flush()
        nodes.push({ kind: 'code', text: text.substring(i + 1, j) })
        i = j + 1
        continue
      }
      buf += ch
      i += 1
      continue
    }
    // 2. $…$(单个 $,不跨 \n,内容非空且不含 $)→ math
    if (ch === '$') {
      let j = i + 1
      while (j < text.length && text.charAt(j) !== '$' && text.charAt(j) !== '\n') {
        j += 1
      }
      if (j < text.length && text.charAt(j) === '$' && j > i + 1) {
        flush()
        nodes.push({ kind: 'math', text: text.substring(i + 1, j) })
        i = j + 1
        continue
      }
      buf += ch
      i += 1
      continue
    }
    // 3. **…** → bold(内容非空;结束符搜索不设行界,允许跨 \n)
    if (ch === '*' && text.charAt(i + 1) === '*') {
      const close = text.indexOf('**', i + 2)
      if (close > i + 2) {
        flush()
        nodes.push({ kind: 'bold', text: text.substring(i + 2, close) })
        i = close + 2
        continue
      }
      buf += ch
      i += 1
      continue
    }
    // 4. *…*(单星号,内容非空,允许跨 \n)→ italic
    if (ch === '*') {
      const close = text.indexOf('*', i + 1)
      if (close > i + 1) {
        flush()
        nodes.push({ kind: 'italic', text: text.substring(i + 1, close) })
        i = close + 1
        continue
      }
      buf += ch
      i += 1
      continue
    }
    // 5. [来源 X](X = [A-Za-z0-9-]+)→ source
    if (ch === '[' && text.startsWith('[来源 ', i)) {
      let j = i + 4
      while (j < text.length && isAlnumChar(text.charAt(j))) {
        j += 1
      }
      if (j > i + 4 && text.charAt(j) === ']') {
        flush()
        nodes.push({ kind: 'source', sourceId: text.substring(i + 4, j) })
        i = j + 1
        continue
      }
      buf += ch
      i += 1
      continue
    }
    // 6. 其余 → text(HTML/图片/链接/其他方括号写法在此字面保留)
    buf += ch
    i += 1
  }
  flush()
  return nodes
}

/** 渲染层降级(合同 §4):sourceId 不在锚点集合中 → 换成字面文本 [来源 X];命中 → 原样保留。 */
export function substituteUnknownSources(children: MdInline[], sourceIds: string[]): MdInline[] {
  return children.map((node): MdInline => {
    if (node.kind !== 'source') {
      return node
    }
    if (sourceIds.includes(node.sourceId)) {
      return node
    }
    return { kind: 'text', text: `[来源 ${node.sourceId}]` }
  })
}

function headingBlock(level: 2 | 3, content: string): MdBlock {
  return { kind: 'heading', level, children: parseInline(content) }
}

function paragraphBlock(text: string): MdBlock {
  return { kind: 'paragraph', children: parseInline(text) }
}

/** 围栏代码:结束行 = 下一个以 ``` 开头的行;找不到返回 -1(未闭合 → 降级)。 */
function findFenceClose(lines: string[], start: number): number {
  for (let j = start + 1; j < lines.length; j++) {
    if (lines[j].startsWith('```')) {
      return j
    }
  }
  return -1
}

/** 块级公式:结束行 = 下一个单独 $$ 行;找不到返回 -1(未闭合 → 降级)。 */
function findFormulaClose(lines: string[], start: number): number {
  for (let j = start + 1; j < lines.length; j++) {
    if (lines[j].trim() === '$$') {
      return j
    }
  }
  return -1
}

/** 单独一行形如 $$…$$(同一行开闭,内容非空)→ 公式原文;否则返回 null。 */
function oneLineFormula(line: string): string | null {
  const trimmed = line.trim()
  if (trimmed.length > 4 && trimmed.startsWith('$$') && trimmed.endsWith('$$')) {
    const inner = trimmed.substring(2, trimmed.length - 2).trim()
    if (inner.length > 0) {
      return inner
    }
  }
  return null
}

/** 无序列表项:- 或 * 前缀(标记后恰好一个空格)。 */
function unorderedItemContent(line: string): string | null {
  if (line.startsWith('- ') || line.startsWith('* ')) {
    return line.substring(2)
  }
  return null
}

/** 有序列表项:^\d+\. (…)$。 */
function orderedItemContent(line: string): string | null {
  let i = 0
  while (i < line.length && line.charAt(i) >= '0' && line.charAt(i) <= '9') {
    i += 1
  }
  if (i === 0 || i + 1 >= line.length) {
    return null
  }
  if (line.charAt(i) !== '.' || line.charAt(i + 1) !== ' ') {
    return null
  }
  return line.substring(i + 2)
}

/** 表格行按 | 切分:去掉首尾空单元格,各单元格 trim。 */
function splitTableRow(line: string): string[] {
  const parts = line.split('|')
  let start = 0
  let end = parts.length
  if (parts.length > 0 && parts[0].trim().length === 0) {
    start = 1
  }
  if (end > start && parts[end - 1].trim().length === 0) {
    end -= 1
  }
  const cells: string[] = []
  for (let k = start; k < end; k++) {
    cells.push(parts[k].trim())
  }
  return cells
}

/** 分隔行单元格:仅由 -、:、空格组成且至少一个 -(对齐 GFM 分隔单元)。 */
function isSeparatorCell(cell: string): boolean {
  if (cell.length === 0) {
    return false
  }
  let hasDash = false
  for (let k = 0; k < cell.length; k++) {
    const ch = cell.charAt(k)
    if (ch !== '-' && ch !== ':' && ch !== ' ') {
      return false
    }
    if (ch === '-') {
      hasDash = true
    }
  }
  return hasDash
}

function isSeparatorRow(line: string): boolean {
  const cells = splitTableRow(line)
  if (cells.length === 0) {
    return false
  }
  return cells.every((cell) => isSeparatorCell(cell))
}

function toInlineRows(rows: string[][]): MdInline[][][] {
  return rows.map((row) => row.map((cell) => parseInline(cell)))
}

/**
 * 表格(合同 §2.6):表头 + 分隔行 + 连续含 | 的数据行。
 * 分隔行或任一数据行单元格数 ≠ 表头 → 返回 start(不消费,整表降级为段落)。
 */
function consumeTable(lines: string[], start: number, blocks: MdBlock[]): number {
  const headerCells = splitTableRow(lines[start])
  const separatorCells = splitTableRow(lines[start + 1])
  if (headerCells.length === 0 || separatorCells.length !== headerCells.length) {
    return start
  }
  const rows: string[][] = []
  let j = start + 2
  while (j < lines.length && lines[j].trim().length > 0 && lines[j].includes('|')) {
    const cells = splitTableRow(lines[j])
    if (cells.length !== headerCells.length) {
      return start
    }
    rows.push(cells)
    j += 1
  }
  blocks.push({
    kind: 'table',
    header: headerCells.map((cell) => parseInline(cell)),
    rows: toInlineRows(rows),
  })
  return j
}

/** 列表(合同 §2.4):同组连续行合成一个 list;类型切换/空行/非续行结束。 */
function consumeList(lines: string[], start: number, blocks: MdBlock[]): number {
  const ordered = orderedItemContent(lines[start]) !== null
  const items: string[] = []
  let j = start
  while (j < lines.length) {
    const line = lines[j]
    const unordered = unorderedItemContent(line)
    if (unordered !== null) {
      if (ordered) {
        break
      }
      items.push(unordered)
      j += 1
      continue
    }
    const orderedContent = orderedItemContent(line)
    if (orderedContent !== null) {
      if (!ordered) {
        break
      }
      items.push(orderedContent)
      j += 1
      continue
    }
    // 缩进续行(前导 ≥2 空格且非空)→ 以单个空格拼入上一 item
    if (line.startsWith('  ') && line.trim().length > 0 && items.length > 0) {
      items[items.length - 1] = `${items[items.length - 1]} ${line.trim()}`
      j += 1
      continue
    }
    break
  }
  blocks.push({
    kind: 'list',
    ordered,
    items: items.map((item) => parseInline(item)),
  })
  return j
}

/** 引用(合同 §2.5):连续 > 行合成一个 quote,多行以 \n 连接后整体行内解析。 */
function consumeQuote(lines: string[], start: number, blocks: MdBlock[]): number {
  const parts: string[] = []
  let j = start
  while (j < lines.length && lines[j].startsWith('> ')) {
    parts.push(lines[j].substring(2))
    j += 1
  }
  blocks.push({ kind: 'quote', children: parseInline(parts.join('\n')) })
  return j
}

function parseBlocks(markdown: string): MdBlock[] {
  const lines = markdown.replace(/\r/g, '').split('\n')
  const blocks: MdBlock[] = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    // 空行(纯空白)是块分隔符
    if (line.trim().length === 0) {
      i += 1
      continue
    }
    // 1. 标题:### 先于 ## 判定;# / #### 及更多不识别 → 段落;内容(含多余前导空格)原样进入行内解析
    if (line.startsWith('### ')) {
      blocks.push(headingBlock(3, line.substring(4)))
      i += 1
      continue
    }
    if (line.startsWith('## ')) {
      blocks.push(headingBlock(2, line.substring(3)))
      i += 1
      continue
    }
    if (line.startsWith('```')) {
      // 2. 围栏代码;未闭合 → 从围栏行起按段落字面处理
      const close = findFenceClose(lines, i)
      if (close > i) {
        const language = line.substring(3).trim()
        blocks.push({
          kind: 'code',
          language: language.length > 0 ? language : null,
          text: lines.slice(i + 1, close).join('\n'),
        })
        i = close + 1
        continue
      }
    } else if (line.trim() === '$$') {
      // 3. 块级公式(围栏形);未闭合 → 按段落字面处理
      const close = findFormulaClose(lines, i)
      if (close > i) {
        blocks.push({
          kind: 'formula',
          text: lines.slice(i + 1, close).join('\n').trim(),
          display: true,
        })
        i = close + 1
        continue
      }
    } else {
      const inlineFormula = oneLineFormula(line)
      if (inlineFormula !== null) {
        blocks.push({ kind: 'formula', text: inlineFormula, display: true })
        i += 1
        continue
      }
      // 4. 列表
      if (unorderedItemContent(line) !== null || orderedItemContent(line) !== null) {
        i = consumeList(lines, i, blocks)
        continue
      }
      // 5. 引用
      if (line.startsWith('> ')) {
        i = consumeQuote(lines, i, blocks)
        continue
      }
      // 6. 表格:当前行含 | 且下一行是分隔行;列数不符 → 整表降级为段落
      if (line.includes('|') && i + 1 < lines.length && isSeparatorRow(lines[i + 1])) {
        const next = consumeTable(lines, i, blocks)
        if (next > i) {
          i = next
          continue
        }
      }
    }
    // 7. 段落:其余连续非空行合成一个 paragraph,行间以 \n 连接;
    //    段落中间的 ##、-、> 等行不打断(合同 §6.2)
    const start = i
    i += 1
    while (i < lines.length && lines[i].trim().length > 0) {
      i += 1
    }
    blocks.push(paragraphBlock(lines.slice(start, i).join('\n')))
  }
  return blocks
}

/** 合同 §4:解析器是纯函数,对任何输入不抛异常;意外错误降级为整段字面段落。 */
export function parseChapterMarkdown(markdown: string): MdBlock[] {
  try {
    return parseBlocks(markdown)
  } catch {
    return [{
      kind: 'paragraph',
      children: [{ kind: 'text', text: markdown }],
    }]
  }
}
