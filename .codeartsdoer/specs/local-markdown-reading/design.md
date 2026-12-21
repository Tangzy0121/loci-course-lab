# 本地 Markdown 导入与阅读 技术设计

> 来源需求：`.codeartsdoer/specs/local-markdown-reading/spec.md`
> 范围：FR-01 至 FR-05、AC-01 至 AC-10
> 技术栈：React 18 + TypeScript + Vite + Vitest（纯前端，无后端）

---

# 一、需求与存量功能关系分析

## 1.1 需求功能与存量功能对比

### 1.1.1 已实现功能

| 需求功能 | 存量功能 | 代码位置 | 匹配度 |
|---------|---------|---------|--------|
| 受控 Markdown 解析（不执行脚本/HTML） | `parseChapterMarkdown` 纯函数解析器，对任何输入不抛异常，畸形输入降级为字面段落 | `src/markdown/parseMarkdown.ts:427` | 100% |
| Markdown 受控渲染（不使用 `dangerouslySetInnerHTML`） | `MarkdownReader` 走 React 文本节点天然转义，渲染 `MdBlock[]` 为连续文章流 | `src/components/workspace/MarkdownReader.tsx:108` | 100% |
| 围栏代码块识别（避免伪标题） | `findFenceClose` 识别围栏代码块边界，块内内容作为 `code` 节点 | `src/markdown/parseMarkdown.ts:158` | 75% |
| 创建项目文件选择入口 | `CreateProjectPage` 提供 `<input type="file" accept=".pdf,.md,.markdown,.docx">` 与文件名/大小展示 | `src/pages/CreateProjectPage.tsx:32` | 50% |
| 学习设置表单（目标/水平/深度/主题色） | `CreateProjectPage` 第二步表单，dispatch `patch_draft` 更新 `CreateDraft` | `src/pages/CreateProjectPage.tsx:67` | 100% |
| 方案页大纲编辑（标题/排序/删除） | `PlanPage` 支持章节标题编辑、上移/下移/删除，dispatch `update_plan` | `src/pages/PlanPage.tsx:10` | 75% |
| 工作区"学习书/原件"双视图切换 | `WorkspacePage` 通过 `workspaceMode` 状态切换 `book`/`original` | `src/pages/WorkspacePage.tsx:36` | 75% |
| 章节目录导航 | `ChapterRail` 渲染 `project.chapters` 列表，支持切换 `activeChapterId` | `src/components/workspace/ChapterRail.tsx:5` | 75% |
| 学习库项目列表与打开 | `LibraryPage` 列出 `state.projects`，支持搜索/过滤/打开项目 | `src/pages/LibraryPage.tsx:16` | 75% |
| 本地存储读写（学习偏好） | `localPrefs.ts` 使用 `localStorage` 读写学习深度/来源提示，失败回落默认值 | `src/data/localPrefs.ts:33` | 50% |
| 全局状态管理（reducer + context） | `PrototypeContext` 使用 `useReducer` 管理 `PrototypeState`，含 screen/projects/draft 等 | `src/app/PrototypeContext.tsx:128` | 75% |

### 1.1.2 需要扩展的功能

| 需求功能 | 存量功能 | 差异说明 | 扩展方向 |
|---------|---------|---------|---------|
| FR-01 文件内容读取与 UTF-8 校验 | `CreateProjectPage.pickFile` 仅记录 `file.name/format/size`，不读取文件内容 | 输入输出差异：现有只存元数据，需求要求读取完整 UTF-8 文本；业务逻辑差异：需求要求校验非空、不超过 1 MiB、UTF-8 读取成功；边界差异：需求要求失败不残留上次内容 | 扩展 `pickFile` 使用 `FileReader`/`file.text()` 读取内容；新增 `validateImportFile` 纯函数执行扩展名/大小/空白/读取校验；扩展 `CreateDraft` 增加 `fileContent` 字段 |
| FR-02 真实 ATX 标题提取（level 1-6） | `parseChapterMarkdown` 仅识别 level 2-3 标题（`##`/`###`），`#`/`####`+ 降级为段落 | 输入输出差异：需求要求 level 1-6 全部提取作为大纲；业务逻辑差异：需求要求忽略围栏代码块伪标题并保留来源位置；现有解析器不输出行号 | 新增独立的 `extractOutline` 纯函数（不修改 `parseChapterMarkdown`），扫描行级 ATX 标题并跟踪围栏代码块状态，输出 `OutlineItem[]` 含 level/text/line |
| FR-03 原件展示真实文件内容 | `OriginalReader` 展示固定 Mock 文本（`'监督学习依赖带标签样本...'`），不支持 Markdown 原件 | 输入输出差异：需求要求展示用户导入的完整 Markdown 正文；业务逻辑差异：需求要求受控渲染真实内容而非 Mock；边界差异：无标题文件也要完整可读 | 扩展 `OriginalReader` 接受 `markdownContent` prop，当项目类型为本地导入时使用 `MarkdownReader` 渲染真实内容；保留既有 PDF/DOCX 演示入口但标注"不会读取正文" |
| FR-04 项目数据持久化与恢复 | `localPrefs.ts` 仅持久化学习偏好（深度/来源提示），不持久化项目数据 | 输入输出差异：需求要求持久化完整项目快照（文件内容/元数据/大纲/设置/阅读位置）；业务逻辑差异：需求要求版本化、命名空间隔离、损坏降级；边界差异：需求要求刷新后恢复阅读位置 | 新增 `localProjectStore` 模块，使用独立命名空间键 `loci:local-project:v1`，封装读/写/校验/降级；扩展 `PrototypeContext` 在启动时从存储恢复、在变更时写入 |
| FR-05 项目类型区分与真实文案 | `LearningProject` 类型无项目来源标识；`planFromDraft` 从 Mock 模板 `project-hcai` 复制章节 | 输入输出差异：需求要求本地导入项目与 Mock 项目有明确类型标识；业务逻辑差异：需求要求本地项目大纲来自真实文件而非 Mock 模板；边界差异：需求要求禁用"AI 已生成"等无证据文案 | 扩展 `LearningProject` 增加 `origin: 'local-import' \| 'mock-demo'` 字段；新增 `buildLocalProject` 构造本地项目（不复用 Mock 模板章节）；为 Mock 项目补充统一演示标识；移除/禁用本地项目的无证据文案 |
| 阅读位置持久化 | `WorkspacePage` 使用 `readingPositions`（内存 `Map`）记录滚动位置，刷新后丢失 | 输入输出差异：需求要求刷新后恢复；现有仅会话内有效 | 扩展阅读位置写入 `localProjectStore`；`WorkspacePage` 启动时从存储恢复滚动位置与章节锚点 |

