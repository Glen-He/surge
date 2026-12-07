import { expect, test } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import unzipper from "unzipper";
import yazl from "yazl";
import { auth } from "@/features/auth/auth";
import { db } from "@/infrastructure/database/client";
import { userReportsDir } from "@/features/reports/storage/report-storage";

// 端到端覆盖：
// 1. 快照版本 ID（POST v1 → PATCH 换文件 v2 新 snapshotId → PATCH 仅改标题保持 v2）
// 2. 上传拒绝已下线 /platform/ 引用
// 3. 属主 /view/[slug] 不显示下载按钮，且 owner capability 访问 /download 返回 404
// 4. 分享链接 /share/[token] 与分享面板 /board/[token]/item/[itemId] 显示 36px「下载」按钮
//    （面板中位于「返回」左侧），点击后流式下载 `{最新标题}_v2.zip`
// 5. 解压 ZIP 验证单顶层目录、surge-snapshot.json、纯 report.html 原文，并以 file:// 直接双击打开渲染 ECharts
// 6. 撤销分享后旧 capability 的 /download 立即返回 404

const ECHARTS_TRACKED = path.resolve(
  "reports/demo-templates/tpl-01/assets/echarts.min.js",
);
const SCREENSHOT_DIR = process.env.E2E_SHOT_DIR ?? "";

function buildTestZipBuffer(html: string, echartsBuffer: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const zip = new yazl.ZipFile();
    zip.addBuffer(Buffer.from(html, "utf8"), "report.html");
    zip.addBuffer(echartsBuffer, "assets/echarts.min.js");
    zip.addBuffer(
      Buffer.from("window.__TEST_SERIES__=[12,24,36];\n", "utf8"),
      "assets/data.js",
    );
    zip.end();
    const chunks: Buffer[] = [];
    zip.outputStream.on("data", (chunk: Buffer) => chunks.push(chunk));
    zip.outputStream.on("error", reject);
    zip.outputStream.on("end", () => resolve(Buffer.concat(chunks)));
  });
}

function sampleReportHtml(marker: string): string {
  return `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <title>ActRIIB 首尾环肽两轮筛选结果</title>
  <script defer src="./assets/echarts.min.js"></script>
  <script defer src="./assets/data.js"></script>
  <style>
    body { margin: 0; background: #f5f5f7; font-family: -apple-system, sans-serif; }
    .page { width: 1280px; margin: 0 auto; padding: 26px 0 72px; }
    .card { width: 1280px; box-sizing: border-box; padding: 50px; border-radius: 24px; background: #fff; }
    #chart { width: 640px; height: 260px; }
  </style>
</head>
<body>
  <main class="page">
    <section class="card">
      <h2 id="marker">${marker}</h2>
      <div id="chart"></div>
    </section>
  </main>
  <script>
    window.addEventListener("DOMContentLoaded", function () {
      var c = window.echarts.init(document.getElementById("chart"));
      c.setOption({
        animation: false,
        xAxis: { type: "category", data: ["A", "B", "C"] },
        yAxis: { type: "value" },
        series: [{ type: "bar", data: window.__TEST_SERIES__ }]
      });
    });
  </script>
</body>
</html>`;
}

const fixture = {
  userId: "",
  email: `snap-${randomUUID()}@example.test`,
  password: "Strong-snapshot-password-2026!",
};

test.beforeAll(async () => {
  const context = await auth.$context;
  const user = await context.internalAdapter.createUser(
    {
      name: "Snapshot E2E",
      email: fixture.email,
      emailVerified: true,
    },
    { method: "test" },
  );
  fixture.userId = user.id;
  const passwordHash = await context.password.hash(fixture.password);
  await db.query(
    `INSERT INTO account
       (id, "accountId", "providerId", "userId", password, "updatedAt")
     VALUES ($1, $2, 'credential', $2, $3, NOW())`,
    [randomUUID(), user.id, passwordHash],
  );
});

test.afterAll(async () => {
  if (fixture.userId) {
    await db.query(`DELETE FROM "user" WHERE id = $1`, [fixture.userId]);
    await fs.rm(userReportsDir(fixture.userId), { recursive: true, force: true });
  }
});

