import Link from "next/link";
import { PageHeader } from "@/shared/ui/page-header";
import { IconChevronLeft } from "@/shared/ui/icons";
import { listAllShares } from "@/features/sharing/report-share";
import { requireSession } from "@/features/session/session";
import { listShareBoardsWithItems } from "@/features/sharing/share-board";
import { ShareBoardsManager } from "@/features/sharing/share-boards-manager";
import { ShareLinksManager } from "@/features/sharing/share-links-manager";

export default async function SharesPage() {
  // 未登录 → 登录页；游客沙箱到期 → 销毁并回登录页
  const session = await requireSession();

  const [rows, boards] = await Promise.all([
    listAllShares(session.user.id),
    listShareBoardsWithItems(session.user.id),
  ]);

  return (
    <main className="min-h-svh bg-[var(--page-bg)] text-[var(--text-primary)] antialiased">
      <div className="account-shell">
        <PageHeader
          title="分享管理"
          actions={
            <Link href="/home" className="btn-light">
              <IconChevronLeft className="h-[15px] w-[15px]" />
              返回
            </Link>
          }
        />

        <ShareBoardsManager
          initialBoards={boards.map((board) => ({
            id: board.id,
            token: board.token,
            title: board.title,
            hasPassword: board.hasPassword,
            passcode: board.passcode,
            disabled: board.disabled,
            viewCount: board.viewCount,
            itemCount: board.itemCount,
            expiresAt: board.expiresAt?.toISOString() ?? null,
            items: board.items.map((item) => ({
              ...item,
              sharedAt: item.sharedAt.toISOString(),
            })),
          }))}
        />

        <ShareLinksManager rows={rows} />
      </div>
    </main>
  );
}
