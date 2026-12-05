import type { ReactNode } from "react";

/** 文档与指南页统一章节标题：浅蓝圆片序号 + 节标题 */
export function SectionTitle({ no, children }: { no: number; children: ReactNode }) {
  return (
    <h2 className="mb-5 flex items-center gap-2.5 type-section-title text-[var(--text-primary)]">
      <span className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] type-badge tabular-nums text-[var(--accent-text)]">
        {no}
      </span>
      {children}
    </h2>
  );
}
