import { getApiSession } from "@/features/session/api-session";
import { clientIp } from "@/infrastructure/security/client-ip";
import {
  AccountAvatarError,
  removeUserAvatar,
  saveUserAvatar,
} from "@/features/account/manage-avatar";
import { AVATAR_MAX_UPLOAD_BYTES } from "@/features/account/profile-display";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

/** 按硬上限流式读取请求体，避免缺失 Content-Length 的分块请求把大负载读入内存。 */
async function readBoundedBytes(
  request: Request,
  maxBytes: number,
): Promise<Uint8Array | null> {
  if (!request.body) {
    return new Uint8Array(0);
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel().catch(() => {});
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}

export async function POST(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return Response.json(
      { error: "未登录" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const rawLength = request.headers.get("content-length");
  if (rawLength !== null) {
    const declared = Number(rawLength);
    if (
      !Number.isInteger(declared) ||
      declared <= 0 ||
      declared > AVATAR_MAX_UPLOAD_BYTES
    ) {
      return Response.json(
        { error: "头像必须是 512 KB 以内的 JPEG 图片" },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }
  }

  const contentType = request.headers.get("content-type") ?? "";
  const bytes = await readBoundedBytes(request, AVATAR_MAX_UPLOAD_BYTES);
  if (!bytes) {
    return Response.json(
      { error: "头像必须是 512 KB 以内的 JPEG 图片" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  try {
    const result = await saveUserAvatar({
      userId: session.user.id,
      email: session.user.email,
      contentType,
      bytes,
      clientIp: clientIp(request.headers),
    });
    return Response.json(result, { headers: NO_STORE_HEADERS });
  } catch (error) {
    if (error instanceof AccountAvatarError) {
      return Response.json(
        { error: error.userMessage },
        { status: error.status, headers: NO_STORE_HEADERS },
      );
    }
    throw error;
  }
}

export async function DELETE(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return Response.json(
      { error: "未登录" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  try {
    await removeUserAvatar({
      userId: session.user.id,
      email: session.user.email,
      clientIp: clientIp(request.headers),
    });
    return Response.json({ ok: true }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    if (error instanceof AccountAvatarError) {
      return Response.json(
        { error: error.userMessage },
        { status: error.status, headers: NO_STORE_HEADERS },
      );
    }
    throw error;
  }
}
