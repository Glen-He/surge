import Link from "next/link";
import { redirect } from "next/navigation";
import { CardHead } from "@/shared/ui/card-head";
import { IconChevronLeft, IconGift, IconUserPlus } from "@/shared/ui/icons";
import { PageHeader } from "@/shared/ui/page-header";
import { isGuestEmail } from "@/features/auth/guest/guest-identity";
import { getRegistrationInvite } from "@/features/auth/registration-invites";
import { requireSession } from "@/features/session/session";

const ICON_BACK = <IconChevronLeft className="h-[15px] w-[15px]" />;
const ICON_INVITE = <IconUserPlus className="h-[19px] w-[19px]" />;
const ICON_REWARD = <IconGift className="h-[19px] w-[19px]" />;

export default async function InvitationDetailsPage() {
  const session = await requireSession();
  if (isGuestEmail(session.user.email)) redirect("/account");

  const invite = await getRegistrationInvite(session.user.id);
  const status = !invite
    ? "尚未生成"
    : invite.disabledAt
      ? "已撤销"
      : "正常使用";

  return (
    <main className="min-h-svh bg-[var(--page-bg)] text-[var(--text-primary)] antialiased">
      <div className="account-shell">
        <PageHeader
          title="邀请详情"
          actions={
            <Link href="/account" className="btn-light">
              {ICON_BACK}
              返回
            </Link>
          }
        />

        <div className="grid gap-4 md:grid-cols-2 md:gap-6">
          <section className="account-card">
            <CardHead
              icon={ICON_INVITE}
              title="邀请状态"
            />
            <div className="mt-9 grid grid-cols-2 gap-4">
              <div className="rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-5 py-4">
                <p className="type-caption text-[var(--text-secondary)]">
                  当前状态
                </p>
                <p className="mt-1.5 type-subtitle text-[var(--text-primary)]">
                  {status}
                </p>
              </div>
              <div className="rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-5 py-4">
                <p className="type-caption text-[var(--text-secondary)]">
                  已注册人数
                </p>
                <p className="mt-1.5 type-subtitle tabular-nums text-[var(--text-primary)]">
                  {invite?.useCount ?? 0} 人
                </p>
              </div>
            </div>
            <p className="mt-5 type-caption text-[var(--text-secondary)]">
              邀请码的生成、更换、撤销和复制仍在「账号与安全」页面完成。
            </p>
          </section>

          <section className="account-card">
            <CardHead
              icon={ICON_REWARD}
              title="奖励与规则"
            />
            <div className="mt-9 rounded-[var(--radius-md)] bg-[var(--surface-sunken)] px-5 py-5">
              <p className="type-subtitle text-[var(--text-primary)]">
                暂未开放邀请奖励
              </p>
              <p className="mt-2 type-caption text-[var(--text-secondary)]">
                当前邀请人数会持续累计，未来启用奖励机制时无需重新生成邀请码。
              </p>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
