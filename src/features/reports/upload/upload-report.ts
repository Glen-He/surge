import { randomUUID } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { withStorageLocks } from "@/infrastructure/database/client";
import { unzipStream, UnzipLimitError } from "@/features/reports/upload/zip";
import { isGuestEmail } from "@/features/auth/guest/guest-identity";
import { logger } from "@/infrastructure/logging/logger";
import {
  assertSafeReportSlug,
  newReportStorageKey,
  reportArtifactDir,
  reportArtifactsDir,
  reportContentDir,
  reportStagingDir,
  REPORT_DATA_DIR,
} from "../storage/report-storage";
import {
  ensureStorageHeadroom,
  StorageCapacityError,
} from "../storage/storage-capacity";
import { newRevisionId } from "@/features/reports/report-capability";
import {
  MAX_PROJECT_BYTES,
  MAX_FILES,
  MAX_DEPTH,
  MAX_USER_TOTAL_BYTES,
  MAX_GUEST_TOTAL_BYTES,
  SITE_TOTAL_CAP_BYTES,
  SITE_TOTAL_WARN_BYTES,
  MAX_ZIP_BYTES,
} from "../storage/storage-limits";
import {
  computeDirectoryContentSha256,
  findPlatformAssetReferenceFile,
  generateSnapshotId,
  isSnapshotIdUniqueViolation,
  listSnapshotFiles,
} from "../storage/report-snapshot";
import { removeArtifactDirWhenIdle } from "../storage/artifact-leases";
import {
  validateReportMeta,
  type ReportMeta,
} from "./validate-report-meta";
import {
  UploadError,
  uploadFailure,
  type UploadFailure,
} from "@/features/reports/upload/upload-errors";

// ── 报告上传核心（新建 + 替换）──
// 网页端（/api/reports*，会话认证）与开放 API（/api/v1/reports*，令牌认证）
// 共用这一份业务实现：字段校验、配额、advisory lock 串行化、
// 临时目录转正/原子替换。任何规则改动只改这里。

export type UploadFile = { name: string; type: string; path: string; size: number };

export type UploadResult =
  | {
      ok: true;
      slug: string;
      versionNumber: number;
      snapshotId: string;
      contentSha256: string;
    }
  | UploadFailure;

const MAX_SNAPSHOT_ID_ATTEMPTS = 4;

/** 单 HTML 上传识别（文件名/类型，与前端 fileKind 同规则） */
function isHtmlUpload(file: { name: string; type: string }): boolean {
  return /\.(html?|xhtml)$/i.test(file.name) || file.type === "text/html";
}

/** 单文件大小校验：超限时返回结构化错误。 */
function assertFileSize(size: number): UploadFailure | null {
  if (size > MAX_ZIP_BYTES) {
    return uploadFailure("FILE_TOO_LARGE", {
      max: Math.round(MAX_ZIP_BYTES / 1024 / 1024),
    });
  }
  return null;
}

/** 全站总量闸门（调用方必须持有全站存储锁）：达上限返回结构化错误。 */
function checkSiteCap(siteTotal: number): UploadFailure | null {
  if (siteTotal > SITE_TOTAL_CAP_BYTES) {
    return uploadFailure("SITE_CAP_REACHED");
  }
  if (siteTotal >= SITE_TOTAL_WARN_BYTES) {
    logger.warn("storage", "site storage usage reached warning threshold", {
      usedGB: Number((siteTotal / 1024 ** 3).toFixed(2)),
      warnGB: Math.round(SITE_TOTAL_WARN_BYTES / 1024 ** 3),
      capGB: Math.round(SITE_TOTAL_CAP_BYTES / 1024 ** 3),
    });
  }
  return null;
}

async function storageTotals(
  client: import("pg").PoolClient,
  userId: string,
): Promise<{ user: number; site: number }> {
  const { rows } = await client.query<{ user_bytes: string; site_bytes: string }>(
    `SELECT COALESCE(SUM(size_bytes) FILTER (WHERE user_id = $1), 0)::text AS user_bytes,
            COALESCE(SUM(size_bytes), 0)::text AS site_bytes
     FROM reports`,
    [userId],
  );
  return {
    user: Number(rows[0]?.user_bytes ?? 0),
    site: Number(rows[0]?.site_bytes ?? 0),
  };
}

