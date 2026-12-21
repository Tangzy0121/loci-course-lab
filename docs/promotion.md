# 展览馆宣传素材与最终口径

素材来源：https://www.chenhaozhe.com/works/loci  
整理日期：2026-12-21  
授权来源：本人提供该页面并明确允许用于本次宣传。

## 一句话简介

> 基于个人资料的 AI 学习应用交互原型，展示创建、阅读、查证与复习流程

该简介描述的是可交互原型，不声称本次课程版已接通真实模型服务。发布前仍需通过 Skill 的 15～50 字计数检查。

## 最终作品介绍

Loci 学习助手课程版基于作者既有 Loci 个人学习 Agent 的 Web 原型进行课程化包装，使用华为云码道 CLI 完成项目结构分析、Mock 边界识别、基线测试复验和 SDD 需求/设计探索，再结合实际交付范围完成界面标识、真实能力说明、自动化测试和浏览器验收。

作品保留今日推荐、学习库、新建学习项目、目录确认、学习书阅读、原件摘录、问答演示、复习和本地偏好设置，让评审可以直接体验一项目一书的移动端学习流程。应用明确标识“课程原型”：文件选择只记录名称和大小，不读取或上传正文；学习书、原件和复习使用预置演示内容；AI 学习书、AI 问答、PDF/DOCX 解析和云同步不属于本次已验收功能。

## 既有界面图片

| 素材 | 本地文件 | 原始地址 |
| --- | --- | --- |
| 今日推荐 | `resources/promotion/today.png` | https://www.chenhaozhe.com/media/loci/showcase/today.png |
| 全局导航 | `resources/promotion/navigation.png` | https://www.chenhaozhe.com/media/loci/showcase/navigation.png |
| 学习库 | `resources/promotion/library.png` | https://www.chenhaozhe.com/media/loci/showcase/library.png |
| 目录确认 | `resources/promotion/outline.png` | https://www.chenhaozhe.com/media/loci/showcase/outline.png |

四张图片均为 860×1800 PNG，已校验可读取，可用于展览馆封面和详情文章的“既有产品背景”。本次课程版实际运行截图优先使用 `delivery/evidence-images/` 中的浏览器记录；公开详情只使用不含姓名、学号的版本。

## 宣传时必须区分两层

### 既有 Loci 整体项目

可以依据宣传页介绍鸿蒙客户端、服务端、管理后台、学习书生成与复习等产品工作，但不要补造宣传页没有的数据、用户数或效果结论。

### 本课程版 Web 项目

只描述当前代码、测试和验收实际支持的交互原型能力。宣传页中的完整产品能力不能自动转移为课程版能力。

## 可公开技术事实

- React 18 + TypeScript + Vite；
- 既有受控 Markdown 解析与 React 文本节点渲染，不使用 `dangerouslySetInnerHTML`；
- 本地学习深度和来源提示使用浏览器 `localStorage`；
- 8 个测试文件、66 项测试通过；
- TypeScript 检查和生产构建通过；
- 无后端、无模型密钥、无文件上传、无云同步。

## 详情文章

最终展览馆详情文章见 `docs/gallery-article.md`，架构图和配图在发布时打入详情 ZIP。所有数字只引用 `docs/acceptance-report.md` 和最终测试日志。
