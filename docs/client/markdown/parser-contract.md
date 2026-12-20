# chapter-markdown-v1 解析合同(双端共享)

> 日期:2026-09-16
> 状态:实施中(PR: codex/learning-book-markdown-reader)
> 依据:`docs/client/uiux/UIUX-学习书Markdown方向调整方案-2026-09-15.md` §3/§4/§8
> 适用范围:HarmonyOS `entry/src/main/ets/loci/workspace/MarkdownParser.ets` 与 prototype `src/markdown/parseMarkdown.ts` 必须产出**完全相同**的节点结构。对齐证据:两端测试都跑 `parser-cases.json`。

## 1. 节点 Schema

块级节点(`MdBlock`):

```json
{ "kind": "heading",   "level": 2, "children": [MdInline] }
{ "kind": "paragraph", "children": [MdInline] }
{ "kind": "list",      "ordered": false, "items": [[MdInline]] }
{ "kind": "quote",     "children": [MdInline] }
{ "kind": "table",     "header": [[MdInline]], "rows": [[[MdInline]]] }
{ "kind": "code",      "language": "python", "text": "raw code, no trailing newline" }
{ "kind": "formula",   "text": "tex source", "display": true }
```

行内节点(`MdInline`):

```json
{ "kind": "text",    "text": "..." }
{ "kind": "bold",    "text": "...(verbatim, no nested parsing)" }
{ "kind": "italic",  "text": "...(verbatim)" }
{ "kind": "code",    "text": "...(verbatim)" }
{ "kind": "math",    "text": "tex (verbatim)" }
{ "kind": "source",  "sourceId": "C1" }
```

字段规则:
- `heading.level` 只允许 2 或 3。
- `list.items` 每个 item 是一条行内数组;v1 不支持嵌套列表。
- `table.header` 是一行(数组的每个元素是一个单元格的行内数组);`rows` 每行同样结构。
- `code.language` 无语言标注时为 `null`(JSON)/`null`(TS)/`null`(ArkTS)。
- `formula.display` v1 恒为 `true`(块级);行内数学用 `math` 节点。

## 2. 块级解析规则

输入按 `\n` 切行(先去掉 `\r`)。空行(纯空白)是块分隔符。

