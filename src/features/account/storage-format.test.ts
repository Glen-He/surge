import { describe, expect, it } from "vitest";
import {
  formatStoragePercent,
  formatStorageSize,
  storageUsageLevel,
  storageUsagePercent,
} from "./storage-format";

describe("storage-format", () => {
  it("formats byte sizes across B, KB, MB, and GB boundaries", () => {
    expect(formatStorageSize(0)).toBe("0 MB");
    expect(formatStorageSize(-10)).toBe("0 MB");
    expect(formatStorageSize(512)).toBe("512 B");
    expect(formatStorageSize(2048)).toBe("2 KB");
    expect(formatStorageSize(12.6 * 1024 * 1024)).toBe("12.6 MB");
    expect(formatStorageSize(2 * 1024 * 1024 * 1024)).toBe("2.00 GB");
  });

  it("formats percentages accurately without rounding tiny non-zero usage to 0%", () => {
    const twoGb = 2 * 1024 * 1024 * 1024;
    expect(formatStoragePercent(0, twoGb)).toBe("0%");
    expect(formatStoragePercent(512 * 1024, twoGb)).toBe("< 0.1%");
    expect(formatStoragePercent(12.6 * 1024 * 1024, twoGb)).toBe("0.6%");
    expect(formatStoragePercent(512 * 1024 * 1024, twoGb)).toBe("25%");
    expect(formatStoragePercent(twoGb * 2, twoGb)).toBe("100%");
  });

  it("classifies usage levels at 80% and 95% thresholds", () => {
    expect(storageUsagePercent(50, 100)).toBe(50);
    expect(storageUsageLevel(79, 100)).toBe("normal");
    expect(storageUsageLevel(80, 100)).toBe("warn");
    expect(storageUsageLevel(95, 100)).toBe("danger");
  });
});
