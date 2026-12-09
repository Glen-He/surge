import { requireSession } from "@/features/session/session";
import { NewReportClient } from "@/features/reports/upload/new-report-client";

const shanghaiDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Shanghai",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export default async function NewReportPage() {
  // 新建页只在登录态可用；未登录直接回登录页，避免先填表再在提交时 401。
  await requireSession();
  return <NewReportClient defaultDate={shanghaiDate.format(new Date())} />;
}
