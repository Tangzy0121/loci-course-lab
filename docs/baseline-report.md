# 独立课程版基线验证记录

日期：2026-12-21  
执行环境：Windows，Node.js `v26.13.1`，npm `12.2.2`  
执行目录：`E:/Tang_Project/repos/loci-course-lab`

## 1. 基线来源

从原 Loci 仓库提交 `b4e013ec0dbce3791fb711344b241dc2b82d5113` 的 `prototype/` 抽取已跟踪文件，不包含原仓 Git 历史、`node_modules/` 或 `dist/`。

原 Loci 工作树在抽取前后均无未提交修改。本课程版使用独立 Git 仓库，功能代码尚未开始。

## 2. 独立化发现与修复

第一次独立测试发现 `src/markdown/parseMarkdown.test.ts` 仍引用原仓 `prototype/` 之外的共享测试向量：

```text
docs/client/markdown/parser-cases.json
```

采取的基线修复：

1. 从同一基线提交补入 `parser-cases.json` 和 `parser-contract.md`；
2. 将测试导入路径从原仓三级相对路径调整为课程版两级相对路径；
3. 移除 `DESIGN.md` 中已不适用于独立仓库的相对链接，保留原鸿蒙验收边界说明；
4. 未修改解析器实现或测试断言。

这次修复只恢复独立仓库的原有测试能力，不属于码道新功能实现证据。

## 3. 最终验证命令

```bash
npm ci --no-audit --no-fund
npm test
npm run build
```

## 4. 最终结果

- 测试文件：**7 passed / 7 total**
- 测试用例：**62 passed / 62 total**
- TypeScript `tsc --noEmit`：通过
- Vite 生产构建：通过，63 个模块完成转换

构建产物：

| 文件 | 字节数 |
| --- | ---: |
| `dist/index.html` | 471 |
| `dist/assets/index-RMkpvB_T.css` | 55,874 |
| `dist/assets/index-DCkFVl7S.js` | 224,693 |

测试进程出现 Node.js 的实验性 `localStorage` 提示，但没有测试失败；后续功能测试仍需覆盖真实浏览器中的存储可用、损坏和超额场景。

## 5. 当前边界

本记录只证明既有 Web 原型可以在独立课程版仓库中安装、测试和构建，不证明：

- 本地 Markdown 真实导入已经实现；
- 大纲跳转或刷新恢复已经实现；
- AI 学习书、AI 问答或 PDF/DOCX 解析已经接通；
- 展览馆已经发布。

上述事项由后续码道开发和验收记录分别证明。
