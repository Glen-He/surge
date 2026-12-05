"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/shared/ui/modal/modal";
import { IconMonitor, IconSmartphone } from "@/shared/ui/icons";
import type { AccountSessionSummary } from "@/features/account/account-sessions";
import { clearGuestClientState } from "@/features/auth/guest/guest-session-client";

type PendingAction =
  | { kind: "single"; sessionId: string; label: string }
  | { kind: "others"; count: number }
  | { kind: "current" };

function describeUserAgent(userAgent: string | null) {
  const ua = userAgent ?? "";
  const mobile = /Android|iPhone|iPad|Mobile/i.test(ua);
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /CriOS\//.test(ua)
      ? "Chrome"
      : /FxiOS\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Firefox\//.test(ua)
            ? "Firefox"
            : /Safari\//.test(ua)
              ? "Safari"
              : null;
  const system = /iPad/.test(ua)
    ? "iPadOS"
    : /iPhone/.test(ua)
      ? "iOS"
      : /Android/.test(ua)
        ? "Android"
        : /Windows/.test(ua)
          ? "Windows"
          : /Macintosh|Mac OS X/.test(ua)
            ? "macOS"
            : /Linux/.test(ua)
              ? "Linux"
              : null;

  const label =
    browser && system
      ? `${browser} · ${system}`
      : browser ?? system ?? "未知设备";

  return { label, mobile };
}

