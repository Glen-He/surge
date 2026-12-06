# 全站组件统一规范（Components）

> 所属层级：**A 带 · Layer 2（组件层）**。按 5 大组件家族横向拉通 **SURGE 平台（`src/**`）** 与 **HTML 汇报（`workshop/**`）**，杜绝同类控件跨页或跨端样式分裂。基础色板、圆角与字号见 [ui-foundations.md](./ui-foundations.md)。

---

## 一、动作与按钮家族（Actions & Buttons）

- **[MUST] 按底面区分零边框原则**：
  - **白底表面（`#ffffff` 卡片、弹窗、登录右栏、汇报正文卡与来源弹窗）**：**严禁出现任何带线条边框的按钮**（含白底描边、透明描边与浅色描边），一律使用无边框色块填充（`#f2f2f7`、`#fde8e6`、`#eef6ff`/`#eef3fb`、实心蓝、实心红），并排按钮严格等高。
  - **灰画布表面（`#f5f5f7` 页头、报告阅读顶栏、项目页底栏）**：中性导航与取消按钮允许使用**纯白底 `#ffffff` + 轻描边**（`.btn-light` / `.rpt-sys-back` / `.btn-cancel-page`）保持通透与边缘清晰，与同级实心主按钮（`.btn-create` / `.btn-primary` / `.btn-danger`）严格统一 **`36px`** 高度。高危批量操作（如「全部退出」）仍用无边框实心系统红 `#ff3b30`。
  - **红底提示条表面**（如删除冷却提醒）：条内操作按钮用无边框纯白 `#ffffff`（悬停 `#f2f2f7`）拉开反差。
- **[MUST] 造型与箭头符号边界**：操作按钮统一 `999px` 胶囊；关闭/悬浮纯图标按钮 `50%` 正圆；轻量行内按钮悬停 `8px` 柔和圆角底；每张卡片/弹窗最多 **1 个**实心主操作按钮；胶囊强制 `white-space: nowrap` 禁文字溢出。仅路由页面跳转允许带 `›`；弹窗打开与就地操作严禁带 `›`；外链统一配右上箭头 SVG（`↗`）+ `target="_blank" rel="noopener noreferrer"`；汇报页内跳转用转弯箭头 SVG。
- **[MUST] 7 类语义角色**：

| 角色 | 平台（`src/`） | 汇报（`workshop/`） |
|---|---|---|
| **1. 主操作** | 无边框实心蓝 `#0071e3` 白字（`.btn-primary` / `.btn-create` / `.btn-pill-primary`） | 无边框实心学术深蓝 `#38506e` 白字（悬停 `#2c405b`），用于来源弹窗唯一主出口 |
| **2. 白底次操作 / 中性** | 无边框浅灰 `#f2f2f7` → `#e5e5ea` 深字（`.btn-secondary` / `.btn-pill` / `.btn-pill-sm` / `.auth-guest`） | 无边框浅灰 `#f2f2f7` → `#e5e5ea` 深字（来源弹窗关联外链 `结构 3AYU ↗`、正文中性控制钮） |
| **3. 灰画布导航 / 取消** | 纯白底 `#ffffff` + 轻描边（`.btn-light` 与 `.btn-cancel-page` 统一 `36px`），悬停 `#e5e5ea` | 平台注入 Shadow DOM 顶栏（同 `.btn-light` `36px` 白底轻描边），与正文 `1280px` 对齐 |
| **4. 柔和强调 / 分段** | 无边框浅蓝 `#eef6ff` → `#dfeeff` 蓝字（`.btn-pill-sm-accent`）；分段控制统一采用浅灰轨道（`#f2f2f7` / `#ededf0`）+ 纯白激活滑块 `#ffffff` + 轻阴影 `0 1px 3px rgba(0,0,0,0.10)` + 深墨字 `#1d1d1f` `600` 字重（未选态透明底 `#6e6e73`，悬停仅字变深） | 与平台完全统一：分段轨道 `#ededf0`（外高 `36px`，`padding: 3px`，内钮 `30px`）+ 纯白激活滑块 `#ffffff` + 轻阴影 + `#1d1d1f` `600` 字重（严禁浅蓝滑块）；独立切换钮激活态用无边框浅蓝 `#eef3fb` 蓝字 |
| **5. 文件下载** | — | 无边框浅蓝 `#eef3fb` → `#dfeaf9` + 字 `#204c8d` + 下载图标；格式后缀只出现一次 |
| **6. 危险操作** | 高危确认/批量无边框实心红 `#ff3b30` 白字（`.btn-danger` / `.btn-pill-danger-solid`）；单条/次级危险无边框柔红 `#fde8e6` → `#fbdad7` 朱红字 `#c92214`（`.btn-danger-soft` / `.btn-pill-danger` / `.btn-pill-sm-danger`） | — |
| **7. 行内 / 图标** | 行内透明底悬停柔底；关闭 `34×34` 无边框浅灰正圆 `#f2f2f7`；卡片悬浮 `32×32`；首页 `+` 为 `52×52` 深墨黑正圆 | 引用芯片透明底 `8px` 圆角 + `12px` 语义图标（`align-items: baseline; min-height: 0;` 严格基线对齐）；关闭同平台 `34×34` 无边框浅灰正圆 `#f2f2f7`；编号复制 `28×28` |

