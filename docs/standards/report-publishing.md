# 汇报同步、本地打包与线上发布规范

适用范围覆盖 Mac 与 zjpt 的 `workshop/**` 汇报同步、`report.zip` 重建和 Orion 线上汇报发布。发布台账 `workshop/upload.md` 保存在 Mac，用于核对线上项目状态和 slug 归属。

Mac 和 zjpt 的汇报工作区均为各自 SURGE 代码检出目录下的 `workshop/`。

---

## 一、工作区同步与打包

- **[MUST] 汇报同步由 Mac 发起**
  - **Mac → zjpt**。Mac 完成汇报修改并重建 ZIP 后，将本次修改涉及的汇报源文件和运行资源同步到 zjpt。
  - **zjpt → Mac**。zjpt 完成修改和重打包后，工作区改动留在 zjpt。用户明确要求同步时，由 Mac 连接 zjpt 并拉取指定汇报。
  - 同步排除 `report.zip`、`workshop/upload.md` 和 `.local/`。两端各自修改过同一汇报时，先比对差异再合并，避免覆盖未同步的修改。

- **[MUST] 汇报变更与打包同时完成**
  - 任一端修改汇报后，先更新受影响的运行文件，再按运行文件清单在修改端重建该份汇报的 `report.zip`，无需等到上线。
  - 同步汇报后，接收端用同步后的文件重新生成对应的 `report.zip`。
  - 两端均须核对 ZIP CRC、条目清单及全部条目的 SHA-256，确认与各自工作区的运行文件一致后再替换旧包。同步完成时，两端受影响汇报的条目清单及内容 SHA-256 须一致。
- **[MUST] 上传包在 Mac 重新生成**。发布前按运行文件清单重建 `report.zip` 并完成上述校验。包内须自包含汇报运行的全部相对路径依赖（含 `./assets/echarts.min.js` 及配套 `echarts.min.js.LICENSE.txt`、`echarts.min.js.NOTICE.txt`、3Dmol 及其 LICENSE、离线数据 `.js` 模块等），排除 `source/`、隐藏文件与历史打包产物；严禁任何入口或附页 HTML 引用已下线的 `/platform/` 路径（服务端上传校验会扫描全部 HTML 并直接拦截）。
- **[MUST] 压缩包硬限额**：ZIP ≤ `50 MB`，解压后 ≤ `100 MB`，文件数 ≤ `50`，目录深度 ≤ `5`（仅含必要文件项，主入口为根目录 `report.html`）。
- **[MUST] 快照版本标识（最新快照机制）**：服务端与 Mac 端均不保留历史文件版本。新建（`POST`）与存量汇报首次按快照流程替换文件（`PATCH` 携带 `file`）均建立 `v1`，后续替换文件逐次递增版本号，仅改元信息时保持版本号。每次发布文件时分配全局唯一的 Git 风格短十六进制 `snapshotId` 并写入规范化文件树 `contentSha256`。API 响应返回 `{ ok: true, slug, versionNumber, snapshotId, contentSha256 }`。分享链接与分享面板下载的离线 ZIP 实时流式打包当前最新目录，命名为 `{当前最新标题}_v{versionNumber}.zip` 并附带平台保留快照清单 `surge-snapshot.json`（含 `title / slug / version / snapshotId / contentSha256 / publishedAt`，不与网页自带的 `manifest.json` 冲突）。

---

## 二、Orion 线上汇报发布

- **[MUST] 线上汇报只通过平台 API 发布**。用户明确要求上线后，由 Mac 提交校验通过的 ZIP。汇报编辑和 zjpt 工作区同步均独立于线上发布。

API 基址为当前实例的 `/api/v1/reports`，通过 `Authorization: Bearer <API 令牌>` 认证。部署地址和令牌从本地配置读取。

