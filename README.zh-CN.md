# psych-guide

一个**本地优先、隐私优先、可离线**的 PWA——作为「把用户数据完全留在设备上」的数据驱动
单页应用的一份干净、有测试覆盖的参考实现。

具体落地形态是一个双语(English / 简体中文)的精神医学量表自测工具,但真正值得读的部分是
通用的:纯函数计分内核、藏在契约测试适配器之后的存储层、带强制不变量的数据驱动内容模型、
一等公民的 i18n、以及从一开始就内建的无障碍。

> **线上参考部署:** <https://psych-guide.com> —— 带完整品牌视觉的打磨版。本仓库是其开源
> 工程内核,采用中性基线主题,且只收录公有领域 / 可自由再分发的量表。

[English README](README.md) · 中文

---

## 这个仓库可能对你有用的地方

价值主要在**边界**,而非 UI。如果你在做任何离线、设备端的数据应用,这些模式可直接迁移:

| 关注点 | 位置 | 看点 |
| --- | --- | --- |
| **纯领域逻辑** | [`src/scoring/score.ts`](src/scoring/score.ts) | 计分是 `(数据, 答案)` 的纯函数——不碰 React / 存储 / i18n,易测、易推理。 |
| **可替换持久化** | [`src/storage/`](src/storage/) | `HistoryStore` 接口 + 两个实现(内存 + IndexedDB/Dexie),由**同一份契约测试**校验。换后端不动 UI。 |
| **同一模式复用** | [`src/draft/`](src/draft/)、[`src/backup/`](src/backup/) | 「接口 + 契约 + 双实现」再次用于作答草稿与本地备份。 |
| **数据驱动内容** | [`src/data/`](src/data/) | 内容是纯数据文件,经 `import.meta.glob` 自动收录,由[校验器](src/data/validate.ts)在测试期强制结构不变量。 |
| **纯函数文档导出** | [`src/ai-export/`](src/ai-export/) | 历史 → 自包含 Markdown,经纯构造器生成;不向任何地方发送,由用户自行转交。 |
| **无障碍即一层** | [`src/a11y/`](src/a11y/)、[`src/styles/tokens.css`](src/styles/tokens.css) | 色觉与结构标记模式在 CSS 变量层切换,组件无感知;有测试守卫对比度色阶单调性。 |
| **一等 i18n** | [`src/i18n/`](src/i18n/)、[`src/locales/`](src/locales/) | 从底层就双语,含翻译来源(provenance)元数据。 |

用户主链路(路由见 [`src/router.tsx`](src/router.tsx)):
量表库 → 简介 → 作答 → `score()` → 结果 → 本地保存;历史 / 数据页负责浏览、导入导出与离线
文档转交。

## 亮点

- **数据不出设备。** 测评数据只存浏览器(IndexedDB);无账号、无分析、无遥测、不带用户数据发请求。
- **离线优先 PWA。** 可安装,首次加载后断网可用。
- **本地历史与趋势**,导入导出由你掌控。
- **双语** UI 与内容(English / 简体中文)。
- **有测试。** 单元测试、存储层契约测试、数据不变量校验、计分快照——均为 CI 门禁。

## 技术栈

React 19 · TypeScript · Vite · vite-plugin-pwa · Dexie(IndexedDB)· i18next ·
React Router · Biome(lint/format)· Vitest(单测 + 契约测试 + 覆盖率)。

## 快速开始

需要 Node ≥ 22.12(见 `.nvmrc`)与 pnpm(`corepack enable pnpm`)。

```bash
pnpm install      # 安装依赖
pnpm dev          # 开发服务器 http://localhost:5173
pnpm test         # Vitest(watch)
pnpm test:run     # Vitest(单次)
pnpm typecheck    # TypeScript
pnpm check        # Biome lint + format
pnpm build        # 生产构建(含 PWA)→ dist/
pnpm preview      # 预览构建(可验证离线)
pnpm verify       # 完整 CI 流程:audit → biome → typecheck → 覆盖率 → build
```

## 内容模型(新增一份量表)

内容是数据,不是代码分支:

1. 在 [`src/data/questionnaires/`](src/data/questionnaires/) 加一份 default export 数据文件——
   经 `import.meta.glob` 自动收录。
2. 在 [`registry.ts`](src/data/registry.ts) 登记展示顺序。
3. 满足 [`validate.ts`](src/data/validate.ts) 的不变量(分段连续覆盖、不重叠等)。
4. 在 [`docs/scales/catalog.yaml`](docs/scales/catalog.yaml) 登记来源与版权。

`pnpm test:run` 会校验 catalog 与运行时一致、Band 不变量与计分快照。

## 数据与版权

MIT [`LICENSE`](LICENSE) 覆盖**源代码**,但**不**覆盖
[`src/data/questionnaires/`](src/data/questionnaires/) 下的量表题目正文——各自归原作者 /
出版方所有。本仓库刻意只收录**公有领域或可自由再分发(非商业)**的量表;每份的来源与版权见
[`docs/scales/catalog.yaml`](docs/scales/catalog.yaml)。若你 fork 或再分发,请按各量表条款核对。

## 免责声明

本工具用于自我筛查与科普,**不是医疗器械,不提供诊断,也不替代任何专业评估或治疗。**如有
困扰请咨询专业人员;如遇危机请联系当地紧急服务或危机热线。

## 贡献

欢迎 issue 与 PR。提交信息遵循 `<type>(<scope>): <subject>`。开 PR 前请先跑 `pnpm verify`。

## 许可

代码:[MIT](LICENSE)。量表内容:见上「数据与版权」。
