"use client";

import { CopyPillButton } from "@/shared/ui/copy-feedback-button";

/**
 * 统一文档代码块：柔和浅灰容器 + 顶栏标题 + 一键复制胶囊按钮。
 * 供制作指南 Prompt 模板与 API 使用说明命令示例共同复用。
 */
export function CodeBlock({
  label,
  code,
  wrap = false,
}: {
  label: string;
  code: string;
  /** true：允许长正文自动折行（如 Prompt）；false：保留代码单行横向滚动 */
  wrap?: boolean;
}) {
  return (
    <div className="overflow-hidden rounded-[var(--radius-md)] bg-[var(--surface-sunken)]">
      <div className="flex items-center justify-between gap-3 px-5 py-3">
        <span className="type-label text-[var(--text-secondary)]">{label}</span>
        <CopyPillButton
          text={code}
          label="复制"
          className="inline-flex h-[28px] w-[52px] shrink-0 items-center justify-center rounded-full bg-[var(--accent)] type-control-sm text-[var(--text-on-fill)] transition-colors duration-200 hover:bg-[var(--accent-hover)]"
        />
      </div>
      <pre
        className={`m-0 overflow-x-auto px-5 pb-[18px] font-mono type-code text-[var(--text-primary)] ${
          wrap ? "whitespace-pre-wrap break-words" : "whitespace-pre"
        }`}
      >
        {code}
      </pre>
    </div>
  );
}