### 1.1.3 需要新增的功能或接口

**文件校验模块（FR-01）**

- `validateImportFile(file: File): Promise<ImportValidationResult>` — 校验扩展名、大小、UTF-8 读取
- 输入：浏览器 `File` 对象
- 输出：`{ ok: true, content: string, meta: FileMeta }` 或 `{ ok: false, error: ImportErrorCode, message: string }`
- 核心逻辑：扩展名白名单 `.md`/`.markdown` → 大小 ≤ 1 MiB 且非空 → `file.text()` 读取 → 纯空白检测
- 依赖：无（纯函数 + 浏览器 File API）

**大纲提取模块（FR-02）**

- `extractOutline(markdown: string): OutlineItem[]` — 从 Markdown 提取真实 ATX 标题
- 输入：Markdown 完整文本
- 输出：`OutlineItem[]`，每项含 `id`/`text`/`level`(1-6)/`line`(行号)；无标题时返回单一"全文"入口
- 核心逻辑：逐行扫描，跟踪围栏代码块状态（``` 开闭），围栏内 `#` 开头行跳过；`#{1,6} ` 前缀识别为标题
- 依赖：无（纯函数）

**本地项目构造（FR-02/FR-05）**

- `buildLocalProject(input: LocalProjectInput): LearningProject` — 从校验通过的文件构造本地项目
- 输入：文件内容、元数据、用户设置、提取的大纲
- 输出：`LearningProject`，`origin: 'local-import'`，章节来自真实大纲（每个大纲项映射为一个 chapter）
- 核心逻辑：不复用 Mock 模板；章节 `contentFormat: 'markdown-v1'`、`contentMarkdown` 为完整文件内容；无大纲时单一"全文"章节
- 依赖：`extractOutline`、`LearningProject` 类型

**本地项目存储模块（FR-04）**

- `readLocalProject(): LocalProjectSnapshot | null` — 读取并校验本地项目快照
- `writeLocalProject(snapshot: LocalProjectSnapshot): WriteResult` — 写入项目快照
- `clearLocalProject(): void` — 清除本地项目（用于损坏降级）
- 输入输出：`LocalProjectSnapshot` 含 `version`/`project`/`readingPosition`
- 核心逻辑：键 `loci:local-project:v1`；JSON 序列化；读取时校验版本与结构完整性，损坏返回 `null`；写入失败返回 `{ ok: false }` 不抛异常
- 依赖：浏览器 `localStorage` API

**大纲编辑服务（FR-02）**

- `applyOutlineEdit(outline: OutlineItem[], edit: OutlineEdit): OutlineItem[]` — 纯函数应用大纲编辑
- 输入：当前大纲、编辑操作（改标题/排序/删除）
- 输出：新大纲数组（不修改原件正文）
- 依赖：无

## 1.2 存量功能详细分析

### 1.2.1 `parseChapterMarkdown` 解析器

**接口契约**：
- 入参：`markdown: string`（任意文本）
- 出参：`MdBlock[]`（块级节点数组）
- 异常：纯函数，对任何输入不抛异常，畸形输入降级为整段字面段落
- 副作用：无

