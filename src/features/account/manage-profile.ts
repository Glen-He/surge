import { db } from "@/infrastructure/database/client";
import { consumeSharedRateLimit } from "@/infrastructure/database/rate-limit";
import { logger } from "@/infrastructure/logging/logger";
import { isGuestEmail } from "@/features/auth/guest/guest-identity";
import { logSecurity } from "@/features/security-audit/security-log";
import { validateDisplayName } from "./profile-display";

export type ProfileErrorCode =
  | "GUEST_UNSUPPORTED"
  | "INVALID_NAME"
  | "RATE_LIMITED"
  | "UPDATE_FAILED";

export class AccountProfileError extends Error {
  readonly code: ProfileErrorCode;
  readonly userMessage: string;
  readonly status: number;

  constructor(code: ProfileErrorCode, userMessage: string, status: number) {
    super(`account profile error: ${code}`);
    this.name = "AccountProfileError";
    this.code = code;
    this.userMessage = userMessage;
    this.status = status;
  }
}

/** 更新正式账号显示名称（用户名），含限流与安全审计。 */
export async function updateAccountDisplayName(input: {
  userId: string;
  email: string;
  name: string;
  clientIp: string;
}): Promise<{ name: string }> {
  if (isGuestEmail(input.email)) {
    throw new AccountProfileError(
      "GUEST_UNSUPPORTED",
      "游客账号不支持修改用户名",
      403,
    );
  }

  const check = validateDisplayName(input.name);
  if (!check.ok) {
    throw new AccountProfileError("INVALID_NAME", check.error, 400);
  }

  const rate = await consumeSharedRateLimit(
    "account-profile-name",
    input.userId,
    20,
    10 * 60,
  );
  if (!rate.allowed) {
    logger.warn("account-profile", "display name update rate limited", {
      userId: input.userId,
      ip: input.clientIp,
    });
    throw new AccountProfileError(
      "RATE_LIMITED",
      "用户名修改过于频繁，请稍后再试",
      429,
    );
  }

  const result = await db.query<{ name: string }>(
    `UPDATE "user"
     SET name = $1, "updatedAt" = NOW()
     WHERE id = $2
     RETURNING name`,
    [check.value, input.userId],
  );
  if (result.rowCount !== 1 || !result.rows[0]) {
    logger.error("account-profile", "user row missing during display name update", undefined, {
      userId: input.userId,
    });
    throw new AccountProfileError(
      "UPDATE_FAILED",
      "用户名保存失败，请重试",
      500,
    );
  }

  await logSecurity({
    userId: input.userId,
    action: "PROFILE_NAME_UPDATED",
    ip: input.clientIp,
  });

  return { name: result.rows[0].name };
}
