import { AVATAR_MAX_UPLOAD_BYTES } from "@/features/account/profile-display";

export type CropPixelArea = {
  x: number;
  y: number;
  width: number;
  height: number;
};

/** 将选中的原始图片按指定像素裁剪区域绘制为正方形 JPEG（自动剥离 EXIF 信息）。 */
export async function renderCroppedAvatarJpeg(
  file: File,
  area: CropPixelArea,
  outputSize: number,
): Promise<Uint8Array<ArrayBuffer>> {
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    canvas.width = outputSize;
    canvas.height = outputSize;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("canvas 2d context unavailable");
    }
    // 透明 PNG 导出 JPEG 时铺纯白底，避免黑底伪影
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, outputSize, outputSize);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      bitmap,
      area.x,
      area.y,
      area.width,
      area.height,
      0,
      0,
      outputSize,
      outputSize,
    );

    for (const quality of [0.9, 0.8, 0.68]) {
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", quality),
      );
      if (!blob) throw new Error("failed to encode avatar jpeg");
      if (blob.size <= AVATAR_MAX_UPLOAD_BYTES || quality === 0.68) {
        return new Uint8Array(await blob.arrayBuffer());
      }
    }
    throw new Error("failed to encode avatar within byte limit");
  } finally {
    bitmap.close();
  }
}
