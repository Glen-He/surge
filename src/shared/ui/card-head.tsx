import type { ReactNode } from "react";

// 统一卡片 Header：40px 图标底座 + 垂直居中卡片标题；extra 放标题右侧的小操作（如 ⓘ）
export function CardHead({
  icon,
  title,
  extra,
}: {
  icon: ReactNode;
  title: string;
  extra?: ReactNode;
}) {
  return (
    <div className="card-head">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--surface-sunken)] text-[var(--text-primary)]">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <h2 className="type-card-title text-[var(--text-primary)]">
            {title}
          </h2>
          {extra}
        </div>
      </div>
    </div>
  );
}
