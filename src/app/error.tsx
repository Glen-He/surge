"use client";

import { useEffect } from "react";
import { IconAlertTriangle } from "@/shared/ui/icons";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("page error boundary captured an error", error);
  }, [error]);

  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--page-bg)] px-6 py-12">
      <div className="status-card text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--warning-soft)] text-[var(--warning-text)]">
          <IconAlertTriangle className="h-7 w-7" />
        </div>
        <h1 className="mt-5 type-section-title tracking-[-0.02em] text-[var(--text-primary)]">
          页面暂时无法加载
        </h1>
        <p className="mt-2 type-body text-[var(--text-secondary)]">
          数据没有丢失。请重试一次；如果仍然失败，稍后再回来看看。
        </p>
        <button type="button" onClick={reset} className="btn-primary btn-lg mt-6">
          重新加载
        </button>
      </div>
    </main>
  );
}
