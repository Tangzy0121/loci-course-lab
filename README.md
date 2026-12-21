# Loci 学习助手课程版

> 课程：人工智能与大数据基础及应用  
> 当前阶段：课程化包装、验证和展览馆发布已完成；最终课程报告在本机 `delivery/` 生成。

本项目是作者既有 **Loci 个人学习 Agent** 的独立 Web 课程版。统一开发口径为：**基于既有 Loci，使用华为云码道 CLI 完成项目分析、基线验证和 SDD 设计，并在其分析结果上完成课程版适配与发布。**

代码来自 Loci 的 `prototype/`，不包含原项目的鸿蒙客户端、服务端、管理后台和私有开发历史。

- 原始项目：Loci 个人学习 Agent
- 基线提交：`b4e013ec0dbce3791fb711344b241dc2b82d5113`
- 产品宣传与既有界面素材：https://www.chenhaozhe.com/works/loci
- 公开课程版仓库：https://github.com/Tangzy0121/loci-course-lab
- 展览馆作品：https://gallery.developer.huaweicloud.com/gallery/00b6e48b07001000
- 课程版开发方式：华为云码道 CodeArts CLI 辅助二次开发，真实分工见 `docs/development-report.md`

## 本次课程版交付范围

在既有移动端 Web 原型上完成最小课程化包装，保留今日推荐、学习库、新建流程、目录确认、学习书、原件摘录、问答演示、复习和本地偏好设置。

最终交付定位为**可交互课程原型**：

- 统一“课程原型”标识和课程版说明；
- 明确文件选择只记录名称与大小，不读取或上传正文；
- 将方案、学习书和原件中的能力表述改为预置演示内容；
- 禁用未接通的“打开原文件”操作；
- 保持既有受控 Markdown 渲染和本地偏好设置可测试、可复现。

AI 学习书、AI 问答、PDF/DOCX 解析、真实文件导入和云同步不在本次验收范围。完整 Loci 的产品介绍可以用于宣传背景，不能替代课程版验收证据。

当前验证：**8 个测试文件、66 项测试全部通过，生产构建成功。**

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
| [`docs/publication-report.md`](docs/publication-report.md) | 展览馆作品链接、实际活动名称与发布结果 |
| [`docs/development-report.md`](docs/development-report.md) | 码道 CLI 实际会话、积分中断与后续包装分工 |
| [`docs/acceptance-report.md`](docs/acceptance-report.md) | 最终课程化包装的实际验收结果 |
| [`docs/course-spec.md`](docs/course-spec.md) | 码道 SDD 探索的后续功能方案，非最终已实现范围 |
| [`docs/codearts-runbook.md`](docs/codearts-runbook.md) | 初始执行计划；实际过程以开发记录为准 |
| [`docs/baseline-report.md`](docs/baseline-report.md) | 独立课程版的基线测试与构建记录 |
| [`docs/report-outline.md`](docs/report-outline.md) | 初始课程报告骨架 |
| [`docs/promotion.md`](docs/promotion.md) | 展览馆介绍和既有宣传素材 |
| [`COURSE_INFO.example.md`](COURSE_INFO.example.md) | 截图所需课程身份信息模板 |
| [`PRODUCT.md`](PRODUCT.md) / [`DESIGN.md`](DESIGN.md) | 既有原型产品和视觉边界 |

## 仓库与隐私边界

- 公开远端只包含本课程版，不包含原 Loci 私仓历史。
- 不公开原 Loci 私仓，不改变其可见性。
- 姓名、学号写入被 Git 忽略的 `COURSE_INFO.local.md`，不要提交到公开仓库。
- `delivery/` 用于保存含个人信息和过程截图的最终报告，默认不提交。
- AK/SK、STS、Token、`.env`、真实账号密码和发布凭证不得进入 Git、报告或宣传材料。

## 当前完成定义

只有以下事项全部有真实证据，课程版才算完成：

1. 课程化包装与实际验收范围一致，不宣称未接通的 AI 或文件能力；
2. `docs/acceptance-report.md` 的验收项有真实代码、测试或浏览器证据；
3. 全部测试和生产构建通过；
4. 发布到“布道活动-哈尔滨工业大学经济与管理学院”专区并取得作品链接；
5. 报告过程截图体现姓名、学号，PDF 小于 20MB；
6. 最终报告如实说明码道 CLI 完成的工作及积分中断后的本地包装。
