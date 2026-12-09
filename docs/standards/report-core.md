# HTML 汇报版式、写作与脚本规范

适用范围：`workshop/**` 下所有正式 HTML 汇报。制作新汇报时参考最近几次已交付汇报的设计与结构（不限定数量，越新的汇报越接近当前偏好）；全站视觉基础与共享组件规范见 [ui-foundations.md](./ui-foundations.md) 与 [ui-components.md](./ui-components.md)，来源引用见 [report-sources.md](./report-sources.md)，3D 视图见 [report-3d-viewer.md](./report-3d-viewer.md)。

---

## 一、页面、卡片与留白

- **[MUST] 固定卡片尺寸、留白与底部页码**：
  ```css
  .page, .wrap { width: 1280px; margin: 0 auto; padding: 26px 0 72px; }
  .card { width: 1280px; padding: 50px; margin: 0 0 26px; border: 0; border-radius: 24px; background: #fff; box-shadow: none; }
  .card:has(> .card-page-footer) { padding: 50px 50px 26px; }
  ```
  页面背景 `#f5f5f7`，卡片宽 `1280px`（页面容器零左右 padding，内容区 `1180px`）。卡片上、左、右内留白均为 `50px`，内容末项不得再叠加底部 margin、空状态占位或空导航；每张主卡片底部由共享脚本 `report-ui.js` 自动挂载真实 DOM 页脚 `<footer class="card-page-footer">`（底部居中显示补零页码 `01 / NN`，`11.5px / 400`、`tabular-nums`、`#a1a1a6` 浅灰），底部纵向节奏严格统一为 **上留白 `26px` + 页码 `14px` + 下留白 `26px`**（便于后续扩展跳转交互）。窄于 `1280px` 时在页面层横向平移，卡片保持固定宽度。
- **[MUST] 窄屏保持完整布局**。视口声明使用 `width=device-width, initial-scale=1`。手机上通过左右滑动阅读完整的 `1280px` 版面，正文、表格、图表和 3D 侧栏沿用桌面布局。
- **[MUST] 卡片正文不设子滚动条**：卡片内正文、表格、侧栏与折叠区随页面整体滚动，不设独立滚动容器（`render-report-doc.ts` 与共享样式已统一隐藏原生滚动条）；独立弹层与下拉菜单按视口定位。
- **[MUST] HTML `<title>` 与平台项目标题字面一致**：以上传登记标题为准，改一处同步另一处；正文不重复平台大标题、Logo 或平台导航。
- **[SHOULD] 内容间距基准**（以浏览器实际元素边界计，同一处间距只由一个层级设置，避免叠加）：
  - 大标题 → 副标题/普通正文 `16px`；副标题 → 内容组 `26px`；大标题直连小标题/分栏 `26px`；同级小节间 `30px`；小标题 → 正文/表/列表 `8px`；连续段落 `10px`；正文/表/折叠 → 独立按钮组 `26px`；编号徽章（`.no`）→ `h3` `14px`。
  - `.reading-row` 左右分栏左列 `164px`、栏间 `24px`，上下内边距 `18px`（首行去上、末行去下）；两栏首行顶部齐平。
- **[SHOULD] 共享样式同步**：修改共享间距、来源样式或交互脚本后，运行 `python3 workshop/design-system/apply-spacing.py` 同步到目标或全部汇报，并用 `check-spacing.py` 复核。首卡导语与「软件与分析」摘要由 `workshop/design-system/report-overview.py` 依据 `report-overviews.json` 渲染，`check-spacing.py` 依赖这两份文件与 `report-sources.py` 的来源类型判定。

---

## 二、排版、圆角与颜色令牌（完整表见 [ui-foundations.md](./ui-foundations.md)）

