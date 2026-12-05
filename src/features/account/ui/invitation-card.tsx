"use client";

import { useState } from "react";
import Link from "next/link";
import { CardHead } from "@/shared/ui/card-head";
import { CopyIconButton } from "@/shared/ui/copy-feedback-button";
import { IconGift, IconInfo } from "@/shared/ui/icons";
import { Modal } from "@/shared/ui/modal/modal";
import { inviteLinkFragment } from "@/features/auth/invite-link";
import type { InviteSummary } from "@/features/auth/registration-invites";

const ICON_INVITE = <IconGift className="h-[19px] w-[19px]" />;
const ICON_INFO = <IconInfo className="h-[15px] w-[15px]" />;

// 邀请码由账号页在服务端取好传入，首屏直接渲染，不出现"加载中→跳变"
export function InvitationCard({
  isGuest,
  initialInvite,
  initialError = "",
}: {
  isGuest: boolean;
  initialInvite: InviteSummary | null;
  initialError?: string;
}) {
  const [invite, setInvite] = useState<InviteSummary | null>(initialInvite);
  const [busy, setBusy] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [error, setError] = useState(initialError);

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
      setError("网络异常，邀请码未生成");
    } finally {
      setBusy(false);
    }
  }

  async function revoke() {
    if (busy || !invite || invite.disabledAt) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/invites", { method: "DELETE" });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        setError(data?.error ?? "邀请码撤销失败，请重试");
        return;
      }
      setInvite({ ...invite, disabledAt: new Date().toISOString() });
      setConfirmRevoke(false);
    } catch {
      setError("网络异常，邀请码未撤销");
    } finally {
      setBusy(false);
    }
  }

  const active = !!invite && !invite.disabledAt;

  return (
    <section className="account-card">
      <CardHead
        icon={ICON_INVITE}
        title="邀请注册"
        extra={
          !isGuest ? (
            <Link
              href="/account/invitations"
              aria-label="查看邀请详情"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--icon-muted)] transition-colors hover:bg-[var(--control-bg)] hover:text-[var(--accent)]"
            >
              {ICON_INFO}
            </Link>
          ) : undefined
        }
      />
      <div className="card-main shifted">
        {isGuest ? (
          <p className="type-body text-[var(--text-secondary)]">
            游客模式不支持邀请用户，注册正式账号后可用
          </p>
        ) : active ? (
          <div>
            <div className="account-value-row flex min-w-0 items-center">
              <code className="type-value tracking-[0.14em] text-[var(--text-primary)]">
                {invite.code ?? "邀请码不可读取"}
              </code>
              {invite.code && (
                <CopyIconButton
                  key={invite.code}
                  text={() =>
                    `${window.location.origin}/#${inviteLinkFragment(invite.code!)}`
                  }
                  label="复制邀请链接"
                  copiedLabel="邀请链接已复制"
                  onCopyError={() => setError("复制失败，请稍后重试")}
                />
              )}
              <span className="ml-auto pl-3 text-right type-caption tabular-nums text-[var(--text-secondary)]">
                {invite.useCount} 人已注册
              </span>
            </div>
            <p className="account-detail type-caption text-[var(--text-secondary)]">
              更换或撤销后旧值立即失效
            </p>
          </div>
        ) : invite ? (
          <div>
            <div className="account-value-row flex items-center justify-between gap-3">
              <p className="type-value text-[var(--text-primary)]">
                邀请码已撤销
              </p>
              <span className="shrink-0 text-right type-caption tabular-nums text-[var(--text-secondary)]">
                {invite.useCount} 人已注册
              </span>
            </div>
            <p className="account-detail type-caption text-[var(--text-secondary)]">
              重新生成后旧邀请码仍保持失效
            </p>
          </div>
        ) : (
          <p className="type-body text-[var(--text-secondary)]">
            还没有邀请码，生成后可随时复制邀请链接
          </p>
        )}
      </div>
      <div className="card-action-wrap">
        <p className="mt-2 min-h-[var(--line-height-caption)] text-right type-caption text-[var(--danger-text)]">
          {error || null}
        </p>
        <div className="card-action gap-6">
          {active ? (
            <>
              <button
                type="button"
                onClick={() => void mutate("PATCH")}
                disabled={busy}
                className="btn-action disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]"
              >
                {busy ? "处理中…" : "更换"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmRevoke(true)}
                disabled={busy}
                className="btn-action-danger disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]"
              >
                撤销
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={isGuest || busy}
              onClick={() => void mutate(invite ? "PATCH" : "POST")}
              className="btn-action disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]"
            >
              {busy ? "生成中…" : invite ? "重新生成" : "生成邀请码"}
            </button>
          )}
        </div>
      </div>

      <Modal
        open={confirmRevoke}
        onClose={() => setConfirmRevoke(false)}
        title="撤销邀请码？"
        busy={busy}
      >
        <p className="type-body text-[var(--text-secondary)]">
          撤销后当前邀请码与已发出的邀请链接将立即失效，已注册人数会继续保留。之后可随时重新生成。
        </p>
        <div className="modal-actions">
          <button
            type="button"
            disabled={busy}
            onClick={() => setConfirmRevoke(false)}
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
    </section>
  );
}
