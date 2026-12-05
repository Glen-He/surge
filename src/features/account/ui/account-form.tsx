"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CardHead } from "@/shared/ui/card-head";
import {
  IconChevronRight,
  IconClock,
  IconLock,
  IconMail,
  IconMonitor,
  IconUser,
} from "@/shared/ui/icons";
import { EmailChangeModal } from "@/features/account/ui/email-change-modal";
import { PasswordChangeModal } from "@/features/account/ui/password-change-modal";
import { SignOutModal } from "@/features/account/ui/sign-out-modal";
import { clearGuestClientState } from "@/features/auth/guest/guest-session-client";
import { DeleteAccountModal } from "@/features/account/ui/delete-account-modal";
import { ApiTokensCard } from "@/features/account/ui/api-tokens-card";
import { InvitationCard } from "@/features/account/ui/invitation-card";
import type { ApiTokenInfo } from "@/features/account/api-tokens";
import type { InviteSummary } from "@/features/auth/registration-invites";

/** 游客会话倒计时：头像 + 邮箱下方一行，每秒刷新，到点由守望器负责退出 */
function GuestCountdown({ expiresAt }: { expiresAt: string }) {
  // 首帧渲染占位，挂载后再计时（避免服务端/客户端时间差导致的水合不一致）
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

  // <10 分钟转红提示紧迫
  const urgent = left !== null && left < 600;

  return (
    // 第二行：邮箱正下方（同一文字列内，天然与邮箱左对齐）。
    // 清晰度靠文字层级：说明文字灰 13px，时间数字近黑 14px semibold，
    // 深浅对比聚焦视线，不引入新颜色/容器框。
    // 文字列总高 ≈ 24 + 10 + 21 = 55px < 头像 56px，行高不变 → 卡片高度不增
    <div className="mt-[10px] flex items-center gap-1.5 type-caption text-[var(--text-secondary)]">
      <IconClock
        className={`h-[15px] w-[15px] shrink-0 ${urgent ? "text-[var(--danger-text)]" : ""}`}
      />
      游客会话剩余
      <span
        className="type-label"
        style={{
          color: urgent ? "var(--danger-text)" : "var(--text-primary)",
          fontVariantNumeric: "tabular-nums",
          letterSpacing: "0.02em",
        }}
      >
        {label}
      </span>
      ，到期自动退出
    </div>
  );
}

const ICON_USER = <IconUser className="h-[19px] w-[19px]" />;
const ICON_MAIL = <IconMail className="h-[19px] w-[19px]" />;
const ICON_LOCK = <IconLock className="h-[19px] w-[19px]" />;
const ICON_DEVICE = <IconMonitor className="h-[19px] w-[19px]" />;
const ICON_CHEVRON = <IconChevronRight className="h-[14px] w-[14px]" />;

