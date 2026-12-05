import { IconClock } from "@/shared/ui/icons";

/** 公开页面的限流提示，避免把暂时限流误报为链接永久失效。 */
export function ShareLookupNotice({ retryAfter }: { retryAfter: number }) {
  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--page-bg)] px-6 py-12">
      <div className="status-card text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--warning-soft)] text-[var(--warning-text)]">
          <IconClock className="h-6 w-6" />
        </div>
        <h1 className="type-section-title text-[var(--text-primary)]">访问过于频繁</h1>
        <p role="status" className="mt-2 type-body text-[var(--text-secondary)]">
          请 <span className="tabular-nums font-medium text-[var(--text-primary)]">{retryAfter}</span> 秒后刷新页面重试。
        </p>
      </div>
    </main>
  );
}
