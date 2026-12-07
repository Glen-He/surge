"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CodeBlock } from "@/shared/ui/code-block";
import {
  IconChevronLeft,
  IconInfo,
  IconLock,
  IconUpload,
} from "@/shared/ui/icons";
import { PageHeader } from "@/shared/ui/page-header";
import { SectionTitle } from "@/shared/ui/section-title";

// 汇报页制作指南：从 Home 页头 / 新建项目页进入
// 视觉与 account-shell 体系一致（1080px 轨道、白卡 22px 圆角）；
// 操作和选中态统一引用平台的语义颜色变量。

const PROMPT = `请根据我提供的工作材料，制作一份可上传到汇报平台的 HTML 数据汇报。先理解材料、汇报目的和读者，再设计合适的信息结构与视觉表达；材料不足时先向我确认，不得编造材料之外的数据。

一、设计自由度与视觉协调
除下方明确写明的页面外壳、视觉协调建议、运行环境和交付要求外，卡片内部的版式、列数、层级、图表类型与交互方式由你根据材料自由设计，不要套用僵硬模板。

二、页面外壳与视觉协调（与平台风格保持和谐）
1. 页面背景使用 #f5f5f7，主内容区宽度 1280px 并水平居中。最外层容器左右留白设为 0，使卡片外沿与汇报顶部栏对齐。
2. 内容由白色圆角大卡片承载（圆角 22–24px、无重阴影），第一张卡距顶 26px、卡间间距 26px、末卡距底 72px，卡片四边内边距为 50px。
3. 不要重复制作页面级大标题、页头、返回按钮、分享按钮或 Logo，平台会在上方统一提供。
4. 整体保持浅色极简基调：主文字 #1d1d1f、次要说明 #6e6e73、内嵌浅底 #f9f9fb、强调色克制（如 #0071e3 或 #385f8b），避免暗黑风格或高饱和装饰。
5. 卡片内部优先用留白或极浅色块分组，少用硬分割线；使用系统无衬线字体，表格和指标数字开启等宽数字（tabular-nums）。
6. 按钮建议使用胶囊圆角，弹窗居中并配浅灰轻模糊遮罩；正文与表格随页面自然滚动，尽量避免卡片内出现多余的子滚动条。

三、产物与打包
1. 输出在同一个文件夹中，主文件必须命名为 report.html，使用 UTF-8 编码、中文呈现。
2. 仅单个 report.html 可直接上传；若包含数据、样式、脚本、图片、视频或 PDF 等辅助文件，放入同一文件夹或子目录并以相对路径引用（如 ./images/a.png，不要用 / 开头路径）。
3. 多文件上传时需打包为 zip，report.html 必须位于 zip 根目录，不要把外层文件夹整体压入包内。

四、运行环境与资源边界
1. 支持 HTML、CSS、JavaScript、Canvas、SVG、WebGL、包内音视频与 PDF、下载、由用户点击触发的 HTTPS 新标签页外链（target="_blank" rel="noopener noreferrer"），以及 Blob Worker。
2. 页面需同时兼容在线隔离沙箱与分享下载后的本地离线双击（file://）打开：不要依赖 Cookie、localStorage、IndexedDB、Service Worker、主站 API、顶层跳转或设备权限；交互状态保存在内存或 DOM 中；大数据集请使用相对路径 <script> 数据文件（而非会在 file:// 下被浏览器拦截的 fetch() 本地 JSON）。
3. 只能加载汇报包内资源，禁止调用外部 API、CDN，禁止加载外链图片、字体、音视频或 iframe；所需图表库、样式与媒体文件须随汇报一并打包并使用相对路径引用。
4. 表单仅用于页内交互时须用 JavaScript 阻止默认提交。

五、图表与媒体建议
1. 图表可自由选用 HTML/CSS、SVG、Canvas、WebGL 或将轻量前端图表库随包打包后用相对路径引用；数据与脚本建议使用 defer，在 DOMContentLoaded 后初始化并处理加载失败提示。
2. 照片和截图建议转为 WebP 并按实际显示尺寸缩放，保持独立文件相对路径引用、首屏外懒加载，不把大图转成 base64 塞进 HTML。
3. 视频优先使用 MP4（H.264 + AAC），建议设置 poster 与 preload="metadata"。

六、交付检查与上传限额
1. 确认 report.html 直接双击本地打开（file://）即可完整呈现，包内相对路径全部有效，图表与交互可用，核心数据与原始材料一致。
2. 限额：单次上传 HTML 或 zip 不超过 50MB、解压总大小不超过 100MB、文件总数不超过 50 个、目录深度不超过 5 层；单账号总存储上限 2GB（游客 1GB）。`;

