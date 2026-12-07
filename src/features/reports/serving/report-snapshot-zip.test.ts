import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import unzipper from "unzipper";
import {
  hasActiveArtifactReaders,
  removeArtifactDirWhenIdle,
} from "../storage/artifact-leases";
import {
  buildSnapshotZipStream,
  contentDispositionAttachment,
  resolveSnapshotManifestEntry,
  snapshotZipBaseName,
} from "./report-snapshot-zip";

async function readStreamToBuffer(stream: ReadableStream<Uint8Array>): Promise<Buffer> {
  const chunks: Uint8Array[] = [];
  const reader = stream.getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
  }
  return Buffer.concat(chunks);
}

describe("report-snapshot-zip 命名、冲突隔离与流式打包", () => {
  let tmpDir: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "surge-zip-stream-test-"));
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("按 {标题}_v{n} 清洗文件名与顶层目录", () => {
    expect(snapshotZipBaseName("ActRIIB 首尾环肽两轮筛选结果", 2)).toBe(
      "ActRIIB 首尾环肽两轮筛选结果_v2",
    );
    expect(snapshotZipBaseName('A/B:C*D?"<E>|F', 3)).toBe("A-B-C-D-E-F_v3");
    expect(snapshotZipBaseName("   ...   ", 1)).toBe("report_v1");
  });

  it("生成带 UTF-8 filename* 与安全 ASCII 回退的 Content-Disposition", () => {
    const header = contentDispositionAttachment(
      "ActRIIB 首尾环肽两轮筛选结果_v2.zip",
      2,
    );
    expect(header).toContain('attachment; filename="ActRIIB _v2.zip"');
    expect(header).toContain(
      "filename*=UTF-8''ActRIIB%20%E9%A6%96%E5%B0%BE%E7%8E%AF%E8%82%BD%E4%B8%A4%E8%BD%AE%E7%AD%9B%E9%80%89%E7%BB%93%E6%9E%9C_v2.zip",
    );

    const pureCjk = contentDispositionAttachment("纯中文标题_v4.zip", 4);
    expect(pureCjk).toContain('filename="report_v4.zip"');
  });

  it("平台清单使用 surge-snapshot.json，不与自带 manifest.json 撞名，同名时确定性回退", () => {
    expect(
      resolveSnapshotManifestEntry(new Set(["report.html", "manifest.json"]), "a3f9c21d"),
    ).toBe("surge-snapshot.json");
    expect(
      resolveSnapshotManifestEntry(
        new Set(["report.html", "surge-snapshot.json"]),
        "a3f9c21d",
      ),
    ).toBe("surge-snapshot-a3f9c21d.json");
    expect(
      resolveSnapshotManifestEntry(
        new Set(["report.html", "surge-snapshot.json", "surge-snapshot-a3f9c21d.json"]),
        "a3f9c21d",
      ),
    ).toBe("surge-snapshot-a3f9c21d-2.json");
  });

  it("打包单顶层目录、原样 report.html、保留自带 manifest.json 并写入 surge-snapshot.json，跳过符号链接", async () => {
    await fs.mkdir(path.join(tmpDir, "assets"), { recursive: true });
    await fs.writeFile(
      path.join(tmpDir, "report.html"),
      "<!DOCTYPE html><html><body>raw-report</body></html>",
    );
    await fs.writeFile(
      path.join(tmpDir, "manifest.json"),
      '{"name":"User Web App"}',
    );
    await fs.writeFile(
      path.join(tmpDir, "assets", "echarts.min.js"),
      "window.echarts={};",
    );
    await fs.symlink("/etc/hosts", path.join(tmpDir, "assets", "escape.lnk"));

    const built = await buildSnapshotZipStream({
      contentDir: tmpDir,
      slug: "r_demo1234",
      title: "ActRIIB 首尾环肽两轮筛选结果",
      versionNumber: 2,
      snapshotId: "a3f9c21d",
      contentSha256: null,
      publishedAt: new Date("2026-12-06T12:00:00.000Z"),
    });

    expect(built.fileName).toBe("ActRIIB 首尾环肽两轮筛选结果_v2.zip");

    const zipBuffer = await readStreamToBuffer(built.stream);
    const directory = await unzipper.Open.buffer(zipBuffer);
    const entryPaths = directory.files.map((f) => f.path).sort();

    expect(entryPaths).toEqual([
      "ActRIIB 首尾环肽两轮筛选结果_v2/assets/echarts.min.js",
      "ActRIIB 首尾环肽两轮筛选结果_v2/manifest.json",
      "ActRIIB 首尾环肽两轮筛选结果_v2/report.html",
      "ActRIIB 首尾环肽两轮筛选结果_v2/surge-snapshot.json",
    ]);

    const userManifest = directory.files.find((f) => f.path.endsWith("/manifest.json"))!;
    expect((await userManifest.buffer()).toString("utf8")).toBe(
      '{"name":"User Web App"}',
    );

    const htmlEntry = directory.files.find((f) => f.path.endsWith("/report.html"))!;
    expect((await htmlEntry.buffer()).toString("utf8")).toBe(
      "<!DOCTYPE html><html><body>raw-report</body></html>",
    );

    const snapshotEntry = directory.files.find((f) =>
      f.path.endsWith("/surge-snapshot.json"),
    )!;
    const snapshotMeta = JSON.parse(
      (await snapshotEntry.buffer()).toString("utf8"),
    );
    expect(snapshotMeta).toMatchObject({
      title: "ActRIIB 首尾环肽两轮筛选结果",
      slug: "r_demo1234",
      version: 2,
      snapshotId: "a3f9c21d",
      publishedAt: "2026-12-06T12:00:00.000Z",
    });
    expect(snapshotMeta.contentSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(hasActiveArtifactReaders(tmpDir)).toBe(false);
  });

  it("流式下载期间触发目录清理时先保活在途下载，结束后自动删除旧目录", async () => {
    await fs.writeFile(path.join(tmpDir, "report.html"), "<html>alive</html>");
    await fs.writeFile(path.join(tmpDir, "data.bin"), Buffer.alloc(64 * 1024, 0x41));

    const built = await buildSnapshotZipStream({
      contentDir: tmpDir,
      slug: "r_inflight",
      title: "在途下载测试",
      versionNumber: 1,
      snapshotId: "11223344",
      contentSha256: "a".repeat(64),
      publishedAt: new Date("2026-12-06T12:00:00.000Z"),
    });

    // 模拟并发替换汇报触发旧目录清理
    await removeArtifactDirWhenIdle(tmpDir);

    const zipBuffer = await readStreamToBuffer(built.stream);
    const directory = await unzipper.Open.buffer(zipBuffer);
    expect(directory.files.map((f) => f.path).sort()).toEqual([
      "在途下载测试_v1/data.bin",
      "在途下载测试_v1/report.html",
      "在途下载测试_v1/surge-snapshot.json",
    ]);

    // 流结束后延迟清理应自动删除旧目录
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

  it("文件在读取阶段被外部意外删除时将错误传递到响应流且不产生未捕获异常", async () => {
    await fs.writeFile(path.join(tmpDir, "report.html"), "<html>a</html>");
    await fs.writeFile(path.join(tmpDir, "big.bin"), Buffer.alloc(128 * 1024, 0x42));
    await fs.writeFile(path.join(tmpDir, "z-last.txt"), "vanishing");

    const built = await buildSnapshotZipStream({
      contentDir: tmpDir,
      slug: "r_vanish",
      title: "缺文件测试",
      versionNumber: 1,
      snapshotId: "55667788",
      contentSha256: "b".repeat(64),
      publishedAt: new Date("2026-12-06T12:00:00.000Z"),
    });

    // 模拟外部进程绕过租约直接删除后续待读取文件
    await fs.unlink(path.join(tmpDir, "z-last.txt"));

    await expect(readStreamToBuffer(built.stream)).rejects.toThrow();
    expect(hasActiveArtifactReaders(tmpDir)).toBe(false);
  });
});
