import { db } from "@/infrastructure/database/client";

export type SecurityEventTone = "neutral" | "accent" | "danger";

export type SecurityActivityItem = {
  id: string;
  action: string;
  label: string;
  tone: SecurityEventTone;
  ip: string | null;
  createdAt: string;
};

const ACTION_META: Record<
  string,
  { label: string; tone: SecurityEventTone }
> = {
  PROFILE_NAME_UPDATED: { label: "修改用户名", tone: "neutral" },
  AVATAR_UPDATED: { label: "更换头像", tone: "neutral" },
  AVATAR_REMOVED: { label: "移除头像", tone: "neutral" },
  EMAIL_CHANGE_OLD_VERIFIED: { label: "验证原登录邮箱", tone: "accent" },
  EMAIL_CHANGED: { label: "更换登录邮箱", tone: "accent" },
  PASSWORD_VERIFY_BY_PASSWORD: { label: "改密前密码验证", tone: "neutral" },
  PASSWORD_VERIFY_BY_OTP: { label: "改密前验证码验证", tone: "neutral" },
  PASSWORD_CHANGED: { label: "修改登录密码", tone: "accent" },
  REGISTRATION_INVITE_CREATED: { label: "生成邀请码", tone: "neutral" },
  REGISTRATION_INVITE_ROTATED: { label: "更换邀请码", tone: "neutral" },
  REGISTRATION_INVITE_REVOKED: { label: "撤销邀请码", tone: "danger" },
  ADMIN_REGISTRATION_POLICY_UPDATED: { label: "更新系统注册策略", tone: "accent" },
  OTP_SENT_EMAIL_CHANGE_OLD: { label: "发送更换邮箱验证码（原邮箱）", tone: "neutral" },
  OTP_SENT_EMAIL_CHANGE_NEW: { label: "发送更换邮箱验证码（新邮箱）", tone: "neutral" },
  OTP_SENT_PASSWORD: { label: "发送修改密码验证码", tone: "neutral" },
  OTP_SENT_DELETION: { label: "发送删除账号验证码", tone: "danger" },
  deletion_scheduled: { label: "申请删除账号（进入 15 天冷却期）", tone: "danger" },
  deletion_cancelled: { label: "取消删除账号申请", tone: "accent" },
};

export function describeSecurityAction(action: string): {
  label: string;
  tone: SecurityEventTone;
} {
  return (
    ACTION_META[action] ?? {
      label: "账号安全操作",
      tone: "neutral",
    }
  );
}

/** 读取当前账号最近的安全审计记录（最多 50 条，倒序）。 */
export async function listRecentSecurityActivity(
  userId: string,
  limit = 50,
): Promise<SecurityActivityItem[]> {
  const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), 100);
  const result = await db.query<{
    id: string;
    action: string;
    ip: string | null;
    created_at: Date;
  }>(
    `SELECT id::text, action, ip, created_at
     FROM security_logs
     WHERE user_id = $1
     ORDER BY created_at DESC
     LIMIT $2`,
    [userId, safeLimit],
  );

  return result.rows.map((row) => {
    const meta = describeSecurityAction(row.action);
    return {
      id: row.id,
      action: row.action,
      label: meta.label,
      tone: meta.tone,
      ip: row.ip,
      createdAt:
        row.created_at instanceof Date
          ? row.created_at.toISOString()
          : String(row.created_at),
    };
  });
}
