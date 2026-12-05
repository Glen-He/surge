export function ShareManagementEmptyState({
  title,
  hint,
  size = "compact",
}: {
  title: string;
  hint: string;
  /** page：公开面板整页空状态；compact：管理卡片内的紧凑空状态 */
  size?: "compact" | "page";
}) {
  const layout =
    size === "page"
      ? "px-6 py-20"
      : "flex min-h-[154px] flex-col items-center justify-center px-6 py-10";
  return (
    <div
      className={`${layout} rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] text-center shadow-[var(--shadow-card)]`}
    >
      <p className="type-subtitle">{title}</p>
      <p className="mt-2 type-caption text-[var(--text-secondary)]">{hint}</p>
    </div>
  );
}
