"use client";

import { useEffect, useState } from "react";
import { ShareModal } from "@/features/sharing/share-modal";
import { REPORT_SHARE_REQUEST_EVENT } from "@/features/reports/viewer/report-frame";
import { IconShare } from "@/shared/ui/icons";

// 报告页顶部分享胶囊（与返回按钮同一视觉语言）
export function ReportShareButton({
  slug,
  title,
}: {
  slug: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const openFromReportHeader = () => setOpen(true);
    window.addEventListener(REPORT_SHARE_REQUEST_EVENT, openFromReportHeader);
    return () =>
      window.removeEventListener(REPORT_SHARE_REQUEST_EVENT, openFromReportHeader);
  }, []);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rpt-sys-back"
        data-report-share-trigger
      >
        <IconShare />
        分享
      </button>
      <ShareModal open={open} onClose={() => setOpen(false)} slug={slug} title={title} />
    </>
  );
}
