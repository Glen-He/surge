import { promises as fs } from "node:fs";
import path from "node:path";
import { logger } from "@/infrastructure/logging/logger";

// ── 不可变汇报目录在途读租约 ──
// 流式 ZIP 下载在枚举文件与逐文件打开之间存在时间窗；若在此期间
// replaceReportFile / deleteReport 立即删除旧目录，会导致读取失败。
// 读租约在进程内跟踪每个目录的活跃流读取计数：有活跃读者时推迟删除，
// 最后一个读者结束或断开连接时自动立即清理；若进程意外重启，后台
// purgeOrphanedReportStorage 会在宽限期后兜底回收。

const activeReaders = new Map<string, number>();
const pendingRemovals = new Set<string>();

function normalizeDir(dirPath: string): string {
  return path.resolve(dirPath);
}

async function rmDir(dirPath: string): Promise<void> {
  await fs.rm(dirPath, { recursive: true, force: true, maxRetries: 3 });
}

/** 登记一次对不可变目录的活跃读取，返回幂等的释放回调。 */
export function acquireArtifactReadLease(dirPath: string): () => void {
  const key = normalizeDir(dirPath);
  activeReaders.set(key, (activeReaders.get(key) ?? 0) + 1);
  let released = false;

  return () => {
    if (released) return;
    released = true;
    const next = (activeReaders.get(key) ?? 1) - 1;
    if (next > 0) {
      activeReaders.set(key, next);
      return;
    }
    activeReaders.delete(key);
    if (pendingRemovals.delete(key)) {
      void rmDir(key).catch((error) => {
        logger.warn(
          "storage",
          "deferred artifact removal left for background cleanup",
          error as Error,
          { dirPath: key },
        );
      });
    }
  };
}

/**
 * 清理失去数据库引用的旧汇报目录：
 * - 无活跃读者时立即 await 删除
 * - 有在途读取（如流式 ZIP 下载）时登记延迟删除，待最后一位读者释放后自动回收
 */
export async function removeArtifactDirWhenIdle(
  dirPath: string,
  onError?: (error: unknown) => void,
): Promise<void> {
  const key = normalizeDir(dirPath);
  if ((activeReaders.get(key) ?? 0) > 0) {
    pendingRemovals.add(key);
    return;
  }
  try {
    await rmDir(key);
  } catch (error) {
    if (onError) onError(error);
    else throw error;
  }
}

/** 查询目录当前是否有活跃读者（供测试断言）。 */
export function hasActiveArtifactReaders(dirPath: string): boolean {
  return (activeReaders.get(normalizeDir(dirPath)) ?? 0) > 0;
}
