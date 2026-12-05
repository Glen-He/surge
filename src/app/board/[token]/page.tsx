import { checkShareLookupRate } from "@/features/sharing/share-lookup-rate";
import { ShareLookupNotice } from "@/features/sharing/share-lookup-notice";
import { after } from "next/server";
import { cookies, headers } from "next/headers";
import { clientIp } from "@/infrastructure/security/client-ip";
import { logger } from "@/infrastructure/logging/logger";
import { boardUnlockCookieName, findPublicShareBoard, incrementBoardView, shouldCountBoardView, verifyBoardUnlockProof } from "@/features/sharing/public-share-board";
import { SharePasswordGate } from "@/features/sharing/share-password-gate";
import { ShareBoardPublic } from "@/features/sharing/share-board-public";
import { getOptionalSession } from "@/features/session/session";
import { IconClose } from "@/shared/ui/icons";

function InvalidBoard() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-[var(--page-bg)] px-6 py-12">
      <div className="status-card text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-sunken)] text-[var(--icon-muted)]">
          <IconClose className="h-6 w-6" />
        </div>
        <h1 className="type-section-title text-[var(--text-primary)]">分享面板无效或已停用</h1>
        <p className="mt-2 type-body text-[var(--text-secondary)]">请联系分享者确认面板状态或获取新链接。</p>
      </div>
    </main>
  );
}

export default async function ShareBoardPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const ip = clientIp(await headers());
  const lookupRate = await checkShareLookupRate(ip, token);
  if (!lookupRate.allowed) return <ShareLookupNotice retryAfter={lookupRate.retryAfter} />;
  const board = await findPublicShareBoard(token);
  if (!board) return <InvalidBoard />;
  const session = await getOptionalSession();
  const isOwner = session?.user.id === board.ownerId;

  if (board.passwordHash && !isOwner) {
    const proof = (await cookies()).get(boardUnlockCookieName(token))?.value;
    if (!verifyBoardUnlockProof(token, board.accessEpoch, proof)) {
      return (
        <SharePasswordGate token={token} title={board.title} target="board" />
      );
    }
  }

  if (!isOwner && await shouldCountBoardView(token, ip).catch(() => false)) {
    after(async () => {
      await incrementBoardView(token).catch((error) => {
        logger.warn("board-view", "failed to record board view", error as Error);
      });
    });
  }
  return <ShareBoardPublic title={board.title} token={token} items={board.items} />;
}