const dateParts = new Intl.DateTimeFormat("zh-CN", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

function formatActivity(value: string) {
  const parts = dateParts.formatToParts(new Date(value));
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")} ${get("hour")}:${get("minute")}`;
}

export function SessionsManager({
  initialSessions,
}: {
  initialSessions: AccountSessionSummary[];
}) {
  const router = useRouter();
  const [sessions, setSessions] = useState(initialSessions);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const currentSession = sessions.find((session) => session.current) ?? null;
  const otherSessions = sessions.filter((session) => !session.current);
  const currentDevice = currentSession
    ? describeUserAgent(currentSession.userAgent)
    : null;

  async function confirmAction() {
    if (!pending || busy) return;
    setBusy(true);
    setError("");
    try {
      const endpoint =
        pending.kind === "current"
          ? "/api/auth/end-session"
          : pending.kind === "others"
            ? "/api/account/sessions/others"
            : `/api/account/sessions/${encodeURIComponent(pending.sessionId)}`;
      const response = await fetch(endpoint, {
        method: pending.kind === "current" ? "POST" : "DELETE",
      });
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      if (!response.ok) {
        setError(data?.error ?? "操作失败，请重试");
        return;
      }

      if (pending.kind === "current") {
        clearGuestClientState();
        router.push("/");
        router.refresh();
        return;
      }
      if (pending.kind === "others") {
        setSessions((current) => current.filter((session) => session.current));
      } else {
        setSessions((current) =>
          current.filter((session) => session.id !== pending.sessionId),
        );
      }
      setPending(null);
      router.refresh();
    } catch {
      setError("网络异常，请重试");
    } finally {
      setBusy(false);
    }
  }

  const modalTitle =
    pending?.kind === "current"
      ? "退出当前设备？"
      : pending?.kind === "others"
        ? "退出全部其他设备？"
        : "退出这台设备？";
  const modalDescription =
    pending?.kind === "current"
      ? "退出后，本台设备需要重新登录才能继续使用该账号。"
      : pending?.kind === "others"
        ? `将退出另外 ${pending.count} 个活跃会话，当前设备保持登录。`
        : pending?.kind === "single"
          ? `退出后，「${pending.label}」将需要重新登录，当前设备不受影响。`
          : "";

  return (
    <>
      {/* ── 当前设备：独立置顶锚点卡，避免误退出并建立清晰层次 ── */}
      {currentSession && currentDevice && (
        <section className="mb-12">
          <h2 className="mb-4 type-section-title tracking-[-0.01em] text-[var(--text-primary)]">
            当前设备
          </h2>
          <article className="flex flex-wrap items-center gap-4 rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-[22px] py-6 shadow-[var(--shadow-card)] md:px-[30px]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--accent-soft)] text-[var(--accent-text)]">
              {currentDevice.mobile ? (
                <IconSmartphone className="h-5 w-5" />
              ) : (
                <IconMonitor className="h-5 w-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="truncate type-card-title text-[var(--text-primary)]">
                {currentDevice.label}
              </h3>
              <p className="mt-1 truncate type-caption tabular-nums text-[var(--text-secondary)]">
                最近活跃 {formatActivity(currentSession.updatedAt)}
                {currentSession.ipAddress ? ` · ${currentSession.ipAddress}` : ""}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError("");
                setPending({ kind: "current" });
              }}
              className="btn-action-danger shrink-0 disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]"
            >
              退出登录
            </button>
          </article>
        </section>
      )}

      {/* ── 其他设备：单张白卡内以细分割线分行，去冗余时间 ── */}
      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex items-baseline gap-2.5">
            <h2 className="type-section-title tracking-[-0.01em] text-[var(--text-primary)]">
              其他设备
            </h2>
            <span className="type-caption tabular-nums text-[var(--text-secondary)]">
              {otherSessions.length > 0 ? `共 ${otherSessions.length} 个会话` : "暂无"}
            </span>
          </div>
          {otherSessions.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setError("");
                setPending({ kind: "others", count: otherSessions.length });
              }}
              className="btn-action-danger shrink-0 disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]"
            >
              退出全部其他设备
            </button>
          )}
        </div>

        {otherSessions.length === 0 ? (
          <div className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-6 py-12 text-center shadow-[var(--shadow-card)]">
            <IconMonitor
              strokeWidth={1.5}
              className="mx-auto h-10 w-10 text-[var(--icon-muted)]"
            />
            <p className="mt-3 type-subtitle text-[var(--text-primary)]">
              暂无其他活跃设备
            </p>
            <p className="mt-1 type-caption text-[var(--text-secondary)]">
              当前账号仅在本台设备保持登录
            </p>
          </div>
        ) : (
          <div className="rounded-[var(--radius-xl)] border border-[var(--border-subtle)] bg-[var(--surface)] px-[22px] shadow-[var(--shadow-card)] md:px-[30px]">
            {otherSessions.map((session, index) => {
              const device = describeUserAgent(session.userAgent);
              return (
                <article
                  key={session.id}
                  className={`flex items-center gap-3.5 py-4 ${
                    index > 0 ? "border-t border-[var(--border-subtle)]" : ""
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--control-bg)] text-[var(--text-primary)]">
                    {device.mobile ? (
                      <IconSmartphone className="h-[19px] w-[19px]" />
                    ) : (
                      <IconMonitor className="h-[19px] w-[19px]" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate type-subtitle text-[var(--text-primary)]">
                      {device.label}
                    </h3>
                    <p className="mt-0.5 truncate type-caption tabular-nums text-[var(--text-secondary)]">
                      最近活跃 {formatActivity(session.updatedAt)}
                      {session.ipAddress ? ` · ${session.ipAddress}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setError("");
                      setPending({
                        kind: "single",
                        sessionId: session.id,
                        label: device.label,
                      });
                    }}
                    className="btn-action-danger shrink-0 disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]"
                  >
                    退出
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <Modal
        open={pending !== null}
        onClose={() => {
          if (busy) return;
          setPending(null);
          setError("");
        }}
        title={modalTitle}
        busy={busy}
      >
        <p className="type-body text-[var(--text-secondary)]">
          {modalDescription}
        </p>
        <p
          role="alert"
          className="mt-2 min-h-[var(--line-height-caption)] type-caption text-[var(--danger-text)]"
        >
          {error || null}
        </p>
        <div className="modal-actions">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setPending(null);
              setError("");
            }}
            className="btn-secondary"
          >
            取消
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void confirmAction()}
            className="btn-danger"
          >
            {busy ? "退出中…" : "确认退出"}
          </button>
        </div>
      </Modal>
    </>
  );
}
