"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { authClient } from "@/features/auth/auth-client";
import { toChineseError } from "@/features/auth/auth-errors";
import {
  PASSWORD_RULE_TEXT,
  passwordPolicyError,
} from "@/features/auth/password-policy";
import { IconEye, IconEyeOff, IconLock } from "@/shared/ui/icons";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError("");

    if (!token) {
      setError("链接无效或已过期，请重新发起重置");
      return;
    }
    const pwdError = passwordPolicyError(password);
    if (pwdError) {
      setError(pwdError);
      return;
    }
    if (password !== confirm) {
      setError("两次输入的密码不一致");
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (resetError) {
        setError(toChineseError(resetError, "重置失败，链接可能已过期"));
        return;
      }
      toast.success("密码已重置，请重新登录");
      router.push("/");
      router.refresh();
    } catch {
      setError("网络异常，请重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--page-bg)] px-6 py-12 text-[var(--text-primary)] antialiased">
      <div className="status-card">
        <h1 className="text-center type-section-title tracking-[-0.01em] text-[var(--text-primary)]">
          设置新密码
        </h1>
        <p className="mt-2 text-center type-caption text-[var(--text-secondary)]">
          {PASSWORD_RULE_TEXT}
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-7 flex flex-col gap-4">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--icon-muted)]">
              <IconLock className="h-[19px] w-[19px]" />
            </span>
            <input
              type={showPassword ? "text" : "password"}
              aria-label="新密码"
              placeholder="新密码"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              autoComplete="new-password"
              aria-invalid={Boolean(error)}
              className="h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface)] pl-11 pr-11 type-input text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none transition-colors focus:border-[var(--accent)]"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? "隐藏密码" : "显示密码"}
              className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[var(--radius-sm)] text-[var(--icon-muted)] transition-colors hover:text-[var(--text-primary)]"
            >
              {showPassword ? (
                <IconEyeOff className="h-[19px] w-[19px]" />
              ) : (
                <IconEye className="h-[19px] w-[19px]" />
              )}
            </button>
          </div>

          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--icon-muted)]">
              <IconLock className="h-[19px] w-[19px]" />
            </span>
            <input
              type={showPassword ? "text" : "password"}
              aria-label="确认新密码"
              placeholder="确认新密码"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value);
                setError("");
              }}
              autoComplete="new-password"
              aria-invalid={Boolean(error)}
              className="h-[44px] w-full rounded-[var(--radius-md)] border border-[var(--border-control)] bg-[var(--surface)] pl-11 pr-4 type-input text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none transition-colors focus:border-[var(--accent)]"
            />
          </div>

          <p role="alert" className="-mt-1 h-[var(--line-height-caption)] overflow-hidden text-center type-caption text-[var(--danger-text)]">
            {error}
          </p>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full"
            style={{ height: 44 }}
          >
            {loading ? "提交中…" : "重置密码"}
          </button>
        </form>

        <p className="mt-6 text-center type-body">
          <Link href="/" className="text-[var(--accent-text)] transition-colors hover:text-[var(--accent-hover)] hover:underline">
            返回登录
          </Link>
        </p>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordForm />
    </Suspense>
  );
}
