import { serverEnv } from "@/infrastructure/environment/server";

function httpOrigin(raw: string, name: string): string {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`${name} must be a valid URL`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`${name} only supports http/https`);
  }
  if (url.username || url.password) {
    throw new Error(`${name} must not contain a username or password`);
  }
  return url.origin;
}

export function applicationOrigin(): string {
  // serverEnv 读取时已 trim；两个 origin 均为可选，未配置时回退本地开发地址
  const configured =
    serverEnv.BETTER_AUTH_URL ?? serverEnv.NEXT_PUBLIC_APP_URL;
  return httpOrigin(configured || "http://localhost:3000", "BETTER_AUTH_URL");
}

/**
 * 生产环境由 REPORTS_ORIGIN 指向独立、无 Cookie 的内容域；本地开发未配置时
 * 回退到主站 origin，避免要求开发机额外配置 DNS/反向代理。
 */
export function reportsOrigin(): string {
  const configured = serverEnv.REPORTS_ORIGIN;
  return configured
    ? httpOrigin(configured, "REPORTS_ORIGIN")
    : applicationOrigin();
}

export function reportDocumentUrl(capability: string): string {
  return new URL(
    `/report/${encodeURIComponent(capability)}/report.html`,
    reportsOrigin(),
  ).href;
}

export function reportSnapshotDownloadUrl(capability: string): string {
  return new URL(
    `/report/${encodeURIComponent(capability)}/download`,
    reportsOrigin(),
  ).href;
}

/** 从可信反代头还原浏览器实际访问的 origin。 */
export function requestOrigin(req: Request): string {
  const requestUrl = new URL(req.url);
  // 与主站代理层一致：仅使用反代覆盖后的 Host，缺失时使用请求 URL。
  const host = req.headers.get("host") || requestUrl.host;
  const forwardedProto = req.headers
    .get("x-forwarded-proto")
    ?.split(",")[0]
    ?.trim();
  const proto = forwardedProto || requestUrl.protocol.slice(0, -1);

  try {
    return new URL(`${proto}://${host}`).origin;
  } catch {
    return "";
  }
}

export function isReportOriginRequest(req: Request): boolean {
  return requestOrigin(req) === reportsOrigin();
}
