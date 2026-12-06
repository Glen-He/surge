# SURGE 项目工程与设计总纲

本文件只保留**跨任务全局必守红线**与**按需规范路由表**；具体领域细则全部沉淀在 `docs/standards/` 中。**动手改动前，必须先按下方路由表完整阅读本次任务对应的规范文件。**

---

## 一、规范分级（全仓统一）

所有规范条目均显式标注刚性等级：

- **`[MUST]`（强制红线）**：无条件遵守，违反即打回，不得自行变通或绕过。
- **`[SHOULD]`（默认标准）**：默认严格执行以保持全仓一致；仅当有明确业务或科学依据时允许例外，且须在交付说明中交代原因。
- **`[MAY]`（灵活建议）**：推荐实践，按具体页面或科学内容场景灵活裁量。

---

## 二、任务 → 必读规范路由表（按需阅读）

**[MUST]** 改动对应区域前，先读取右侧标注的规范文件（只需读本次涉及的 1–2 份，不必全量通读）：

| 任务 / 改动范围 | 必读规范文件 |
|---|---|
| **A 带 · 全站设计系统（平台与汇报通用）** | |
| 涉及色彩表面、字体排版、圆角描边、间距断点、阴影层级或图标 | [docs/standards/ui-foundations.md](./docs/standards/ui-foundations.md) |
| 新建或修改按钮、表单控件、弹窗、折叠展开行、表格图表、Toast 或空态 | [docs/standards/ui-components.md](./docs/standards/ui-components.md) |
| 涉及交互七态、动效、键盘焦点、触屏/滚动适配或界面微文案与标点 | [docs/standards/ui-interaction-and-copy.md](./docs/standards/ui-interaction-and-copy.md) |
| **B 带 · 领域专有模式** | |
| 修改 `src/**` 平台页面原型、认证注册、拖拽排序或分享管理流程 | [docs/standards/platform-patterns.md](./docs/standards/platform-patterns.md) |
| 制作或修改 `workshop/**` 汇报壳体、科学写作、离线沙箱与脚本 | [docs/standards/report-core.md](./docs/standards/report-core.md) |
| 修改汇报中的文献、PDB 结构、数据库、文档、说明书等来源引用与弹窗 | [docs/standards/report-sources.md](./docs/standards/report-sources.md) |
| 修改汇报中的 3Dmol 结构视图、相机视角或 3D 交互 | [docs/standards/report-3d-viewer.md](./docs/standards/report-3d-viewer.md) |
| 同步汇报或打包 `report.zip` | [docs/standards/report-publishing.md](./docs/standards/report-publishing.md) |
| 通过 POST/PATCH 发布线上汇报 | [docs/standards/report-publishing.md](./docs/standards/report-publishing.md) · Mac 本地上传台账 `workshop/upload.md` |
| **C 带 · 工程与代码规范** | |
| 修改 `src/**` 后端、路由、重构目录、依赖边界或注释/日志/异常/文案 | [docs/standards/architecture.md](./docs/standards/architecture.md) · [docs/standards/code-and-i18n.md](./docs/standards/code-and-i18n.md) |
| 推送 GitHub、更新 zjpt 代码或部署 Orion | [docs/deployment.md](./docs/deployment.md) |

---

## 三、全局必守红线（跨所有任务生效）

### 1. 运行与部署边界
- **[MUST]** 云服务器是唯一长期运行环境，不把本地服务当作生产部署。本地验证迁移、构建或浏览器流程时使用隔离临时库与临时报告目录，验证结束立即清理；不得把 `workshop/` 当作运行时数据目录或随本地部署删除。
- **[MUST]** 默认不得启动或常驻 `next dev` / `next-server`；能通过静态检查、单测或短时自动化验证完成的任务不得开服。仅确需浏览器交互验收时临时启动，自动验证完立即关闭；若需用户亲自查看，必须明确提示服务器运行中及 CPU 占用，用户确认完成后立即停止并清理临时数据。
- **[MUST] 代码分发**。Mac 成功推送到 GitHub 后，才从 GitHub 更新 zjpt 到对应提交。Orion 生产代码只从 GitHub 拉取。

### 2. 自动化、提交与代码洁净
- **[MUST] 禁用 GitHub 自动化**：禁止新增 `.github/workflows/*.yml`（含 CI 流水线）与 `.github/dependabot.yml`；所有 lint / typecheck / test / build 均在本地手动运行。
- **[MUST] 提交信息格式**：commit message 只写单行英文 conventional commits（`feat` / `fix` / `refactor` / `docs` / `chore` / `test` / `perf` + 一句话说明），不加 body、不写中文、不写多行。
- **[MUST] 零过时兼容代码**：无真实调用方、无受支持环境需求或已被新能力替代的旧 props、兼容分支、废弃样式、无用导出与测试一律直接删除，不保留历史包袱。

### 3. 架构与语言分层底线
- **[MUST] 平台依赖方向**：`app → features → infrastructure`，`app / features → shared`；禁止反向依赖、禁止 Feature 循环依赖、禁止新建 `lib/` / `utils.ts` / `helpers.ts` / `common.ts` 垃圾桶；结构变更后运行 `pnpm check:imports` 与 `pnpm check:architecture`。
- **[MUST] 信息四层语言边界**：源码注释写中文（技术标识留英文，中英数字间加空格）；`logger` 与 `throw` 内部异常 `message` 写英文（参数入 `ctx` / 强类型字段）；用户可见中文集中放在领域文案模块或 API 边界，禁止混写。文件统一 UTF-8 无 BOM。

### 4. 平台与汇报边界
- **[MUST] 两套体系各司其职、共有设计系统统一**：基础原子、组件、交互状态与微文案（`ui-*.md`）在平台与汇报间强制统一；页面与业务模式各守边界（`platform-patterns.md` 管平台，`report-*.md` 管汇报），不把单份汇报的定制选择写回平台规则。
- **[MUST] 汇报同步与发布底线**。Mac 修改完汇报后由 Mac 发起同步到 zjpt。zjpt 修改完留在 zjpt，用户明确要求时再由 Mac 拉取。两端只同步汇报文件，各自重建并校验 `report.zip`。Orion 的线上汇报只通过平台 API 发布，上传前核对 Mac 本地 `workshop/upload.md` 的 slug 归属（新建 POST、更新 PATCH），六字段一次填全且 `title` 与 HTML `<title>` 字面完全一致。