- **[MUST] 全站统一三档胶囊高度（4px 整数网格：`36 / 32 / 28px`，严禁出现 `40px` / `42px` / `44px` 或野生临时高度）**：
  - **L · 标准主操作与导航（`36px`，平台 `14px / 500`、汇报 `13px / 500`）**：全站所有主要操作与导航唯一高度——涵盖页头导航（`.btn-light` / 报告顶栏 `.rpt-sys-back`）、页面底栏（`/account`「退出登录」、`/new-report` 与 `/edit/[slug]`「取消 / 创建保存」）、独立表单与系统页主提交（登录/游客 `.auth-submit` / `.auth-guest`、`/forgot`、`/reset`、密码门、错误页、404）、**全站所有弹窗底栏**（`.btn-primary` / `.btn-secondary` / `.btn-danger` / `.btn-danger-soft`，`padding: 0 18px`，`min-width: 84px`）、区块主操作（`/account/shared`「`+ 新建面板`」）、标准分段切换外轨（`36px`，`padding: 3px` + `30px` 内钮，含登录页、分享弹窗与汇报 `.segments` / `.segmented`），以及汇报正文全部标准按钮与来源弹窗底栏。
  - **M · 卡片/行内级（`32px`，`13px / 500`）**：白卡内部设置行、列表行右侧操作与批量操作（`.btn-pill*`，固定 `96×32px`）、紧凑分段切换外轨（`32px`，`padding: 2px` + `28px` 内钮，如存储页排序分段），以及汇报紧凑 pose 下载胶囊与合集来源外链胶囊。
  - **S · 极紧凑内嵌槽（`28px`，`13px / 500`）**：分享弹窗高密度滚动列表项（`.btn-pill-sm*`，`min-width: 72px`）、文档 `CodeBlock` 顶栏「复制」（`52×28px`）、紧凑分段器内选项，以及汇报来源弹窗编号复制钮（`28×28px`，移动端 `32×32px`）。
- **[MUST] 验证码发送操作统一内嵌进输入框右侧（`OtpSendField`）**：注册验证、修改邮箱、修改密码邮箱验证、删除账号等所有邮箱 OTP 场景禁止在输入框外单独摆放蓝色胶囊按钮；统一使用 `44px` 外框（`12px` 圆角、`1px` 描边、聚焦仅外框变蓝）+ 左侧左对齐输入 + 右侧 `1px` 竖线分隔的固定宽操作区（「`发送`」/「`发送中…`」/「`59s`」/「`重新发送`」/「`明日再试`」，悬停浅蓝底 `--accent-soft`）。
- **[MUST] 复制反馈两类统一实现**：平台复用 `CopyPillButton`（原尺寸变绿 `#34c759` 白字“已复制” 2 秒）与 `CopyIconButton`（默认 `#86868b` → hover `#0071e3` → 成功原位绿勾 2 秒，以自然空格对称紧跟目标文字后，不新造灰框）；汇报编号复制复用 `report-ui.js` 图标短暂切换绿勾。

---

## 二、表单与输入控件家族（Form Controls）

- **[MUST] 复用平台共享控件**：平台表单一律复用 `SelectMenu`、`DatePicker`、`ToggleSwitch`、`OtpCodeInput`，禁用浏览器原生 `<select>` 下拉面板。
- **[MUST] 常驻预留错误槽**：所有输入框、上传区与密码门必须在初始渲染时预留固定高度错误槽（单行 `20px` / 双行 `40px`），选填配对字段同样占位，报错显隐**零布局位移**。
- **[SHOULD] 输入框外观与高度**：统一白底 `--surface` + `1px solid var(--border-control)` + `--radius-md`（`12px`），聚焦仅边框变 `--accent`、报错变 `--danger`（无发光）；常规表单 `40px`，登录/OTP/单卡聚焦 `44px`；首页搜索框保留 Spotlight 胶囊。