**业务规则**：
- 标题仅识别 level 2（`## `）和 level 3（`### `），`#`/`####`+ 降级为段落
- 围栏代码块（``` 开头）通过 `findFenceClose` 找到闭合行，块内内容作为 `code` 节点
- 块级公式（`$$` 单独行）通过 `findFormulaClose` 闭合
- 列表、引用、表格、段落各有消费函数
- 行内解析 `parseInline` 支持 bold/italic/code/math/source

**扩展点**：无显式扩展点，但作为纯函数可被组合使用

**约束**：
- 标题 level 限制（2-3）是硬编码，不能直接用于大纲提取
- 与鸿蒙端 `MarkdownParser.ets` 共享合同 `docs/client/markdown/parser-contract.md`，修改需双端对齐
- **关键约束**：本设计不修改 `parseChapterMarkdown`，新增独立的 `extractOutline` 函数

### 1.2.2 `MarkdownReader` 渲染组件

**接口契约**：
- 入参：`nodes: MdBlock[]`、`anchors: SourceAnchor[]`、`onOpenSource: (anchorId: string) => void`
- 出参：React 节点（`<div className="md-reader">`）
- 异常：无（渲染层不抛异常）
- 副作用：无（纯渲染）

**业务规则**：
- 走 React 文本节点天然转义，不使用 `dangerouslySetInnerHTML`
- `source` 节点命中 `anchors` 集合 → 可点按钮；未命中 → 字面文本 `[来源 X]`
- 表格/代码/公式过宽时容器局部横向滚动

**扩展点**：无

**约束**：
- 输入必须是 `MdBlock[]`，不能直接接受原始 Markdown 字符串
- 标题仅渲染 `<h2>`/`<h3>`（对应 level 2-3）
- **复用策略**：本地项目原件渲染复用此组件，输入 `parseChapterMarkdown(fileContent)` 的输出

### 1.2.3 `PrototypeContext` 状态管理

**接口契约**：
- 全局状态 `PrototypeState`：`screen`/`projects`/`activeProjectId`/`activeChapterId`/`createDraft`/`workspaceMode`/`originalAnchorId` 等
- Action 类型：`navigate`/`screen`/`open_project`/`patch_draft`/`create_plan`/`confirm_plan`/`show_book`/`show_original` 等
- 通过 `usePrototype()` 消费

**业务规则**：
- `planFromDraft`：从 Mock 项目 `project-hcai` `structuredClone` 模板，套用真实文件名/设置 → **这是 Mock 内容混入本地项目的根因**
- `confirm_plan`：将项目状态从 `plan_ready` → `active`，第一章 `taskState: 'ready'`，第二章 `running`，其余 `pending`
- `open_workspace`：设置 `workspaceMode: 'book'`、`originalAnchorId: null`

**扩展点**：reducer 可新增 Action 类型

**约束**：
- `projects` 数组同时容纳 Mock 项目和本地项目，当前无类型区分
- `readingPositions` 是 `useRef(new Map())`，仅内存态，刷新丢失
- **扩展方向**：新增 `origin` 字段区分项目类型；新增 `import_local`/`restore_local` 等 Action；`planFromDraft` 分支为本地/Mock 两条路径

### 1.2.4 `localPrefs` 本地存储

**接口契约**：
- `readLearningDepth()`/`writeLearningDepth()`：读写 `loci:learning-depth`
- `readSourceHints()`/`writeSourceHints()`：读写 `loci:source-hints`
- `useLocalPrefs()`：React 订阅钩子
- 异常：所有读写 `try/catch`，失败回落默认值

**业务规则**：
- 键 `loci:learning-depth`、`loci:source-hints`
- 使用 `useSyncExternalStore` + `Set<listener>` 订阅
- 写入失败静默忽略（仅本次会话生效）

**约束**：
- **关键约束**：新模块必须使用不同键命名空间（`loci:local-project:*`），不得污染这两个键
- 仅持久化标量偏好，不持久化对象/项目数据
- **扩展方向**：新增 `localProjectStore` 模块独立键空间，复用同样的 try/catch 降级模式

### 1.2.5 `CreateProjectPage` 创建流程

**接口契约**：
- 两步流程：步骤 1 选文件，步骤 2 填设置
- `pickFile`：从 `ChangeEvent<HTMLInputElement>` 取 `file`，dispatch `patch_draft` 更新 `file: { name, format, size }`
- `formatFromName`：根据扩展名推断格式（`.docx` → DOCX，`.md`/`.markdown` → Markdown，其余 → PDF）
- `sizeLabel`：字节转 KB/MB 显示

**约束**：
- **关键缺陷**：不读取文件内容，不校验大小上限/非空/UTF-8
- 接受 `.pdf`/`.docx` 但不标注"不会读取正文"
- 有"使用演示资料"按钮直接填入 Mock 文件元数据
- **扩展方向**：`pickFile` 改为异步读取+校验；校验失败显示错误并停留步骤 1；PDF/DOCX 入口标注"不会读取正文"

### 1.2.6 `OriginalReader` 原件阅读器

**接口契约**：
- 入参：`project: LearningProject`、`targetAnchor?: SourceAnchor`
- 渲染：来源切换 tab、原文 header、原文 article、PDF 分页导航

**约束**：
- **关键缺陷**：展示固定 Mock 文本（`'监督学习依赖带标签样本提供反馈...'`），不展示真实文件内容
- PDF 有分页，DOCX/Markdown 无真实内容
- 使用模块级 `positions = new Map()` 内存态记录阅读位置
- **扩展方向**：新增 `markdownContent` prop，当项目 `origin: 'local-import'` 时用 `MarkdownReader` 渲染真实内容；保留 PDF/DOCX 演示入口但标注不读取正文

---

# 二、增量设计方案

## 2.1 实现模型

### 2.1.1 上下文视图

```plantuml
@startuml
left to right direction
skinparam rectangle {
    BackgroundColor #161616
    FontColor #F3F2EE
}
skinparam storage {
    BackgroundColor #20201F
    FontColor #F3F2EE
}
skinparam actor {
    BackgroundColor #20201F
    FontColor #F3F2EE
}

