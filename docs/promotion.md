# 展览馆宣传素材与表述边界

素材来源：https://www.chenhaozhe.com/works/loci  
整理日期：2026-12-21  
授权来源：本人提供该页面并明确允许用于本次宣传。

## 可用的一句话简介候选

> 把个人资料整理为可阅读、可核查、可复习的学习项目

该句用于介绍 Loci 的整体产品方向。最终提交前仍需通过发布 Skill 的 15～50 字计数检查，并结合课程版实际功能决定是否增加“课程版”限定。

## 项目背景简介

Loci 是作者既有的个人学习 Agent，围绕“一项目一书”组织资料、阅读、查证、问答和复习。既有完整项目包含鸿蒙客户端、业务与 Agent 服务、Web 管理后台及配套账户和数据体系。产品宣传页包含既有界面与项目复盘，可用于展览馆的作品背景、封面和详情素材。

本课程版是独立 Web 项目。本次码道开发的新增能力和验证结果，必须以 `docs/acceptance-report.md` 为准；在验收完成前，不写“已实现真实 Markdown 导入”“已恢复阅读位置”等完成式表述。

## 既有界面图片

| 素材 | 本地文件 | 原始地址 |
| --- | --- | --- |
| 今日推荐 | `resources/promotion/today.png` | https://www.chenhaozhe.com/media/loci/showcase/today.png |
| 全局导航 | `resources/promotion/navigation.png` | https://www.chenhaozhe.com/media/loci/showcase/navigation.png |
| 学习库 | `resources/promotion/library.png` | https://www.chenhaozhe.com/media/loci/showcase/library.png |
| 目录确认 | `resources/promotion/outline.png` | https://www.chenhaozhe.com/media/loci/showcase/outline.png |

四张图片均为 860×1800 PNG，已校验可读取。可用于：

- 展览馆封面的产品界面组合；
- 详情文章的“既有产品背景”部分；
- 课程报告的项目背景说明。

不得用于：

- 冒充本次码道开发过程截图；
- 证明课程版的新功能已经通过验收；
- 替代包含姓名、学号的课程身份截图。

## 宣传时必须区分两层

### 既有 Loci 整体项目

可以依据宣传页介绍鸿蒙客户端、服务端、管理后台、学习书生成与复习等产品工作，但不要补造宣传页没有的数据、用户数或效果结论。

### 本课程版 Web 项目

只描述当前代码、测试和验收实际支持的功能。宣传页中的完整产品能力不能自动转移为课程版能力。

推荐句式：

> 本作品基于作者既有 Loci 个人学习 Agent 的 Web 原型进行课程版二次开发，使用华为云码道完成规格设计、功能迭代、测试验收与作品发布。

功能实现后再追加：

> 本次课程版新增能力为【按验收报告填写】；PDF/DOCX 解析、AI 学习书、AI 问答和云同步不属于本次验收范围。

## 详情文章建议结构

1. 作品背景与目标用户；
2. 既有 Loci 产品基础；
3. 本次码道二次开发的问题与范围；
4. 课程版真实用户流程；
5. 技术架构与本地隐私边界；
6. 测试、验收和已知限制；
7. 作品仓库与体验方式。

详情文章最终控制在发布 Skill 要求的 500～1500 字，功能数字只引用最终测试和验收记录。
