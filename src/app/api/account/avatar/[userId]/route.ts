import { getApiSession } from "@/features/session/api-session";
import { readOwnedUserAvatar } from "@/features/account/manage-avatar";

export async function GET(
  request: Request,
  context: { params: Promise<{ userId: string }> },
) {
  const session = await getApiSession();
  if (!session) {
    return Response.json(
      { error: "未登录" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const { userId } = await context.params;
  const avatar = await readOwnedUserAvatar({
    requesterId: session.user.id,
    targetUserId: userId,
  });
  if (!avatar) {
    return Response.json(
      { error: "头像不存在" },
      { status: 404, headers: { "Cache-Control": "no-store" } },
    );
  }

  const headers = {
    "Content-Type": avatar.contentType,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, max-age=0, must-revalidate",
    ETag: avatar.etag,
  };
  if (request.headers.get("if-none-match") === avatar.etag) {
    return new Response(null, { status: 304, headers });
  }
  return new Response(Buffer.from(avatar.bytes), { status: 200, headers });
}