actor "移动端个人学习者" as learner

rectangle "本地 Markdown 导入与阅读" as component {
    rectangle "文件校验\n(validateImportFile)" as validator
    rectangle "大纲提取\n(extractOutline)" as outline
    rectangle "本地项目构造\n(buildLocalProject)" as builder
    rectangle "本地项目存储\n(localProjectStore)" as store
    rectangle "创建/方案/工作区页面" as pages
    rectangle "MarkdownReader\n(既有,复用)" as reader
    rectangle "PrototypeContext\n(既有,扩展)" as ctx
}

storage "浏览器 localStorage" as ls
rectangle "既有 Mock 演示数据" as mock

learner --> validator : 选择 .md/.markdown 文件
validator --> outline : 校验通过的文件内容
outline --> builder : OutlineItem[]
builder --> ctx : LearningProject(origin=local-import)
ctx --> pages : 渲染方案/工作区
pages --> reader : parseChapterMarkdown(content)
reader --> learner : 受控渲染原件
ctx --> store : 读写项目快照
store --> ls : loci:local-project:v1
ctx ..> mock : origin 区分,不复制内容
@enduml
```

**交互说明**：
- 学习者选择文件 → `validateImportFile` 校验 → 通过后 `extractOutline` 提取大纲 → `buildLocalProject` 构造项目 → `PrototypeContext` 接管状态
- 工作区原件视图复用既有 `MarkdownReader`（输入 `parseChapterMarkdown(content)`）
- `localProjectStore` 独立键空间 `loci:local-project:v1`，与既有 `loci:learning-depth`/`loci:source-hints` 隔离
- Mock 项目通过 `origin: 'mock-demo'` 标识，本地项目不复制 Mock 章节

### 2.1.2 服务/组件总体架构

```plantuml
@startuml
top to bottom direction
skinparam component {
    BackgroundColor #161616
    FontColor #F3F2EE
}
skinparam interface {
    BackgroundColor #20201F
    FontColor #F3F2EE
}

package "新增模块" {
    component "fileValidator" as fv
    component "outlineExtractor" as oe
    component "localProjectBuilder" as lpb
    component "localProjectStore" as lps
    component "outlineEditor" as oed
}

package "既有模块(扩展)" {
    component "PrototypeContext" as ctx
    component "CreateProjectPage" as cpp
    component "PlanPage" as pp
    component "WorkspacePage" as wp
    component "OriginalReader" as or
    component "LibraryPage" as lp
    component "ProjectRow" as pr
}

package "既有模块(复用)" {
    component "parseChapterMarkdown" as pm
    component "MarkdownReader" as mr
    component "localPrefs" as lprefs
}

interface "File" as inFile
interface "ImportValidationResult" as outVal
interface "OutlineItem[]" as outOutline
interface "LearningProject" as outProject
interface "LocalProjectSnapshot" as outSnapshot

inFile --> fv
fv --> outVal
outVal --> oe
oe --> outOutline
outOutline --> lpb
lpb --> outProject
outProject --> ctx
ctx --> lps
lps --> outSnapshot
outSnapshot --> ls
ctx --> cpp
ctx --> pp
ctx --> wp
ctx --> lp
lp --> pr
wp --> or
or --> mr
mr --> pm
@enduml
```

**模块职责**：

| 模块 | 职责 | 类型 | 依赖 |
|------|------|------|------|
| `fileValidator` | 校验文件扩展名/大小/UTF-8 读取 | 新增纯函数 | 浏览器 File API |
| `outlineExtractor` | 从 Markdown 提取 ATX 标题（level 1-6），忽略围栏代码块伪标题 | 新增纯函数 | 无 |
| `localProjectBuilder` | 从校验通过的文件构造本地项目（不复用 Mock 模板） | 新增纯函数 | `outlineExtractor`、`LearningProject` 类型 |
| `localProjectStore` | 持久化本地项目快照（版本化、命名空间隔离、损坏降级） | 新增模块 | 浏览器 localStorage |
| `outlineEditor` | 纯函数应用大纲编辑（改标题/排序/删除），不修改原件 | 新增纯函数 | 无 |
| `PrototypeContext` | 扩展 Action 与 reducer，集成本地项目流 | 既有扩展 | 上述新增模块 |
| `CreateProjectPage` | 扩展为异步读取+校验+错误反馈 | 既有扩展 | `fileValidator` |
| `PlanPage` | 适配本地项目大纲（来自真实文件） | 既有扩展 | `outlineEditor` |
| `WorkspacePage` | 本地项目默认进入原件视图；阅读位置持久化 | 既有扩展 | `localProjectStore` |
| `OriginalReader` | 扩展接受 `markdownContent`，本地项目渲染真实内容 | 既有扩展 | `MarkdownReader`（复用） |
| `LibraryPage`/`ProjectRow` | 展示本地项目与 Mock 项目，Mock 补充演示标识 | 既有扩展 | `origin` 字段 |

**配置项**：
- 文件大小上限：`1 MiB = 1_048_576` 字节（常量，对齐 spec §4.1）
- 允许扩展名：`['.md', '.markdown']`（常量）
- 存储键：`loci:local-project:v1`（版本化命名空间）
- 存储版本号：`1`（初始版本）

### 2.1.3 实现设计文档

#### 文件导入与校验状态机

```plantuml
@startuml
skinparam state {
    BackgroundColor #161616
    FontColor #F3F2EE
}

