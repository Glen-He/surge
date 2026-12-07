import { authorizeReportResource } from "@/features/reports/serving/authorize-report-resource";
import { verifyCapability } from "@/features/reports/report-capability";
import { isReportOriginRequest } from "@/features/reports/serving/report-origin";
import { REPORT_PERMISSIONS_POLICY } from "@/features/reports/serving/report-security";
import { buildSnapshotZipStream } from "@/features/reports/serving/report-snapshot-zip";
import { reportContentDir } from "@/features/reports/storage/report-storage";
import { consumeSharedRateLimit } from "@/infrastructure/database/rate-limit";
import { logger } from "@/infrastructure/logging/logger";
import { clientIp } from "@/infrastructure/security/client-ip";

// ── 汇报快照 ZIP 下载端点（/report/<cap>/download）──
// 仅向分享链接（share）与分享面板（board）签发的 capability 开放，
// 属主工作台（owner）凭证一律返回 404，保证作者端不暴露 ZIP 下载能力。
// 每次请求实时校验 capability、分享/面板状态与内容世代后，流式打包输出。

const DOWNLOAD_LIMIT = 20;
const DOWNLOAD_WINDOW_SEC = 60;

function notFound(): Response {
  return new Response("not found", {
    status: 404,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ cap: string }> },
) {
  if (!isReportOriginRequest(req)) return notFound();

  const ip = clientIp(req.headers);
  const limit = await consumeSharedRateLimit(
    "report-download",
    ip,
    DOWNLOAD_LIMIT,
    DOWNLOAD_WINDOW_SEC,
  );
  if (!limit.allowed) {
    return new Response("too many requests", {
      status: 429,
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "text/plain; charset=utf-8",
        "Retry-After": String(limit.retryAfter ?? DOWNLOAD_WINDOW_SEC),
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const { cap } = await params;
  const grant = verifyCapability(cap);
  if (!grant) return notFound();

  // 仅分享链接与分享面板凭证允许下载离线包，拒绝属主凭证。
  if (grant.source.kind !== "share" && grant.source.kind !== "board") {
    return notFound();
  }

  const row = await authorizeReportResource(grant);
  if (!row) return notFound();

  let contentDir: string;
  try {
    contentDir = reportContentDir({
      userId: row.user_id,
      templateKey: row.template_key,
      storageKey: row.storage_key,
    });
  } catch {
    return notFound();
  }

  try {
    const built = await buildSnapshotZipStream({
      contentDir,
      slug: row.slug,
      title: row.title,
      versionNumber: row.version_number,
      snapshotId: row.snapshot_id,
      contentSha256: row.content_sha256,
      publishedAt:
        row.published_at instanceof Date
          ? row.published_at
          : new Date(row.published_at),
    });

    return new Response(built.stream, {
      status: 200,
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": built.contentDisposition,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow, noarchive",
        "Referrer-Policy": "no-referrer",
        "Permissions-Policy": REPORT_PERMISSIONS_POLICY,
      },
    });
  } catch (error) {
    logger.error("report-download", "failed to stream snapshot zip", error as Error, {
      slug: row.slug,
      snapshotId: row.snapshot_id,
    });
    return notFound();
  }
}
