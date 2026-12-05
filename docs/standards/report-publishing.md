# 汇报同步、本地打包与线上发布规范

适用范围：将 `workshop/**` 汇报从远端同步到本地、重新打包为 `report.zip` 并发布至生产平台。维护者在本地保存 `workshop/upload.md`，用于核对线上项目状态和 slug 归属。

---

## 一、同步与本地打包红线

- **[MUST] 上传包一律在本地重新生成**：
  - 从部署环境同步汇报到本地时，`rsync` **必须排除 `report.zip`**，只同步 `report.html`、`data.js`、`assets/` 等运行资源与 `source/`。
  - 服务器上的 `report.zip` 仅视作历史产物，禁止直接复制到本地当成品上传，也不作内容基准。
  - 在本地按该汇报的文件清单重新压缩，排除 `source/`、隐藏文件、旧 zip 与 ECharts 副本；确认 ZIP CRC 完好、包内 `report.html` 与磁盘 `sha256` 一致后才允许上传。
- **[MUST] 压缩包硬限额**：ZIP ≤ `50 MB`，解压后 ≤ `100 MB`，文件数 ≤ `50`，目录深度 ≤ `5`（仅含必要文件项，主入口为根目录 `report.html`）。
- **[MUST] 未获明确发布指令不上传**：本地 HTTP 预览通过不等于允许上传线上。

---

## 二、POST / PATCH 防覆盖红线

API 基址为当前实例的 `/api/v1/reports`，通过 `Authorization: Bearer <API 令牌>` 认证。部署地址和令牌从本地配置读取。

- **[MUST] 新建走 `POST`，更新走 `PATCH`**：
  - 新项目一律 `POST /api/v1/reports` 获取新 `slug`；**仅当明确更新同一既有项目时**才允许 `PATCH /api/v1/reports/{slug}`（PATCH 会无确认整体替换目标项目文件与元数据）。
  - 上传前必须先查 本地台账 `workshop/upload.md` 线上报告注册表核对 `slug` 与路径归属；禁止复用 `.local/deploy.env` 里残留的旧 slug 给其他报告做 PATCH。
- **[MUST] 六字段一次填全，`<title>` 字面一致**：每次 POST/PATCH 必须随文件一次提交 `title`、`date`、`tag`、`tagColor`、`description`、`keywords`，禁止留空或套模板；`title` 与 HTML `<title>` 字面完全一致（≤ 20 等效中文字符，全角 1 / 半角 0.5）。

| 字段 | 限制与约束 |
|---|---|
| `title` | 必填，≤ 20 字（全角 1 / 半角 0.5），与 `<title>` 完全一致 |
| `date` | 必填，`YYYY-MM-DD` |
| `tag` | ≤ 6 字，按该项目内容单独拟定 |
| `tagColor` | 只能取色板值：`#FEE2E2` 红、`#FFEDD5` 橙、`#FEF3C7` 黄、`#DCFCE7` 绿、`#DBEAFE` 蓝、`#F3E8FF` 紫、`#F1F5F9` 灰（非法值会静默回退红色） |
| `description` | ≤ 200 字，实质概括本份报告核心内容 |
| `keywords` | ≤ 50 字，逗号分隔核心关键词 |

---

## 三、上传命令模板与发布后双验证

```bash
# 从本地部署配置载入 SURGE_REPORTS_API 和 SURGE_API_TOKEN 后执行。
# 新建项目（POST，返回新 slug）
curl -s -X POST "$SURGE_REPORTS_API" -H "Authorization: Bearer $SURGE_API_TOKEN" \
  -F "file=@<zip 路径>" -F "title=…" -F "date=YYYY-MM-DD" \
  -F "tag=…" -F "tagColor=#DBEAFE" -F "description=…" -F "keywords=…"

# 更新既有项目（PATCH，先核对 upload.md 归属）
curl -s -X PATCH "$SURGE_REPORTS_API/<slug>" -H "Authorization: Bearer $SURGE_API_TOKEN" \
  -F "file=@<zip 路径>" -F "title=…" -F "date=…" \
  -F "tag=…" -F "tagColor=…" -F "description=…" -F "keywords=…"
```

- **[MUST] 发布后两步验证（缺一不可）**：
  1. **内容验证**：登录获取会话 → 访问 `/view/<slug>` 提取报告能力 URL → 拉取 `report.html` 确认 `200` 且包含本次特征标题/改动。
  2. **元数据验证**：确认项目卡片渲染的标题、标签、色板与简介无误。失败须立即重传或回滚。
- **[MUST] 登记台账**：无论 POST/PATCH、成功/失败，一律在 本地台账 `workshop/upload.md` 追加记录，并同步更新对应日期目录 `.local/deploy.env` 中的 slug。
