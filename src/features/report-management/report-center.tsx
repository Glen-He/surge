"use client";

import { uploadErrorCopy } from "@/features/reports/upload/upload-errors";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CopyIconButton } from "@/shared/ui/copy-feedback-button";
import {
  IconClose,
  IconEdit,
  IconPlus,
  IconSearch,
  IconShare,
  IconTrash,
} from "@/shared/ui/icons";
import { Modal } from "@/shared/ui/modal/modal";
import { ShareModal } from "@/features/sharing/share-modal";
import { ReportCardLink } from "@/features/reports/report-card-link";
import {
  SortableReportList,
  type SortableReportCardOptions,
} from "@/features/report-management/board/report-sortable-list";
import { OtpCodeInput } from "@/features/auth/otp-code-input";
import type { ReportCardView as Report } from "@/features/reports/data/report-cards";

// 搜索工具栏：居中；即时过滤（Spotlight 式，输入停顿 300ms 自动生效），
// 回车立即提交；叉叉清除搜索
export function Toolbar({ onSearch }: { onSearch: (q: string) => void }) {
  const [draft, setDraft] = useState("");
  const searchRef = useRef(onSearch);
  useEffect(() => {
    searchRef.current = onSearch;
  }, [onSearch]);

  // 防抖即时搜索：数据全在客户端，300ms 停顿后自动过滤
  useEffect(() => {
    const t = setTimeout(() => searchRef.current(draft.trim()), 300);
    return () => clearTimeout(t);
  }, [draft]);

  function submit() {
    searchRef.current(draft.trim());
  }

  function clear() {
    setDraft("");
    searchRef.current("");
  }

  return (
    <div className="flex justify-center">
      {/* 工具区 = 搜索框 + 16px 间距 + 新建按钮(52px)，整体居中凝聚 */}
      <div className="flex w-[604px] max-w-full items-center gap-4">
        <div className="relative min-w-0 flex-1">
          <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-[var(--icon-muted)]" />
          <input
            type="text"
            placeholder="搜索标题、标签、简介、日期…"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") submit();
            }}
            autoComplete="off"
            className="h-[50px] w-full rounded-full border border-[var(--border)] bg-[var(--surface)] pl-10 pr-10 type-input text-[var(--text-primary)] outline-none transition-colors focus:border-[var(--accent)]"
          />
          {draft !== "" && (
            <button
              type="button"
              aria-label="清除搜索"
              onClick={clear}
              className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[var(--icon-muted)] transition-colors hover:bg-[var(--control-hover)] hover:text-[var(--text-primary)]"
            >
              <IconClose className="h-[15px] w-[15px]" />
            </button>
          )}
        </div>
        <NewProjectButton />
      </div>
    </div>
  );
}

// 新建项目圆形按钮：52px 苹果黑圆白＋（SVG 双线 24px stroke 2.5），
// hover 放大 1.03 + ＋ 旋转 90° + 轻阴影（200ms ease-out），按压缩到 0.96；
// 胶囊 Tooltip 在按钮下方（白底深字 + 细边框轻阴影），延迟 60ms 滤掉
// 快速划过、随后 150ms 淡入；移出立即消失
function NewProjectButton() {
  return (
    <div className="group/new relative shrink-0">
      <Link
        href="/new-report"
        aria-label="新建项目"
        className="flex h-[52px] w-[52px] cursor-pointer items-center justify-center rounded-full bg-[var(--text-primary)] text-[var(--text-on-fill)] shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition-[transform,box-shadow] duration-200 ease-out hover:scale-[1.03] hover:shadow-[0_6px_16px_rgba(0,0,0,0.16)] active:scale-[0.96]"
      >
        <IconPlus className="h-6 w-6 transition-transform duration-200 ease-out group-hover/new:rotate-90" />
      </Link>
      <span className="pointer-events-none absolute left-1/2 top-full mt-2.5 -translate-x-1/2 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 type-badge text-[var(--text-primary)] shadow-[0_4px_12px_rgba(0,0,0,0.08)] opacity-0 transition-opacity duration-150 group-hover/new:opacity-100 group-hover/new:delay-[60ms]">
        新建项目
      </span>
    </div>
  );
}

function ShareIcon({ r }: { r: Report }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        draggable={false}
        onClick={() => setOpen(true)}
        aria-label={`分享 ${r.title}`}
        className="absolute right-14 bottom-4 z-[var(--z-card-action)] flex h-8 w-8 translate-y-1 items-center justify-center rounded-full text-[var(--icon-muted)] opacity-0 transition-all hover:bg-[var(--control-hover)] hover:text-[var(--text-primary)] focus-visible:translate-y-0 focus-visible:opacity-100 group-hover/report-card:translate-y-0 group-hover/report-card:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 max-sm:translate-y-0 max-sm:opacity-100"
      >
        <IconShare className="h-[15px] w-[15px]" />
      </button>
      <ShareModal open={open} onClose={() => setOpen(false)} slug={r.slug} title={r.title} />
    </>
  );
}