[*] --> idle : 进入新建项目

idle --> reading : 用户选择文件
reading --> validating : file.text() 读取成功
reading --> read_failed : 读取失败/编码异常

validating --> validated : 扩展名+大小+非空 全通过
validating --> ext_invalid : 扩展名非 .md/.markdown
validating --> size_invalid : 大小 > 1 MiB
validating --> empty_invalid : 内容为空或纯空白

validated --> settings : 显示真实文件名/大小,进入步骤2
settings --> plan : 填写设置,提取大纲,构造本地项目
plan --> workspace : 确认方案,进入原件视图

ext_invalid --> idle : 显示错误,停留步骤1
size_invalid --> idle : 显示错误,停留步骤1
empty_invalid --> idle : 显示错误,停留步骤1
read_failed --> idle : 显示错误,停留步骤1

note right of validated
  不沿用上次失败文件内容
  CreateDraft.fileContent 被清空后重置
end note
@enduml
```

#### 本地项目持久化与恢复流程

```plantuml
@startuml
skinparam activity {
    BackgroundColor #161616
    FontColor #F3F2EE
}

start
:应用启动;
if (readLocalProject()?) then (有快照)
  if (版本兼容且结构完整?) then (是)
    :恢复 project 到 state.projects;
    :恢复 readingPosition;
    :学习库显示本地项目卡片;
  else (否,损坏/版本不兼容)
    :clearLocalProject();
    :忽略无效数据,不白屏;
    :学习库仅显示 Mock 项目;
  endif
else (无快照)
  :仅加载 Mock 项目;
endif
stop

== 用户阅读过程中 ==
start
:用户滚动/跳转;
:更新 state.readingPosition;
if (writeLocalProject(snapshot)?) then (成功)
  :静默成功;
else (失败,存储不可用/超额)
  :提示"刷新后可能需要重新导入";
  :当前会话保留内存态,仍可阅读;
endif
stop
@enduml
```

#### 本地项目与 Mock 项目区分策略

```plantuml
@startuml
left to right direction
skinparam rectangle {
    BackgroundColor #161616
    FontColor #F3F2EE
}

rectangle "LearningProject" as lp {
    field "origin: 'local-import' | 'mock-demo'" as origin
    field "source: { name, format, size, units }" as source
    field "chapters: Chapter[]" as chapters
}

rectangle "本地导入项目" as local {
    field "origin = 'local-import'"
    field "source.name = 真实文件名"
    field "chapters 来自 extractOutline"
    field "contentMarkdown = 完整文件内容"
}

rectangle "Mock 演示项目" as mock {
    field "origin = 'mock-demo'"
    field "source.name = Mock 模板名"
    field "chapters 来自 mockData"
    field "统一演示标识徽章"
}

local --> lp
mock --> lp
@enduml
```

**区分策略选择理由**：
- 选择在 `LearningProject` 新增 `origin` 联合类型字段，而非用 `id` 前缀或独立数组
- 理由 1：类型安全，TypeScript 联合类型可在编译期区分分支
- 理由 2：最小侵入，既有 `projects: LearningProject[]` 数组结构不变
- 理由 3：渲染层可通过 `project.origin` 切换文案/徽章/行为，无需修改数据结构

## 2.2 接口设计

### 2.2.1 总体设计

**接口分类**：
1. **纯函数接口**（无副作用，可单测）：`validateImportFile`、`extractOutline`、`buildLocalProject`、`applyOutlineEdit`
2. **存储接口**（副作用，需降级）：`readLocalProject`、`writeLocalProject`、`clearLocalProject`
3. **React 组件接口**（既有扩展）：`OriginalReader` 新增 prop
4. **状态管理接口**（reducer Action）：新增 `import_local`/`restore_local`/`save_reading_position` 等 Action

**接口变更策略**：
- 新增接口：稳定性等级「实验」（首次引入）
- 扩展既有接口：保持向后兼容，新 prop 可选
- 不破坏既有 `parseChapterMarkdown`/`MarkdownReader` 合同

| 接口 | 类别 | 稳定性 | 变更类型 |
|------|------|--------|---------|
| `validateImportFile` | 纯函数 | 实验 | 新增 |
| `extractOutline` | 纯函数 | 实验 | 新增 |
| `buildLocalProject` | 纯函数 | 实验 | 新增 |
| `applyOutlineEdit` | 纯函数 | 实验 | 新增 |
| `readLocalProject` | 存储 | 实验 | 新增 |
| `writeLocalProject` | 存储 | 实验 | 新增 |
| `clearLocalProject` | 存储 | 实验 | 新增 |
| `OriginalReader` | React 组件 | 稳定 | 扩展（新增可选 prop） |
| `PrototypeContext.Action` | reducer | 稳定 | 扩展（新增 Action 类型） |
| `LearningProject` | 类型 | 稳定 | 扩展（新增 `origin` 字段） |
| `CreateDraft` | 类型 | 稳定 | 扩展（新增 `fileContent` 字段） |

### 2.2.2 接口清单

#### fileValidator 模块

```typescript
// src/data/fileValidator.ts