- **[MUST] 新建走 `POST`，更新走 `PATCH`**：
  - 新项目一律 `POST /api/v1/reports` 获取新 `slug`；**仅当明确更新同一既有项目时**才允许 `PATCH /api/v1/reports/{slug}`（PATCH 会无确认整体替换目标项目文件与元数据）。
  - 上传前必须先查 本地台账 `workshop/upload.md` 线上报告注册表核对 `slug` 与路径归属；禁止复用 `.local/deploy.env` 里残留的旧 slug 给其他报告做 PATCH。
- **[MUST] 六字段一次填全，`<title>` 字面一致**：每次 POST/PATCH 必须随文件一次提交 `title`、`date`、`tag`、`tagColor`、`description`、`keywords`，禁止留空或套模板；`title` 与 HTML `<title>` 字面完全一致（平台硬上限 ≤ 20 等效中文字符，全角 1 / 半角 0.5；项目命名口径更严，必须大于 10、小于 16 权字，见本地台账 `workshop/upload.md` 第二节）。

| 字段 | 限制与约束 |
|---|---|
| `title` | 必填，平台上限 ≤ 20 字（全角 1 / 半角 0.5），项目口径 > 10 且 < 16，与 `<title>` 完全一致 |
| `date` | 必填，`YYYY-MM-DD` |
| `tag` | ≤ 6 字，只能是靶点或项目名（见下方标签维度约定） |
| `tagColor` | 只能取色板值：`#FEE2E2` 红、`#FFEDD5` 橙、`#FEF3C7` 黄、`#DCFCE7` 绿、`#DBEAFE` 蓝、`#F3E8FF` 紫、`#F1F5F9` 灰（非法值会静默回退红色） |
| `description` | ≤ 200 字，实质概括本份报告核心内容 |
| `keywords` | ≤ 50 字，逗号分隔核心关键词 |

- **[MUST] 标签维度统一为靶点 / 项目名**：`tag` 一律使用靶点或项目代号（如 `ActRII`、`MMP`、`MC1R`、`KTTKS`、`P15`、`ADMET`、`多肽模型`），禁止使用主题或方法类名称（如「模型评估」「环肽微调」「调研」「综述」）。同一研究线的多份汇报必须复用同一 `tag` 与 `tagColor`；新增研究线时先在台账注册表登记，再在后续汇报中沿用。标签口径与标题、简介、关键词必须自洽（例如标题写「多肽与环肽模型微调」时，标签不得只写「环肽微调」）。

---

## 三、上传命令模板与发布后双验证

```bash
# 从本地部署配置（workshop/<日期>/.local/deploy.env）载入 GLENHE_API 和 GLENHE_TOKEN 后执行。
# 新建项目（POST，返回新 slug）
curl -s -X POST "$GLENHE_API" -H "Authorization: Bearer $GLENHE_TOKEN" \
  -F "file=@<zip 路径>" -F "title=…" -F "date=YYYY-MM-DD" \
  -F "tag=…" -F "tagColor=#DBEAFE" -F "description=…" -F "keywords=…"

# 更新既有项目（PATCH，先核对 upload.md 归属）
curl -s -X PATCH "$GLENHE_API/<slug>" -H "Authorization: Bearer $GLENHE_TOKEN" \
  -F "file=@<zip 路径>" -F "title=…" -F "date=…" \
  -F "tag=…" -F "tagColor=…" -F "description=…" -F "keywords=…"
```

- **[MUST] 发布后两步验证（缺一不可）**：
  1. **内容验证**：登录获取会话 → 访问 `/view/<slug>` 提取报告能力 URL → 拉取 `report.html` 确认 `200` 且包含本次特征标题/改动。
  2. **元数据验证**：确认项目卡片渲染的标题、标签、色板与简介无误。失败须立即重传或回滚。
- **[MUST] 登记台账**：无论 POST/PATCH、成功/失败，一律在 本地台账 `workshop/upload.md` 追加记录（含返回的 `versionNumber` / `snapshotId`），并同步更新对应日期目录 `.local/deploy.env` 中的 slug。
