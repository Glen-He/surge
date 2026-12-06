import Link from "next/link";
import { PageHeader } from "@/shared/ui/page-header";
import { IconChevronLeft } from "@/shared/ui/icons";
import { AccountForm } from "@/features/account/ui/account-form";
import { AdminConsole } from "@/features/administration/ui/admin-console";
import { GuestSessionWatcher } from "@/features/auth/guest/guest-toasts";
import { hasAdminRole } from "@/features/administration/admin";
import { getRegistrationPolicy } from "@/features/auth/registration-policy";
import { isGuestEmail } from "@/features/auth/guest/guest-identity";
import { getGuestExpiry } from "@/features/guest/guest-sandbox";
import { requireSession } from "@/features/session/session";
import { getDeletionRequestedAt } from "@/features/account/account-deletion";
import { listActiveAccountSessions } from "@/features/account/account-sessions";
import { getApiToken } from "@/features/account/api-tokens";
import { getAccountInvitation } from "@/features/account/manage-invitation";
import { API_TOKEN_UNREADABLE_COPY } from "@/features/account/api-token-errors";
import {
  ownedAvatarPath,
  resolveCustomDisplayName,
} from "@/features/account/profile-display";
import { listRecentSecurityActivity } from "@/features/account/security-activity";
import { getUserStorageSummary } from "@/features/reports/data/reports-db";

export default async function AccountPage() {
  // 未登录 → 登录页；游客沙箱到期 → 销毁并回登录页
  const session = await requireSession();
  const guest = isGuestEmail(session.user.email);
  const isAdmin = !guest && hasAdminRole(session.user);

  // 所有首屏摘要在服务端一次并行取齐，避免挂载后空态跳变
  const [
    deletionRequestedAt,
    guestExpiry,
    activeSessions,
    recentSecurity,
    storageSummary,
    apiToken,
    invitation,
    registrationPolicy,
  ] = await Promise.all([
    getDeletionRequestedAt(session.user.id),
    guest ? getGuestExpiry(session.user.id) : Promise.resolve(null),
    guest
      ? Promise.resolve([])
      : listActiveAccountSessions(session.user.id, session.session.id),
    guest
      ? Promise.resolve([])
      : listRecentSecurityActivity(session.user.id, 1),
    guest ? Promise.resolve(null) : getUserStorageSummary(session.user.id),
    guest ? Promise.resolve(null) : getApiToken(session.user.id),
    guest
      ? Promise.resolve(null)
      : getAccountInvitation({
          userId: session.user.id,
          email: session.user.email,
        }),
    isAdmin ? getRegistrationPolicy() : Promise.resolve(null),
  ]);

  return (
    <main className="min-h-svh bg-[var(--page-bg)] text-[var(--text-primary)] antialiased">
      <div className="account-shell">
        <PageHeader
          title="用户中心"
          actions={
            <Link href="/home" className="btn-light">
              <IconChevronLeft className="h-[15px] w-[15px]" />
              返回
            </Link>
          }
        />

        <AccountForm
          email={session.user.email}
          initialDisplayName={
            guest ? null : resolveCustomDisplayName(session.user.name)
          }
          initialAvatarUrl={guest ? null : ownedAvatarPath(session.user.image)}
          isAdmin={isAdmin}
          deletionRequestedAt={
            deletionRequestedAt ? deletionRequestedAt.toISOString() : null
          }
          guestExpiresAt={guestExpiry ? guestExpiry.toISOString() : null}
          activeSessionCount={activeSessions.length}
          latestSecurityLabel={recentSecurity[0]?.label ?? null}
          storage={storageSummary}
          apiToken={apiToken}
          apiTokenError={
            apiToken && !apiToken.token ? API_TOKEN_UNREADABLE_COPY : undefined
          }
          invitation={invitation}
          adminSection={
            registrationPolicy ? (
              <AdminConsole initialPolicy={registrationPolicy} />
            ) : undefined
          }
        />
      </div>
      {guestExpiry && (
        <GuestSessionWatcher expiresAt={guestExpiry.toISOString()} />
      )}
    </main>
  );
}
