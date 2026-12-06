import Link from "next/link";
import { redirect } from "next/navigation";
import { IconChevronLeft } from "@/shared/ui/icons";
import { PageHeader } from "@/shared/ui/page-header";
import { isGuestEmail } from "@/features/auth/guest/guest-identity";
import { getAccountInvitation } from "@/features/account/manage-invitation";
import { INVITATION_UNREADABLE_COPY } from "@/features/account/invitation-errors";
import { InvitationManager } from "@/features/account/ui/invitation-manager";
import { requireSession } from "@/features/session/session";

export default async function InvitationDetailsPage() {
  const session = await requireSession();
  if (isGuestEmail(session.user.email)) redirect("/account");

  const invite = await getAccountInvitation({
    userId: session.user.id,
    email: session.user.email,
  });

  return (
    <main className="min-h-svh bg-[var(--page-bg)] text-[var(--text-primary)] antialiased">
      <div className="account-shell">
        <PageHeader
          title="邀请注册"
          actions={
            <Link href="/account" className="btn-light">
              <IconChevronLeft className="h-[15px] w-[15px]" />
              返回
            </Link>
          }
        />

        <InvitationManager
          initialInvite={invite}
          initialError={
            invite && !invite.disabledAt && !invite.code
              ? INVITATION_UNREADABLE_COPY
              : undefined
          }
        />
      </div>
    </main>
  );
}
