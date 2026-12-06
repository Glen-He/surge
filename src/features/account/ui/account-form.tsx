"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { IconCamera } from "@/shared/ui/icons";
import { AvatarEditModal } from "@/features/account/ui/avatar-edit-modal";
import { DisplayNameModal } from "@/features/account/ui/display-name-modal";
import { EmailChangeModal } from "@/features/account/ui/email-change-modal";
import { PasswordChangeModal } from "@/features/account/ui/password-change-modal";
import { SignOutModal } from "@/features/account/ui/sign-out-modal";
import { clearGuestClientState } from "@/features/auth/guest/guest-session-client";
import { DeleteAccountModal } from "@/features/account/ui/delete-account-modal";
import { ApiTokensCard } from "@/features/account/ui/api-tokens-card";
import { InvitationCard } from "@/features/account/ui/invitation-card";
import { accountInitial } from "@/features/account/profile-display";
import { formatStorageSize } from "@/features/account/storage-format";
import type { ApiTokenInfo } from "@/features/account/api-tokens";
import type { InviteSummary } from "@/features/auth/registration-invites";

export type AccountStorageSummary = {
  usedBytes: number;
  maxBytes: number;
};

/** 游客会话倒计时：显示在身份行次行，每秒刷新，到点由守望器负责退出 */
function GuestCountdown({ expiresAt }: { expiresAt: string }) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const end = new Date(expiresAt).getTime();
    if (!Number.isFinite(end)) return;
    const tick = () =>
      setLeft(Math.max(0, Math.floor((end - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [expiresAt]);

  const label =
    left === null
      ? "--:--"
      : `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(
          left % 60,
        ).padStart(2, "0")}`;

  const urgent = left !== null && left < 600;

  return (
    <p className="settings-row-desc">
      <span>
        游客会话剩余{" "}
        <span
          className="font-medium tabular-nums"
          style={{
            color: urgent ? "var(--danger-text)" : "var(--text-primary)",
          }}
        >
          {label}
        </span>
        ，到期自动退出
      </span>
    </p>
  );
}

export function AccountForm({
  email,
  initialDisplayName,
  initialAvatarUrl,
  isAdmin = false,
  deletionRequestedAt,
  guestExpiresAt,
  activeSessionCount,
  latestSecurityLabel,
  storage,
  apiToken,
  apiTokenError,
  invitation,
  adminSection,
}: {
  email: string;
  initialDisplayName: string | null;
  initialAvatarUrl: string | null;
  isAdmin?: boolean;
  deletionRequestedAt: string | null;
  guestExpiresAt: string | null;
  activeSessionCount: number;
  latestSecurityLabel?: string | null;
  storage?: AccountStorageSummary | null;
  apiToken: ApiTokenInfo | null;
  apiTokenError?: string;
  invitation: InviteSummary | null;
  adminSection?: ReactNode;
}) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState<string | null>(
    initialDisplayName,
  );
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [openAvatar, setOpenAvatar] = useState(false);
  const [openName, setOpenName] = useState(false);
  const [openEmail, setOpenEmail] = useState(false);
  const [openPassword, setOpenPassword] = useState(false);
  const [openSignOut, setOpenSignOut] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [signOutLoading, setSignOutLoading] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [cancelingDeletion, setCancelingDeletion] = useState(false);
  const [cancelDeletionError, setCancelDeletionError] = useState("");

  const isGuest = Boolean(guestExpiresAt);
  const initial = accountInitial(displayName, email);

  // 冷却期截止日期 = 申请时间 + 15 天
  const deletionLabel = (() => {
    if (!deletionRequestedAt) return null;
    const d = new Date(new Date(deletionRequestedAt).getTime() + 15 * 86400000);
    return `${d.getFullYear()} 年 ${d.getMonth() + 1} 月 ${d.getDate()} 日`;
  })();

  async function handleCancelDeletion() {
    if (cancelingDeletion) return;
    setCancelingDeletion(true);
    setCancelDeletionError("");
    try {
      const response = await fetch("/api/account/deletion/cancel", {
        method: "POST",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        setCancelDeletionError(data?.error ?? "取消删除失败，请重试");
        return;
      }
      router.refresh();
    } catch {
      setCancelDeletionError("网络异常，请重试");
    } finally {
      setCancelingDeletion(false);
    }
  }

  async function handleSignOut() {
    if (signOutLoading) return;
    setSignOutLoading(true);
    setSignOutError("");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20_000);
    try {
      const response = await fetch("/api/auth/end-session", {
        method: "POST",
        signal: controller.signal,
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        setSignOutError(data?.error ?? "退出失败，请重试");
        return;
      }
      clearGuestClientState();
      router.push("/");
      router.refresh();
    } catch (error) {
      setSignOutError(
        error instanceof DOMException && error.name === "AbortError"
          ? "退出超时，请重试"
          : "网络异常，请重试",
      );
    } finally {
      window.clearTimeout(timer);
      setSignOutLoading(false);
    }
  }

  return (
    <>
      <div className="settings-stack">
        {/* ── 仅在已申请删除的 15 天冷却期内置顶提醒 ── */}
        {deletionRequestedAt && (
          <section className="rounded-[var(--radius-xl)] border border-[var(--danger-border)] bg-[var(--danger-soft)] px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="type-label font-semibold text-[var(--danger-text)]">
                  账号删除冷却中
                </p>
                <p className="mt-0.5 type-caption text-[var(--text-primary)]">
                  将于 {deletionLabel} 永久删除账号与全部汇报，期满前可随时取消。
                </p>
                {cancelDeletionError && (
                  <p role="alert" className="mt-1 type-caption text-[var(--danger-text)]">
                    {cancelDeletionError}
                  </p>
                )}
              </div>
              <button
                type="button"
                disabled={cancelingDeletion}
                onClick={() => void handleCancelDeletion()}
                className="btn-pill btn-pill-surface"
              >
                {cancelingDeletion ? "取消中…" : "取消删除"}
              </button>
            </div>
          </section>
        )}

        {/* ── 板块 1：个人资料（可点击更换头像 + 用户名设置）── */}
        <section>
          <h2 className="settings-group-title">个人资料</h2>
          <div className="settings-card">
            <div className="settings-row settings-identity-row">
              <div className="settings-row-lead">
                {isGuest ? (
                  <div className="settings-avatar" aria-hidden="true">
                    {initial}
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label="更换头像"
                    onClick={() => setOpenAvatar(true)}
                    className="settings-avatar settings-avatar-editable"
                  >
                    {avatarUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={avatarUrl} alt="" />
                    ) : (
                      <span>{initial}</span>
                    )}
                    <span className="settings-avatar-overlay" aria-hidden="true">
                      <IconCamera className="h-[18px] w-[18px]" />
                    </span>
                  </button>
                )}

                <div className="settings-row-copy">
                  <div className="settings-row-title-line">
                    <p className="settings-row-title truncate">
                      {displayName ?? email}
                    </p>
                    <span
                      className={`settings-status-badge ${isGuest ? "" : "settings-status-badge-desktop"}`}
                      data-tone={isGuest ? "accent" : "success"}
                    >
                      {isGuest ? "游客模式" : "已验证"}
                    </span>
                    {isAdmin && (
                      <span
                        className="settings-status-badge settings-status-badge-desktop"
                        data-tone="neutral"
                      >
                        管理员
                      </span>
                    )}
                  </div>
                  {guestExpiresAt ? (
                    <GuestCountdown expiresAt={guestExpiresAt} />
                  ) : (
                    <p className="settings-row-desc">
                      <span className="truncate">
                        {displayName ? email : isAdmin ? "管理员账号" : "正式账号"}
                      </span>
                    </p>
                  )}
                </div>
              </div>
              {!isGuest && (
                <div className="settings-row-control">
                  <button
                    type="button"
                    onClick={() => setOpenAvatar(true)}
                    className="btn-pill"
                  >
                    更换头像
                  </button>
                </div>
              )}
            </div>

            {!isGuest && (
              <div className="settings-row">
                <div className="settings-row-copy">
                  <h3 className="settings-row-title">用户名</h3>
                  <p className="settings-row-desc">
                    <span className="truncate">{displayName ?? "未设置"}</span>
                  </p>
                </div>
                <div className="settings-row-control">
                  <button
                    type="button"
                    onClick={() => setOpenName(true)}
                    className="btn-pill"
                  >
                    修改
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* ── 板块 2：登录与安全（邮箱 + 密码 + 登录设备 + 安全记录）── */}
        <section>
          <h2 className="settings-group-title">登录与安全</h2>
          <div className="settings-card">
            <div className="settings-row">
              <div className="settings-row-copy">
                <h3 className="settings-row-title">登录邮箱</h3>
                <p className="settings-row-desc">
                  <span className="truncate">{email}</span>
                </p>
              </div>
              <div className="settings-row-control">
                <button
                  type="button"
                  onClick={() => setOpenEmail(true)}
                  className="btn-pill"
                >
                  修改
                </button>
              </div>
            </div>

            <div className="settings-row">
              <div className="settings-row-copy">
                <h3 className="settings-row-title">登录密码</h3>
                <p className="settings-row-desc">已设置</p>
              </div>
              <div className="settings-row-control">
                <button
                  type="button"
                  onClick={() => setOpenPassword(true)}
                  className="btn-pill"
                >
                  修改
                </button>
              </div>
            </div>

            {!isGuest && (
              <>
                <div className="settings-row">
                  <div className="settings-row-copy">
                    <h3 className="settings-row-title">登录设备</h3>
                    <p className="settings-row-desc tabular-nums">
                      当前共 {activeSessionCount} 个活跃会话
                    </p>
                  </div>
                  <div className="settings-row-control">
                    <Link href="/account/sessions" className="btn-pill">
                      查看设备
                    </Link>
                  </div>
                </div>

                <div className="settings-row">
                  <div className="settings-row-copy">
                    <h3 className="settings-row-title">安全记录</h3>
                    <p className="settings-row-desc">
                      <span className="truncate">
                        {latestSecurityLabel
                          ? `最近操作：${latestSecurityLabel}`
                          : "暂无近期安全操作记录"}
                      </span>
                    </p>
                  </div>
                  <div className="settings-row-control">
                    <Link href="/account/security-log" className="btn-pill">
                      查看记录
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* ── 板块 3：空间与开发者（仅正式账号显示）── */}
        {!isGuest && (
          <section>
            <h2 className="settings-group-title">空间与开发者</h2>
            <div className="settings-card">
              {storage && (
                <div className="settings-row">
                  <div className="settings-row-copy">
                    <h3 className="settings-row-title">存储空间</h3>
                    <p className="settings-row-desc tabular-nums">
                      已用 {formatStorageSize(storage.usedBytes)} /{" "}
                      {formatStorageSize(storage.maxBytes)}
                    </p>
                  </div>
                  <div className="settings-row-control">
                    <Link href="/account/storage" className="btn-pill">
                      管理空间
                    </Link>
                  </div>
                </div>
              )}
              <ApiTokensCard
                isGuest={isGuest}
                initialToken={apiToken}
                initialError={apiTokenError}
              />
              <InvitationCard initialInvite={invitation} />
            </div>
          </section>
        )}

        {/* ── 板块 4：系统管理（仅管理员可见）── */}
        {adminSection}

        {/* ── 底部收尾：与页头「返回」统一 40px 高度，删除账号以弱文字置于左侧防误触 ── */}
        <section className="settings-page-actions">
          {!deletionRequestedAt && (
            <button
              type="button"
              onClick={() => setOpenDelete(true)}
              className="settings-delete-link"
            >
              删除账号
            </button>
          )}
          <button
            type="button"
            onClick={() => setOpenSignOut(true)}
            className="btn-danger btn-lg"
          >
            退出登录
          </button>
        </section>
      </div>

      {/* 弹窗：头像裁剪、用户名、邮箱、密码、退出、删除 */}
      {!isGuest && (
        <>
          <AvatarEditModal
            open={openAvatar}
            onClose={() => setOpenAvatar(false)}
            currentImage={avatarUrl}
            initial={initial}
            onUpdated={(nextImage) => {
              setAvatarUrl(nextImage);
              router.refresh();
            }}
          />
          <DisplayNameModal
            open={openName}
            onClose={() => setOpenName(false)}
            initialName={displayName}
            onSaved={(nextName) => {
              setDisplayName(nextName);
              router.refresh();
            }}
          />
        </>
      )}
      <EmailChangeModal
        open={openEmail}
        onClose={() => setOpenEmail(false)}
        currentEmail={email}
      />
      <PasswordChangeModal
        open={openPassword}
        onClose={() => setOpenPassword(false)}
        currentEmail={email}
      />
      <SignOutModal
        open={openSignOut}
        onClose={() => {
          setOpenSignOut(false);
          setSignOutError("");
        }}
        onConfirm={handleSignOut}
        isGuest={isGuest}
        loading={signOutLoading}
        error={signOutError}
      />
      <DeleteAccountModal
        open={openDelete}
        onClose={() => setOpenDelete(false)}
        onScheduled={() => {
          setOpenDelete(false);
          router.refresh();
        }}
      />
    </>
  );
}
