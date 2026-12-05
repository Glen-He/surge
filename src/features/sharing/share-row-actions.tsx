"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CopyIconButton } from "@/shared/ui/copy-feedback-button";
import { IconClose, IconSliders } from "@/shared/ui/icons";
import { ShareSettingsModal } from "@/features/sharing/share-settings-modal";
import { shareClipboardText } from "@/features/sharing/share-copy";

// 分享管理页行操作：设置（有效期/提取码/暂停 + 更换链接）、复制、撤销；失败统一通过顶部通知提示，避免遮挡相邻条目。
export function ShareRowActions({
  shareId,
  token,
  passcode,
  active,
  disabled,
  expiresAt,
}: {
  shareId: string;
  token: string;
  passcode: string | null;
  active: boolean;
  disabled: boolean;
  expiresAt: string | null;
}) {
  const router = useRouter();
  const [revoking, setRevoking] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // 更换链接后的新 token 先本地生效；服务端刷新后 props.token 变成新值，覆盖自动失效
  const [rotated, setRotated] = useState<{ previous: string; token: string } | null>(null);
  const currentToken = rotated?.previous === token ? rotated.token : token;

  async function revoke() {
    if (revoking) return;
    setRevoking(true);
    try {
      const response = await fetch(`/api/shares/${shareId}`, { method: "DELETE" });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        toast.error(data?.error ?? "操作失败，请重试");
        return;
      }
      router.refresh();
    } catch {
      toast.error("网络异常，请重试");
    } finally {
      setRevoking(false);
    }
  }

  return (
    <div className="relative flex shrink-0 items-center gap-1.5">
      <button
        type="button"
        onClick={() => setSettingsOpen(true)}
        aria-label="分享设置"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--icon-muted)] transition-colors hover:bg-[var(--control-hover)] hover:text-[var(--accent-text)]"
      >
        <IconSliders className="h-4 w-4" />
      </button>
      <CopyIconButton
        inline
        text={() =>
          shareClipboardText(`${location.origin}/share/${currentToken}`, passcode)
        }
        label="复制链接"
        disabled={!active || disabled || revoking}
        onCopyError={() => toast.error("复制失败，请重试")}
        className="!h-6 !w-6 rounded-full hover:bg-[var(--control-hover)]"
      />
      <button
        type="button"
        onClick={revoke}
        disabled={revoking}
        aria-label={revoking ? "正在撤销分享链接" : "撤销分享链接"}
        aria-busy={revoking}
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[var(--icon-muted)] transition-colors hover:bg-[var(--danger-soft)] hover:text-[var(--danger-text)] disabled:opacity-[var(--disabled-opacity)]"
      >
        <IconClose className="h-3.5 w-3.5" />
      </button>

      {settingsOpen && (
        <ShareSettingsModal
          open
          share={{ id: shareId, expiresAt, passcode, disabled }}
          onClose={() => setSettingsOpen(false)}
          onTokenRotated={(next) => {
            setRotated({ previous: token, token: next });
            router.refresh();
          }}
          onSaved={() => router.refresh()}
        />
      )}
    </div>
  );
}
