"use client";

import { useState } from "react";
import { ToggleSwitch } from "@/shared/ui/toggle-switch";
import type { RegistrationPolicy } from "@/features/auth/registration-policy";

type PendingSetting = "enabled" | "inviteRequired";

export function AdminConsole({
  initialPolicy,
  title = "系统管理",
}: {
  initialPolicy: RegistrationPolicy;
  title?: string;
}) {
  const [policy, setPolicy] = useState(initialPolicy);
  const [pendingSetting, setPendingSetting] =
    useState<PendingSetting | null>(null);
  const [error, setError] = useState("");
  const busy = pendingSetting !== null;

  async function savePolicy(
    setting: PendingSetting,
    next: RegistrationPolicy,
  ) {
    if (busy) return;
    setPendingSetting(setting);
    setError("");
    try {
      const response = await fetch("/api/admin/registration-settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const data = (await response.json().catch(() => null)) as
        | (RegistrationPolicy & { error?: string })
        | null;
      if (!response.ok || !data) {
        setError(data?.error ?? "注册策略保存失败，请重试");
        return;
      }
      setPolicy({ enabled: data.enabled, inviteRequired: data.inviteRequired });
    } catch {
      setError("网络异常，注册策略未保存");
    } finally {
      setPendingSetting(null);
    }
  }

  return (
    <section>
      <h2 className="settings-group-title">{title}</h2>
      <div className="settings-card">
        <div className="settings-row">
          <div className="settings-row-copy">
            <h3 className="settings-row-title">允许用户注册</h3>
            <p className="settings-row-desc">关闭后已有用户仍可正常登录</p>
          </div>
          <div className="settings-row-control">
            <ToggleSwitch
              label="允许用户注册"
              checked={policy.enabled}
              disabled={busy}
              pending={pendingSetting === "enabled"}
              muted={pendingSetting === "enabled"}
              onChange={(enabled) =>
                void savePolicy("enabled", {
                  enabled,
                  inviteRequired: enabled && policy.inviteRequired,
                })
              }
            />
          </div>
        </div>

        <div className="settings-row">
          <div className="settings-row-copy">
            <h3 className="settings-row-title">仅限邀请码注册</h3>
            <p className="settings-row-desc">关闭后邀请码仍可选填并记录归因</p>
          </div>
          <div className="settings-row-control">
            <ToggleSwitch
              label="仅限邀请码注册"
              checked={policy.inviteRequired}
              disabled={busy || !policy.enabled}
              pending={pendingSetting === "inviteRequired"}
              muted={pendingSetting === "inviteRequired" || !policy.enabled}
              onChange={(inviteRequired) =>
                void savePolicy("inviteRequired", {
                  enabled: policy.enabled,
                  inviteRequired,
                })
              }
            />
          </div>
        </div>
      </div>
      {error && (
        <p role="alert" className="mt-2 pl-1 type-caption text-[var(--danger-text)]">
          {error}
        </p>
      )}
    </section>
  );
}