- **[MUST] 数值不加粗 + 等宽数字 + 仅 4 档字重**：表格正文、统计数字与 ECharts tooltip 中的所有数值一律 **`400` 常规字重** + `tabular-nums`，禁止加粗；全站字重仅用 `400 / 500 / 600 / 700`（禁止 `650` 等非标准字重）。
- **[MUST] 界面图标一律 SVG / CSS 绘制**：按钮、导航、折叠、下拉与控件禁用字体字符、Emoji 或图标字体；图标几何居中，配文字图标加 `aria-hidden="true"`。
- **[MUST] 所有操作按钮禁止悬停气泡**：按钮、跳转、下载、文献、下拉与复选框不显示 `title` 或自定义 tooltip（保留图表数据悬停值与下载/加载状态反馈）；非交互说明文字（如被截断编号的 `<small>`、图注）可用 `title` 展示完整值。
- **[MUST] 中性色板与圆角与平台对齐**：正文与弹窗统一采用 Apple 中性灰阶（`#1d1d1f / #3a3a3c / #6e6e73 / #f5f5f7 / #ffffff / #f9f9fb / #e8e8ed`）及标准圆角阶梯（`4 / 8 / 12 / 16 / 22(弹窗) / 24(大卡)`），禁止混入第二套 Slate 灰阶或散乱圆角；flex 对齐标题行禁用 `text-box-trim`。
- **[MUST] 禁止装饰性色条**：结论块、提示块、洞察卡、状态说明等不得使用左侧或顶部实色粗边做强调（详见 [ui-foundations.md](./ui-foundations.md) 第三节），一律改用背景色块与字重；四角圆角保持一致，禁止 `0 12px 12px 0` 这类为色条让位的不对称圆角。
- **[MAY] 科学配色**：数据系列、热图色阶与分子身份色按科学语义自由选择，同报告与同系列保持一致并标注图例即可。

---

## 三、表格与图表

- **[MUST] 表格规范**：外框 `1px solid var(--line)` + `12px` 圆角 + `overflow: clip` 保证四角连续；默认 `table-layout: fixed`；单元格顶部对齐、最后一行去底边；行悬停仅变 `--soft` 底色无位移。分组表仅合并共享身份单元格（标记 `data-grouped-rows`，每组一个 `tbody`，身份格浅底 `#f9f9fb` 垂直居中，悬停不改变身份格底色）。
- **[MUST] 图表规范**：交互图使用自包含 ECharts（从 `workshop/design-system/vendor/` 复制 `echarts.min.js` 及配套 Apache 2.0 许可文件 `echarts.min.js.LICENSE.txt`、`echarts.min.js.NOTICE.txt` 到汇报包 `./assets/`，HTML 以 `<script defer src="./assets/echarts.min.js"></script>` 相对路径引用，严禁引用已下线的 `/platform/` 或外站 CDN）；初始化默认关闭入场动画；tooltip 白底浅边 `8px` 圆角、数值 `400` 字重；柱图 `axisPointer` 极淡底 `rgba(96,124,170,.025)`；数据/库加载失败须展示明确错误态；容器尺寸变化或折叠展开后调用 `resize()`。
- **[SHOULD] 图表尺寸与图例**：普通图默认高 `350px`，高密度/大样本图按信息量增高；图例默认右上与绘图区右缘齐平（`10×10px` 圆角标记），不遮挡数据与轴标题。
- **[MUST] 图文、色义与空间指代自洽**：正文或图表副标题使用「左侧 / 中间 / 右侧」「前两组 / 后两组」等空间指代时，必须与图中实际柱子或折线数量、顺序逐一对应；同图内基线、对照、未更新或失败方案统一使用中性灰，改进后或目标方案使用主题高亮色，严禁给未更新基线或失败对照涂高亮色；文字结论不得与图中反例柱矛盾，存在多变量差异时须在副标题与坐标轴标签中标明区分条件。
- **[SHOULD] 图表标题栏纵向堆叠与看图指南**：图表头（`.chart-head`）采用标题在上、副标题在下的纵向左对齐排布，避免左右挤压折行；副标题用 1 句大白话说明「这张图在比什么、颜色含义与高低方向」，禁止复述主标题；百分比指标 Y 轴上限封顶 `100%`（避免自动撑出 `110%` / `120%`）；双轴图优先采用并排分组柱图而非柱线叠贴标签，`markLine` / `markArea` 标注与柱顶数值保持安全间距；两栏并列图表（`.chart-grid-2`）清除子图表独立上边距，保证顶边与绘图区齐平。
- **[SHOULD] 卡片组合与折叠区**：同行小卡用 CSS Grid 等宽等高（圆角 `16px`、内边距 `20px`），并排卡底部文献用 `margin-top: auto` 贴底对齐；详尽原始表与逐模型参数放本页折叠区默认收起，折叠摘要使用共享圆形加/减号控件。
- **[MAY] 调研与多方案对比可选视觉模式**：多文献或多方案汇报可按需选用——① 卡片顶部三栏白话导读条（3 等宽浅灰圆角小卡交代「做了什么 / 怎么做的 / 结果如何」）；② 多口径分轨切换图（用统一分段控制器将不同单位或分母的指标拆为独立视图，配完整中文多行 Tooltip，避免跨口径混画）；③ 数据来源占比条（单行水平色条直观展示自有实测、公开库与计算模拟等数据构成）。

