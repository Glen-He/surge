import { PassThrough, Readable } from "node:stream";
import yazl from "yazl";
import { logger } from "@/infrastructure/logging/logger";
import { acquireArtifactReadLease } from "../storage/artifact-leases";
import {
  computeDirectoryContentSha256,
  listSnapshotFiles,
} from "../storage/report-snapshot";

// ── 汇报快照流式 ZIP 打包（分享链接 / 分享面板专用）──
// 直接从不可变目录边读边压边输出（恒定低内存），并在根目录下写入平台保留清单
// `surge-snapshot.json`（不与普通网页自带的 `manifest.json` 冲突）：
// - 顶层目录与下载文件名统一采用 `{当前最新标题}_v{version}`，解压不散落杂文件
// - 目录内 `report.html` 为磁盘原文，不含平台 Shadow DOM / PDF 桥接脚本，双击即开
// - 全程持有目录读租约，避免替换/删除并发清空旧目录；任何 yazl 异步读取错误均转交响应流

export const SNAPSHOT_MANIFEST_FILENAME = "surge-snapshot.json";

const UNSAFE_FILENAME_CHARS_RE = /[<>:"/\\|?*\u0000-\u001f\u007f]+/g;
const MAX_TITLE_CHARS = 80;

/** 清洗标题并拼接 `_v{n}`，作为下载文件名（不含 .zip）和压缩包单顶层目录名。 */
export function snapshotZipBaseName(title: string, versionNumber: number): string {
  const version = Math.max(1, Math.trunc(versionNumber));
  const cleaned = title
    .replace(UNSAFE_FILENAME_CHARS_RE, "-")
    .replace(/\s+/g, " ")
    .replace(/^[.\s-]+|[.\s-]+$/g, "")
    .slice(0, MAX_TITLE_CHARS)
    .replace(/[.\s-]+$/g, "");
  return `${cleaned || "report"}_v${version}`;
}

function encodeRfc5987(value: string): string {
  return encodeURIComponent(value).replace(
    /[!'()*]/g,
    (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

/** 构造 RFC 6266 / RFC 5987 附件下载头，兼容中文 UTF-8 与纯 ASCII 客户端。 */
export function contentDispositionAttachment(
  fileName: string,
  versionNumber: number,
): string {
  const version = Math.max(1, Math.trunc(versionNumber));
  const asciiStem = fileName
    .replace(/\.zip$/i, "")
    .replace(/[^\x20-\x7e]/g, "")
    .replace(/["\\;]/g, "")
    .replace(/\s+/g, " ")
    .replace(/^[.\s_-]+|[.\s_-]+$/g, "");
  const hasMeaningfulStem =
    asciiStem.length > 0 && asciiStem !== `v${version}`;
  const asciiFallback = hasMeaningfulStem
    ? `${asciiStem}.zip`
    : `report_v${version}.zip`;
  return `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodeRfc5987(fileName)}`;
}

/**
 * 为平台快照清单选择不与汇报原始文件冲突的根目录条目名：
 * 优先使用保留名 `surge-snapshot.json`；若原始包已包含同名文件（如用户解压后直接回传），
 * 确定性回退到 `surge-snapshot-<snapshotId>.json` 避免产生重复 ZIP 条目。
 */
export function resolveSnapshotManifestEntry(
  existingRelPaths: ReadonlySet<string>,
  snapshotId: string,
): string {
  if (!existingRelPaths.has(SNAPSHOT_MANIFEST_FILENAME)) {
    return SNAPSHOT_MANIFEST_FILENAME;
  }
  const safeId = snapshotId.replace(/[^0-9a-f]/gi, "") || "meta";
  let candidate = `surge-snapshot-${safeId}.json`;
  let suffix = 2;
  while (existingRelPaths.has(candidate)) {
    candidate = `surge-snapshot-${safeId}-${suffix}.json`;
    suffix += 1;
  }
  return candidate;
}

export type SnapshotManifest = {
  title: string;
  slug: string;
  version: number;
  snapshotId: string;
  contentSha256: string;
  publishedAt: string;
};

export type BuildSnapshotZipInput = {
  contentDir: string;
  slug: string;
  title: string;
  versionNumber: number;
  snapshotId: string;
  contentSha256: string | null;
  publishedAt: Date;
};

export type BuiltSnapshotZip = {
  fileName: string;
  contentDisposition: string;
  stream: ReadableStream<Uint8Array>;
};

/**
 * 为汇报当前不可变目录构建流式 ZIP 响应体。
 * 若旧数据尚未记录 contentSha256，则在枚举文件后补算一次以保证清单完整。
 */
export async function buildSnapshotZipStream(
  input: BuildSnapshotZipInput,
): Promise<BuiltSnapshotZip> {
  const releaseLease = acquireArtifactReadLease(input.contentDir);
  try {
    const files = await listSnapshotFiles(input.contentDir);
    const contentSha256 =
      input.contentSha256 ??
      (await computeDirectoryContentSha256(input.contentDir, files));

    const baseName = snapshotZipBaseName(input.title, input.versionNumber);
    const fileName = `${baseName}.zip`;
    const contentDisposition = contentDispositionAttachment(
      fileName,
      input.versionNumber,
    );

    const manifest: SnapshotManifest = {
      title: input.title,
      slug: input.slug,
      version: input.versionNumber,
      snapshotId: input.snapshotId,
      contentSha256,
      publishedAt: input.publishedAt.toISOString(),
    };

    const existingPaths = new Set(files.map((file) => file.relPosix));
    const manifestEntry = resolveSnapshotManifestEntry(
      existingPaths,
      input.snapshotId,
    );

    const zipfile = new yazl.ZipFile();
    const output = zipfile.outputStream as PassThrough;

    // 显式捕获 yazl 异步文件打开/读取错误并转发给输出流，防止未监听的
    // EventEmitter error 抛出导致进程崩溃，同时确保释放目录读租约。
    zipfile.on("error", (err: unknown) => {
      const error = err instanceof Error ? err : new Error(String(err));
      logger.warn("report-download", "snapshot zip read error", error, {
        slug: input.slug,
        snapshotId: input.snapshotId,
      });
      if (!output.destroyed) {
        output.destroy(error);
      }
      releaseLease();
    });
    output.once("end", releaseLease);
    output.once("close", releaseLease);
    output.once("error", releaseLease);

    for (const file of files) {
      zipfile.addFile(file.absPath, `${baseName}/${file.relPosix}`);
    }
    zipfile.addBuffer(
      Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`, "utf8"),
      `${baseName}/${manifestEntry}`,
    );
    zipfile.end();

    const stream = Readable.toWeb(output as unknown as Readable) as ReadableStream<Uint8Array>;

    return { fileName, contentDisposition, stream };
  } catch (error) {
    releaseLease();
    throw error;
  }
}
