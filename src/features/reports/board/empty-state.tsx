// 统一空状态：线性图标 + 主句 + 副句（苹果式空状态范式，
// 与全站线性 SVG 图标同一语言，替代 emoji 与纯文字两种旧形态）

import { IconDocument, IconSearch } from "@/shared/ui/icons";

const ICONS = {
  // 空项目
  doc: IconDocument,
  // 搜索无结果
  search: IconSearch,
} as const;

export function EmptyState({
  icon,
  title,
  hint,
}: {
  icon: keyof typeof ICONS;
  title: string;
  hint?: string;
}) {
  const Icon = ICONS[icon];
  return (
    <div className="py-16 text-center">
      <Icon
        strokeWidth={1.5}
        className="mx-auto mb-4 h-[46px] w-[46px] text-[var(--icon-muted)]"
      />
      <p className="type-subtitle text-[var(--text-primary)]">{title}</p>
      {hint && (
        <p className="mt-1.5 type-caption text-[var(--text-secondary)]">{hint}</p>
      )}
    </div>
  );
}
