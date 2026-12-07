# HTML 汇报版式、写作与脚本规范

适用范围：`workshop/**` 下所有正式 HTML 汇报。主模板参考 `workshop/2026-11-06/report-03/report.html`；全站视觉基础与共享组件规范见 [ui-foundations.md](./ui-foundations.md) 与 [ui-components.md](./ui-components.md)，来源引用见 [report-sources.md](./report-sources.md)，3D 视图见 [report-3d-viewer.md](./report-3d-viewer.md)。

---

## 一、页面、卡片与留白

- **[MUST] 固定卡片尺寸与对称留白**：
  ```css
  .page, .wrap { width: 1280px; margin: 0 auto; padding: 26px 0 72px; }
  .card { width: 1280px; padding: 50px; margin: 0 0 26px; border: 0; border-radius: 24px; background: #fff; box-shadow: none; }
  ```
  页面背景 `#f5f5f7`，卡片宽 `1280px`（页面容器零左右 padding，内容区 `1180px`）。**每张卡片四边内留白均为 `50px`**，末项元素不得再叠加底部 margin、空状态占位或空导航。窄于 `1280px` 时在页面层横向平移，卡片保持固定宽度。
- **[MUST] 窄屏保持完整布局**。视口声明使用 `width=device-width, initial-scale=1`。手机上通过左右滑动阅读完整的 `1280px` 版面，正文、表格、图表和 3D 侧栏沿用桌面布局。
- **[MUST] 卡片正文不设子滚动条**：卡片内正文、表格、侧栏与折叠区随页面整体滚动，不设独立滚动容器（`render-report-doc.ts` 与共享样式已统一隐藏原生滚动条）；独立弹层与下拉菜单按视口定位。
- **[MUST] HTML `<title>` 与平台项目标题字面一致**：以上传登记标题为准，改一处同步另一处；正文不重复平台大标题、Logo 或平台导航。
- **[SHOULD] 内容间距基准**（以浏览器实际元素边界计，同一处间距只由一个层级设置，避免叠加）：
  - 大标题 → 副标题/普通正文 `16px`；副标题 → 内容组 `26px`；大标题直连小标题/分栏 `26px`；同级小节间 `30px`；小标题 → 正文/表/列表 `8px`；连续段落 `10px`；正文/表/折叠 → 独立按钮组 `26px`；编号徽章（`.no`）→ `h3` `14px`。
  - `.reading-row` 左右分栏左列 `164px`、栏间 `24px`，上下内边距 `18px`（首行去上、末行去下）；两栏首行顶部齐平。
- **[SHOULD] 共享样式同步**：修改共享间距、来源样式或交互脚本后，运行 `python3 workshop/design-system/apply-spacing.py` 同步到目标或全部汇报，并用 `check-spacing.py` 复核。

---

## 二、排版、圆角与颜色令牌（完整表见 [ui-foundations.md](./ui-foundations.md)）

- **[MUST] 数值不加粗 + 等宽数字 + 仅 4 档字重**：表格正文、统计数字与 ECharts tooltip 中的所有数值一律 **`400` 常规字重** + `tabular-nums`，禁止加粗；全站字重仅用 `400 / 500 / 600 / 700`（禁止 `650` 等非标准字重）。
- **[MUST] 界面图标一律 SVG / CSS 绘制**：按钮、导航、折叠、下拉与控件禁用字体字符、Emoji 或图标字体；图标几何居中，配文字图标加 `aria-hidden="true"`。
- **[MUST] 所有操作按钮禁止悬停气泡**：按钮、跳转、下载、文献、下拉与复选框不显示 `title` 或自定义 tooltip（保留图表数据悬停值与下载/加载状态反馈）。
- **[MUST] 中性色板与圆角与平台对齐**：正文与弹窗统一采用 Apple 中性灰阶（`#1d1d1f / #3a3a3c / #6e6e73 / #f5f5f7 / #ffffff / #f9f9fb / #e8e8ed`）及标准圆角阶梯（`4 / 8 / 12 / 16 / 22(弹窗) / 24(大卡)`），禁止混入第二套 Slate 灰阶或散乱圆角；flex 对齐标题行禁用 `text-box-trim`。
- **[MAY] 科学配色**：数据系列、热图色阶与分子身份色按科学语义自由选择，同报告与同系列保持一致并标注图例即可。

---

## 三、表格与图表

