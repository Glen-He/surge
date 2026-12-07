import Link from "next/link";
import { headers } from "next/headers";
import { requireSession } from "@/features/session/session";
import { serverEnv } from "@/infrastructure/environment/server";
import { CodeBlock } from "@/shared/ui/code-block";
import { IconChevronLeft } from "@/shared/ui/icons";
import { PageHeader } from "@/shared/ui/page-header";
import { SectionTitle } from "@/shared/ui/section-title";

const ICON_BACK = <IconChevronLeft className="h-[15px] w-[15px]" />;

export default async function ApiUsagePage() {
  await requireSession();

  // 优先使用服务端配置的可信站点 origin，不信任客户端可伪造的 X-Forwarded-Host。
  let origin = "https://你的域名";
  if (serverEnv.BETTER_AUTH_URL) {
    try {
      origin = new URL(serverEnv.BETTER_AUTH_URL).origin;
    } catch {
      origin = "https://你的域名";
    }
  } else {
    const hs = await headers();
    const host = hs.get("host")?.trim();
    if (host) origin = `http://${host}`;
  }

  const uploadExample = `curl -X POST ${origin}/api/v1/reports \\
  -H "Authorization: Bearer sgk_你的令牌" \\
  -F "title=周报 8 月" \\
  -F "date=2026-08-25" \\
  -F "tag=汇报" \\
  -F "file=@report.zip"`;

  const replaceExample = `curl -X PATCH ${origin}/api/v1/reports/r_ab12cd34 \\
  -H "Authorization: Bearer sgk_你的令牌" \\
  -F "title=周报 8 月 v2" \\
  -F "date=2026-08-25" \\
  -F "file=@report-new.zip"`;

  return (
    <main className="min-h-svh bg-[var(--page-bg)] text-[var(--text-primary)] antialiased">
      <div className="account-shell">
        <PageHeader
          title="API 上传使用说明"
          actions={
            <Link href="/account" className="btn-light shrink-0">
              {ICON_BACK}
              返回
            </Link>
          }
        />

        {/* 1 快速开始 */}
        <section className="mb-7 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-9 py-9 shadow-[var(--shadow-card)] md:px-14">
          <SectionTitle no={1}>快速开始</SectionTitle>
          <ol className="flex list-none flex-col gap-3.5">
            {[
              "在「用户中心 → API 令牌」新建令牌（每账号一个），可一键复制或在管理弹窗中查看与更换。",
              "把要上传的文件准备好：单个 report.html，或自包含全部依赖脚本与数据的 zip 压缩包（下载后可直接离线双击打开）。",
              "用下面的命令上传，成功后返回 {\"ok\":true,\"slug\":\"r_xxxxxxxx\",\"versionNumber\":1,\"snapshotId\":\"a3f9c21d\",\"contentSha256\":\"...\"}。",
            ].map((t, i) => (
              <li key={i} className="flex items-start gap-3 type-body text-[var(--text-primary)]">
                <span className="mt-[2px] flex h-[20px] w-[20px] shrink-0 items-center justify-center rounded-full bg-[var(--control-bg)] type-badge tabular-nums text-[var(--text-secondary)]">
                  {i + 1}
                </span>
                {t}
              </li>
            ))}
          </ol>
        </section>

        {/* 2 接口详情 */}
        <section className="mb-7 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-9 py-9 shadow-[var(--shadow-card)] md:px-14">
          <SectionTitle no={2}>接口详情</SectionTitle>

          <h3 className="type-subtitle text-[var(--text-primary)]">
            上传新汇报
          </h3>
          <div className="mt-3">
            <CodeBlock label="POST /api/v1/reports" code={uploadExample} />
          </div>

          <h3 className="mt-8 type-subtitle text-[var(--text-primary)]">
            替换已有汇报的文件
          </h3>
          <p className="mt-1.5 type-caption text-[var(--text-secondary)]">
            slug 是上传返回的编号；file 可省略，省略则只更新信息（版本号不变），携带 file 替换时会递增 versionNumber 并生成新的 snapshotId
          </p>
          <div className="mt-3">
            <CodeBlock label="PATCH /api/v1/reports/<slug>" code={replaceExample} />
          </div>

          <h3 className="mt-8 type-subtitle text-[var(--text-primary)]">
            请求字段
          </h3>
          <div className="mt-3 flex flex-col gap-2">
            {[
              { f: "title", req: true, d: "汇报名称，最长 20 字（汉字算 1、字母算 0.5）" },
              { f: "date", req: true, d: "汇报日期，格式 YYYY-MM-DD" },
              { f: "file", req: true, d: "report.html 或 zip 压缩包，最大 50MB；zip 解压后 ≤100MB、≤50 个文件、≤5 层目录" },
              { f: "displayMode", req: false, d: "展示模式：frame（默认，带平台汇报外壳）或 bare（网页发布，无外壳、新标签打开）；省略时新建默认 frame、更新保留原模式" },
              { f: "tag", req: false, d: "标签，最长 6 字" },
              { f: "tagColor", req: false, d: "标签颜色（色板值，可选）" },
              { f: "description", req: false, d: "简介，最长 200 字" },
              { f: "keywords", req: false, d: "关键词，最长 50 字" },
            ].map((r) => (
              <div key={r.f} className="flex flex-col gap-1 sm:flex-row sm:gap-5">
                <code className="w-[110px] shrink-0 font-mono type-code text-[var(--text-primary)]">
                  {r.f}
                  {r.req && <span className="ml-0.5 text-[var(--danger-text)]">*</span>}
                </code>
                <span className="type-caption text-[var(--text-secondary)]">
                  {r.d}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* 3 注意事项 */}
        <section className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-9 py-9 shadow-[var(--shadow-card)] md:px-14">
          <SectionTitle no={3}>注意事项</SectionTitle>
          <div className="flex flex-col gap-3 type-body text-[var(--text-secondary)]">
            <p>令牌在令牌卡片中默认打码显示，点眼睛图标可随时查看明文或一键复制；疑似泄露时点「更换令牌」即可让旧值立即失效。</p>
            <p>配额与网页上传共享：个人总存储 2GB，全站 20GB。</p>
            <p>请求频率限制：每分钟 30 次；认证失败 10 分钟内最多 20 次后会暂时锁定。</p>
          </div>
        </section>
      </div>
    </main>
  );
}
