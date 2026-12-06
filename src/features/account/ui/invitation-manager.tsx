"use client";

import { useState } from "react";
import { CopyPillButton } from "@/shared/ui/copy-feedback-button";
import { Modal } from "@/shared/ui/modal/modal";
import { inviteLinkFragment } from "@/features/auth/invite-link";
import type { InviteSummary } from "@/features/auth/registration-invites";

// 独立邀请注册与活动页（/account/invitations）：一步直达管理邀请码（生成 / 复制 / 更换 / 撤销），
// 同时承载累计邀请统计与后续邀请活动/奖励区块。
export function InvitationManager({
  initialInvite,
  initialError = "",
}: {
  initialInvite: InviteSummary | null;
  initialError?: string;
}) {
  const [invite, setInvite] = useState<InviteSummary | null>(initialInvite);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);

  const active = !!invite && !invite.disabledAt;

  async function mutate(method: "POST" | "PATCH") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/invites", { method });
      const data = (await response.json().catch(() => null)) as
        | { invite?: InviteSummary; error?: string }
        | null;
      if (!response.ok || !data?.invite) {
        setError(data?.error ?? "邀请码生成失败，请重试");
        return;
      }
      setInvite(data.invite);
    } catch {
      setError("网络异常，邀请码未更新");
    } finally {
      setBusy(false);
    }
  }

  async function revoke() {
    if (busy || !invite) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/invites", {
        method: "DELETE",
      });
      const data = (await response.json().catch(() => null)) as
        | { invite?: InviteSummary | null; error?: string }
        | null;
      if (!response.ok) {
        setError(data?.error ?? "邀请码撤销失败，请重试");
        return;
      }
      setInvite((current) =>
        data?.invite !== undefined
          ? data.invite
          : current
            ? { ...current, code: null, disabledAt: new Date().toISOString() }
            : null,
      );
      setConfirmRevoke(false);
    } catch {
      setError("网络异常，邀请码未撤销");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="settings-stack">
        {/* ── 板块 1：我的邀请码（生成 / 复制链接 / 更换 / 撤销）── */}
        <section>
          <h2 className="settings-group-title">邀请码</h2>
          <div className="settings-card">
            {active ? (
              <>
                <div className="settings-row">
                  <div className="settings-row-copy">
                    <div className="settings-row-title-line">
                      <h3 className="settings-row-title">专属邀请码</h3>
                      <span
                        className="settings-status-badge"
                        data-tone="success"
                      >
                        正常使用
                      </span>
                    </div>
                    <p className="settings-row-desc">
                      <code className="font-mono tracking-[0.08em] text-[var(--text-primary)]">
                        {invite.code ?? "邀请码不可读取"}
                      </code>
                    </p>
                  </div>
                  <div className="settings-row-control">
                    {invite.code && (
                      <CopyPillButton
                        key={invite.code}
                        text={() =>
                          `${window.location.origin}/#${inviteLinkFragment(invite.code!)}`
                        }
                        label="复制链接"
                        copiedLabel="已复制"
                        onCopyError={() => setError("复制失败，请稍后重试")}
                        className="btn-pill"
                      />
                    )}
                  </div>
                </div>

                <div className="settings-row">
                  <div className="settings-row-copy">
                    <h3 className="settings-row-title">更换邀请码</h3>
                    <p className="settings-row-desc">
                      更换后旧邀请码与已发出的邀请链接将立即失效
                    </p>
                  </div>
                  <div className="settings-row-control">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void mutate("PATCH")}
                      className="btn-pill"
                    >
                      {busy ? "处理中…" : "更换"}
                    </button>
                  </div>
                </div>

                <div className="settings-row">
                  <div className="settings-row-copy">
                    <h3 className="settings-row-title">撤销邀请码</h3>
                    <p className="settings-row-desc">
                      撤销后已注册人数继续保留，可随时重新生成
                    </p>
                  </div>
                  <div className="settings-row-control">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setError("");
                        setConfirmRevoke(true);
                      }}
                      className="btn-pill-danger"
                    >
                      撤销
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="settings-row">
                <div className="settings-row-copy">
                  <h3 className="settings-row-title">专属邀请码</h3>
                  <p className="settings-row-desc">
                    {invite
                      ? "当前邀请码已撤销，重新生成后旧链接仍保持失效"
                      : "尚未生成邀请码，生成后可复制邀请链接分享给他人注册"}
                  </p>
                </div>
                <div className="settings-row-control">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void mutate(invite ? "PATCH" : "POST")}
                    className="btn-pill"
                  >
                    {busy ? "生成中…" : invite ? "重新生成" : "生成"}
                  </button>
                </div>
              </div>
            )}
          </div>
          {error && (
            <p
              role="alert"
              className="mt-2 pl-1 type-caption text-[var(--danger-text)]"
            >
              {error}
            </p>
          )}
        </section>

        {/* ── 板块 2：邀请统计 ── */}
        <section>
          <h2 className="settings-group-title">邀请统计</h2>
          <div className="settings-card">
            <div className="settings-row">
              <div className="settings-row-copy">
                <h3 className="settings-row-title">累计邀请人数</h3>
                <p className="settings-row-desc">
                  更换或撤销邀请码不会清除历史统计
                </p>
              </div>
              <div className="settings-row-control">
                <span className="type-label tabular-nums text-[var(--text-primary)]">
                  {invite?.useCount ?? 0} 人
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ── 板块 3：活动与奖励（为后续邀请激励活动预留清晰落位）── */}
        <section>
          <h2 className="settings-group-title">活动与奖励</h2>
          <div className="settings-card">
            <div className="settings-row">
              <div className="settings-row-copy">
                <h3 className="settings-row-title">邀请活动奖励</h3>
                <p className="settings-row-desc">
                  当前暂未开放活动奖励；已累计人数会长期保留，后续开放活动时自动计入。
                </p>
              </div>
              <div className="settings-row-control">
                <span className="type-caption text-[var(--text-secondary)]">
                  暂未开放
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <Modal
        open={confirmRevoke}
        onClose={() => {
          if (busy) return;
          setConfirmRevoke(false);
          setError("");
        }}
        title="撤销邀请码？"
        busy={busy}
      >
        <p className="type-body text-[var(--text-secondary)]">
          撤销后当前邀请码与已发出的邀请链接将立即失效，已注册人数会继续保留。之后可随时重新生成。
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
              setConfirmRevoke(false);
              setError("");
            }}
            className="btn-secondary"
          >
            取消
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void revoke()}
            className="btn-danger"
          >
            {busy ? "撤销中…" : "确认撤销"}
          </button>
        </div>
      </Modal>
    </>
  );
}