- **[MUST] 表格规范**：外框 `1px solid var(--line)` + `12px` 圆角 + `overflow: clip` 保证四角连续；默认 `table-layout: fixed`；单元格顶部对齐、最后一行去底边；行悬停仅变 `--soft` 底色无位移。分组表仅合并共享身份单元格（标记 `data-grouped-rows`，每组一个 `tbody`，身份格浅灰蓝 `#f8fafc` 垂直居中，悬停不改变身份格底色）。
- **[MUST] 图表规范**：交互图使用自包含 ECharts（从 `workshop/design-system/vendor/` 复制 `echarts.min.js` 及配套 Apache 2.0 许可文件 `echarts.min.js.LICENSE.txt`、`echarts.min.js.NOTICE.txt` 到汇报包 `./assets/`，HTML 以 `<script defer src="./assets/echarts.min.js"></script>` 相对路径引用，严禁引用已下线的 `/platform/` 或外站 CDN）；初始化默认关闭入场动画；tooltip 白底浅边 `9px` 圆角、数值 `400` 字重；柱图 `axisPointer` 极淡底 `rgba(96,124,170,.025)`；数据/库加载失败须展示明确错误态；容器尺寸变化或折叠展开后调用 `resize()`。
- **[SHOULD] 图表尺寸与图例**：普通图默认高 `350px`，高密度/大样本图按信息量增高；图例默认右上与绘图区右缘齐平（`10×10px` 圆角标记），不遮挡数据与轴标题。
- **[SHOULD] 卡片组合与折叠区**：同行小卡用 CSS Grid 等宽等高（圆角 `16px`、内边距 `20px`），并排卡底部文献用 `margin-top: auto` 贴底对齐；详尽原始表与逐模型参数放本页折叠区默认收起，折叠摘要使用共享圆形加/减号控件。

---

## 四、科学写作与信息组织

- **[SHOULD] 先结论后细节，面向独立读者**：首卡按「核心发现 → 关键证据 → 参与软件与工作量（`.report-work-summary`）→ 页内跳转」组织；正文按研究问题而非软件流水账展开；标题负责定位主题，不把长结论或反问塞进标题。
- **[SHOULD] 事实、计算与推断严格区分**：保留单位、分母、样本数与必要前提条件；接触频数、评分与模型数不写成未经校准的亲和力或因果结论；突变与比较明确指出受体/配体界面、参照基准与正负方向。
- **[SHOULD] 克制免责，直陈发现与局限**：在相关结论旁或综合讨论中集中交代实质性限制，避免每段反复追加“不能证明 / 仍需实验”等防御式尾句；首次出现专用缩写或对照组先解释用途，再于后文沿用。
- **[MAY] 篇幅与结构**：按证据充足度决定章节与图表数量，不强设字数或章节模板。

---

## 五、运行环境、脚本与资源边界

- **[MUST] 完全自包含与 `file://` 离线可打开**：包内资源一律相对路径（所有第三方库如 ECharts、3Dmol 随包打进 `./assets/`）；禁止依赖 Cookie、`localStorage`、`IndexedDB`、ServiceWorker、主站 API、已下线的 `/platform/`、外部 CDN 或外站 iframe；禁止在运行时使用会触发 `file://` CORS 拦截的 `fetch()` 读取本地 JSON/PDB 数据，大数据集须以按需加载的 `.js` 数据模块（支持 gzip+base64 + `DecompressionStream('gzip')`）提供，下载链接在 `file://` 下直接回退浏览器原生 `<a download>`，确保从分享端下载的 ZIP 解压后双击 `report.html` 完整可用。
- **[MUST] 脚本洁净**：业务脚本封装为 IIFE，不污染全局、不运行时修改 `document.title`；禁用 `document.write`，错误不得静默吞掉；大图、模型与大数据集放独立文件不内联到 HTML 主文档；3Dmol 等重库通过 `IntersectionObserver`（~400px 提前量）按需加载。
- **[MUST] 交互与交付验收**：修改后须同时通过本地 HTTP 预览与 **`file://` 双击离线验收**——核对 `1280px` / `50px` 留白、表格与图表数值字重、全部互动控件（跳转/筛选/折叠/下载/来源弹窗/3D）零控制台错误、科学数据与相对路径完整。
- **[MUST] 打包交付**。汇报改动完成后重建并校验该份汇报的 `report.zip`。工作区同步和线上发布按[汇报发布规范](./report-publishing.md)执行。