export type ImportErrorCode =
  | 'extension_not_supported'
  | 'size_exceeds_limit'
  | 'content_empty'
  | 'read_failed'

export interface FileMeta {
  name: string
  size: number
  extension: '.md' | '.markdown'
}

export type ImportValidationResult =
  | { ok: true; content: string; meta: FileMeta }
  | { ok: false; code: ImportErrorCode; message: string }

export const MAX_FILE_SIZE_BYTES: number // 1_048_576
export const ALLOWED_EXTENSIONS: readonly ['.md', '.markdown']

export async function validateImportFile(file: File): Promise<ImportValidationResult>
```

- **业务说明**：校验用户选择的本地文件是否可导入。依次校验扩展名、大小、UTF-8 读取、非空白。
- **前置条件**：`file` 为浏览器 `<input type="file">` 选择的 `File` 对象。
- **后置条件**：成功时返回完整 UTF-8 文本与元数据；失败时返回错误码与可展示消息，不创建项目，不残留上次内容。
- **异常映射**：`file.text()` 抛出的异常捕获后返回 `{ ok: false, code: 'read_failed' }`，不向上抛出。
- **调用示例**：
```typescript
const result = await validateImportFile(file)
if (!result.ok) {
  setErrorMessage(result.message)
  return
}
dispatch({ type: 'import_local', content: result.content, meta: result.meta })
```

#### outlineExtractor 模块

```typescript
// src/markdown/extractOutline.ts

export interface OutlineItem {
  id: string
  text: string
  level: 1 | 2 | 3 | 4 | 5 | 6
  line: number
}

export const FULLTEXT_ENTRY_ID: string // 'fulltext-entry'
export const FULLTEXT_ENTRY_TEXT: string // '全文'

export function extractOutline(markdown: string): OutlineItem[]
```

- **业务说明**：从 Markdown 文本提取真实 ATX 标题作为阅读大纲。逐行扫描，跟踪围栏代码块状态（```/~~~ 开闭），围栏内 `#` 开头行跳过。无标题时返回单一"全文"入口。
- **前置条件**：`markdown` 为非空字符串（已通过 `validateImportFile` 校验）。
- **后置条件**：返回的 `OutlineItem[]` 顺序与原文标题顺序一致；每项 `line` 为 0-based 行号；无标题时返回 `[{ id: FULLTEXT_ENTRY_ID, text: '全文', level: 1, line: 0 }]`。
- **异常映射**：纯函数，不抛异常；空字符串输入返回"全文"入口。
- **调用示例**：
```typescript
const outline = extractOutline(fileContent)
// outline: [{ id: 'h-0', text: '第一章 概述', level: 1, line: 0 }, ...]
```

#### localProjectBuilder 模块

```typescript
// src/data/localProjectBuilder.ts

export interface LocalProjectInput {
  content: string
  meta: FileMeta
  goal: string
  level: '入门' | '了解' | '熟悉'
  depth: '快速理解' | '系统学习' | '深入掌握'
  themeColorId: BookThemeColorId
}

export function buildLocalProject(input: LocalProjectInput): LearningProject
```

- **业务说明**：从校验通过的文件与用户设置构造本地导入项目。不复用 Mock 模板章节；每个大纲项映射为一个 `Chapter`（`contentFormat: 'markdown-v1'`、`contentMarkdown` 为完整文件内容）；`origin: 'local-import'`。
- **前置条件**：`input.content` 非空且不超过 1 MiB；`input.meta.extension` 为 `.md`/`.markdown`。
- **后置条件**：返回的 `LearningProject` 满足：`origin === 'local-import'`、`source.name === meta.name`、`chapters` 数量与大纲项数量一致、所有章节 `contentMarkdown === input.content`。
- **异常映射**：纯函数，不抛异常。
- **调用示例**：
```typescript
const project = buildLocalProject({
  content: result.content,
  meta: result.meta,
  goal: draft.goal,
  level: draft.level,
  depth: draft.depth,
  themeColorId: draft.themeColorId,
})
```

#### localProjectStore 模块

