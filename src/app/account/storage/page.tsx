import Link from "next/link";
import { redirect } from "next/navigation";
import { IconChevronLeft } from "@/shared/ui/icons";
import { PageHeader } from "@/shared/ui/page-header";
import { isGuestEmail } from "@/features/auth/guest/guest-identity";
import { getReportsByUser } from "@/features/reports/data/reports-db";
import {
  MAX_PROJECT_BYTES,
  MAX_USER_TOTAL_BYTES,
  MAX_ZIP_BYTES,
} from "@/features/reports/storage/storage-limits";
import { StorageManager } from "@/features/account/ui/storage-manager";
import { requireSession } from "@/features/session/session";

export default async function AccountStoragePage() {
  const session = await requireSession();
  if (isGuestEmail(session.user.email)) redirect("/account");

  const reports = await getReportsByUser(session.user.id);
  const items = reports.map((report) => ({
    id: report.id,
    slug: report.slug,
    title: report.title,
    date: String(report.date).slice(0, 10),
    tag: report.tag,
    sizeBytes: Number(report.size_bytes ?? 0),
  }));

  return (
    <main className="min-h-svh bg-[var(--page-bg)] text-[var(--text-primary)] antialiased">
      <div className="account-shell">
        <PageHeader
          title="存储空间"
          actions={
            <Link href="/account" className="btn-light">
              <IconChevronLeft className="h-[15px] w-[15px]" />
              返回
            </Link>
          }
        />

        <StorageManager
          initialItems={items}
          maxBytes={MAX_USER_TOTAL_BYTES}
          maxProjectBytes={MAX_PROJECT_BYTES}
          maxZipBytes={MAX_ZIP_BYTES}
        />
      </div>
    </main>
  );
}
