"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import Cropper, { type Area } from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";
import { IconCamera } from "@/shared/ui/icons";
import { Modal } from "@/shared/ui/modal/modal";
import {
  ACCEPTED_AVATAR_TYPES,
  AVATAR_MAX_SOURCE_BYTES,
  AVATAR_OUTPUT_SIZE,
} from "@/features/account/profile-display";
import { renderCroppedAvatarJpeg } from "./avatar-crop-utils";

// 两阶段现代化头像弹窗（参考 velin AvatarDialog）：
// 阶段 1 展示当前大圆头像与快捷选图/移除；阶段 2 提供 1:1 圆形拖拽与缩放裁剪。
export function AvatarEditModal({
  open,
  onClose,
  currentImage,
  initial,
  onUpdated,
}: {
  open: boolean;
  onClose: () => void;
  currentImage: string | null;
  initial: string;
  onUpdated: (nextImage: string | null) => void;
}) {
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [area, setArea] = useState<Area | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  function resetDraft() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setImageUrl(null);
    setImageFile(null);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(null);
    setError("");
  }

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  function closeModal() {
    if (busy) return;
    resetDraft();
    onClose();
  }

  function pickFile() {
    if (!busy) fileInputRef.current?.click();
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || busy) return;
    if (!ACCEPTED_AVATAR_TYPES.some((type) => type === file.type)) {
      setError("请选择 PNG、JPEG 或 WebP 格式的图片");
      return;
    }
    if (file.size > AVATAR_MAX_SOURCE_BYTES) {
      setError("图片太大，请选择 8 MB 以内的图片");
      return;
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const nextUrl = URL.createObjectURL(file);
    objectUrlRef.current = nextUrl;
    setImageUrl(nextUrl);
    setImageFile(file);
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setArea(null);
    setError("");
  }

  async function handleSave() {
    if (busy || !imageFile || !area) return;
    setBusy(true);
    setError("");
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 30_000);
    try {
      const bytes = await renderCroppedAvatarJpeg(
        imageFile,
        area,
        AVATAR_OUTPUT_SIZE,
      );
      const response = await fetch("/api/account/avatar", {
        method: "POST",
        headers: { "Content-Type": "image/jpeg" },
        body: bytes,
        signal: controller.signal,
      });
      const data = (await response.json().catch(() => null)) as
        | { image?: string; error?: string }
        | null;
      if (!response.ok || !data?.image) {
        setError(data?.error ?? "头像上传失败，请稍后重试");
        return;
      }
      onUpdated(data.image);
      resetDraft();
      onClose();
    } catch (err) {
      setError(
        err instanceof DOMException && err.name === "AbortError"
          ? "上传超时，请检查网络后重试"
          : "上传头像失败，请检查网络后重试",
      );
    } finally {
      window.clearTimeout(timer);
      setBusy(false);
    }
  }

  async function handleRemove() {
    if (busy || !currentImage) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/account/avatar", { method: "DELETE" });
      const data = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string }
        | null;
      if (!response.ok) {
        setError(data?.error ?? "移除头像失败，请稍后重试");
        return;
      }
      onUpdated(null);
      resetDraft();
      onClose();
    } catch {
      setError("网络异常，移除头像失败");
    } finally {
      setBusy(false);
    }
  }

  const isCropStage = imageUrl !== null && imageFile !== null;

  return (
    <Modal
      open={open}
      onClose={closeModal}
      title={isCropStage ? "调整头像" : "更换头像"}
      busy={busy}
    >
      {isCropStage ? (
        <div className="animate-step flex flex-col items-center">
          <div className="avatar-crop-stage">
            <Cropper
              image={imageUrl}
              crop={crop}
              zoom={zoom}
              aspect={1}
              cropShape="round"
              showGrid={false}
              onCropChange={setCrop}
              onZoomChange={setZoom}
              onCropComplete={(_, croppedPixels) => setArea(croppedPixels)}
            />
          </div>

          <div className="avatar-zoom-row">
            <span className="type-caption text-[var(--text-secondary)]">
              缩放
            </span>
            <input
              type="range"
              min={1}
              max={3}
              step={0.01}
              value={zoom}
              disabled={busy}
              aria-label="缩放头像"
              onChange={(event) => setZoom(Number(event.target.value))}
              className="avatar-zoom-slider"
            />
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={pickFile}
            className="btn-action mt-1"
          >
            重新选择图片
          </button>
        </div>
      ) : (
        <div className="animate-step flex flex-col items-center py-2">
          <button
            type="button"
            aria-label="选择头像图片"
            disabled={busy}
            onClick={pickFile}
            className="avatar-pick-preview type-section-title"
          >
            {currentImage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={currentImage}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{initial}</span>
            )}
            <span className="avatar-pick-overlay" aria-hidden="true">
              <IconCamera className="h-6 w-6" />
            </span>
          </button>

          <p className="mt-4 text-center type-caption text-[var(--text-secondary)]">
            选择一张图片作为头像，随后可拖动与缩放调整显示区域。
            <br />
            支持 PNG、JPEG 或 WebP，8 MB 以内。
          </p>
        </div>
      )}

      <p
        role="alert"
        className="mt-3 min-h-[var(--line-height-caption)] text-center type-caption text-[var(--danger-text)]"
      >
        {error || null}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          {!isCropStage && currentImage && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleRemove()}
              className="btn-action-danger"
            >
              移除头像
            </button>
          )}
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={busy}
            onClick={closeModal}
            className="btn-secondary"
          >
            取消
          </button>
          {isCropStage ? (
            <button
              type="button"
              disabled={busy || area === null}
              onClick={() => void handleSave()}
              className="btn-primary"
            >
              {busy ? "保存中…" : "保存"}
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={pickFile}
              className="btn-primary"
            >
              选择图片
            </button>
          )}
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        tabIndex={-1}
        aria-hidden="true"
        onChange={handleFileChange}
        className="sr-only"
      />
    </Modal>
  );
}