```typescript
// src/data/localProjectStore.ts

export interface ReadingPosition {
  chapterId: string
  scrollOffset: number
  anchorId: string | null
}

export interface LocalProjectSnapshot {
  version: 1
  project: LearningProject
  readingPosition: ReadingPosition
}

export type WriteResult = { ok: true } | { ok: false; reason: 'storage_unavailable' | 'quota_exceeded' }

export const STORAGE_KEY: string // 'loci:local-project:v1'
export const STORAGE_VERSION: 1

export function readLocalProject(): LocalProjectSnapshot | null
export function writeLocalProject(snapshot: LocalProjectSnapshot): WriteResult
export function clearLocalProject(): void
```

- **业务说明**：持久化本地项目快照到 `localStorage`。读取时校验版本与结构完整性，损坏/版本不兼容返回 `null`。写入失败不抛异常，返回失败原因。
- **前置条件**：`writeLocalProject` 的 `snapshot.version` 必须等于 `STORAGE_VERSION`。
- **后置条件**：`readLocalProject` 在存储不可用时返回 `null`（不抛异常）；`writeLocalProject` 失败时不修改既有存储；`clearLocalProject` 移除键。
- **异常映射**：所有 `localStorage` 访问 `try/catch`，`QuotaExceededError` → `{ ok: false, reason: 'quota_exceeded' }`，其他异常 → `{ ok: false, reason: 'storage_unavailable' }`。
- **调用示例**：
```typescript
const snapshot = readLocalProject()
if (snapshot && snapshot.version === STORAGE_VERSION) {
  dispatch({ type: 'restore_local', snapshot })
} else if (snapshot) {
  clearLocalProject() // 损坏降级
}
```

#### outlineEditor 模块

```typescript
// src/markdown/outlineEditor.ts

export type OutlineEdit =
  | { kind: 'rename'; id: string; text: string }
  | { kind: 'move'; fromIndex: number; toIndex: number }
  | { kind: 'remove'; id: string }

export function applyOutlineEdit(outline: OutlineItem[], edit: OutlineEdit): OutlineItem[]
```

- **业务说明**：纯函数应用大纲编辑操作，返回新大纲数组。不修改原件正文（仅修改大纲项的 `text` 或顺序或存在性）。
- **前置条件**：`outline` 为当前大纲数组；`edit` 为合法编辑操作。
- **后置条件**：返回新数组，原数组不变；`rename` 仅改 `text`；`move` 调整顺序；`remove` 移除指定项。
- **异常映射**：纯函数，不抛异常；非法索引返回原数组。

#### OriginalReader 组件扩展

```typescript
// src/components/workspace/OriginalReader.tsx (扩展)

interface OriginalReaderProps {
  project: LearningProject
  targetAnchor?: SourceAnchor
  markdownContent?: string // 新增:本地项目真实文件内容
}
```

- **业务说明**：当 `project.origin === 'local-import'` 且 `markdownContent` 非空时，使用 `MarkdownReader` 渲染 `parseChapterMarkdown(markdownContent)`；否则保留既有 PDF/DOCX 演示行为并标注"不会读取正文"。
- **前置条件**：`markdownContent` 为可选 prop，仅本地项目传入。
- **后置条件**：本地项目展示真实文件内容；Mock 项目/无 `markdownContent` 时保持既有行为。
- **调用示例**：
```tsx
<OriginalReader
  project={activeProject}
  targetAnchor={originalAnchor}
  markdownContent={activeProject.origin === 'local-import' ? activeProject.chapters[0]?.contentMarkdown : undefined}
/>
```

#### PrototypeContext Action 扩展

```typescript
// src/app/PrototypeContext.tsx (扩展 Action 类型)

type Action =
  | { type: 'import_local'; content: string; meta: FileMeta }  // 新增:校验通过后写入草稿
  | { type: 'restore_local'; snapshot: LocalProjectSnapshot }  // 新增:启动时恢复
  | { type: 'save_reading_position'; position: ReadingPosition }  // 新增:持久化阅读位置
  | { type: 'clear_local_project' }  // 新增:损坏降级清除
  // ...既有 Action
```

- **业务说明**：
  - `import_local`：将校验通过的文件内容与元数据写入 `createDraft`（新增 `fileContent` 字段），不创建项目
  - `restore_local`：将快照中的 `project` 合并到 `state.projects`，恢复 `readingPosition`
  - `save_reading_position`：更新阅读位置并调用 `writeLocalProject` 持久化
  - `clear_local_project`：调用 `clearLocalProject` 并从 `state.projects` 移除本地项目
- **前置条件**：`import_local` 的 `content` 已通过 `validateImportFile` 校验。
- **后置条件**：`restore_local` 后 `state.projects` 包含本地项目且 `origin === 'local-import'`。

## 2.3 数据模型

### 2.3.1 设计目标

**需要支持的业务场景**：
1. 用户选择本地 Markdown 文件并校验（FR-01）
2. 从真实文件提取大纲并构造本地项目（FR-02）
3. 受控渲染真实原件内容（FR-03）
4. 持久化项目快照并刷新恢复（FR-04）
5. 本地项目与 Mock 项目明确区分（FR-05）

