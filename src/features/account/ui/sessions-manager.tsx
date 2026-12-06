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
      <div className="settings-stack">
        {/* ── 当前设备：统一 68px 行高 + 裸线形图标 + 当前设备徽标 + 等宽危险胶囊 ── */}
        {currentSession && currentDevice && (
          <section>
            <h2 className="settings-group-title">当前设备</h2>
            <div className="settings-card">
              <article className="settings-row">
                <div className="settings-row-lead">
                  <span
                    className="settings-device-icon"
                    data-current="true"
                    aria-hidden="true"
                  >
                    {currentDevice.mobile ? (
                      <IconSmartphone className="h-5 w-5" />
                    ) : (
                      <IconMonitor className="h-5 w-5" />
                    )}
                  </span>
                  <div className="settings-row-copy">
                    <div className="settings-row-title-line">
                      <h3 className="settings-row-title truncate">
                        {currentDevice.label}
                      </h3>
                      <span
                        className="settings-status-badge"
                        data-tone="accent"
                      >
                        当前设备
                      </span>
                    </div>
                    <p className="settings-row-desc tabular-nums">
                      <span className="truncate">
                        最近活跃 {formatActivity(currentSession.updatedAt)}
                        {currentSession.ipAddress
                          ? ` · ${currentSession.ipAddress}`
                          : ""}
                      </span>
                    </p>
                  </div>
                </div>
                <div className="settings-row-control">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setError("");
                      setPending({ kind: "current" });
                    }}
                    className="btn-pill-danger"
                  >
                    退出登录
                  </button>
                </div>
              </article>
            </div>
          </section>
        )}

        {/* ── 其他设备：内缩细线分行；批量「全部退出」用实心红胶囊强调高危影响并右沿对齐 ── */}
        <section>
          <div className="settings-group-header">
            <h2 className="settings-group-title tabular-nums">
              {otherSessions.length > 0
                ? `其他设备 · 共 ${otherSessions.length} 个会话`
                : "其他设备"}
            </h2>
            {otherSessions.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setError("");
                  setPending({ kind: "others", count: otherSessions.length });
                }}
                className="btn-pill-danger-solid"
              >
                全部退出
              </button>
            )}
          </div>

          {otherSessions.length === 0 ? (
            <div className="settings-card px-6 py-12 text-center">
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
            <div className="settings-card">
              {otherSessions.map((session) => {
                const device = describeUserAgent(session.userAgent);
                return (
                  <article key={session.id} className="settings-row">
                    <div className="settings-row-lead">
                      <span className="settings-device-icon" aria-hidden="true">
                        {device.mobile ? (
                          <IconSmartphone className="h-5 w-5" />
                        ) : (
                          <IconMonitor className="h-5 w-5" />
                        )}
                      </span>
                      <div className="settings-row-copy">
                        <h3 className="settings-row-title truncate">
                          {device.label}
                        </h3>
                        <p className="settings-row-desc tabular-nums">
                          <span className="truncate">
                            最近活跃 {formatActivity(session.updatedAt)}
                            {session.ipAddress ? ` · ${session.ipAddress}` : ""}
                          </span>
                        </p>
                      </div>
                    </div>
                    <div className="settings-row-control">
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
                        className="btn-pill-danger"
                      >
                        退出
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>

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
