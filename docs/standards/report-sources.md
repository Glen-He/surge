# 汇报来源引用、图标与条目卡片规范

适用范围：`workshop/**` 所有汇报中的文献、实验结构、数据库、技术文档、说明书、临床试验登记与公告引用，以及共享实现 `workshop/design-system/report-ui.js`、`report-sources.css`、`source_card.py`、`report-sources.py`、`report-papers.py`。

---

## 一、8 类来源专属语义图标

- **[MUST] 按类型区分图标，禁止全类型共用书本图标**：行内引用触发器（`button.link--reference`）与弹窗眉标（`.report-source-label`）必须按 `data-source-type` 渲染对应的 `24×24`（`stroke-width: 1.65`）线条 SVG：

| `data-source-type` | 中文标签 | 图标图形 | 适用范围 |
|---|---|---|---|
| `paper` | `文献` | 打开的书本 | PubMed / PMC / DOI 学术论文 |
| `structure` | `结构` | 3D 立方晶格 | RCSB PDB 实验三维结构（X 射线 / 冷冻电镜） |
| `database` | `数据库` | 圆柱体数据库 | UniProt、NCBI Gene、Human Protein Atlas 等 |
| `documentation` | `文档` | 折角文本页 | 软件/算法官方文档与代码仓库（Schrödinger、Amber、ProLIF、Boltz 等） |
| `label` | `说明书` | 医疗十字文档 | FDA / DailyMed 药品说明书 |
| `registry` | `试验登记` | 勾选登记板 | ClinicalTrials.gov 临床试验登记（NCT） |
| `announcement` | `公告` | 公告扬声器 | 药企与交易所官方公告 |
| `other` | `来源` | 地球网络 | 无法归入上述 8 类时的兜底 |

- **[MUST] 取值必须来自上表**：`data-source-type` 只允许取 `paper`、`structure`、`database`、`documentation`、`label`、`registry`、`announcement`、`other` 八个值；不得自造 `literature`、`pdb`、`document`、`manual`、`software` 等同义或近义键。新增类型时必须同步 `workshop/design-system/report-ui.js` 的图标与标签、`report-sources.py` 的 `LABELS` / `OPEN` 与本表，三处缺一即视为未完成。

---

## 二、行内引用触发器：位置边界与编号口径

- **[MUST] 仅作行内出处标签，严禁放进操作/下载按钮堆叠区**：
  - `button.link--reference` 必须保持 `display: inline-flex; width: auto; max-width: fit-content; align-items: baseline;`。
  - **严禁**将其放入 `.actions` / `.downloads` 等整行操作栏（防止被父容器拉成全宽蓝色条，与下载按钮混淆）。例如 3D 侧栏的结构出处应放在说明文字下方的独立行 `实验结构来源：[结构 7U5P]`，下载区只保留实际文件下载按钮。
- **[MUST] 复用共享模板与弹窗**：每条来源使用 `<template data-report-source id="…" data-source-id="…" data-source-type="…">` 定义，通过 `data-source-key`（或动态切换场景下的 `data-source-url`）绑定，统一由 `report-ui.js` 渲染原生 `<dialog>`；禁止单份汇报私建弹层、关闭按钮或复制组件。
- **[MUST] 统一可读编号口径**：
  - 单条实验结构一律使用国际通用 4 位 PDB 编号（如 `结构 7U5P`、`结构 7OLY`、`结构 1GXD`），**禁止**使用无语义内部流水号（如 `结构 S1`）。
  - 多结构集合使用数量标示（如 `结构 6 项`），避免神秘编号（如 `结构 01`）。
  - 单条数据库条目优先使用可读基因/蛋白符号（如 `数据库 ACTR2` 而非裸数字 `数据库 10097`）。
  - 论文沿用报告原始编号（含前导零，如 `文献 01`、`文献 R04`）。
