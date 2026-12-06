"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CopyIconButton } from "@/shared/ui/copy-feedback-button";
import { IconDocument } from "@/shared/ui/icons";
import { Modal } from "@/shared/ui/modal/modal";
import { OtpCodeInput } from "@/features/auth/otp-code-input";
import {
  formatStoragePercent,
  formatStorageSize,
  storageUsageLevel,
  storageUsagePercent,
} from "@/features/account/storage-format";

export type StorageReportItem = {
  id: string;
  slug: string;
  title: string;
  date: string;
  tag: string;
  sizeBytes: number;
};

type SortMode = "size" | "date";

function generateConfirmCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0]! % 900000));
}

export function StorageManager({
  initialItems,
  maxBytes,
  maxProjectBytes,
  maxZipBytes,
}: {
  initialItems: StorageReportItem[];
  maxBytes: number;
  maxProjectBytes: number;
  maxZipBytes: number;
}) {
  const router = useRouter();
  const [items, setItems] = useState<StorageReportItem[]>(initialItems);
  const [sortMode, setSortMode] = useState<SortMode>("size");
  const [pending, setPending] = useState<StorageReportItem | null>(null);
  const [code, setCode] = useState("");
  const [typed, setTyped] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const usedBytes = useMemo(
    () => items.reduce((sum, item) => sum + item.sizeBytes, 0),
    [items],
  );
  const remainingBytes = Math.max(0, maxBytes - usedBytes);
  const usagePct = storageUsagePercent(usedBytes, maxBytes);
  const usagePctLabel = formatStoragePercent(usedBytes, maxBytes);
  const usageLevel = storageUsageLevel(usedBytes, maxBytes);

  const sortedItems = useMemo(() => {
    const next = [...items];
    if (sortMode === "size") {
      next.sort(
        (a, b) => b.sizeBytes - a.sizeBytes || b.date.localeCompare(a.date),
      );
    } else {
      next.sort(
        (a, b) => b.date.localeCompare(a.date) || b.sizeBytes - a.sizeBytes,
      );
    }
    return next;
  }, [items, sortMode]);

  const confirmed = pending !== null && typed === code && code !== "";

  function openDelete(item: StorageReportItem) {
    setCode(generateConfirmCode());
    setTyped("");
    setError("");
    setPending(item);
  }

  function closeDelete() {
    if (deleting) return;
    setPending(null);
    setTyped("");
    setError("");
  }

  async function confirmDelete() {
    if (!pending || !confirmed || deleting) return;
    setDeleting(true);
    setError("");
    try {
      const response = await fetch(
        `/api/reports/${encodeURIComponent(pending.slug)}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        setError(data?.error ?? "删除失败，请稍后重试");
        return;
      }
      const deletedSlug = pending.slug;
      setItems((current) =>
        current.filter((item) => item.slug !== deletedSlug),
      );
      setPending(null);
      setTyped("");
      router.refresh();
    } catch {
      setError("网络异常，请重试");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="settings-stack">
        {/* ── 板块 1：空间概览（用量、进度条与配额边界）── */}
        <section>
          <h2 className="settings-group-title">空间概览</h2>
          <div className="settings-card px-6 py-5">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <p className="tabular-nums">
                <span className="type-section-title text-[var(--text-primary)]">
                  {formatStorageSize(usedBytes)}
                </span>
                <span className="ml-1.5 type-body text-[var(--text-secondary)]">
                  / {formatStorageSize(maxBytes)}
                </span>
              </p>
              <p className="type-caption tabular-nums text-[var(--text-secondary)]">
                已用 {usagePctLabel} · 剩余 {formatStorageSize(remainingBytes)}
              </p>
            </div>

            <div
              className="storage-bar mt-3.5"
              role="progressbar"
              aria-label="存储空间用量"
              aria-valuenow={Math.round(usagePct)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="storage-bar-fill"
                data-level={usageLevel}
                style={{
                  width: `${usedBytes > 0 ? Math.max(1.5, usagePct) : 0}%`,
                }}
              />
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 type-caption tabular-nums text-[var(--text-secondary)]">
              <span>共 {items.length} 份汇报</span>
              <span>
                单项目上限 {formatStorageSize(maxProjectBytes)} · 单次压缩包上限{" "}
                {formatStorageSize(maxZipBytes)}
              </span>
            </div>
          </div>
        </section>

        {/* ── 板块 2：空间占用明细（支持按大小 / 日期切换并直接删除释放空间）── */}
        <section>
          <div className="settings-group-header settings-group-header-flush">
            <h2 className="settings-group-title">空间占用明细</h2>
            {items.length > 1 && (
              <div
                className="storage-sort-track"
                role="group"
                aria-label="排序方式"
              >
                <button
                  type="button"
                  aria-pressed={sortMode === "size"}
                  onClick={() => setSortMode("size")}
                  className="storage-sort-btn"
                >
                  按占用大小
                </button>
                <button
                  type="button"
                  aria-pressed={sortMode === "date"}
                  onClick={() => setSortMode("date")}
                  className="storage-sort-btn"
                >
                  按日期
                </button>
              </div>
            )}
          </div>

          {sortedItems.length === 0 ? (
            <div className="settings-card px-6 py-12 text-center">
              <IconDocument
                strokeWidth={1.5}
                className="mx-auto h-10 w-10 text-[var(--icon-muted)]"
              />
              <p className="mt-3 type-subtitle text-[var(--text-primary)]">
                暂无已发布的汇报
              </p>
              <p className="mt-1 type-caption text-[var(--text-secondary)]">
                当前存储空间完全空闲，可随时新建并上传汇报项目
              </p>
              <div className="mt-5">
                <Link href="/new-report" className="btn-pill-primary">
                  新建项目
                </Link>
              </div>
            </div>
          ) : (
            <div className="settings-card">
              {sortedItems.map((item) => (
                <article key={item.id} className="settings-row">
                  <div className="settings-row-copy">
                    <div className="settings-row-title-line">
                      <Link
                        href={`/view/${item.slug}`}
                        className="settings-row-title truncate transition-colors hover:text-[var(--accent-text)]"
                      >
                        {item.title}
                      </Link>
                    </div>
                    <p className="settings-row-desc tabular-nums">
                      <span className="truncate">
                        {item.date}
                        {item.tag ? ` · ${item.tag}` : ""}
                      </span>
                    </p>
                  </div>

                  <div className="settings-row-control">
                    <span className="mr-2 type-caption tabular-nums text-[var(--text-secondary)]">
                      {formatStorageSize(item.sizeBytes)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openDelete(item)}
                      className="btn-pill-danger"
                    >
                      删除
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* 高危删除项目强确认弹窗：与工作台卡片删除保持同一 6 位验证码契约 */}
      <Modal
        open={pending !== null}
        onClose={closeDelete}
        title="删除项目"
        busy={deleting}
      >
        {pending && (
          <>
            <p className="type-body text-[var(--text-primary)]">
              即将删除{" "}
              <span className="font-semibold">「{pending.title}」</span>
              （释放{" "}
              <span className="tabular-nums">
                {formatStorageSize(pending.sizeBytes)}
              </span>
              ），全部报告文件、面板入口和分享链接将同时失效。此操作不可恢复。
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
            <p
              role="alert"
              className="mt-2 h-[var(--line-height-caption)] type-caption text-[var(--danger-text)]"
            >
              {error}
            </p>
            <div className="modal-actions">
              <button
                type="button"
                onClick={closeDelete}
                disabled={deleting}
                className="btn-secondary"
              >
                取消
              </button>
              <button
                type="button"
                onClick={() => void confirmDelete()}
                disabled={!confirmed || deleting}
                className="btn-danger"
              >
                {deleting ? "删除中…" : "删除"}
              </button>
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