1. **标题**:行首恰好 2 或 3 个 `#`、后随 ≥1 个空格 → heading,其后内容(含多余前导空格)原样做行内解析,不 trim。`# `、`#### ` 及更多、`###x`(无空格)→ 不识别,按普通段落字面处理。
2. **围栏代码**:行以 ` ``` ` 开头(允许后跟语言标识,如 ` ```python `)→ 进入代码块,直到下一个以 ` ``` ` 开头的行。`text` = 中间行原样 `\n` 连接,不含首尾围栏行,末尾不补换行。**未闭合**(到 EOF 无结束围栏)→ 从起始围栏行起全部按普通段落字面处理(见规则 7)。
3. **块级公式**:单独一行的 `$$` 开始,到下一个单独 `$$` 行结束 → formula(display),`text` = 中间行 `\n` 连接并 trim。单独一行形如 `$$…$$`(同一行开闭,内容非空)→ formula,`text` = 中间内容 trim。**未闭合** → 按普通段落字面处理。
4. **列表**:连续行匹配 `^- (…)$` 或 `^* (…)$` → unordered list;`^\d+\. (…)$` → ordered list。同组连续行合成一个 list;空行或类型切换(有序↔无序)结束当前 list。缩进的续行(前导 ≥2 空格且非新列表项)→ 以单个空格拼入上一 item 文本。v1 不建嵌套结构。
5. **引用**:连续行匹配 `^> (…)$` → 一个 quote 节点,多行内容以 `\n` 连接后做行内解析(换行保留在 text 节点中)。
6. **表格**:一行含 `|` 且**下一行**是分隔行(单元格仅由 `-`、`:`、空格组成,如 `| --- | :-: |`)→ table。表头与每行数据按 `|` 切分、去掉首尾空单元格、各单元格 trim 后做行内解析。**分隔行单元格数 ≠ 表头单元格数,或数据行单元格数 ≠ 表头单元格数 → 整个表格(含分隔行)按普通段落字面处理**。
7. **段落**:其余连续非空行合成一个 paragraph,行间以 `\n` 连接,整体做行内解析。

## 3. 行内解析规则

对一段文本按以下优先级从左到右扫描,先匹配先消费;每个节点内容**不再递归解析**(verbatim):

1. `` `…` `` → code(不支持多反引号围栏,不跨 `\n`)
2. `$…$`(单个 `$`,不跨 `\n`,内容非空且不含 `$`)→ math
3. `**…**` → bold
4. `*…*`(单星号,内容非空)→ italic
5. `[来源 X]`(X = `[A-Za-z0-9-]+`)→ source,`sourceId = X`
6. 其余 → text(相邻 text 合并)

不识别(全部按字面 text 保留):HTML 标签、图片 `![…](…)`、链接 `[…](…)`、`[来源 X]` 以外形式的方括号写法(如 `[来源:C1]`、`【来源 C1】` 均不识别)。

## 4. 安全与降级(渲染层)

- 解析器是纯函数,**对任何输入不抛异常**;所有畸形输入按上文规则降级为字面段落。
- `source` 节点的 `sourceId` 是否存在由**渲染器**对照当前章 `sourceAnchors` 判定:不存在 → 按字面文本 `[来源 X]` 渲染(不可点);存在 → 可点标记,走 openSource 链。
- 解析产物绝不进入 WebView/HTML 执行路径;prototype 渲染一律走 React 文本节点(天然转义),HarmonyOS 走原生 Text/Span。

## 5. 排版语义(渲染映射,两端一致)

| 节点 | 语义 |
| --- | --- |
| heading 2 | 章节主节奏:大字号/字重 + 上方留白 |
| heading 3 | 局部说明:次级字号 |
| paragraph | 正文流,不包卡片 |
| list | 缩进列表,有序带编号 |
| quote | 左侧细线 + 缩进,无装饰阴影 |
| table | 表格,过宽时局部横向滚动 |
| code | 等宽字体块,过长横向滚动 |
| formula | 首版等宽/斜体原文展示,过长横向滚动(不引入 LaTeX 引擎) |
| source | ≥44vp 触控标记,带焦点/按下态 |

## 6. 边界澄清(2026-09-16,entry 实现后拍板,两端必须一致)

共享用例表未覆盖的三处边界,统一裁定如下:

1. **表格分隔行单元格**:除字符集(`-`、`:`、空格)外,每个单元格必须含 **≥1 个 `-`**;纯空格或纯冒号单元格不构成分隔行 → 表格不成立,按段落字面处理。注意这比 GFM 宽松:`- -` 这类含内空格的单元格也接受(GFM 拒绝),双端以此为准。
2. **段落收集不中断**:段落由连续非空行组成,**直到空行为止**;段落中间的 `##`、`-`、`> ` 等行**不**打断段落、不开启新块,一律并入段落字面文本。只有块起始位置(空行之后或文档开头)才做块级识别。
3. **bold/italic 同样要求内容非空**:`****`、`**` 不构成粗体/斜体,按字面文本处理(与 math 的"内容非空"规则对齐)。
4. **行内 code 同样要求内容非空**(2026-09-16 补):`` `` `` 不构成 code 节点,按字面文本处理。
5. **bold/italic 允许跨 `\n` 配对**(2026-09-16 补):段落/引用是多行拼接文本,bold/italic 的结束符搜索不设行界;code/math 仍明确不跨行。
6. **标题空格规则**(2026-09-16 补):标题标记 = 行首恰好 2 或 3 个 `#` 后随 **≥1 个空格**;其后内容(含多余前导空格)原样进入行内解析,不再 trim。
7. **来源编号字符集含连字符**(2026-09-16 补):`[来源 X]` 的 X 由 `[A-Za-z0-9]+` 放宽为 `[A-Za-z0-9-]+`。理由:fixture 锚点 id(如 `src-label`)含连字符,原字符集下引用块来源标记降级为字面文本、不可点;放宽后可直接解析为 source 节点。锚点 id 不变。