- **[MUST] 引用位置不依赖 PDF 分页**：用 DOI、PMID 或文章编号识别来源。定位具体证据时使用所引版本的图表编号、章节名或补充材料编号，并核对所用定位在对应来源中可查。正文、图注、弹窗与链接不得引用会因版本或下载文件不同而变化的 PDF 页码。

---

## 三、单条目来源弹窗信息架构

- **[MUST] 与论文卡片统一的三段式骨架**：所有单条目弹窗均由 **语义眉标 → 有意义标题（`<h3>`） → 2–4 行 `<dl>` 结构化元信息 → 右下角唯一深色主按钮（`.report-source-primary`）** 构成。卡片内零分割线、零折叠；严禁标题只裸写编号（如 `7OLY`、`基因条目`），严禁把单条目外链塞进行内替代底部主按钮。
- **[SHOULD] 各类型推荐字段模板**：
  - **`paper`（文献）**：英文/中文原标题 → `作者`、`期刊`（年份 · 卷 · 期或文章编号。已核实且没有版本歧义的期刊页码可保留）、`核心数据`（可选，面向读者的一句话关键指标，禁止写「核验要点」「正式版 / VoR」「MOESM 补充材料」等内部查证过程用语）、`DOI`（可复制）、`PMID`（可复制）→ 底栏按 `[下载 PDF] [关联结构 ↗] [论文网页 ↗ / 期刊网页 ↗ / 来源网页 ↗]` 排列（仅保留本地下载与外部链接，不提供在线 PDF 预览）。
  - **`structure`（结构）**：中文复合物名称 → `实验方法`（方法 · 分辨率 · 发布年份，须经 RCSB PDB 权威核对，严禁凭记忆编造）、`原始名称`（RCSB 官方英文标题）、`说明`（可选，交代构建特点或报告用途）、`PDB`（编号 + 复制图标）→ 主按钮 `RCSB PDB ↗`。
  - **`database`（数据库）**：基因/蛋白主题名 → `数据库`（平台与物种）、`说明`（功能或命名区分说明）、标识号（`Gene ID` / `UniProt` + 复制图标）→ 主按钮 `NCBI Gene ↗` / `UniProt ↗`。
  - **`documentation`（文档）**：工具/方法完整名称 → `说明`（一句话阐明其在报告中的作用）、`来源站点` → 主按钮 `官方文档 ↗` / `代码仓库 ↗`。
  - **`label` / `registry` / `announcement`**：主题标题 → `发布来源` / `登记信息`（+ 可复制 `NCT` 编号）→ 主按钮 `官方说明书 ↗` / `ClinicalTrials ↗` / `官方公告 ↗`。

---

## 四、多条目集合卡片布局

适用于一条引用涵盖多个并列结构或数据库记录（如多组参照 PDB、双受体 UniProt / NCBI Gene / HPA 条目）：

- **[MUST] 禁止裸列无说明的编号 + 堆叠厚重按钮**：严禁只罗列 `PDB 5NGV [打开条目 ↗]` 这类既无说明又视觉拥挤的行。
- **[MUST] 统一采用 `.report-source-collection` 无分割线圆角列表**：
  - 标题下方可附 1 句 `.report-source-summary` 说明本组条目的共同参照用途。
  - 每个条目为独立浅灰圆角块（`#f9f9fb`，`12px` 圆角，间距 `8px`，无分割线），三列排布：
    1. **左列（等宽对齐）**：类型小标 + 等宽编号 + 行内复制图标；
    2. **中列（核心信息）**：第 1 行中文名称（`14px / 500`），第 2 行精炼技术规格与报告用途（`12px` 辅助色，如 `X 射线衍射 · 2.00 Å · 2017 · 受体统一坐标系模板`）；
    3. **右列（轻量外链）**：简洁幽灵外链胶囊（`min-height: 32px`，S 档，`RCSB ↗`、`UniProt ↗`、`NCBI ↗`、`HPA ↗`），悬停轻显浅蓝底。
- **[MAY] 导语措辞**：顶部 `.report-source-summary` 可按条目自解释程度精简或省略。
