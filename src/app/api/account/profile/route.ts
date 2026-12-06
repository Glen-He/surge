import { getApiSession } from "@/features/session/api-session";
import { clientIp } from "@/infrastructure/security/client-ip";
import {
  AccountProfileError,
  updateAccountDisplayName,
} from "@/features/account/manage-profile";

export async function PATCH(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return Response.json(
      { error: "未登录" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const body = (await request.json().catch(() => null)) as
    | { name?: unknown }
    | null;
  if (!body || typeof body.name !== "string") {
    return Response.json(
      { error: "请输入有效的用户名" },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const result = await updateAccountDisplayName({
      userId: session.user.id,
      email: session.user.email,
      name: body.name,
      clientIp: clientIp(request.headers),
    });
    return Response.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (error instanceof AccountProfileError) {
      return Response.json(
        { error: error.userMessage },
        { status: error.status, headers: { "Cache-Control": "no-store" } },
      );
    }
    throw error;
  }
}
