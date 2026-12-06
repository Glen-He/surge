const KB = 1024;
const MB = KB * 1024;
const GB = MB * 1024;

/** 将字节数格式化为面向用户的简洁容量文案（B / KB / MB / GB）。 */
export function formatStorageSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 MB";
  if (bytes >= GB) return `${(bytes / GB).toFixed(2)} GB`;
  if (bytes >= MB) return `${(bytes / MB).toFixed(1)} MB`;
  if (bytes >= KB) return `${Math.max(1, Math.round(bytes / KB))} KB`;
  return `${Math.round(bytes)} B`;
}

/** 计算已用存储占比（0–100），供进度条宽度与告警等级判定使用。 */
export function storageUsagePercent(usedBytes: number, maxBytes: number): number {
  if (!Number.isFinite(usedBytes) || !Number.isFinite(maxBytes) || maxBytes <= 0 || usedBytes <= 0) {
    return 0;
  }
  return Math.min(100, (usedBytes / maxBytes) * 100);
}

/** 将存储占比格式化为人类可读百分比（小于 0.1% 时避免误显示为 0%）。 */
export function formatStoragePercent(usedBytes: number, maxBytes: number): string {
  const pct = storageUsagePercent(usedBytes, maxBytes);
  if (pct <= 0) return "0%";
  if (pct < 0.1) return "< 0.1%";
  if (pct < 10) return `${pct.toFixed(1)}%`;
  return `${Math.round(pct)}%`;
}

/** 根据已用比例返回进度条视觉告警等级。 */
export function storageUsageLevel(
  usedBytes: number,
  maxBytes: number,
): "normal" | "warn" | "danger" {
  const pct = storageUsagePercent(usedBytes, maxBytes);
  if (pct >= 95) return "danger";
  if (pct >= 80) return "warn";
  return "normal";
}