---

## 四、科学写作与信息组织

- **[SHOULD] 先结论后细节，面向独立读者**：首卡按「核心发现 → 关键证据 → 参与软件与工作量（`.report-work-summary`）→ 页内跳转」组织；正文按研究问题而非软件流水账展开；标题负责定位主题，不把长结论或反问塞进标题。
- **[SHOULD] 事实、计算与推断严格区分**：保留单位、分母、样本数与必要前提条件；接触频数、评分与模型数不写成未经校准的亲和力或因果结论；突变与比较明确指出受体/配体界面、参照基准与正负方向。
- **[SHOULD] 克制免责，直陈发现与局限**：在相关结论旁或综合讨论中集中交代实质性限制，避免每段反复追加“不能证明 / 仍需实验”等防御式尾句；首次出现专用缩写或对照组先解释用途，再于后文沿用。
- **[MUST] 严禁泄露调研与校对过程痕迹**：正文、图表、脚注与文献弹窗一律只面向最终读者呈现结论与证据，严禁残留「核对定稿」「原版图核实」「正式出版版 / VoR」「区别于早期预印本」「MOESM / Excel 源数据」「本地归档」「图读」「已核实文献」「核验要点」等内部查证与整理过程用语。
- **[SHOULD] 直接、去 AI 套话的研发汇报中文**：开篇直给核心结论与关键量级，避免「并非……而是……」「这意味着」「非常亮眼」「极具可操作性」「鸿沟」等 AI 高频稻草人句式与空洞修饰；眉标与导航精炼清晰，不堆砌「一文一卡」等自造结构标签。
- **[SHOULD] 行内虚线下划线术语解释器**：含大量专业缩写或跨学科概念的汇报，推荐使用行内 `<button type="button" class="term-btn">`（无边框虚线下划线 `underline dashed`，悬停/展开浅蓝底深蓝字，不破行高，与带图标的文献芯片明确区分）触发非遮挡悬浮卡（`.term-popover`，无毛玻璃黑幕、不锁页面滚动，锚定触发词附近并自动翻转防出屏），按「一句话白话定义 → 打个比方 / 怎么读数 → 本篇语境说明（可选）」呈现，方便边看图表边对照；支持 `aria-expanded`、`Esc` 或点击外部关闭，关闭后焦点返回原触发词。
- **[MAY] 篇幅与结构**：按证据充足度决定章节与图表数量，不强设字数或章节模板。

---

## 五、运行环境、脚本与资源边界

- **[MUST] 完全自包含与 `file://` 离线可打开**：包内资源一律相对路径（所有第三方库如 ECharts、3Dmol 随包打进 `./assets/`）；禁止依赖 Cookie、`localStorage`、`IndexedDB`、ServiceWorker、主站 API、已下线的 `/platform/`、外部 CDN 或外站 iframe；禁止在运行时使用会触发 `file://` CORS 拦截的 `fetch()` 读取本地 JSON/PDB 数据，大数据集须以按需加载的 `.js` 数据模块（支持 gzip+base64 + `DecompressionStream('gzip')`）提供，下载链接在 `file://` 下直接回退浏览器原生 `<a download>`，确保从分享端下载的 ZIP 解压后双击 `report.html` 完整可用。
- **[MUST] 脚本洁净**：业务脚本封装为 IIFE，不污染全局、不运行时修改 `document.title`；禁用 `document.write`，错误不得静默吞掉；大图、模型与大数据集放独立文件不内联到 HTML 主文档；3Dmol 等重库通过 `IntersectionObserver`（~400px 提前量）按需加载。
- **[MUST] 交互与交付验收**：修改后须同时通过本地 HTTP 预览与 **`file://` 双击离线验收**——核对 `1280px` 卡片宽度、`50px` 上侧与左右留白、页脚间距、表格与图表数值字重、全部互动控件（跳转/筛选/折叠/下载/来源弹窗/3D）零控制台错误、科学数据与相对路径完整。
- **[SHOULD] 交付前逐卡截图视觉复核**：包含多张图表或交互切换页签的正式汇报，交付前须使用无头浏览器对全部图表卡片及关键切换页签做整卡截图人工目检，逐图核对色义一致、坐标轴上限合理、标注零遮挡、图文指代吻合且无单字孤行。
- **[MUST] 打包交付**。汇报改动完成后重建并校验该份汇报的 `report.zip`。工作区同步和线上发布按[汇报发布规范](./report-publishing.md)执行。

