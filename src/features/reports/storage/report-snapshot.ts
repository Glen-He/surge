import { createHash, randomBytes } from "node:crypto";
import { createReadStream, promises as fs } from "node:fs";
import path from "node:path";

/**
 * 汇报快照指纹与规范化校验：
 * - 对不可变目录按字典序计算规范化文件树 SHA-256，不受文件系统遍历顺序影响
 * - 为每次文件上传生成全局唯一的 Git 风格短十六进制 snapshot_id
 * - 拒绝仍引用已下线 /platform/ 公共资源的汇报 HTML
 */

const PLATFORM_ASSET_TAG_RE =
  /(?:src|href)\s*=\s*["']\s*\/platform\/[^"'\s]+["']/i;
const PLATFORM_ASSET_FETCH_RE =
  /["']\/platform\/[a-z0-9._-]+\.(?:js|mjs|css|wasm|json)["']/i;
const HTML_ENTRY_RE = /\.(?:html?|xhtml)$/i;

/** 检测汇报 HTML 是否引用已下线的 /platform/ 公共静态资源。 */
export function hasPlatformAssetReference(html: string): boolean {
  return PLATFORM_ASSET_TAG_RE.test(html) || PLATFORM_ASSET_FETCH_RE.test(html);
}

/** 扫描汇报包内全部可打开 HTML/XHTML 文件，返回首个引用 /platform/ 的相对路径。 */
export async function findPlatformAssetReferenceFile(
  files: SnapshotFileEntry[],
): Promise<string | null> {
  for (const file of files) {
    if (!HTML_ENTRY_RE.test(file.relPosix)) continue;
    const html = await fs.readFile(file.absPath, "utf8");
    if (hasPlatformAssetReference(html)) {
      return file.relPosix;
    }
  }
  return null;
}

/**
 * 生成 Git 风格短十六进制 snapshot_id：
 * 融合文件树哈希与密码学随机数，保证即使重复上传相同字节也得到独立快照 ID。
 * 默认 8 位；极端唯一约束碰撞重试时自动延长至 10–12 位。
 */
export function generateSnapshotId(contentSha256: string, attempt = 0): string {
  const digest = createHash("sha256")
    .update(contentSha256)
    .update("\0")
    .update(randomBytes(16))
    .digest("hex");
  const length = attempt === 0 ? 8 : attempt === 1 ? 10 : 12;
  return digest.slice(0, length);
}

/** 识别 PostgreSQL snapshot_id 唯一约束碰撞错误，供上传重试。 */
export function isSnapshotIdUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const pgError = error as { code?: unknown; constraint?: unknown };
  return pgError.code === "23505" && pgError.constraint === "reports_snapshot_id_uidx";
}

function isWithinRoot(rootReal: string, candidateReal: string): boolean {
  const rel = path.relative(rootReal, candidateReal);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

export type SnapshotFileEntry = {
  /** POSIX 相对路径（使用 `/` 分隔），用于规范哈希和 ZIP 条目名。 */
  relPosix: string;
  /** 磁盘绝对路径（已校验位于 rootReal 内且为普通文件）。 */
  absPath: string;
  /** 文件字节数。 */
  size: number;
};

/**
 * 递归枚举汇报目录内所有普通文件，按 POSIX 相对路径码点升序返回。
 * 严格跳过符号链接与非普通文件，防止软链逃逸。
 */
export async function listSnapshotFiles(rootDir: string): Promise<SnapshotFileEntry[]> {
  const rootReal = await fs.realpath(rootDir);
  const files: SnapshotFileEntry[] = [];

  async function walk(currentDir: string, prefixPosix: string): Promise<void> {
    const entries = await fs.readdir(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const absPath = path.join(currentDir, entry.name);
      const stat = await fs.lstat(absPath);
      if (stat.isSymbolicLink()) continue;
      const relPosix = prefixPosix ? `${prefixPosix}/${entry.name}` : entry.name;
      if (stat.isDirectory()) {
        const dirReal = await fs.realpath(absPath);
        if (!isWithinRoot(rootReal, dirReal)) continue;
        await walk(dirReal, relPosix);
      } else if (stat.isFile()) {
        const fileReal = await fs.realpath(absPath);
        if (!isWithinRoot(rootReal, fileReal)) continue;
        files.push({ relPosix, absPath: fileReal, size: stat.size });
      }
    }
  }

  await walk(rootReal, "");
  files.sort((a, b) => (a.relPosix < b.relPosix ? -1 : a.relPosix > b.relPosix ? 1 : 0));
  return files;
}

function sha256File(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve(hash.digest("hex")));
  });
}

/** 计算汇报目录的规范化文件树 SHA-256（64 位小写十六进制）。 */
export async function computeDirectoryContentSha256(
  rootDir: string,
  prelisted?: SnapshotFileEntry[],
): Promise<string> {
  const files = prelisted ?? (await listSnapshotFiles(rootDir));
  const treeHash = createHash("sha256");
  for (const file of files) {
    const fileHash = await sha256File(file.absPath);
    treeHash.update(`${file.relPosix}\0${file.size}\0${fileHash}\n`);
  }
  return treeHash.digest("hex");
}
