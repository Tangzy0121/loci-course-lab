# Loci 学习助手课程版

> 课程：人工智能与大数据基础及应用  
> 当前阶段：本地基线已建立；码道二次开发、展览馆发布和课程报告待完成。

本项目是作者既有 **Loci 个人学习 Agent** 的独立 Web 课程版。代码来自 Loci 的 `prototype/`，不包含原项目的鸿蒙客户端、服务端、管理后台和私有开发历史。

- 原始项目：Loci 个人学习 Agent
- 基线提交：`b4e013ec0dbce3791fb711344b241dc2b82d5113`
- 产品宣传与既有界面素材：https://www.chenhaozhe.com/works/loci
- 课程版开发方式：华为云码道 CodeArts，按 `docs/codearts-runbook.md` 留存真实过程证据

## 本次课程版要做什么

在现有移动端 Web 原型上，用码道完成一个真实可用的垂直功能：

**导入本地 Markdown → 按真实标题形成阅读大纲 → 阅读真实原件 → 刷新后恢复项目与阅读位置。**

既有页面中的学习书、AI 对话、PDF/DOCX 解析和服务端能力不得因为界面存在就被描述为课程版已实现功能。完整 Loci 的产品介绍可以用于宣传背景，不能替代课程版验收证据。

## 启动与验证

需要 Node.js 20+。本基线使用 npm：

```bash
npm ci
npm run dev
```

Vite 默认地址为 `http://localhost:5175`。

```bash
npm test
npm run build
```

## 文档入口

| 文件 | 用途 |
| --- | --- |
| [`docs/course-spec.md`](docs/course-spec.md) | 本次码道开发的功能规格与验收标准 |
| [`docs/codearts-runbook.md`](docs/codearts-runbook.md) | 在码道中逐步执行的指令、截图点和停止点 |
| [`docs/baseline-report.md`](docs/baseline-report.md) | 独立课程版的基线测试与构建记录 |
| [`docs/report-outline.md`](docs/report-outline.md) | 最终课程报告骨架与证据索引 |
| [`docs/promotion.md`](docs/promotion.md) | 可用于展览馆的产品介绍和既有宣传素材 |
| [`COURSE_INFO.example.md`](COURSE_INFO.example.md) | 截图所需课程身份信息模板 |
| [`PRODUCT.md`](PRODUCT.md) / [`DESIGN.md`](DESIGN.md) | 既有原型产品和视觉边界 |

## 仓库与隐私边界

- 当前只有本地 Git 仓库，没有配置远端。
- 不公开原 Loci 私仓，不改变其可见性。
- 新建公开课程版远端、push、发布展览馆或替换既有作品前，必须由本人确认。
- 姓名、学号写入被 Git 忽略的 `COURSE_INFO.local.md`，不要提交到公开仓库。
- `delivery/` 用于保存含个人信息和过程截图的最终报告，默认不提交。
- AK/SK、STS、Token、`.env`、真实账号密码和发布凭证不得进入 Git、报告或宣传材料。

## 当前完成定义

只有以下事项全部有真实证据，课程版才算完成：

1. 码道中完成规格、实现方案、任务规划和功能代码；
2. `docs/course-spec.md` 的验收项逐条通过；
3. 全部测试和生产构建通过；
4. 发布到“布道活动-哈尔滨工业大学经济与管理学院”专区并取得作品链接；
5. 报告过程截图体现姓名、学号，PDF 小于 20MB；
6. 最终报告中的每项功能与实际代码和测试结果一致。