export function AccountForm({
  email,
  deletionRequestedAt,
  guestExpiresAt,
  activeSessionCount,
  apiToken,
  apiTokenError,
  invitation,
  invitationError,
}: {
  email: string;
  deletionRequestedAt: string | null;
  guestExpiresAt: string | null;
  activeSessionCount: number;
  // 令牌与邀请码由账号页在服务端取好传入，首屏直接渲染，避免"先空态再跳变"
  apiToken: ApiTokenInfo | null;
  apiTokenError?: string;
  invitation: InviteSummary | null;
  invitationError?: string;
}) {
  const router = useRouter();
  const [openEmail, setOpenEmail] = useState(false);
  const [openPassword, setOpenPassword] = useState(false);
  const [openSignOut, setOpenSignOut] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [signOutLoading, setSignOutLoading] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [cancelingDeletion, setCancelingDeletion] = useState(false);
  const [cancelDeletionError, setCancelDeletionError] = useState("");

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
      // 统一走自建 end-session：游客账号会被销毁沙箱，真实用户注销会话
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
      <div className="account-grid">
        {/* ── 账号信息 ── */}
        <section className="account-card">
          <CardHead icon={ICON_USER} title="账号信息" />
          <div className="card-main flex items-center gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] type-section-title text-[var(--accent-text)]">
              {email.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="break-email type-value text-[var(--text-primary)]">
                {email}
              </p>
              {guestExpiresAt && <GuestCountdown expiresAt={guestExpiresAt} />}
            </div>
          </div>
          <div className="card-action-wrap">
            <p className="mt-4 min-h-[var(--line-height-caption)] text-right type-caption text-[var(--danger-text)]">
              {cancelDeletionError ||
                (deletionRequestedAt
                  ? `已申请删除，${deletionLabel} 前可取消。`
                  : null)}
            </p>
            <div className="card-action">
              {deletionRequestedAt ? (
                <button
                  type="button"
                  disabled={cancelingDeletion}
                  onClick={() => void handleCancelDeletion()}
                  className="btn-action disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]"
                >
                  {cancelingDeletion ? "取消中…" : "取消删除"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setOpenDelete(true)}
                  className="btn-action-danger"
                >
                  删除账号
                </button>
              )}
            </div>
          </div>
        </section>

        {/* ── 登录邮箱 ── */}
        <section className="account-card">
          <CardHead
            icon={ICON_MAIL}
            title="登录邮箱"
          />
          <div className="card-main shifted">
            <p className="break-email type-value text-[var(--text-primary)]">
              {email}
            </p>
            <div className="account-detail"><span className="badge-success">已验证</span></div>
          </div>
          <div className="card-action-wrap">
            <div className="card-action">
              <button
                type="button"
                onClick={() => setOpenEmail(true)}
                className="btn-action"
              >
                修改邮箱
              </button>
            </div>
          </div>
        </section>

        {/* ── 登录密码 ── */}
        <section className="account-card">
          <CardHead
            icon={ICON_LOCK}
            title="登录密码"
          />
          <div className="card-main shifted">
            <p className="type-value tracking-[0.22em] text-[var(--text-primary)]">
              ••••••••••••
            </p>
            <p className="account-detail type-caption text-[var(--text-secondary)]">
              支持当前密码或邮箱验证码验证
            </p>
          </div>
          <div className="card-action-wrap">
            <div className="card-action">
              <button
                type="button"
                onClick={() => setOpenPassword(true)}
                className="btn-action"
              >
                修改密码
              </button>
            </div>
          </div>
        </section>

        {/* ── 登录设备 ── */}
        <section className="account-card">
          <CardHead
            icon={ICON_DEVICE}
            title="登录设备"
          />
          <div className="card-main shifted">
            <p className="type-value text-[var(--text-primary)]">
              {guestExpiresAt ? "当前设备" : `${activeSessionCount} 个登录会话`}
            </p>
            <div className="account-detail">
              <span className="badge-success">{guestExpiresAt ? "活跃" : "当前设备在线"}</span>
            </div>
          </div>
          <div className="card-action-wrap">
            <div className="card-action gap-6">
              {guestExpiresAt ? (
                <button
                  type="button"
                  onClick={() => setOpenSignOut(true)}
                  className="btn-action-danger"
                >
                  退出登录
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setOpenSignOut(true)}
                    className="btn-action-danger"
                  >
                    退出登录
                  </button>
                  <Link href="/account/sessions" className="btn-action">
                    管理设备
                    {ICON_CHEVRON}
                  </Link>
                </>
              )}
            </div>
          </div>
        </section>

        {/* ── API 令牌（程序化上传）── */}
        <ApiTokensCard
          isGuest={Boolean(guestExpiresAt)}
          initialToken={apiToken}
          initialError={apiTokenError}
        />

        {/* ── 邀请注册（每个正式用户一个邀请码）── */}
        <InvitationCard
          isGuest={Boolean(guestExpiresAt)}
          initialInvite={invitation}
          initialError={invitationError}
        />
      </div>

      {/* 弹窗：所有敏感操作在当前页面完成 */}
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
        isGuest={Boolean(guestExpiresAt)}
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
