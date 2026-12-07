import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  acquireArtifactReadLease,
  hasActiveArtifactReaders,
  removeArtifactDirWhenIdle,
} from "./artifact-leases";

describe("artifact-leases 在途读租约与延迟清理", () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "surge-lease-test-"));
    await fs.writeFile(path.join(tmpDir, "report.html"), "<html>ok</html>");
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("无活跃读者时立即删除目录", async () => {
    expect(hasActiveArtifactReaders(tmpDir)).toBe(false);
    await removeArtifactDirWhenIdle(tmpDir);
    await expect(fs.access(tmpDir)).rejects.toThrow();
  });

  it("有活跃读者时保留目录直至最后一个读者释放后自动删除", async () => {
    const releaseA = acquireArtifactReadLease(tmpDir);
    const releaseB = acquireArtifactReadLease(tmpDir);
    expect(hasActiveArtifactReaders(tmpDir)).toBe(true);

    await removeArtifactDirWhenIdle(tmpDir);
    // 目录在读取期间仍可读
    await expect(
      fs.readFile(path.join(tmpDir, "report.html"), "utf8"),
    ).resolves.toBe("<html>ok</html>");

    // 幂等释放 A 后 B 仍在读，目录仍保留
    releaseA();
    releaseA();
    expect(hasActiveArtifactReaders(tmpDir)).toBe(true);
    await expect(fs.access(tmpDir)).resolves.toBeUndefined();

    // 释放最后一个读者 B 后自动触发后台删除
    releaseB();
    expect(hasActiveArtifactReaders(tmpDir)).toBe(false);

    // 等待异步 fs.rm 完成
    for (let i = 0; i < 30; i += 1) {
      const gone = await fs
        .access(tmpDir)
        .then(() => false)
        .catch(() => true);
      if (gone) break;
      await new Promise((r) => setTimeout(r, 20));
    }
    await expect(fs.access(tmpDir)).rejects.toThrow();
  });
});
