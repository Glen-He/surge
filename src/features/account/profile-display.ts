// 个人资料（用户名与头像）前后端共用纯规则模块：无 Node / DB 依赖。

export const MAX_DISPLAY_NAME_LENGTH = 32;
export const AVATAR_MAX_SOURCE_BYTES = 8 * 1024 * 1024;
export const AVATAR_MAX_UPLOAD_BYTES = 512 * 1024;
export const AVATAR_OUTPUT_SIZE = 256;

export const ACCEPTED_AVATAR_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const;

// 服务端早期建号自动生成的占位用户名（user_<uuid>），前端视作未设置用户名。
const AUTO_GENERATED_NAME_PATTERN =
  /^user_[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const AUTH_USER_ID_PATTERN = /^[A-Za-z0-9_-]{16,64}$/;
const OWNED_AVATAR_PATH_PATTERN = /^\/api\/account\/avatar\/[A-Za-z0-9_-]{16,64}$/;
const CONTROL_CHARS_PATTERN = /[\u0000-\u001f\u007f]/;

const graphemeSegmenter = new Intl.Segmenter("zh-CN", {
  granularity: "grapheme",
});

export function countDisplayNameChars(value: string): number {
  return [...graphemeSegmenter.segment(value)].length;
}

export function isValidAuthUserId(userId: string): boolean {
  return AUTH_USER_ID_PATTERN.test(userId);
}

/** 识别历史占位用户名；已设真实名称则返回去除首尾空白后的值，否则返回 null。 */
export function resolveCustomDisplayName(
  name: string | null | undefined,
): string | null {
  if (!name) return null;
  const trimmed = name.trim();
  if (!trimmed || AUTO_GENERATED_NAME_PATTERN.test(trimmed)) return null;
  return trimmed;
}

/** 校验并清洗用户提交的显示名称（1–32 个可见字素，禁止控制字符）。 */
export function validateDisplayName(raw: string):
  | { ok: true; value: string; count: number }
  | { ok: false; error: string; count: number } {
  const value = raw.trim();
  const count = countDisplayNameChars(value);
  if (count === 0) {
    return { ok: false, error: "请输入用户名", count: 0 };
  }
  if (CONTROL_CHARS_PATTERN.test(value)) {
    return { ok: false, error: "用户名不能包含换行或控制字符", count };
  }
  if (count > MAX_DISPLAY_NAME_LENGTH) {
    return {
      ok: false,
      error: `用户名最多 ${MAX_DISPLAY_NAME_LENGTH} 个字符`,
      count,
    };
  }
  return { ok: true, value, count };
}

/** 无自定义头像时的圆形首字兜底：优先取用户名首字，否则取邮箱首字母。 */
export function accountInitial(
  name: string | null | undefined,
  email: string,
): string {
  const source = resolveCustomDisplayName(name) ?? email.trim();
  for (const { segment } of graphemeSegmenter.segment(source)) {
    return segment.toUpperCase();
  }
  return "U";
}

/** 仅接受站内固定头像路径与单一数字版本参数，拒绝外链与异常地址。 */
export function ownedAvatarPath(
  value: string | null | undefined,
): string | null {
  if (!value || value.length > 2048) return null;
  if (!OWNED_AVATAR_PATH_PATTERN.test(value.split("?", 1)[0])) return null;
  try {
    const url = new URL(value, "https://avatar.invalid");
    if (
      url.origin !== "https://avatar.invalid" ||
      url.hash ||
      !OWNED_AVATAR_PATH_PATTERN.test(url.pathname)
    ) {
      return null;
    }
    const params = [...url.searchParams];
    if (
      params.length > 1 ||
      params.some(([key, v]) => key !== "v" || !/^\d{1,20}$/.test(v))
    ) {
      return null;
    }
    return `${url.pathname}${url.search}`;
  } catch {
    return null;
  }
}

/** 校验 JPEG 魔数（FF D8 FF）与上限字节数。 */
export function isAvatarJpegBytes(bytes: Uint8Array): boolean {
  return (
    bytes.byteLength > 3 &&
    bytes.byteLength <= AVATAR_MAX_UPLOAD_BYTES &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  );
}