---

## 三、容器、弹窗与折叠展开家族（Containers, Modals & Disclosures）

- **[MUST] 复用共享页面骨架组件（平台）**：页面页头用 `PageHeader`（左 `whitespace-nowrap` 单行主标题，右 `ml-auto` 胶囊组）；卡片标题头用 `CardHead`（`40×40` 浅灰圆角图标底座 + 垂直居中 `type-card-title`）；文档章节标题用 `SectionTitle`（`26×26` 浅蓝圆片序号 + `type-section-title`）；示例命令用 `CodeBlock`（顶栏标题 + 一键复制）。
- **[MUST] 全站统一弹出卡片（平台 `Modal` 与汇报 `.report-source-dialog`）**：
  - 水平垂直居中（原生 `<dialog>` 显式声明 `margin: auto;`），统一 **`22px`** 圆角、内部零分割线；多步骤向导弹窗显式 `lockHeight` 锁定外壳高度避免步骤跳动，普通动态内容弹窗随状态自适应高度（严禁截断底部按钮）；
  - 冷调毛玻璃遮罩 `rgba(15, 23, 42, 0.28)` + `blur(6px)`；原地轻浮现 `scale(0.97 → 1)`；
  - 右上角固定 **`34×34px` 无边框浅灰正圆叉**（`#f2f2f7` → `#e5e5ea`），打开时不聚焦关闭按钮，支持遮罩与 `Esc` 关闭，关闭后焦点返回触发元素；
  - 按钮相对顺序稳定：平台「设置/更换」在复制左侧、「撤销/移除」在右侧；汇报文献弹窗底栏依次为 `下载 PDF` → 关联外链 → 唯一深蓝主出口。
- **[MUST] 全站统一折叠展开行（Disclosure，平台 `.disclosure-item` 与汇报 `.card details`）**：
  - 顶边 `1px` 浅灰行界线（平台 `var(--border-subtle)` / 汇报 `var(--line)`），全宽摘要行上下内边距 `18px`；
  - 左侧标题（`flex: 1`，严禁紧跟文字放 `>` 箭头），右侧固定辅助色状态文字（闭合 `展开` / 展开 `收起`）+ **`24×24px` 浅灰圆形 `＋ / －` 图标**；
  - 严禁单页自造盒式折叠卡或旋转尖括号折叠；双击防文字误选，键盘 `:focus-visible` 保留 `2px` 焦点环。

---

## 四、数据展示家族（Data Display）

- **[MUST] 表格（汇报）**：外框 `1px solid var(--line)` + `12px` 圆角 + `overflow: clip`；默认 `table-layout: fixed`；单元格顶部对齐、末行去底边、行悬停仅变 `--soft`；分组表用 `data-grouped-rows` 仅合并共享身份格（浅底 `#f9f9fb` 垂直居中、悬停不变底色）。
- **[MUST] 图表（汇报）**：交互图优先平台内置 ECharts（`reports/_shared/platform-manifest.json` 的 `/platform/<fileName>`，不打进汇报包、不用 CDN）；默认关闭入场动画；Tooltip 白底浅边 **`8px`** 圆角、数值 `400` 字重；柱图 `axisPointer` 极淡底 `rgba(96,124,170,.025)`；失败展示明确错误态；容器变化后调用 `resize()`。
- **[SHOULD] 徽标与信息卡**：平台状态徽标使用 `type-badge` + 语义 `*-soft` / `*-text`（如 `.badge-success`）；同类并列小卡使用 CSS Grid 等宽等高（圆角 `16px`、内边距 `20px`），底部引用贴底对齐。

---

## 五、导航与反馈家族（Navigation & Feedback）

- **[MUST] 三类反馈通道边界清晰，不重复轰炸**：
  1. **行内常驻错误槽**：表单校验、密码门与字段级提交失败（贴近源头、零位移）。
  2. **原位状态反馈**：复制成功 2 秒绿态、开关保存中（`aria-busy`）、按钮提交中（原位禁用 + loading 文案，不改按钮宽度）。
  3. **轻提示 Toast**：平台用顶部居中毛玻璃 `TopNotice` / `sonner`（跨路由或全局异步结果）；汇报用右下角 `.ui-toast`（仅文件下载状态，实际发起才称“已发起”）。
- **[MUST] 空状态与加载态**：空列表、失效页与无匹配结果提供清晰可读说明及明确下一步动作；服务端首屏下发已有数据，不出现“先闪空态再出数据”；加载态展示明确进度或提示，不留无解释空白。
