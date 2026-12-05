"use client";

import { uploadErrorCopy } from "@/features/reports/upload/upload-errors";

import { useRouter } from "next/navigation";
import { ProjectForm, type ProjectFormValues } from "@/features/reports/upload/project-form";

// 编辑项目：与新建共用表单；报告文件可选更换（不传则保留原文件）
export function EditReportForm({
  slug,
  initial,
}: {
  slug: string;
  initial: ProjectFormValues;
}) {
  const router = useRouter();

  async function submit(values: ProjectFormValues, file: File | null) {
    const fd = new FormData();
    fd.set("displayMode", values.displayMode);
    fd.set("title", values.title);
    fd.set("date", values.date);
    fd.set("tag", values.tag);
    fd.set("tagColor", values.tagColor);
    fd.set("description", values.description);
    fd.set("keywords", values.keywords);
    if (file) fd.set("file", file);

    try {
      const res = await fetch(`/api/reports/${slug}`, {
        method: "PATCH",
        body: fd,
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return data.error ?? uploadErrorCopy("SAVE_FAILED");
      }
      router.push("/home");
      router.refresh();
      return null;
    } catch {
      return "网络异常，修改未保存，请重试";
    }
  }

  return (
    <ProjectForm
      heading="编辑项目"
      initial={initial}
      requireFile={false}
      submitLabel="保存修改"
      submittingLabel="保存中…"
      onSubmit={submit}
    />
  );
}
