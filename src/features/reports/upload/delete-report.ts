import { withStorageLocks } from "@/infrastructure/database/client";
import { logger } from "@/infrastructure/logging/logger";
import {
  assertSafeReportSlug,
  reportContentDir,
} from "../storage/report-storage";
import { removeArtifactDirWhenIdle } from "../storage/artifact-leases";
import { uploadFailure, type UploadFailure } from "@/features/reports/upload/upload-errors";

export type DeleteReportResult = { ok: true; slug: string } | UploadFailure;

/** 先删数据库授权，再回收失去引用的物理字节 */
export async function deleteReport(
  userId: string,
  slug: string,
): Promise<DeleteReportResult> {
  try {
    assertSafeReportSlug(slug);
  } catch {
    return uploadFailure("REPORT_NOT_FOUND");
  }

  let dir: string | null = null;
  let result: DeleteReportResult;
  try {
    result = await withStorageLocks(userId, async (client) => {
      const deleted = await client.query<{
        template_key: string | null;
        storage_key: string | null;
      }>(
        `DELETE FROM reports WHERE user_id = $1 AND slug = $2
         RETURNING template_key, storage_key`,
        [userId, slug],
      );
      if (deleted.rowCount !== 1) {
        return uploadFailure("REPORT_NOT_FOUND");
      }
      const row = deleted.rows[0];
      if (!row.template_key) {
        dir = reportContentDir({
          userId,
          storageKey: row.storage_key,
        });
      }
      return { ok: true, slug };
    });
  } catch (error) {
    logger.error("report-delete", "report delete failed", error as Error, {
      userId,
      slug,
    });
    return uploadFailure("DELETE_FAILED");
  }

  // 文件删除放在存储锁之外：数据库授权已经收回，残留字节由孤儿清理兜底，
  // 不再让一次大目录递归删除阻塞其他上传。
  if (result.ok && dir) {
    await removeArtifactDirWhenIdle(dir, (error) => {
      logger.warn(
        "report-delete",
        "deleted report files left on disk after removal failure",
        error as Error,
        { userId, slug },
      );
    });
  }
  return result;
}
