# SURGE 平台页面原型与核心流程模式

> 所属层级：**B 带 · 平台领域模式**。仅记录 SURGE 平台自身特有的页面骨架与业务交互流程；通用视觉基础、组件与横切规则见 [ui-foundations.md](./ui-foundations.md)、[ui-components.md](./ui-components.md)、[ui-interaction-and-copy.md](./ui-interaction-and-copy.md)。

---

## 一、6 大页面族骨架

- **[MUST]** 新增或改版平台页面必须归入既有页面族并沿用对应骨架，禁止孤岛样式：
  1. **认证与找回族**（`/`、`/forgot`、`/reset`）：`/` 为 `1080px` 左右合体大框（`--radius-2xl`）；`/forgot`、`/reset` 走独立居中 `420px` `.status-card` + `--accent` 主按钮。
  2. **工作台与项目 CRUD 族**（`/home`、`/new-report`、`/edit/[slug]`）：`1080px` 轨道；`/home` 为 `PageHeader` + 居中搜索与 `52px` 深墨黑圆形新建 `+` 按钮 + 按月分组 3 列可拖拽网格；新建/编辑为 2×2 等高四卡表单 + 底部右对齐操作栏。
  3. **汇报阅读与公开消费族**（`/view/[slug]`、`/share/[token]`、`/board/[token]`、`/board/[token]/item/[itemId]`）：阅读页 `1280px` 顶部系统头随正文滚离，保留真实 `iframe` 视口（禁止 `fixed`/`sticky` 常驻，也禁止拉高 `iframe` 伪造整页滚动）。
  4. **账号、分享与治理族**（`/account`、`/account/shared`、`/account/sessions`、`/account/invitations`、`/admin`）：`1080px` 轨道；`/account` 双列等高卡 + 多步安全弹窗；`/account/shared` 固定高度分享面板卡（空列表保持等高，多条时保留下滑露出提示）；`/account/sessions` 分「当前设备」单行锚点卡 + 「其他设备」为单张白卡内按 `1px` 细分割线分行（禁止分列、禁止每台设备一张卡），每条仅展示设备名与「最近活跃 · IP」，不展示登录时间与有效期等低价值信息，「退出登录 / 退出全部其他设备」为红字行内按钮，经 `Modal` 二次确认。
  5. **文档与自助指南族**（`/guide`、`/account/api-usage`）：`1080px` 轨道下垂直章节大卡，统一 `SectionTitle` + `CodeBlock` + `.disclosure-item`；`/guide` 面向普通外部用户，**不泄漏内部维护细节**（如 `platform-manifest.json`、内部构建脚本），仅给出让成品与平台视觉和谐的核心指引。
  6. **系统态与拦截门族**（`not-found`、`error`、`global-error`、提取码门、链接失效、限流）：`--page-bg` 画布 + 居中 `420px` `.status-card` + 单核心信息 + 单恢复动作（`global-error` 保留同值内联兜底）。

---

## 二、认证、注册与表单流

- **[MUST] 注册入口永久可见**：登录页始终同时显示「登录 / 注册」切换入口，不得因环境变量、注册开关或邀请策略隐藏「注册」；关闭注册仅限制服务端发码与提交并在注册面板内明确说明。
- **[MUST] 认证体验与自动填充一致**：登录↔注册切换时共同字段与按钮槽位绝对静止；提交成功立即锁定防重复提交并只导航一次；保留浏览器密码管理器与 `autocomplete`，Chrome / Safari `:autofill` 与 `:-webkit-autofill` 统一浅蓝底 `#eef6ff`。
- **[MUST] 脏表单与高危操作保护**：编辑页与复杂弹窗保留未保存离开/关闭确认（放弃确认在弹窗内部预留区完成，不改变弹窗尺寸）；删除项目与注销账号等不可逆操作走二次强确认。

---

## 三、连续可预览卡片拖拽排序

- **[MUST] 拖拽引擎契约**：
  - 禁用原生 HTML5 `draggable`；区分点击、鼠标移动与触屏长按；
  - 拿起后使用独立浮层/代理元素，落位动画结束前 React 不重建/重排移动节点，周围卡片通过 `transform` 平滑让位；
  - 卡片间隙、组首/组尾与跨日期容器均可命中，跨日期仅在放下时提交日期变更；
  - 拖动期间只更新 projected order，不反复改写 committed order；抬起/拖动/落位阴影由真实卡片表面统一承载并连续过渡；
  - 取消自然恢复，保存请求串行合并并拒绝过期写入；支持 `Esc` 取消、键盘排序、中文读屏播报（使用 `「」` 引号）、自动滚屏与 `prefers-reduced-motion`。
