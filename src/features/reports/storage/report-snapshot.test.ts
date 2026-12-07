import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  computeDirectoryContentSha256,
  generateSnapshotId,
  hasPlatformAssetReference,
  isSnapshotIdUniqueViolation,
  listSnapshotFiles,
} from "./report-snapshot";

describe("report-snapshot 指纹与平台资源校验", () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "surge-snapshot-test-"));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("检测已下线的 /platform/ 资源引用且不误报普通正文", () => {
    expect(
      hasPlatformAssetReference(
        '<script defer src="/platform/echarts.42f8329d989b6f65.min.js"></script>',
      ),
    ).toBe(true);
    expect(
      hasPlatformAssetReference('<link rel="stylesheet" href="/platform/base.css">'),
    ).toBe(true);
    expect(
      hasPlatformAssetReference(`fetch('/platform/echarts.min.js')`),
    ).toBe(true);
    expect(
      hasPlatformAssetReference(
        '<script defer src="./assets/echarts.min.js"></script><p>本汇报不再依赖 /platform/ 目录</p>',
      ),
    ).toBe(false);
  });

  it("生成符合格式的短十六进制 snapshot_id 且重试时延长长度", () => {
    const sha = "a".repeat(64);
    const id0 = generateSnapshotId(sha, 0);
    const id1 = generateSnapshotId(sha, 1);
    const id2 = generateSnapshotId(sha, 2);
    expect(id0).toMatch(/^[0-9a-f]{8}$/);
    expect(id1).toMatch(/^[0-9a-f]{10}$/);
    expect(id2).toMatch(/^[0-9a-f]{12}$/);
    expect(id0).not.toBe(generateSnapshotId(sha, 0));
  });

  it("规范化文件树哈希确定且对内容或路径改动敏感，并跳过符号链接", async () => {
    await fs.mkdir(path.join(tmpDir, "assets"), { recursive: true });
    await fs.writeFile(path.join(tmpDir, "report.html"), "<h1>v1</h1>");
    await fs.writeFile(path.join(tmpDir, "assets", "data.js"), "window.D=1;");
    await fs.symlink("/etc/hosts", path.join(tmpDir, "assets", "evil.lnk"));

    const files = await listSnapshotFiles(tmpDir);
    expect(files.map((f) => f.relPosix)).toEqual(["assets/data.js", "report.html"]);

    const hashA = await computeDirectoryContentSha256(tmpDir);
    const hashB = await computeDirectoryContentSha256(tmpDir, files);
    expect(hashA).toMatch(/^[0-9a-f]{64}$/);
    expect(hashA).toBe(hashB);

    await fs.writeFile(path.join(tmpDir, "report.html"), "<h1>v2</h1>");
    const hashC = await computeDirectoryContentSha256(tmpDir);
    expect(hashC).not.toBe(hashA);
  });

  it("精确识别 snapshot_id 唯一索引碰撞错误", () => {
    expect(
      isSnapshotIdUniqueViolation({
        code: "23505",
        constraint: "reports_snapshot_id_uidx",
      }),
    ).toBe(true);
    expect(
      isSnapshotIdUniqueViolation({
        code: "23505",
        constraint: "other_uidx",
      }),
    ).toBe(false);
  });
});