**性能、容量、扩展性目标**：
- 文件大小上限 1 MiB，内存中保留完整内容（不流式读取）
- 持久化单项目快照（至少一个最近导入项目）
- 存储键版本化，支持未来版本迁移

**与存量数据的兼容策略**：
- 既有 Mock 项目数据不变，新增 `origin: 'mock-demo'` 字段（通过适配层为既有数据补默认值）
- 既有 `localPrefs` 键 `loci:learning-depth`/`loci:source-hints` 不受影响
- 既有 `parseChapterMarkdown`/`MarkdownReader` 合同不变

### 2.3.2 模型实现

```plantuml
@startuml
skinparam class {
    BackgroundColor #161616
    FontColor #F3F2EE
    AttributeFontColor #F3F2EE
    MethodFontColor #F3F2EE
}

class LearningProject {
    +id: string
    +createdAt: string
    +origin: ProjectOrigin
    +themeColorId: BookThemeColorId
    +title: string
    +goal: string
    +level: Level
    +depth: Depth
    +source: ProjectSource
    +status: ProjectStatus
    +chapters: Chapter[]
    +anchors: SourceAnchor[]
}

class ProjectOrigin <<enum>> {
    LOCAL_IMPORT
    MOCK_DEMO
}

class Chapter {
    +id: string
    +order: number
    +title: string
    +contentFormat: "markdown-v1"
    +contentMarkdown: string
    +taskState: ChapterTaskState
}

class OutlineItem {
    +id: string
    +text: string
    +level: int [1..6]
    +line: int
}

class FileMeta {
    +name: string
    +size: int
    +extension: ".md" | ".markdown"
}

class LocalProjectSnapshot {
    +version: int = 1
    +project: LearningProject
    +readingPosition: ReadingPosition
}

class ReadingPosition {
    +chapterId: string
    +scrollOffset: int
    +anchorId: string|null
}

class CreateDraft {
    +file: DraftFile|null
    +fileContent: string|null
    +goal: string
    +level: Level
    +depth: Depth
    +themeColorId: BookThemeColorId
}

class DraftFile {
    +name: string
    +format: Format
    +size: string
}

LearningProject --> ProjectOrigin
LearningProject "1" *-- "many" Chapter
LocalProjectSnapshot "1" *-- "1" LearningProject
LocalProjectSnapshot "1" *-- "1" ReadingPosition
CreateDraft "1" o-- "0..1" DraftFile
@enduml
```

**核心领域对象说明**：

| 对象 | 职责 | 生命周期 | 持久化策略 |
|------|------|---------|-----------|
| `LearningProject` | 学习项目聚合根（含本地与 Mock） | 创建后长期存在 | 本地项目通过 `localProjectStore` 持久化；Mock 项目仅内存态 |
| `ProjectOrigin` | 项目来源标识枚举 | 创建时确定，不变 | 作为 `LearningProject` 字段一同持久化 |
| `Chapter` | 章节（本地项目每章 `contentMarkdown` 为完整文件内容） | 随项目创建 | 随 `LearningProject` 持久化 |
| `OutlineItem` | 大纲项（提取阶段的中间对象） | 提取后映射为 `Chapter`，本身不长期存在 | 不独立持久化 |
| `FileMeta` | 文件元数据 | 校验时产生 | 作为 `LearningProject.source` 持久化 |
| `LocalProjectSnapshot` | 持久化快照（版本+项目+阅读位置） | 写入存储/读取恢复 | `localStorage` 键 `loci:local-project:v1` |
| `ReadingPosition` | 阅读位置（章节+滚动偏移+锚点） | 随阅读更新 | 随快照持久化 |
| `CreateDraft` | 创建草稿（新增 `fileContent`） | 创建流程中 | 不持久化（仅会话态） |

**对象创建与销毁策略**：
- `OutlineItem`：由 `extractOutline` 创建，`buildLocalProject` 消费后映射为 `Chapter`，不再保留
- `LocalProjectSnapshot`：由 `writeLocalProject` 创建，`readLocalProject` 读取，`clearLocalProject` 销毁
- 本地 `LearningProject`：由 `buildLocalProject` 创建，`restore_local` Action 恢复，`clear_local_project` Action 移除

**持久化策略（不包含表结构）**：
- 单键 `loci:local-project:v1` 存储 `JSON.stringify(LocalProjectSnapshot)`
- 版本号 `version: 1` 嵌入快照，读取时校验
- 损坏/版本不兼容时 `clearLocalProject` 清除并降级
- 与既有 `loci:learning-depth`/`loci:source-hints` 键空间隔离

**类型安全约束**：
- `ProjectOrigin` 为联合类型 `'local-import' | 'mock-demo'`，编译期区分分支
- `OutlineItem.level` 为字面量联合 `1 | 2 | 3 | 4 | 5 | 6`，禁止其他值
- `FileMeta.extension` 为字面量联合 `'.md' | '.markdown'`，禁止其他值
- `LocalProjectSnapshot.version` 为字面量 `1`，支持未来版本联合扩展
- 所有新增接口参数显式类型标注，禁止 `any`
