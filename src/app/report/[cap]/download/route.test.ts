import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { promises as fs } from "node:fs";
import path from "node:path";

const mocked = vi.hoisted(() => {
  process.env.REPORTS_DATA_DIR = "/tmp/surge-report-download-route-tests";
  return {
    authorize: vi.fn(),
    rateLimit: vi.fn(),
  };
});

vi.mock("@/features/reports/serving/authorize-report-resource", () => ({
  authorizeReportResource: mocked.authorize,
}));

vi.mock("@/infrastructure/database/rate-limit", () => ({
  consumeSharedRateLimit: mocked.rateLimit,
}));

import { GET } from "./route";
import { issueCapability } from "@/features/reports/report-capability";
import {
  REPORT_DATA_DIR,
  reportArtifactDir,
} from "@/features/reports/storage/report-storage";

describe("GET /report/[cap]/download 分享快照下载路由", () => {
  const userId = "download-user";
  const storageKey = "a_22222222222222222222222222222222";

  beforeEach(async () => {
    vi.stubEnv("BETTER_AUTH_URL", "https://surge.example");
    vi.stubEnv("REPORTS_ORIGIN", "https://reports.example");
    mocked.authorize.mockReset();
    mocked.rateLimit.mockReset();
    mocked.rateLimit.mockResolvedValue({ allowed: true });
    await fs.rm(REPORT_DATA_DIR, { recursive: true, force: true });
    const dir = reportArtifactDir(userId, storageKey);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, "report.html"), "<html>ok</html>");
  });

  afterEach(async () => {
    vi.unstubAllEnvs();
    await fs.rm(REPORT_DATA_DIR, { recursive: true, force: true });
  });

  function reportReq(cap: string, origin = "https://reports.example") {
    return new Request(`${origin}/report/${cap}/download`, {
      headers: { host: new URL(origin).host },
    });
  }

  it("拒绝主站 origin 与属主 capability，仅放行分享与面板来源", async () => {
    const shareCap = issueCapability("r-1", "rev-1", 0, {
      kind: "share",
      id: "s-1",
      epoch: 0,
    });
    const wrongOrigin = await GET(reportReq(shareCap, "https://surge.example"), {
      params: Promise.resolve({ cap: shareCap }),
    });
    expect(wrongOrigin.status).toBe(404);

    const ownerCap = issueCapability("r-1", "rev-1", 0, { kind: "owner" });
    const ownerDenied = await GET(reportReq(ownerCap), {
      params: Promise.resolve({ cap: ownerCap }),
    });
    expect(ownerDenied.status).toBe(404);
    expect(mocked.authorize).not.toHaveBeenCalled();
  });

  it("分享或面板凭证授权通过时返回流式 ZIP 与 UTF-8 文件名头", async () => {
    mocked.authorize.mockResolvedValue({
      display_mode: "frame",
      user_id: userId,
      slug: "r_12345678",
      title: "ActRIIB 首尾环肽两轮筛选结果",
      revision_id: "rev-1",
      capability_epoch: 0,
      version_number: 2,
      snapshot_id: "a3f9c21d",
      content_sha256: "b".repeat(64),
      published_at: new Date("2026-12-06T12:00:00.000Z"),
      template_key: null,
      storage_key: storageKey,
    });

    const boardCap = issueCapability("r-1", "rev-1", 0, {
      kind: "board",
      id: "m-1",
      epoch: 0,
    });
    const res = await GET(reportReq(boardCap), {
      params: Promise.resolve({ cap: boardCap }),
    });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("application/zip");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("content-disposition")).toContain(
      "filename*=UTF-8''ActRIIB%20%E9%A6%96%E5%B0%BE%E7%8E%AF%E8%82%BD%E4%B8%A4%E8%BD%AE%E7%AD%9B%E9%80%89%E7%BB%93%E6%9E%9C_v2.zip",
    );
    const bytes = new Uint8Array(await res.arrayBuffer());
    // ZIP 本地文件头魔数 PK\x03\x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
  });

  it("限流超限时返回 429 与 Retry-After", async () => {
    mocked.rateLimit.mockResolvedValue({ allowed: false, retryAfter: 30 });
    const shareCap = issueCapability("r-1", "rev-1", 0, {
      kind: "share",
      id: "s-1",
      epoch: 0,
    });
    const res = await GET(reportReq(shareCap), {
      params: Promise.resolve({ cap: shareCap }),
    });
    expect(res.status).toBe(429);
    expect(res.headers.get("retry-after")).toBe("30");
  });
});