async function stageReportPayload(
  userId: string,
  storageKey: string,
  file: UploadFile,
): Promise<{ tmp: string; projectBytes: number; contentSha256: string }> {
  await fs.mkdir(REPORT_DATA_DIR, { recursive: true });
  await ensureStorageHeadroom(REPORT_DATA_DIR, MAX_PROJECT_BYTES);
  const stagingDir = reportStagingDir(userId);
  const tmp = path.join(stagingDir, `${storageKey}.${randomUUID()}.tmp`);
  await fs.mkdir(tmp, { recursive: true });
  try {
    let projectBytes: number;
    const entryPath = path.join(tmp, "report.html");
    if (isHtmlUpload(file)) {
      await fs.copyFile(file.path, entryPath);
      projectBytes = file.size;
    } else {
      const result = await unzipStream(file.path, tmp, {
        maxFiles: MAX_FILES,
        maxTotalBytes: MAX_PROJECT_BYTES,
        maxDepth: MAX_DEPTH,
      });
      projectBytes = result.totalBytes;
      await fs.access(entryPath);
    }
    if (projectBytes <= 0) throw new Error("project payload is empty");
    const files = await listSnapshotFiles(tmp);
    const forbiddenHtml = await findPlatformAssetReferenceFile(files);
    if (forbiddenHtml) {
      throw new UploadError("UPLOAD_PLATFORM_ASSET_FORBIDDEN", {
        path: forbiddenHtml,
      });
    }
    const contentSha256 = await computeDirectoryContentSha256(tmp, files);
    return { tmp, projectBytes, contentSha256 };
  } catch (error) {
    await fs.rm(tmp, { recursive: true, force: true }).catch((cleanupError) => {
      logger.warn(
        "upload",
        "failed to remove invalid upload staging dir",
        cleanupError as Error,
        { tmp },
      );
    });
    throw error;
  }
}

/**
 * 上传新报告：解压/落盘 → 配额 → 转正 → 入库。
 * 任何失败（超限/缺入口/写库失败）都不留磁盘残骸。
 */
export async function createReport(
  userId: string,
  email: string,
  meta: ReportMeta,
  file: UploadFile,
): Promise<UploadResult> {
  const invalid = validateReportMeta(meta);
  if (invalid) return invalid;
  const sizeErr = assertFileSize(file.size);
  if (sizeErr) return sizeErr;

  const slug = `r_${randomUUID().slice(0, 8)}`;
  const storageKey = newReportStorageKey();
  let staged: { tmp: string; projectBytes: number; contentSha256: string };
  try {
    staged = await stageReportPayload(userId, storageKey, file);
  } catch (err) {
    if (err instanceof UploadError) {
      return err.toFailure();
    }
    if (err instanceof UnzipLimitError) {
      return err.toFailure();
    }
    if (err instanceof StorageCapacityError) {
      return err.toFailure();
    }
    return uploadFailure("UPLOAD_INVALID");
  }
  const dir = reportArtifactDir(userId, storageKey);

  try {
    // 解压在锁外完成；锁内只做最终配额确认、原子转正和入库。
    return await withStorageLocks(userId, async (client): Promise<UploadResult> => {
      if (isGuestEmail(email)) {
        const own = await client.query<{ n: string }>(
          `SELECT count(*)::text AS n FROM reports
           WHERE user_id = $1 AND slug LIKE 'r\\_%'`,
          [userId],
        );
        if (Number(own.rows[0]?.n ?? 0) >= 1) {
          return uploadFailure("GUEST_UPLOAD_LIMIT");
        }
        // 游客账号可以免费重建，单账号配额无法约束总量；所有游客
        // 共享一个独立的存储上限，避免挤占真实用户的全站容量。
        const guest = await client.query<{ bytes: string }>(
          `SELECT COALESCE(SUM(r.size_bytes), 0)::text AS bytes
           FROM reports r
           JOIN guest_sessions g ON g.user_id = r.user_id`,
        );
        if (
          Number(guest.rows[0]?.bytes ?? 0) + staged.projectBytes >
          MAX_GUEST_TOTAL_BYTES
        ) {
          return uploadFailure("GUEST_STORAGE_LIMIT");
        }
      }
      const used = await storageTotals(client, userId);
      if (used.user + staged.projectBytes > MAX_USER_TOTAL_BYTES) {
        return uploadFailure(
          "USER_QUOTA_EXCEEDED",
          {
            max: Math.round(MAX_USER_TOTAL_BYTES / 1024 / 1024),
            used: Math.round(used.user / 1024 / 1024),
          },
        );
      }
      const capErr = checkSiteCap(used.site + staged.projectBytes);
      if (capErr) return capErr;

      try {
        await fs.mkdir(reportArtifactsDir(userId), { recursive: true });
        await fs.rename(staged.tmp, dir);
      } catch {
        return uploadFailure("SAVE_FAILED");
      }

      let snapshotId = "";
      try {
        // 日期是第一排序键；新项目追加到同一天已有项目之后，之后可拖动调整。
        const maxRow = await client.query<{ m: number }>(
          `SELECT COALESCE(MAX(sort_order), -1) AS m
           FROM reports WHERE user_id = $1 AND date = $2`,
          [userId, meta.date],
        );
        const sortOrder = Number(maxRow.rows[0]?.m ?? -1) + 1;
        const reportId = randomUUID();
        const revisionId = newRevisionId();
        let inserted = false;
        for (let attempt = 0; attempt < MAX_SNAPSHOT_ID_ATTEMPTS; attempt += 1) {
          snapshotId = generateSnapshotId(staged.contentSha256, attempt);
          try {
            await client.query(
              `INSERT INTO reports (
                 id, user_id, slug, revision_id, title, date, tag, tag_color,
                 description, keywords, sort_order, size_bytes, storage_key,
                 display_mode, version_number, snapshot_id, content_sha256, published_at
               )
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, 1, $15, $16, NOW())`,
              [
                reportId, userId, slug, revisionId, meta.title, meta.date,
                meta.tag, meta.tagColor, meta.description, meta.keywords,
                sortOrder, staged.projectBytes, storageKey, meta.displayMode ?? "frame",
                snapshotId, staged.contentSha256,
              ],
            );
            inserted = true;
            break;
          } catch (error) {
            if (isSnapshotIdUniqueViolation(error) && attempt + 1 < MAX_SNAPSHOT_ID_ATTEMPTS) {
              continue;
            }
            throw error;
          }
        }
        if (!inserted) {
          throw new Error("failed to allocate unique snapshot id");
        }
      } catch {
        await fs.rm(dir, { recursive: true, force: true }).catch((error) => {
          logger.warn(
            "upload",
            "failed to remove report dir after db write failure",
            error as Error,
            { userId, slug },
          );
        });
        return uploadFailure("SAVE_FAILED");
      }

      return {
        ok: true,
        slug,
        versionNumber: 1,
        snapshotId,
        contentSha256: staged.contentSha256,
      };
    });
  } finally {
    await fs.rm(staged.tmp, { recursive: true, force: true }).catch((error) => {
      logger.warn("upload", "failed to remove upload staging dir", error as Error, {
        userId,
        slug,
      });
    });
  }
}