test("快照版本 ID、分享专用流式 ZIP 下载与 file:// 离线打开全链路", async ({
  page,
  browser,
}) => {
  const echartsBuf = await fs.readFile(ECHARTS_TRACKED);
  const zipV1 = await buildTestZipBuffer(sampleReportHtml("snapshot-v1"), echartsBuf);
  const zipV2 = await buildTestZipBuffer(sampleReportHtml("snapshot-v2"), echartsBuf);
  const reportsOrigin = process.env.REPORTS_ORIGIN!;

  // 登录测试账号
  await page.goto("/");
  await page.getByLabel("邮箱", { exact: true }).fill(fixture.email);
  await page.getByLabel("密码", { exact: true }).fill(fixture.password);
  await page.locator("button.auth-submit").click();
  await page.waitForURL("**/home");
  const sameOrigin = { origin: new URL(page.url()).origin };

  // 1. 拒绝含已下线 /platform/ 引用的上传
  const badRes = await page.request.post("/api/reports", {
    headers: sameOrigin,
    multipart: {
      title: "旧平台脚本测试",
      date: "2026-12-06",
      tag: "测试",
      tagColor: "#DBEAFE",
      description: "测试拦截",
      keywords: "test",
      file: {
        name: "report.html",
        mimeType: "text/html",
        buffer: Buffer.from(
          '<!doctype html><html><head><script defer src="/platform/echarts.min.js"></script></head><body>x</body></html>',
        ),
      },
    },
  });
  expect(badRes.status()).toBe(400);
  expect((await badRes.json()).error).toContain("/platform/");

  // 确认 /platform/ 端点已彻底下线（404）
  const retiredPlatform = await page.request.get(`${reportsOrigin}/platform/echarts.min.js`);
  expect(retiredPlatform.status()).toBe(404);

  // 2. POST 上传 v1
  const postRes = await page.request.post("/api/reports", {
    headers: sameOrigin,
    multipart: {
      title: "初版标题测试",
      date: "2026-12-06",
      tag: "筛选",
      tagColor: "#DBEAFE",
      description: "v1 快照",
      keywords: "ActRIIB",
      file: {
        name: "report.zip",
        mimeType: "application/zip",
        buffer: zipV1,
      },
    },
  });
  expect(postRes.status()).toBe(200);
  const v1 = (await postRes.json()) as {
    ok: boolean;
    slug: string;
    versionNumber: number;
    snapshotId: string;
    contentSha256: string;
  };
  expect(v1.ok).toBe(true);
  expect(v1.versionNumber).toBe(1);
  expect(v1.snapshotId).toMatch(/^[0-9a-f]{8}$/);
  expect(v1.contentSha256).toMatch(/^[0-9a-f]{64}$/);

  // 模拟迁移前已存在的汇报。首次替换建立 v1，保留 slug。
  await db.query(
    "UPDATE reports SET content_sha256 = NULL WHERE user_id = $1 AND slug = $2",
    [fixture.userId, v1.slug],
  );
  const legacyImport = await page.request.patch(`/api/reports/${v1.slug}`, {
    headers: sameOrigin,
    multipart: {
      title: "初版标题测试",
      date: "2026-12-06",
      tag: "筛选",
      tagColor: "#DBEAFE",
      description: "v1 快照",
      keywords: "ActRIIB",
      file: { name: "report.zip", mimeType: "application/zip", buffer: zipV1 },
    },
  });
  expect(legacyImport.status()).toBe(200);
  const initialSnapshot = await legacyImport.json();
  expect(initialSnapshot).toMatchObject({
    ok: true,
    slug: v1.slug,
    versionNumber: 1,
    contentSha256: v1.contentSha256,
  });
  expect(initialSnapshot.snapshotId).not.toBe(v1.snapshotId);

  // 3. PATCH 替换文件 → v2 且 snapshotId / contentSha256 轮换
  const patchFileRes = await page.request.patch(`/api/reports/${v1.slug}`, {
    headers: sameOrigin,
    multipart: {
      title: "初版标题测试",
      date: "2026-12-06",
      tag: "筛选",
      tagColor: "#DBEAFE",
      description: "v2 快照",
      keywords: "ActRIIB",
      file: {
        name: "report.zip",
        mimeType: "application/zip",
        buffer: zipV2,
      },
    },
  });
  expect(patchFileRes.status()).toBe(200);
  const v2 = (await patchFileRes.json()) as {
    ok: boolean;
    slug: string;
    versionNumber: number;
    snapshotId: string;
    contentSha256: string;
  };
  expect(v2.versionNumber).toBe(2);
  expect(v2.snapshotId).toMatch(/^[0-9a-f]{8}$/);
  expect(v2.snapshotId).not.toBe(initialSnapshot.snapshotId);
  expect(v2.contentSha256).not.toBe(v1.contentSha256);

  // 4. PATCH 仅改标题 → 版本号仍为 v2、snapshotId 不变，但下载名实时跟进新标题
  const finalTitle = "ActRIIB 首尾环肽两轮筛选结果";
  const patchMetaRes = await page.request.patch(`/api/reports/${v1.slug}`, {
    headers: sameOrigin,
    multipart: {
      title: finalTitle,
      date: "2026-12-06",
      tag: "筛选",
      tagColor: "#DBEAFE",
      description: "v2 快照改标题",
      keywords: "ActRIIB",
    },
  });
  expect(patchMetaRes.status()).toBe(200);

  // 5. 作者工作台 /view/[slug]：只有「分享」「返回」，绝不显示「下载」，owner cap 调 /download 404
  await page.goto(`/view/${v1.slug}`);
  const ownerFrame = page.frameLocator("iframe.report-frame");
  await expect(ownerFrame.locator("#marker")).toHaveText("snapshot-v2");
  await expect(
    ownerFrame.locator("[data-surge-report-header] button[data-action='back']"),
  ).toBeVisible();
  const ownerActions = await ownerFrame
    .locator("[data-surge-report-header]")
    .evaluate((host) => {
      const buttons = [...(host.shadowRoot?.querySelectorAll("button.action") ?? [])];
      return buttons.map((b) => ({
        action: (b as HTMLElement).dataset.action,
        text: b.textContent?.trim(),
        height: Math.round(b.getBoundingClientRect().height),
      }));
    });
  expect(ownerActions).toEqual([
    { action: "share", text: "分享", height: 36 },
    { action: "back", text: "返回", height: 36 },
  ]);
  if (SCREENSHOT_DIR) {
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, "view-owner.png") });
  }

  const ownerSrc = await page.locator("iframe.report-frame").getAttribute("src");
  const ownerCap = new URL(ownerSrc!).pathname.split("/")[2];
  const ownerDownloadRes = await page.request.get(
    `${reportsOrigin}/report/${ownerCap}/download`,
  );
  expect(ownerDownloadRes.status()).toBe(404);

  // 6. 创建单条分享链接 & 分享面板
  const shareCreate = await page.request.post(`/api/reports/${v1.slug}/shares`, {
    headers: sameOrigin,
    data: { passwordProtected: false, expiresInDays: 7 },
  });
  expect(shareCreate.status()).toBe(200);
  const { share: createdShare } = (await shareCreate.json()) as {
    share: { id: string; token: string };
  };

  const boardCreate = await page.request.post("/api/share-boards", {
    headers: sameOrigin,
    data: {
      title: "快照下载测试面板",
      passwordProtected: false,
      expiresInDays: 7,
      reportSlug: v1.slug,
    },
  });
  expect(boardCreate.status()).toBe(200);
  const { board: createdBoard } = (await boardCreate.json()) as {
    board: { id: string; token: string };
  };

  // 7. 公开访客打开 /share/[token] → 顶栏只有 36px「下载」按钮，下载真实 ZIP 并以 file:// 验收
  const visitorContext = await browser.newContext({ acceptDownloads: true });
  const visitorPage = await visitorContext.newPage();
  await visitorPage.goto(`/share/${createdShare.token}`);
  const shareFrame = visitorPage.frameLocator("iframe.report-frame");
  await expect(shareFrame.locator("#marker")).toHaveText("snapshot-v2");
  await expect(shareFrame.locator("#chart canvas")).toBeVisible();
  await expect(
    shareFrame.locator("[data-surge-report-header] button[data-action='download']"),
  ).toBeVisible();

  const shareActions = await shareFrame
    .locator("[data-surge-report-header]")
    .evaluate((host) => {
      const buttons = [...(host.shadowRoot?.querySelectorAll("button.action") ?? [])];
      return buttons.map((b) => ({
        action: (b as HTMLElement).dataset.action,
        text: b.textContent?.trim(),
        title: (b as HTMLElement).title,
        label: b.getAttribute("aria-label"),
        height: Math.round(b.getBoundingClientRect().height),
      }));
    });
  expect(shareActions).toHaveLength(1);
  expect(shareActions[0]).toMatchObject({
    action: "download",
    text: "下载",
    height: 36,
  });
  expect(shareActions[0].title).toBe("");
  expect(shareActions[0].label).toContain(`v2 · ${v2.snapshotId}`);
  if (SCREENSHOT_DIR) {
    await visitorPage.screenshot({ path: path.join(SCREENSHOT_DIR, "share-single.png") });
  }

  const shareSrc = await visitorPage.locator("iframe.report-frame").getAttribute("src");
  const shareCap = new URL(shareSrc!).pathname.split("/")[2];

  // 点击 Shadow DOM 内的「下载」按钮并捕获真实浏览器下载
  const [download] = await Promise.all([
    visitorPage.waitForEvent("download"),
    shareFrame.locator("[data-surge-report-header] button[data-action='download']").click(),
  ]);
  expect(download.suggestedFilename()).toBe(`${finalTitle}_v2.zip`);

  // 解压到临时目录并核对结构、manifest、纯 report.html 及 file:// 双击运行
  const extractDir = await fs.mkdtemp(path.join(os.tmpdir(), "surge-e2e-unzip-"));
  try {
    const zipPath = await download.path();
    expect(zipPath).toBeTruthy();
    const directory = await unzipper.Open.file(zipPath!);
    const entryNames = directory.files.map((f) => f.path).sort();
    expect(entryNames).toEqual([
      `${finalTitle}_v2/assets/data.js`,
      `${finalTitle}_v2/assets/echarts.min.js`,
      `${finalTitle}_v2/report.html`,
      `${finalTitle}_v2/surge-snapshot.json`,
    ]);
    await directory.extract({ path: extractDir });

    const rootDir = path.join(extractDir, `${finalTitle}_v2`);
    const manifest = JSON.parse(
      await fs.readFile(path.join(rootDir, "surge-snapshot.json"), "utf8"),
    );
    expect(manifest).toMatchObject({
      title: finalTitle,
      slug: v1.slug,
      version: 2,
      snapshotId: v2.snapshotId,
      contentSha256: v2.contentSha256,
    });

    const rawHtml = await fs.readFile(path.join(rootDir, "report.html"), "utf8");
    expect(rawHtml).not.toContain("data-surge-report-header");
    expect(rawHtml).not.toContain("__surgeReportHeaderConfig");

    // 真实 Chromium 以 file:// 直接打开解压后的 report.html
    const offlinePage = await visitorContext.newPage();
    const offlineErrors: string[] = [];
    offlinePage.on("pageerror", (e) => offlineErrors.push(e.message));
    offlinePage.on("console", (m) => {
      if (m.type() === "error") offlineErrors.push(m.text());
    });
    await offlinePage.goto(pathToFileURL(path.join(rootDir, "report.html")).href);
    await expect(offlinePage.locator("#marker")).toHaveText("snapshot-v2");
    await expect(offlinePage.locator("#chart canvas")).toBeVisible();
    expect(offlineErrors).toEqual([]);
    await offlinePage.close();
  } finally {
    await fs.rm(extractDir, { recursive: true, force: true });
  }

  // 8. 公开访客打开分享面板并进入汇报 → 顶栏依次显示 36px「下载」「返回」，下载在返回左侧
  await visitorPage.goto(`/board/${createdBoard.token}`);
  await visitorPage.getByText(finalTitle).click();
  await visitorPage.waitForURL(`**/board/${createdBoard.token}/item/**`);
  const boardFrame = visitorPage.frameLocator("iframe.report-frame");
  await expect(boardFrame.locator("#marker")).toHaveText("snapshot-v2");
  await expect(
    boardFrame.locator("[data-surge-report-header] button[data-action='download']"),
  ).toBeVisible();

  const boardActions = await boardFrame
    .locator("[data-surge-report-header]")
    .evaluate((host) => {
      const buttons = [...(host.shadowRoot?.querySelectorAll("button.action") ?? [])];
      return buttons.map((b) => {
        const rect = b.getBoundingClientRect();
        return {
          action: (b as HTMLElement).dataset.action,
          text: b.textContent?.trim(),
          x: Math.round(rect.x),
          height: Math.round(rect.height),
        };
      });
    });
  expect(boardActions).toHaveLength(2);
  expect(boardActions[0]).toMatchObject({ action: "download", text: "下载", height: 36 });
  expect(boardActions[1]).toMatchObject({ action: "back", text: "返回", height: 36 });
  expect(boardActions[0].x).toBeLessThan(boardActions[1].x);
  if (SCREENSHOT_DIR) {
    await visitorPage.screenshot({ path: path.join(SCREENSHOT_DIR, "share-board-item.png") });
  }

  const [boardDownload] = await Promise.all([
    visitorPage.waitForEvent("download"),
    boardFrame.locator("[data-surge-report-header] button[data-action='download']").click(),
  ]);
  expect(boardDownload.suggestedFilename()).toBe(`${finalTitle}_v2.zip`);

  // 9. 撤销分享后旧 shareCap 的下载端点立即失效（404）
  const revokeRes = await page.request.delete(`/api/shares/${createdShare.id}`, {
    headers: sameOrigin,
  });
  expect(revokeRes.status()).toBe(200);
  const afterRevoke = await visitorPage.request.get(
    `${reportsOrigin}/report/${shareCap}/download`,
  );
  expect(afterRevoke.status()).toBe(404);

  await visitorContext.close();
});
