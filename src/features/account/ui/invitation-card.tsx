"use client";

import Link from "next/link";
import { CopyIconButton } from "@/shared/ui/copy-feedback-button";
import { inviteLinkFragment } from "@/features/auth/invite-link";
import type { InviteSummary } from "@/features/auth/registration-invites";

// 用户中心内的邀请注册摘要行：行内直接展示邀请码、已邀请人数与一键复制，
// 点击右侧胶囊一步直达 /account/invitations 独立管理与活动页。
export function InvitationCard({
  initialInvite,
}: {
  initialInvite: InviteSummary | null;
}) {
  const active = !!initialInvite && !initialInvite.disabledAt;

  return (
    <div className="settings-row">
      <div className="settings-row-copy">
        <h3 className="settings-row-title">邀请注册</h3>
        <div className="settings-row-desc tabular-nums">
          {active ? (
            <>
              <span className="truncate">
                <code className="font-mono tracking-[0.06em]">
                  {initialInvite.code ?? "不可读取"}
                </code>
                {" · 已邀请 "}
                {initialInvite.useCount}
                {" 人"}
              </span>
              {initialInvite.code && (
                <CopyIconButton
                  key={initialInvite.code}
                  inline
                  className="-my-0.5"
                  text={() =>
                    `${window.location.origin}/#${inviteLinkFragment(initialInvite.code!)}`
                  }
                  label="复制邀请链接"
                  copiedLabel="邀请链接已复制"
                />
              )}
            </>
          ) : (
            <span>
              {initialInvite
                ? `已撤销 · 累计已邀请 ${initialInvite.useCount} 人`
                : "未生成"}
            </span>
          )}
        </div>
      </div>
      <div className="settings-row-control">
        <Link href="/account/invitations" className="btn-pill">
          查看邀请
        </Link>
      </div>
    </div>
  );
}
