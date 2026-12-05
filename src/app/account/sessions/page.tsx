import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/shared/ui/page-header";
import { IconChevronLeft } from "@/shared/ui/icons";
import { listActiveAccountSessions } from "@/features/account/account-sessions";
import { isGuestEmail } from "@/features/auth/guest/guest-identity";
import { requireSession } from "@/features/session/session";
import { SessionsManager } from "@/features/account/ui/sessions-manager";

const ICON_BACK = <IconChevronLeft className="h-[15px] w-[15px]" />;

export default async function AccountSessionsPage() {
  const session = await requireSession();
  if (isGuestEmail(session.user.email)) redirect("/account");

  const sessions = await listActiveAccountSessions(
    session.user.id,
    session.session.id,
  );

  return (
    <main className="min-h-svh bg-[var(--page-bg)] text-[var(--text-primary)] antialiased">
      <div className="account-shell">
        <PageHeader
          title="登录设备"
          actions={
            <Link href="/account" className="btn-light">
              {ICON_BACK}
              返回
            </Link>
          }
        />

        <SessionsManager initialSessions={sessions} />
      </div>
    </main>
  );
}
