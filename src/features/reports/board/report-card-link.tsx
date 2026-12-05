import Link from "next/link";
import type { ReportCardView } from "@/features/reports/data/report-cards";
import { tagTextColor } from "@/features/reports/tag-colors";

/** 纯展示卡片：属主页和公开分享面板共用，公开端不会带入任何管理操作。 */
export function ReportCardLink({
  report,
  href,
  draggable = false,
  dragActivatorRef,
  prefetch,
}: {
  report: ReportCardView;
  href: string;
  draggable?: boolean;
  dragActivatorRef?: (element: HTMLElement | null) => void;
  prefetch?: boolean;
}) {
  return (
    <Link
      ref={dragActivatorRef}
      href={href}
      prefetch={prefetch}
      target={report.displayMode === "bare" ? "_blank" : undefined}
      rel={report.displayMode === "bare" ? "noopener noreferrer" : undefined}
      draggable={false}
      role={draggable ? "link" : undefined}
      aria-roledescription={draggable ? "可排序项目" : undefined}
      className={`flex h-[208px] flex-col justify-between overflow-hidden rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] transition-[box-shadow] duration-200 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover/report-card:shadow-[var(--shadow-card-hover)] ${
        draggable
          ? "report-card-touch-activator cursor-grab active:cursor-grabbing"
          : ""
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span
            className="rounded-full px-3 py-0.5 type-badge"
            style={{
              backgroundColor: report.tagColor,
              color: tagTextColor(report.tagColor),
            }}
          >
            {report.tag}
          </span>
          {report.displayMode === "bare" && (
            <span className="ml-auto rounded-full bg-[var(--accent-soft)] px-2 py-0.5 type-badge text-[var(--accent-text)]">网页</span>
          )}
          <span className="whitespace-nowrap type-caption text-[var(--text-secondary)] tabular-nums">
            {report.date}
          </span>
        </div>
        <h2 className="mt-2.5 line-clamp-2 type-card-title tracking-tight text-[var(--text-primary)]">
          {report.title}
        </h2>
        <p className="mt-1.5 line-clamp-3 type-caption text-[var(--text-secondary)]">
          {report.desc}
        </p>
      </div>
      <div className="mt-2 translate-y-1 type-control-sm text-[var(--accent-text)] opacity-0 transition-all group-hover/report-card:translate-y-0 group-hover/report-card:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 max-sm:translate-y-0 max-sm:opacity-100">
        {report.displayMode === "bare" ? "查看网页" : "查看报告"}
      </div>
    </Link>
  );
}
