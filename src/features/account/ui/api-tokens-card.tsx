"use client";

import { useState } from "react";
import Link from "next/link";
import { CardHead } from "@/shared/ui/card-head";
import { CopyIconButton } from "@/shared/ui/copy-feedback-button";
import { IconEye, IconEyeOff, IconInfo, IconKey } from "@/shared/ui/icons";
import { Modal } from "@/shared/ui/modal/modal";
import type { ApiTokenInfo } from "@/features/account/api-tokens";

// API 令牌卡：单令牌密钥面板
// 无令牌 → 引导创建；有令牌 → 打码显示 + 眼睛切换 + 复制图标 + 更换 + 撤销
// 使用方法在 /account/api-usage（信息按钮跳转）
// 卡片高度与其他账号卡严格一致（280px）：内容区 max-h 83px
// 令牌由账号页在服务端取好传入，首屏直接渲染，不出现"加载中→跳变"

const ICON_KEY = <IconKey className="h-[19px] w-[19px]" />;
const ICON_INFO = <IconInfo className="h-[15px] w-[15px]" />;
const ICON_EYE = <IconEye className="h-[15px] w-[15px]" />;
const ICON_EYE_OFF = <IconEyeOff className="h-[15px] w-[15px]" />;

export function ApiTokensCard({
  isGuest,
  initialToken,
  initialError = "",
}: {
  isGuest: boolean;
  initialToken: ApiTokenInfo | null;
  initialError?: string;
}) {
  const [token, setToken] = useState<ApiTokenInfo | null>(initialToken);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  // 常驻错误槽：报错出现/消失零位移
  const [error, setError] = useState(initialError);

  async function mutate(method: "POST" | "PATCH") {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account/tokens", { method });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(data?.error ?? "操作失败，请重试");
        return;
      }
      if (!data?.token) {
        setError("操作失败，请重试");
        return;
      }
      setToken(data.token);
      setRevealed(true);
    } catch {
      setError("网络异常，请重试");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke() {
    if (busy || !token) return;
    setBusy(true);
    setError("");
    // 乐观清除
    const prev = token;
    setToken(null);
    setRevealed(false);
    try {
      const res = await fetch("/api/account/tokens", { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setToken(prev); // 回滚
        setError(data?.error ?? "撤销失败，请重试");
        return;
      }
      setConfirmRevoke(false);
    } catch {
      setToken(prev);
      setError("网络异常，请重试");
    } finally {
      setBusy(false);
    }
  }

  const masked = "sgk_" + "•".repeat(32);

  return (
    <section className="account-card">
      <CardHead
        icon={ICON_KEY}
        title="API 令牌"
        extra={
          !isGuest ? (
            <Link
              href="/account/api-usage"
              aria-label="API 使用说明"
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
            游客模式不支持 API 令牌，注册正式账号后可用
          </p>
        ) : token ? (
          <div>
            <div className="account-value-row flex items-center gap-1">
              <code className="min-w-0 flex-1 truncate font-mono type-code text-[var(--text-primary)]">
                {token.token ? (revealed ? token.token : masked) : "令牌不可读取"}
              </code>
              {token.token && (
                <>
                  <button
                    type="button"
                    aria-label={revealed ? "隐藏令牌" : "显示令牌"}
                    onClick={() => setRevealed((v) => !v)}
                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--icon-muted)] transition-colors hover:bg-[var(--control-bg)] hover:text-[var(--accent)]"
                  >
                    {revealed ? ICON_EYE_OFF : ICON_EYE}
                  </button>
                  <CopyIconButton
                    key={token.token}
                    text={token.token}
                    label="复制令牌"
                    copiedLabel="令牌已复制"
                    onCopyError={() => setError("复制失败，请稍后重试")}
                  />
                </>
              )}
            </div>
            <p className="account-detail type-caption text-[var(--text-secondary)]">
              {token.token
                ? "更换或撤销后旧值立即失效"
                : "更换后会生成新的可查看令牌"}
            </p>
          </div>
        ) : (
          <p className="type-body text-[var(--text-secondary)]">
            还没有令牌，创建后可在代码中直接上传汇报
          </p>
        )}
      </div>
      <div className="card-action-wrap">
        {/* 常驻错误槽固定在操作区上方，避免被内容区裁切且报错出现/消失零位移 */}
        <p className="mt-2 min-h-[var(--line-height-caption)] text-right type-caption text-[var(--danger-text)]">
          {error || null}
        </p>
        <div className="card-action gap-6">
          {token ? (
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
              onClick={() => void mutate("POST")}
              className="btn-action disabled:cursor-not-allowed disabled:opacity-[var(--disabled-opacity)]"
            >
              {busy ? "创建中…" : "新建令牌"}
            </button>
          )}
        </div>
      </div>

      <Modal
        open={confirmRevoke}
        onClose={() => setConfirmRevoke(false)}
        title="撤销 API 令牌？"
        busy={busy}
      >
        <p className="type-body text-[var(--text-secondary)]">
          撤销后当前令牌立即失效，使用该令牌的上传脚本将无法继续认证。之后可随时重新创建新令牌。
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
            onClick={() => void handleRevoke()}
            className="btn-danger"
          >
            {busy ? "撤销中…" : "确认撤销"}
          </button>
        </div>
      </Modal>
    </section>
  );
}