const ICON_BACK = <IconChevronLeft className="h-[15px] w-[15px]" />;

/**
 * 提示行：统一灰色小图标 + 统一灰色文字，无底色无边框。
 * 注意：图标、正文使用辅助文字色，重点词用深色加粗——
 * 不再出现彩色图标与黑色正文混排。
 */
function NoteRow({
  icon,
  children,
}: {
  icon: "info" | "upload" | "lock";
  children: React.ReactNode;
}) {
  const icons = {
    info: <IconInfo strokeWidth={2} className="h-[13px] w-[13px] shrink-0 translate-y-[3px]" />,
    upload: <IconUpload strokeWidth={2} className="h-[13px] w-[13px] shrink-0 translate-y-[3px]" />,
    lock: <IconLock strokeWidth={2} className="h-[13px] w-[13px] shrink-0 translate-y-[3px]" />,
  } as const;
  return (
    <div className="mt-3 flex items-start gap-2.5 type-caption text-[var(--text-secondary)]">
      {icons[icon]}
      <span>{children}</span>
    </div>
  );
}

/** 流程节点 */
function FlowNode({ t, d }: { t: string; d: string }) {
  return (
    <div className="flex flex-col rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-5 py-[18px]">
      <div className="type-subtitle text-[var(--text-primary)]">{t}</div>
      <div className="mt-[5px] type-caption text-[var(--text-secondary)]">{d}</div>
    </div>
  );
}

/** 使用节点：上传之后的 2x2 子卡 */
function UsageNode({ t, d }: { t: string; d: string }) {
  return (
    <div className="rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-5 py-4">
      <div className="type-subtitle text-[var(--text-primary)]">{t}</div>
      <div className="mt-[5px] type-caption text-[var(--text-secondary)]">{d}</div>
    </div>
  );
}

/** FAQ 折叠行：复用全站统一 .disclosure-item（顶边细线 + 展开/收起 + 24px 圆形＋/－） */
function FaqTile({ no, q, a }: { no: number; q: string; a: React.ReactNode }) {
  return (
    <details className="disclosure-item">
      <summary
        className="disclosure-summary type-control"
        onMouseDown={(e) => {
          if (e.detail > 1) e.preventDefault();
        }}
      >
        <span className="disclosure-title flex items-baseline gap-2.5">
          <span className="w-[18px] shrink-0 text-right tabular-nums text-[var(--text-secondary)]">
            {no}.
          </span>
          <span>{q}</span>
        </span>
        <span className="disclosure-status" aria-hidden="true">
          <span className="disclosure-status-closed">展开</span>
          <span className="disclosure-status-open">收起</span>
        </span>
        <span className="disclosure-plus" aria-hidden="true" />
      </summary>
      {/* 答案缩进 = 序号槽 18px + 间距 10px（gap-2.5），与问题文字对齐 */}
      <div className="pb-5 pl-[28px] type-caption text-[var(--text-secondary)]">
        {a}
      </div>
    </details>
  );
}

export default function GuidePage() {
  return (
    <Suspense fallback={null}>
      <GuideContent />
    </Suspense>
  );
}