/**
 * 替换已有报告文件：发布不可变新版本，再原子切换数据库指针。
 * 数据库失败时旧版本完全不动；成功后旧版本可立即或后台回收。
 */
export async function replaceReportFile(
  userId: string,
  slug: string,
  file: UploadFile,
  meta?: ReportMeta,
): Promise<UploadResult> {
  if (meta) {
    const invalid = validateReportMeta(meta);
    if (invalid) return invalid;
  }
  const sizeErr = assertFileSize(file.size);
  if (sizeErr) return sizeErr;

  try {
    assertSafeReportSlug(slug);
  } catch {
    return uploadFailure("REPORT_NOT_FOUND");
  }
  const storageKey = newReportStorageKey();
  const newDir = reportArtifactDir(userId, storageKey);
  let staged: { tmp: string; projectBytes: number; contentSha256: string };
  try {
    staged = await stageReportPayload(userId, storageKey, file);
  } catch (err) {
    if (err instanceof UploadError) {
      return err.toFailure();
    }
    if (err instanceof UnzipLimitError) {
      return err.toFailure();
    }
    if (err instanceof StorageCapacityError) {
      return err.toFailure();
    }
    return uploadFailure("UPLOAD_INVALID");
  }

  try {
    return await withStorageLocks(userId, async (client): Promise<UploadResult> => {
      const current = await client.query<{
        size_bytes: string;
        template_key: string | null;
        storage_key: string | null;
        date: string;
        sort_order: number | null;
      }>(
        `SELECT size_bytes::text, template_key, storage_key, date, sort_order
         FROM reports WHERE user_id = $1 AND slug = $2`,
        [userId, slug],
      );
      if (!current.rows[0]) {
        return uploadFailure("REPORT_NOT_FOUND");
      }
      const oldSize = Number(current.rows[0].size_bytes);
      let nextSortOrder = current.rows[0].sort_order;
      if (meta && meta.date !== current.rows[0].date) {
        const order = await client.query<{ m: number }>(
          `SELECT COALESCE(MAX(sort_order), -1) AS m
           FROM reports WHERE user_id = $1 AND date = $2`,
          [userId, meta.date],
        );
        nextSortOrder = Number(order.rows[0]?.m ?? -1) + 1;
      }
      const used = await storageTotals(client, userId);
      if (used.user - oldSize + staged.projectBytes > MAX_USER_TOTAL_BYTES) {
        return uploadFailure(
          "USER_QUOTA_REPLACE_EXCEEDED",
          {
            max: Math.round(MAX_USER_TOTAL_BYTES / 1024 / 1024),
          },
        );
      }
      const capErr = checkSiteCap(used.site - oldSize + staged.projectBytes);
      if (capErr) return capErr;

      try {
        await fs.mkdir(reportArtifactsDir(userId), { recursive: true });
        await fs.rename(staged.tmp, newDir);
      } catch {
        return uploadFailure("REPLACE_FAILED");
      }

      // 新字节写入独立不可变目录；单行 UPDATE 同时原子轮换 capability
      // revision、版本号、snapshot_id 与存储指针。迁移前的汇报尚无文件树摘要，
      // 首次按快照流程替换时建立 v1，保留原有 slug 和分享关系。
      let snapshotId = "";
      let versionNumber = 0;
      try {
        const revisionId = newRevisionId();
        let rotated = false;
        for (let attempt = 0; attempt < MAX_SNAPSHOT_ID_ATTEMPTS; attempt += 1) {
          snapshotId = generateSnapshotId(staged.contentSha256, attempt);
          try {
            const updated = meta
              ? await client.query<{ version_number: number }>(
                  `UPDATE reports
                   SET revision_id = $1, title = $2, date = $3, tag = $4,
                       tag_color = $5, description = $6, keywords = $7,
                       sort_order = $8, size_bytes = $9,
                       template_key = NULL, storage_key = $10,
                       display_mode = COALESCE($13, display_mode),
                       version_number = CASE WHEN content_sha256 IS NULL THEN 1 ELSE version_number + 1 END,
                       snapshot_id = $14,
                       content_sha256 = $15,
                       published_at = NOW()
                   WHERE user_id = $11 AND slug = $12
                   RETURNING version_number`,
                  [
                    revisionId,
                    meta.title,
                    meta.date,
                    meta.tag,
                    meta.tagColor,
                    meta.description,
                    meta.keywords,
                    nextSortOrder,
                    staged.projectBytes,
                    storageKey,
                    userId,
                    slug,
                    meta.displayMode ?? null,
                    snapshotId,
                    staged.contentSha256,
                  ],
                )
              : await client.query<{ version_number: number }>(
                  `UPDATE reports
                   SET revision_id = $1, size_bytes = $2, template_key = NULL,
                       storage_key = $3,
                       version_number = CASE WHEN content_sha256 IS NULL THEN 1 ELSE version_number + 1 END,
                       snapshot_id = $6,
                       content_sha256 = $7,
                       published_at = NOW()
                   WHERE user_id = $4 AND slug = $5
                   RETURNING version_number`,
                  [
                    revisionId,
                    staged.projectBytes,
                    storageKey,
                    userId,
                    slug,
                    snapshotId,
                    staged.contentSha256,
                  ],
                );
            if (updated.rowCount !== 1 || !updated.rows[0]) {
              throw new Error("report disappeared while rotating revision");
            }
            versionNumber = updated.rows[0].version_number;
            rotated = true;
            break;
          } catch (error) {
            if (isSnapshotIdUniqueViolation(error) && attempt + 1 < MAX_SNAPSHOT_ID_ATTEMPTS) {
              continue;
            }
            throw error;
          }
        }
        if (!rotated) {
          throw new Error("failed to allocate unique snapshot id");
        }
      } catch (err) {
        logger.error("upload", "failed to rotate report storage pointer", err as Error);
        await fs.rm(newDir, { recursive: true, force: true }).catch(() => {});
        return uploadFailure("REPLACE_FAILED");
      }

      if (!current.rows[0].template_key) {
        const oldDir = reportContentDir({
          userId,
          storageKey: current.rows[0].storage_key,
        });
        await removeArtifactDirWhenIdle(oldDir, (error) => {
          logger.warn(
            "upload",
            "old report revision left for background cleanup",
            error as Error,
            { userId, slug },
          );
        });
      }

      return {
        ok: true,
        slug,
        versionNumber,
        snapshotId,
        contentSha256: staged.contentSha256,
      };
    });
  } finally {
    await fs.rm(staged.tmp, { recursive: true, force: true }).catch((error) => {
      logger.warn("upload", "failed to remove upload staging dir", error as Error, {
        userId,
        slug,
      });
    });
  }
}
