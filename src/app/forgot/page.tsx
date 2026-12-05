"use client";

import { useState } from "react";
import Link from "next/link";
import { authClient } from "@/features/auth/auth-client";
import { toChineseError } from "@/features/auth/auth-errors";
import { IconMail } from "@/shared/ui/icons";

const GUEST_DOMAIN = "demo.surge";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError("");

    const normalized = email.trim();
    if (!normalized) {
      setError("请输入邮箱");
      return;
    }

    setLoading(true);
    try {
      const { error: resetError } = await authClient.requestPasswordReset({
        email: normalized,
        redirectTo: "/reset",
      });
      if (resetError) {
        setError(toChineseError(resetError, "发送失败，请稍后重试"));
        return;
      }
      setEmail(normalized);
      setSent(true);
    } catch {
      setError("网络异常，请重试");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-[var(--page-bg)] px-6 py-12 text-[var(--text-primary)] antialiased">
        <div className="status-card text-center">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
            <IconMail className="h-6 w-6" />
          </div>
          <h1 className="type-section-title tracking-[-0.01em] text-[var(--text-primary)]">
            检查你的邮箱
          </h1>
          {email.toLowerCase().endsWith("@" + GUEST_DOMAIN) ? (
            <p className="mt-2 type-body text-[var(--text-secondary)]">
              检测到 <span className="font-medium text-[var(--text-primary)]">游客模式</span>，无需接收邮件：
              <br />
              页面顶部会以 <span className="font-medium text-[var(--accent-text)]">弹窗</span> 形式直接显示「游客验证码」。
            </p>
          ) : (
            <p className="mt-2 type-body text-[var(--text-secondary)]">
              如果 <span className="break-email font-medium text-[var(--text-primary)]">{email}</span>{" "}
              已注册，你将收到一封重置密码的邮件（1 小时内有效）。
              <br />
              没收到？请检查垃圾邮件。
            </p>
          )}
          <Link
            href="/"
            className="btn-primary mt-7 w-full"
            style={{ height: 44 }}
          >
            返回登录
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--page-bg)] px-6 py-12 text-[var(--text-primary)] antialiased">
      <div className="status-card">
        <h1 className="text-center type-section-title tracking-[-0.01em] text-[var(--text-primary)]">
          忘记密码
        </h1>
        <p className="mt-2 text-center type-body text-[var(--text-secondary)]">
          输入你的邮箱，我们会发送重置链接
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-7">
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--icon-muted)]">
              <IconMail className="h-[19px] w-[19px]" />
            </span>
            <input
              type="email"
              aria-label="邮箱"
              placeholder="邮箱"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
              autoComplete="email"
              aria-invalid={Boolean(error)}
              className={`h-[44px] w-full rounded-[var(--radius-md)] border bg-[var(--surface)] pl-11 pr-4 type-input text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none transition-colors ${
                error ? "border-[var(--danger)]" : "border-[var(--border-control)] focus:border-[var(--accent)]"
              }`}
            />
          </div>

          <p role="alert" className="mt-2 h-[var(--line-height-caption)] overflow-hidden type-caption text-[var(--danger-text)]">
            {error}
          </p>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary mt-3 w-full"
            style={{ height: 44 }}
          >
            {loading ? "发送中…" : "发送重置链接"}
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