// 删除确认弹窗：输入弹窗内展示的随机 6 位数字才可执行（高破坏性操作的强确认）
function DeleteIcon({ r }: { r: Report }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  // 输入与本次随机码完全一致才放开删除按钮
  const confirmed = typed === code && code !== "";

  // 打开弹窗时生成新的 6 位随机码并清空上次输入
  function showModal() {
    setCode(String(Math.floor(100000 + Math.random() * 900000)));
    setTyped("");
    setError("");
    setOpen(true);
  }

  async function remove() {
    if (deleting || !confirmed) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/reports/${r.slug}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error ?? uploadErrorCopy("DELETE_FAILED"));
        return;
      }
      setOpen(false);
      router.refresh();
    } catch {
      setError("网络异常，请重试");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <button
        type="button"
        draggable={false}
        onClick={showModal}
        aria-label={`删除 ${r.title}`}
        className="absolute right-24 bottom-4 z-[var(--z-card-action)] flex h-8 w-8 translate-y-1 items-center justify-center rounded-full text-[var(--icon-muted)] opacity-0 transition-all hover:bg-[var(--danger-soft)] hover:text-[var(--danger-text)] focus-visible:translate-y-0 focus-visible:opacity-100 group-hover/report-card:translate-y-0 group-hover/report-card:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 max-sm:translate-y-0 max-sm:opacity-100"
      >
        <IconTrash className="h-[15px] w-[15px]" />
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="删除项目"
        busy={deleting}
      >
        <p className="type-body text-[var(--text-primary)]">
          即将删除 <span className="font-semibold">{r.title}</span>{" "}
          及其全部报告文件，面板入口和分享链接同时失效。此操作不可恢复。
        </p>
        <p className="mt-4 type-caption text-[var(--text-secondary)]">
          请输入验证码{" "}
          <span className="inline-flex items-center font-semibold tabular-nums text-[var(--text-primary)]">
            {code}
            <CopyIconButton
              text={code}
              label="复制验证码"
              copiedLabel="验证码已复制"
              onCopyError={() => setError("复制失败，请稍后重试")}
            />
          </span>{" "}
          以确认删除：
        </p>
        <OtpCodeInput
          value={typed}
          onValueChange={(value) => {
            setTyped(value);
            setError("");
          }}
          placeholder="输入上方 6 位验证码"
          autoComplete="off"
          aria-label="删除项目验证码"
          className="mt-2 h-[40px] w-full rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface)] px-3 type-input tabular-nums tracking-[0.2em] text-[var(--text-primary)] outline-none transition-colors placeholder:tracking-normal focus:border-[var(--accent)]"
        />
        {/* 错误行固定占位，避免出现时布局跳动 */}
        <p className="mt-2 h-[var(--line-height-caption)] type-caption text-[var(--danger-text)]">{error}</p>
        <div className="mt-3 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={() => setOpen(false)}
            disabled={deleting}
            className="btn-secondary"
          >
            取消
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={!confirmed || deleting}
            className="btn-danger"
          >
            {deleting ? "删除中…" : "删除"}
          </button>
        </div>
      </Modal>
    </>
  );
}

function ReportCard({
  r,
  activeSession,
  canDrag,
  dragActivatorRef,
  suppressHover,
}: {
  r: Report;
} & Pick<
  SortableReportCardOptions,
  | "activeSession"
  | "canDrag"
  | "dragActivatorRef"
  | "suppressHover"
>) {
  const hoverEnabled = !activeSession && !suppressHover;
  return (
    <div
      className={`${hoverEnabled ? "group/report-card" : ""} report-card-touch-shell relative transition-transform duration-200 motion-reduce:transition-none ${
        hoverEnabled ? "hover:-translate-y-0.5" : ""
      }`}
    >
      <ReportCardLink
        report={r}
        href={`/view/${r.slug}`}
        draggable={canDrag}
        dragActivatorRef={dragActivatorRef}
      />
      {/* 源码顺序 = Tab 顺序，刻意与视觉从左到右一致（删除 → 分享 → 编辑） */}
      <DeleteIcon r={r} />
      <ShareIcon r={r} />
      <Link
        href={`/edit/${r.slug}`}
        draggable={false}
        aria-label={`编辑 ${r.title}`}
        className="absolute bottom-4 right-4 z-[var(--z-card-action)] flex h-8 w-8 translate-y-1 items-center justify-center rounded-full text-[var(--icon-muted)] opacity-0 transition-all hover:bg-[var(--control-hover)] hover:text-[var(--text-primary)] focus-visible:translate-y-0 focus-visible:opacity-100 group-hover/report-card:translate-y-0 group-hover/report-card:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100 max-sm:translate-y-0 max-sm:opacity-100"
      >
        <IconEdit className="h-[15px] w-[15px]" />
      </Link>
    </div>
  );
}

// 数据区组件：日期倒序；同一天内支持手动排序，也可跨日期拖动并自动改日期。
export function ReportList({
  reports,
  q,
}: {
  reports: Report[];
  q: string;
}): ReactNode {
  const identity = reports
    .map((report, index) => `${index}:${report.slug}:${report.date}`)
    .join("\0");
  return (
    <SortableReportList
      key={identity}
      reports={reports}
      q={q}
      renderCard={(report, options) => (
        <ReportCard key={report.slug} r={report} {...options} />
      )}
    />
  );
}
