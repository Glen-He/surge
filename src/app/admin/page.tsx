import Link from "next/link";
import { PageHeader } from "@/shared/ui/page-header";
import { IconChevronLeft } from "@/shared/ui/icons";
import { AdminConsole } from "@/features/administration/ui/admin-console";
import { requireAdminSession } from "@/features/administration/admin";
import { getRegistrationPolicy } from "@/features/auth/registration-policy";

export default async function AdminPage() {
  await requireAdminSession();
  const policy = await getRegistrationPolicy();

  return (
    <main className="min-h-svh bg-[var(--page-bg)] text-[var(--text-primary)] antialiased">
      <div className="account-shell">
        <PageHeader
          title="管理后台"
          actions={
            <Link href="/account" className="btn-light">
              <IconChevronLeft className="h-[15px] w-[15px]" />
              返回
            </Link>
          }
        />

        <AdminConsole initialPolicy={policy} title="注册策略" />
      </div>
    </main>
  );
}
