import { describe, expect, it } from "vitest";
import { describeSecurityAction } from "./security-activity";

describe("security-activity", () => {
  it("将常见安全事件映射为清晰中文文案与语义色调", () => {
    expect(describeSecurityAction("PASSWORD_CHANGED")).toEqual({
      label: "修改登录密码",
      tone: "accent",
    });
    expect(describeSecurityAction("AVATAR_UPDATED")).toEqual({
      label: "更换头像",
      tone: "neutral",
    });
    expect(describeSecurityAction("deletion_scheduled")).toEqual({
      label: "申请删除账号（进入 15 天冷却期）",
      tone: "danger",
    });
  });

  it("未知事件安全回落为中性通用文案", () => {
    expect(describeSecurityAction("UNKNOWN_FUTURE_EVENT")).toEqual({
      label: "账号安全操作",
      tone: "neutral",
    });
  });
});
