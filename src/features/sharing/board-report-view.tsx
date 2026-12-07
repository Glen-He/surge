import { clientIp } from "@/infrastructure/security/client-ip";
import { checkShareLookupRate } from "@/features/sharing/share-lookup-rate";
import { ShareLookupNotice } from "@/features/sharing/share-lookup-notice";
import Link from "next/link";
import { redirect } from "next/navigation";
import { boardReportShareUrl } from "./board-report-url";
import { cookies, headers } from "next/headers";
import { ReportFrame } from "@/features/reports/viewer/report-frame";
import { SharePasswordGate } from "@/features/sharing/share-password-gate";
import { boardUnlockCookieName, findPublicBoardReport, verifyBoardUnlockProof } from "@/features/sharing/public-share-board";
import { issueCapability, reportBridgeToken } from "@/features/reports/report-capability";
import {
  reportDocumentUrl,
  reportSnapshotDownloadUrl,
} from "@/features/reports/serving/report-origin";
import { getOptionalSession } from "@/features/session/session";
import { IconChevronLeft, IconClose } from "@/shared/ui/icons";

/** 面板条目的统一授权与展示入口，网页落地页同样受面板策略约束。 */
export async function BoardReportView({ token, itemId, landing = false }: {
  token: string;
  itemId: string;
  landing?: boolean;
}) {
  const ip = clientIp(await headers());
  const lookupRate = await checkShareLookupRate(ip, token);
  if (!lookupRate.allowed) return <ShareLookupNotice retryAfter={lookupRate.retryAfter} />;
  const found = await findPublicBoardReport(token, itemId);
  if (!found) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-[var(--page-bg)] px-6 py-12">
        <div className="status-card text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--surface-sunken)] text-[var(--icon-muted)]">
            <IconClose className="h-6 w-6" />
          </div>
          <h1 className="type-section-title text-[var(--text-primary)]">该汇报已不在分享面板中</h1>
          <Link href={`/board/${token}`} className="btn-primary mt-6">返回分享面板</Link>
        </div>
      </main>
    );
  }
  const session = await getOptionalSession();
  const isOwner = session?.user.id === found.boardOwnerId;
  if (found.boardPasswordHash && !isOwner) {
    const proof = (await cookies()).get(boardUnlockCookieName(token))?.value;
    if (!verifyBoardUnlockProof(token, found.boardAccessEpoch, proof)) {
      return (
        <SharePasswordGate
          token={token}
          title={found.boardTitle}
          target="board"
        />
      );
    }
  }
  if (found.displayMode === "bare" && !landing) {
    redirect(boardReportShareUrl(token, itemId));
  }
  const capability = issueCapability(
    found.reportId,
    found.revisionId,
    found.capabilityEpoch,
    { kind: "board", id: found.membershipAccessId, epoch: found.boardAccessEpoch },
    found.boardExpiresAt
      ? Math.floor(found.boardExpiresAt.getTime() / 1000)
      : undefined,
  );
  return (
    <main className="report-viewer-shell">
      {found.displayMode === "frame" && <header className="rpt-sys-head">
        <h1 className="rpt-sys-title">{found.reportTitle}</h1>
        <Link href={`/board/${token}`} className="rpt-sys-back">
          <IconChevronLeft />
          返回
        </Link>
      </header>}
      <ReportFrame
        displayMode={found.displayMode}
        src={reportDocumentUrl(capability)}
        title={found.reportTitle}
        bridgeToken={reportBridgeToken(capability)}
        downloadUrl={reportSnapshotDownloadUrl(capability)}
        downloadTitle={`下载当前版本离线包（v${found.versionNumber} · ${found.snapshotId}）`}
      />
    </main>
  );
}