function GuideContent() {
  // 返回目标：优先用来源路径（?from=），仅接受站内单斜杠路径防开放重定向；默认回首页
  const from = useSearchParams().get("from");
  const backHref =
    from && from.startsWith("/") && !from.startsWith("//") ? from : "/home";

  return (
    <main className="min-h-svh bg-[var(--page-bg)] text-[var(--text-primary)] antialiased">
      <div className="account-shell">
        <PageHeader
          title="汇报页制作指南"
          actions={
            <Link href={backHref} className="btn-light shrink-0">
              {ICON_BACK}
              返回
            </Link>
          }
        />

        {/* 1 制作流程 */}
        <section className="mb-7 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-9 py-9 shadow-[var(--shadow-card)] md:px-14">
          <SectionTitle no={1}>制作流程</SectionTitle>
          <div className="grid grid-cols-1 items-stretch gap-3 md:grid-cols-[1fr_28px_1fr_28px_1fr] md:gap-0">
            <FlowNode t="① 发模板给 AI" d="复制下方模板发给任意 AI：聊天 AI 可在结尾接上你的素材；办公 AI 直接发即可" />
            <div className="hidden items-center justify-center type-card-title text-[var(--accent-text)] select-none md:flex">→</div>
            <FlowNode t="② AI 生成汇报页" d="AI 产出一个汇报文件夹：report.html 主文件 + 可选的 data.js、图片等辅助文件；简单汇报页往往只有一个 HTML" />
            <div className="hidden items-center justify-center type-card-title text-[var(--accent-text)] select-none md:flex">→</div>
            <FlowNode t="③ 上传" d="单个 HTML 文件直接上传；带辅助文件则压成 zip。在首页点「＋」新建项目，上传并填写信息" />
          </div>
        </section>

        {/* 第 2 部分：Prompt */}
        <section className="mb-7 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-9 py-9 shadow-[var(--shadow-card)] md:px-14">
          <SectionTitle no={2}>Prompt</SectionTitle>
          {/* 两个用法卡间距与到下方模板的间距一致（均 24px） */}
          <div className="-mt-3 mb-6 grid grid-cols-1 gap-6 md:grid-cols-2">
            <UsageNode t="在聊天 AI 里用" d="复制模板，在结尾接上你的工作素材一起发送" />
            <UsageNode t="在办公 AI 里用" d="直接把模板发给它，它已经掌握你的工作文档，无需再贴材料" />
          </div>
          <CodeBlock label="汇报页生成模板" code={PROMPT} wrap />
          <p className="mt-[22px] type-caption text-[var(--text-secondary)]">
            模板只包含平台外壳、基础视觉协调建议、运行边界与交付限额，让成品与平台自然融合；卡片内部版式由 AI 按内容自由发挥。
          </p>
          <NoteRow icon="info">
            重要数据务必亲自核对：AI 只能基于它拿到的材料写内容，材料之外的数据会被编造。
          </NoteRow>
        </section>

        {/* 3 文件结构与上传 */}
        <section className="mb-7 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-9 py-9 shadow-[var(--shadow-card)] md:px-14">
          <SectionTitle no={3}>文件结构与上传</SectionTitle>
          <p className="-mt-3 mb-6 type-caption text-[var(--text-secondary)]">
            AI 生成的是一个文件夹，主文件是 report.html，可能还带 data.js、图片等辅助文件。上传支持两种方式，按产物选择即可：
            <br />
            <strong className="font-semibold text-[var(--text-primary)]">只有一个 HTML 文件</strong>
            ——最常见的情况，不用打包，直接上传这个文件；
            <br />
            <strong className="font-semibold text-[var(--text-primary)]">带辅助文件</strong>
            ——选中文件夹里的全部文件压缩成一个 zip
            （选中文件压缩，不要把文件夹本身压进去，保证 report.html 在压缩包根目录）。
          </p>
          <div className="overflow-x-auto rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-5 py-4">
            <div className="min-w-[760px] font-mono type-code whitespace-nowrap text-[var(--text-primary)]">
              <div>汇报文件夹</div>
              {[
                ["├──", "report.html", "必须有，名字不能改；打 zip 时必须放在根目录，这是汇报页的入口"],
                ["├──", "data.js", "可选：数据文件，HTML 里用相对路径引用"],
                ["├──", "style.css", "可选：外链样式表，包内图片字体同样可用"],
                ["├──", "chart.js", "可选：其他脚本 / 图片 / 字体等辅助文件"],
                ["└──", "…", "可选：包内文件用相对路径随意引用，都会正常加载"],
              ].map(([branch, name, description]) => (
                <div
                  key={name}
                  className="grid grid-cols-[44px_130px_28px_minmax(0,1fr)] items-baseline"
                >
                  <span>{branch}</span>
                  <span className={name === "report.html" ? "font-semibold text-[var(--accent-text)]" : undefined}>
                    {name}
                  </span>
                  <span>←</span>
                  <span>{description}</span>
                </div>
              ))}
            </div>
          </div>
          <NoteRow icon="info">
            上限：上传文件 50MB（HTML 或 zip）、解压后 100MB、50 个文件、目录 5 层。
          </NoteRow>
          <NoteRow icon="lock">
            汇报只允许加载包内资源。脚本、图片、字体、媒体和其他依赖都要放进汇报文件夹，并使用相对路径引用。
          </NoteRow>
        </section>

        {/* 4 上传之后 */}
        <section className="mb-7 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-9 py-9 shadow-[var(--shadow-card)] md:px-14">
          <SectionTitle no={4}>上传之后</SectionTitle>
          {/* grid-auto-rows:1fr 四卡等高，自动适配内容最多的那张 */}
          <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2">
            <UsageNode
              t="查看"
              d="首页点击项目卡片即可进入汇报页，页面顶部提供标题、分享和返回入口，向下浏览正文时会随页面一起收起。"
            />
            <UsageNode
              t="分享"
              d="右上角「分享」可把汇报加入一个或多个分享面板，也可生成带 4 位提取码和有效期的分享链接；对方打开后无需登录，且可直接下载当前版本的离线 ZIP 包留存，所有授权集中在「分享管理」。"
            />
            <UsageNode
              t="编辑"
              d="卡片上的编辑入口可随时修改标题、日期、标签、关键词和简介，也可以更换报告文件——不更换则保留原文件。"
            />
            <UsageNode
              t="删除"
              d="卡片上的删除入口需要输入确认码才能执行，防止误触。删除后报告文件、面板入口和分享链接一并失效，不可恢复。"
            />
          </div>
        </section>

        {/* 5 常见问题 */}
        <section className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-9 py-9 shadow-[var(--shadow-card)] md:px-14">
          <SectionTitle no={5}>常见问题</SectionTitle>
          {/* overflow-anchor:none：把 FAQ 列表排除出浏览器滚动锚定候选。
              否则展开某条时，下方条目被选作锚点又被推下，浏览器为保持
              锚点不动会自动下滚，导致被点击的条目向上跳动 */}
          <div className="flex flex-col [overflow-anchor:none]">
            <FaqTile
              no={1}
              q="图表怎么画？"
              a="可以使用 HTML/CSS、SVG、Canvas、WebGL 或任意合适的第三方图表库；使用第三方图表库时，把对应的脚本文件放进汇报文件夹并用相对路径引用即可，不能依赖外部 CDN。"
            />
            <FaqTile
              no={2}
              q="图片能放吗？"
              a="能。把图片放进汇报文件夹并使用相对路径引用；平台不加载外链图片。照片和截图优先转成 WebP，并缩放到接近实际展示尺寸。大图不要做成 data URI；首屏外图片使用懒加载，图片切换只预取前后相邻项。"
            />
            <FaqTile
              no={3}
              q="生成效果不满意？"
              a="直接在对话里继续提要求让 AI 改（「卡片间距大一点」「换一种图表」），改到满意再上传最终版；在项目编辑页可以随时更换文件。"
            />
            <FaqTile
              no={4}
              q="上传后页面空白？"
              a="zip 上传优先检查 report.html 是否在压缩包根目录、文件名是否正确；再检查辅助文件的相对路径引用是否有效。如果打 zip 时把整个文件夹包了一层（report.html 变成 文件名/report.html），就会出现空白。"
            />
            <FaqTile
              no={5}
              q="单文件上传 HTML 后，图片 / 数据文件全裂了？"
              a="单 HTML 上传只适合脚本、样式、图片全部内联在 HTML 里的独立页面。如果页面还引用了 data.js、images/ 等外部子文件，就必须选中所有文件打包成 zip 一起上传。"
            />
            <FaqTile
              no={6}
              q="新建项目时名称 / 关键词 / 简介被提示「xx 字内」，计数规则是什么？"
              a="按「汉字计 1、半角字母数字和英文标点数 0.5」，这样 20 字上限能放 20 个汉字或 40 个半角字符。标签按纯字数计数（汉字和字母都算 1）。输入超限不会被截断，但提交会被拦截，实时提示里会显示错误。"
            />
            <FaqTile
              no={7}
              q="上传提示「容量不足」？"
              a="单次压缩包上限 50MB、解压后 100MB、50 个文件；每个用户所有项目合计存储上限 2GB，游客体验合计上限 1GB，全站达到 20GB 时暂停上传。超限后先在首页删除不再需要的旧报告即可释放空间。"
            />
            <FaqTile
              no={8}
              q="图片裂了，本地预览正常但上传后有几张加载不出来？"
              a="检查图片是否已经放进汇报包，并使用 ./images/a.png 这种相对路径；不要使用以 / 开头的路径或外链图片。还要确认文件名大小写完全一致，且 zip 没有多包一层外部文件夹。"
            />
          </div>
        </section>
      </div>
    </main>
  );
}
