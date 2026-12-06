"use client";

import { forwardRef } from "react";
import { OtpCodeInput } from "@/features/auth/otp-code-input";

export type OtpSendFieldProps = {
  value: string;
  onValueChange: (value: string) => void;
  onComplete?: (value: string) => void;
  onSend: () => void;
  sending?: boolean;
  cooldown?: number;
  dailyLimit?: boolean;
  sent?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  className?: string;
};

/**
 * 邮箱验证码单框输入组件：左侧输入 6 位数字，右侧经细竖线内嵌「发送 / 59s / 重新发送」。
 * 替代旧版输入框外独立蓝色大胶囊，适用于注册验证、改邮箱、改密码与删除账号全部流程。
 */
export const OtpSendField = forwardRef<HTMLInputElement, OtpSendFieldProps>(
  function OtpSendField(
    {
      value,
      onValueChange,
      onComplete,
      onSend,
      sending = false,
      cooldown = 0,
      dailyLimit = false,
      sent = false,
      disabled = false,
      invalid = false,
      placeholder = "邮箱验证码",
      ariaLabel = "邮箱验证码",
      className = "",
    },
    ref,
  ) {
    const sendDisabled = sending || cooldown > 0 || dailyLimit || disabled;
    const sendLabel = sending
      ? "发送中…"
      : dailyLimit
        ? "明日再试"
        : cooldown > 0
          ? `${cooldown}s`
          : sent
            ? "重新发送"
            : "发送";

    return (
      <div
        className={`otp-field ${className}`.trim()}
        data-invalid={invalid ? "true" : undefined}
        data-disabled={disabled ? "true" : undefined}
      >
        <OtpCodeInput
          ref={ref}
          value={value}
          onValueChange={onValueChange}
          onComplete={onComplete}
          placeholder={placeholder}
          disabled={disabled}
          aria-label={ariaLabel}
          className="otp-field-input"
        />
        <button
          type="button"
          onClick={onSend}
          disabled={sendDisabled}
          className="otp-field-send"
        >
          {sendLabel}
        </button>
      </div>
    );
  },
);