---

## 六、目录结构与 `source/` 约定

- **[MUST] 汇报目录只放交付与素材**：单份汇报目录（`workshop/<日期>/report-NN/`）只允许入口 HTML（`report.html`、`evidence.html` 等）、`assets/`、`source/`、`report.zip` 与 `.local/`。备份与旧版副本（如 `backup-*`、`*-archive`）、缓存（`__pycache__`）、临时产物（`tmp_*`、`*.new`、`*.zip` 重复包）一律移入 `workshop/<日期>/.local/` 或直接删除，不得留在汇报目录内——否则「运行文件集合 = ZIP 条目清单」不成立，验收脚本会把备份文件误判为运行资源。
- **[MUST] `source/` 只保留原始数据、运行时源文件、素材、记录与元数据**：`source/` 是成品的可读素材归档，不进上传包。顶层目录只用约定语义集合：`data/`（原始数据与本汇报运行时源文件，如 `report.js`、`report.css`、`report-template.html`、CSV / JSON / HTML 片段）、`notes/`（md / txt 记录）、`evidence/`（证据与原始分析输出）、`figures/`（图表源文件）、`research/`（文献与调研材料）、`calculation/`（计算输入输出）、`revisions/`（已应用修订的记录）与 `downloads/`（外部下载原件）。目录名一律 kebab-case，禁止 `MD-extension`、`B-extension`、`Design_Archive` 这类大写、驼峰或缩写混排写法；确需新语义时先改本规范再落地。
- **[MUST] `source/` 根目录只留说明与元数据**：根目录只允许 `README.md` 与 `report-metadata.json` / `metadata.json` / `materials.json`，其余一律归入上述语义目录；移动文件时同步更新文档与记录中的相对路径引用。内容为空的 `source/` 直接删除，汇报目录只留入口 HTML、`assets/`、`report.zip` 与 `.local/`。
- **[MUST] 不保留构建脚本、构建配置与环境锁**：`source/` 内不得留存任何可执行脚本（`*.py`、`*.sh`、`*.mjs`）与环境锁（`pyproject.toml`、`uv.lock`），也不保留只被脚本消费的构建配置与回执（`profile.json`、`structure-jobs.json`、`original-report-hashes.json`、`build_manifest.json`、`build_receipt.json`）。构建代码属于外部项目，不随汇报归档。
- **[MUST] 不保留旧版成品、质检截图与共享设计系统快照**：`source/` 内不得留存旧版成品副本与历史快照（`revisions/`、`previous-editions/` 里的 `.html`、`.zip`、`.pdb`、`.png`、`.jpg`、`.svg`、`.pdf`、`.bib` 及快照子目录）、质检截图（`qa/`）、一次性校验与审阅核对记录（`validation/` 下的检查、验证、数据保护与审阅产物）与 `design-system/` 快照（与 `assets/` 及 `workshop/design-system/` 重复）。间距与来源弹窗统一用 `workshop/design-system/check-spacing.py`，交互与离线可用性用平台侧 HTTP + `file://` 验收，打包按 [report-publishing.md](./report-publishing.md) 的运行文件清单流程。
- **[MUST] 记录不记载一次性内容**：`notes/`、`revisions/` 等记录只写科学结论、数据与来源、文献依据、方法与样本量，以及修订的实质内容（改了什么、为什么改）；不得记载构建脚本与构建流程、校验脚本与校验产物、质检截图、浏览器与平台验收过程、打包与压缩包检查、旧版成品快照等一次性内容。清理 `source/` 时同步删除记录中这类句子与条目；科学语境下的「构建」（如实验构建、模型构建、结构构建）不属于此类，必须保留。
