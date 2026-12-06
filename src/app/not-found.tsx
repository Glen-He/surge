import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--page-bg)] px-6 py-12">
      <div className="status-card text-center">
        <p className="type-display tracking-[-0.04em] text-[var(--text-secondary)]">404</p>
        <h1 className="mt-2 type-section-title tracking-[-0.02em] text-[var(--text-primary)]">
          没有找到这个页面
        </h1>
        <p className="mt-2 type-body text-[var(--text-secondary)]">
          链接可能已过期、被撤销，或页面已经移动。
        </p>
        <Link href="/" className="btn-primary btn-lg mt-6 inline-flex items-center justify-center">
          返回首页
        </Link>
      </div>
    </main>
  );
}
