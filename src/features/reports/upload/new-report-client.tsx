"use client";

import { useRouter } from "next/navigation";
import { ProjectForm, type ProjectFormValues } from "./project-form";
import { createReport } from "./report-client";

export function NewReportClient({ defaultDate }: { defaultDate: string }) {
  const router = useRouter();

  async function submit(values: ProjectFormValues, file: File | null) {
    const result = await createReport(values, file);
    if (!result.ok) return result.message;
    router.push("/home");
    router.refresh();
    return null;
  }

  return (
    <ProjectForm
      heading="新建项目"
      initial={{ date: defaultDate }}
      requireFile
      submitLabel="创建项目"
      submittingLabel="创建中…"
      onSubmit={submit}
    />
  );
}
