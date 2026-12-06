import { describe, expect, it } from "vitest";
import {
  AVATAR_MAX_UPLOAD_BYTES,
  accountInitial,
  countDisplayNameChars,
  isAvatarJpegBytes,
  ownedAvatarPath,
  resolveCustomDisplayName,
  validateDisplayName,
} from "./profile-display";

describe("profile-display", () => {
  it("将早期自动生成的 user_<uuid> 占位名称识别为未设置", () => {
    expect(
      resolveCustomDisplayName("user_550e8400-e29b-41d4-a716-446655440000"),
    ).toBeNull();
    expect(resolveCustomDisplayName("   ")).toBeNull();
    expect(resolveCustomDisplayName("  何晨光  ")).toBe("何晨光");
  });

  it("按字素准确校验用户名长度与非法控制字符", () => {
    expect(validateDisplayName("   ")).toEqual({
      ok: false,
      error: "请输入用户名",
      count: 0,
    });
    expect(validateDisplayName("a\nb")).toMatchObject({ ok: false });
    expect(validateDisplayName("测".repeat(33))).toMatchObject({
      ok: false,
      count: 33,
    });
    expect(validateDisplayName("  Glen 何  ")).toEqual({
      ok: true,
      value: "Glen 何",
      count: 6,
    });
    expect(countDisplayNameChars("👨‍👩‍👧‍👦")).toBe(1);
  });

  it("首字兜底优先自定义用户名，未设置时回落邮箱首字母", () => {
    expect(accountInitial("何晨光", "glen@example.com")).toBe("何");
    expect(
      accountInitial(
        "user_550e8400-e29b-41d4-a716-446655440000",
        "glen@example.com",
      ),
    ).toBe("G");
  });

  it("严格白名单校验站内头像路径，拒绝外链与畸形参数", () => {
    const valid = "/api/account/avatar/abcdef1234567890?v=1730000000000";
    expect(ownedAvatarPath(valid)).toBe(valid);
    expect(ownedAvatarPath("/api/account/avatar/abcdef1234567890")).toBe(
      "/api/account/avatar/abcdef1234567890",
    );
    expect(ownedAvatarPath("https://evil.example/a.jpg")).toBeNull();
    expect(ownedAvatarPath("//evil.example/api/account/avatar/abcdef1234567890")).toBeNull();
    expect(ownedAvatarPath("/api/account/avatar/abcdef1234567890?v=abc")).toBeNull();
    expect(ownedAvatarPath("/api/account/avatar/abcdef1234567890?v=1&x=2")).toBeNull();
    expect(ownedAvatarPath("/api/account/avatar/short")).toBeNull();
  });

  it("校验 JPEG 魔数与 512 KB 体积上限", () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00]);
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d]);
    const oversized = new Uint8Array(AVATAR_MAX_UPLOAD_BYTES + 1);
    oversized[0] = 0xff;
    oversized[1] = 0xd8;
    oversized[2] = 0xff;

    expect(isAvatarJpegBytes(jpeg)).toBe(true);
    expect(isAvatarJpegBytes(png)).toBe(false);
    expect(isAvatarJpegBytes(oversized)).toBe(false);
  });
});
