"use client";

import { useRouter } from "next/navigation";
import { ProjectForm, type ProjectFormValues } from "@/features/reports/upload/project-form";

export function NewReportClient({ defaultDate }: { defaultDate: string }) {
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
    fd.set("file", file!);

    try {
      const res = await fetch("/api/reports", { method: "POST", body: fd });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        return data.error ?? "上传失败，请重试";
      }
      router.push("/home");
      router.refresh();
      return null;
    } catch {
      return "网络异常，上传未完成，请重试";
    }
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
