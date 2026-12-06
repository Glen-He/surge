// 全站共享苹果风圆润线形图标库（对应 docs/standards/ui-foundations.md 第五节）：
// 统一 24×24 视口、round 端头与 round 拐角、大圆角外框（rx 2.5–3.2）与平滑圆弧倒角；
// 所有图标默认 aria-hidden="true"，纯图标按钮由调用方提供中文 aria-label。

import type { ReactNode } from "react";

export type IconProps = {
  className?: string;
  strokeWidth?: number;
};

type BaseIconProps = IconProps & {
  defaultStrokeWidth?: number;
  children: ReactNode;
};

function BaseIcon({
  className,
  strokeWidth,
  defaultStrokeWidth = 1.8,
  children,
}: BaseIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth ?? defaultStrokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

// ── 导航与方向指示符（默认线宽 2.0，小尺寸下圆角拐点更清晰）──

export function IconChevronLeft(props: IconProps) {
  return (
    <BaseIcon defaultStrokeWidth={2} {...props}>
      <path d="M14.5 6.5 9.7 11.3a1 1 0 0 0 0 1.4l4.8 4.8" />
    </BaseIcon>
  );
}

export function IconChevronRight(props: IconProps) {
  return (
    <BaseIcon defaultStrokeWidth={2} {...props}>
      <path d="M9.5 6.5 14.3 11.3a1 1 0 0 1 0 1.4l-4.8 4.8" />
    </BaseIcon>
  );
}

export function IconChevronDown(props: IconProps) {
  return (
    <BaseIcon defaultStrokeWidth={2} {...props}>
      <path d="M6.5 9.5 11.3 14.3a1 1 0 0 0 1.4 0l4.8-4.8" />
    </BaseIcon>
  );
}

export function IconClose(props: IconProps) {
  return (
    <BaseIcon defaultStrokeWidth={1.8} {...props}>
      <path d="M6.5 6.5 17.5 17.5M17.5 6.5 6.5 17.5" />
    </BaseIcon>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <BaseIcon defaultStrokeWidth={2} {...props}>
      <path d="M12 5.5v13M5.5 12h13" />
    </BaseIcon>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <BaseIcon defaultStrokeWidth={2} {...props}>
      <path d="M5.5 12.6 9.6 16.6a1 1 0 0 0 1.42-.02L18.5 8" />
    </BaseIcon>
  );
}

// ── 常用操作图标（默认线宽 1.8）──

export function IconSearch(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="10.8" cy="10.8" r="6.8" />
      <path d="m16 16 4 4" />
    </BaseIcon>
  );
}

export function IconCopy(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="9" y="9" width="11" height="11" rx="2.8" />
      <path d="M6.5 15H6a2 2 0 0 1-2-2V6.8A2.8 2.8 0 0 1 6.8 4H13a2 2 0 0 1 2 2v.5" />
    </BaseIcon>
  );
}

export function IconExternalLink(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M18.5 13.5V17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8.5a3 3 0 0 1 3-3h3.5" />
      <path d="M14 4.5h4.5a1 1 0 0 1 1 1V10" />
      <path d="M11.5 12.5 19 5" />
    </BaseIcon>
  );
}

// 苹果风分享（square.and.arrow.up）
export function IconShare(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M8.5 10H7a3 3 0 0 0-3 3v5a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-5a3 3 0 0 0-3-3h-1.5" />
      <path d="M12 14.5V4.2" />
      <path d="M8.5 7.4 11.3 4.6a1 1 0 0 1 1.4 0l2.8 2.8" />
    </BaseIcon>
  );
}

export function IconUpload(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4 15.5v1.5a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-1.5" />
      <path d="M12 15V4.8" />
      <path d="M8.5 8 11.3 5.2a1 1 0 0 1 1.4 0L15.5 8" />
    </BaseIcon>
  );
}

// 苹果风编辑（square.and.pencil）
export function IconEdit(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M11.5 5H7a3 3 0 0 0-3 3v9a3 3 0 0 0 3 3h9a3 3 0 0 0 3-3v-4.5" />
      <path d="M16.5 4.5a2.12 2.12 0 0 1 3 3l-7.8 7.8a2 2 0 0 1-.95.52l-2.6.6a.6.6 0 0 1-.72-.72l.6-2.6a2 2 0 0 1 .52-.95l7.95-7.65Z" />
    </BaseIcon>
  );
}

export function IconTrash(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4.5 7h15" />
      <path d="M9.5 7V5.5A1.5 1.5 0 0 1 11 4h2a1.5 1.5 0 0 1 1.5 1.5V7" />
      <path d="M6.5 7l.85 10.8A2.8 2.8 0 0 0 10.14 20.5h3.72a2.8 2.8 0 0 0 2.79-2.7L17.5 7" />
      <path d="M10.2 11.2v5M13.8 11.2v5" />
    </BaseIcon>
  );
}

export function IconSliders(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4 6.5h9.5M18 6.5h2M4 12h2M10.5 12H20M4 17.5h6.5M15 17.5h5" />
      <circle cx="15.75" cy="6.5" r="2" />
      <circle cx="8.25" cy="12" r="2" />
      <circle cx="12.75" cy="17.5" r="2" />
    </BaseIcon>
  );
}

// ── 账号、安全与设备图标 ──

export function IconUser(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="8" r="3.8" />
      <path d="M4.8 19.6c1-3.2 3.7-5.1 7.2-5.1s6.2 1.9 7.2 5.1" />
    </BaseIcon>
  );
}

export function IconCamera(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4 9a2.8 2.8 0 0 1 2.8-2.8h1.3a1.6 1.6 0 0 0 1.3-.7l.7-1.1a1.6 1.6 0 0 1 1.3-.7h1.2a1.6 1.6 0 0 1 1.3.7l.7 1.1a1.6 1.6 0 0 0 1.3.7h1.3A2.8 2.8 0 0 1 20 9v8.2a2.8 2.8 0 0 1-2.8 2.8H6.8A2.8 2.8 0 0 1 4 17.2V9Z" />
      <circle cx="12" cy="13" r="3.2" />
    </BaseIcon>
  );
}

export function IconMail(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="3" y="5" width="18" height="14" rx="3.2" />
      <path d="m4.2 7.2 6.4 4.7a2.4 2.4 0 0 0 2.8 0l6.4-4.7" />
    </BaseIcon>
  );
}

export function IconLock(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="3" />
      <path d="M8 10.5V7.8a4 4 0 1 1 8 0v2.7" />
    </BaseIcon>
  );
}

export function IconEye(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M2.8 12.7a1.5 1.5 0 0 1 0-1.4C4.5 8.2 7.8 5.8 12 5.8s7.5 2.4 9.2 5.5a1.5 1.5 0 0 1 0 1.4c-1.7 3.1-5 5.5-9.2 5.5s-7.5-2.4-9.2-5.5Z" />
      <circle cx="12" cy="12" r="2.8" />
    </BaseIcon>
  );
}

export function IconEyeOff(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M3.5 3.5 20.5 20.5" />
      <path d="M10.4 10.6a2.8 2.8 0 0 0 3.5 3.5" />
      <path d="M9.6 6.1A9.8 9.8 0 0 1 12 5.8c4.2 0 7.5 2.4 9.2 5.5a1.5 1.5 0 0 1 0 1.4 12.6 12.6 0 0 1-2.5 3.1" />
      <path d="M14.7 17.8A9.5 9.5 0 0 1 12 18.2c-4.2 0-7.5-2.4-9.2-5.5a1.5 1.5 0 0 1 0-1.4A12.8 12.8 0 0 1 6.5 7.5" />
    </BaseIcon>
  );
}

export function IconKey(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="8" cy="14.5" r="3.8" />
      <path d="m10.8 11.7 8-8" />
      <path d="m16.2 6.3 2.5 2.5M13.5 9l2.3 2.3" />
    </BaseIcon>
  );
}

export function IconGift(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="4.5" y="10" width="15" height="10.2" rx="2.6" />
      <rect x="3.5" y="6.8" width="17" height="3.4" rx="1.5" />
      <path d="M12 6.8v13.4" />
      <path d="M12 6.8H9.2a2 2 0 1 1 0-4c1.8 0 2.8 2.2 2.8 4Zm0 0h2.8a2 2 0 1 0 0-4c-1.8 0-2.8 2.2-2.8 4Z" />
    </BaseIcon>
  );
}

export function IconMonitor(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="3" y="4" width="18" height="13" rx="3" />
      <path d="M8.5 20.2h7M12 17v3.2" />
    </BaseIcon>
  );
}

export function IconSmartphone(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="6.2" y="2.8" width="11.6" height="18.4" rx="3" />
      <path d="M10.2 17.8h3.6" />
    </BaseIcon>
  );
}

export function IconClock(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 7.5v4.2a1 1 0 0 0 .45.84l2.85 1.9" />
    </BaseIcon>
  );
}

export function IconCalendar(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <rect x="3.2" y="5" width="17.6" height="15.8" rx="3.2" />
      <path d="M3.2 9.8h17.6M8 3.2v3.4M16 3.2v3.4" />
    </BaseIcon>
  );
}

// ── 内容、文档与状态图标 ──

export function IconLightbulb(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M9.2 17.2h5.6M10 20.2h4" />
      <path d="M12 3.2a6.2 6.2 0 0 0-3.7 11.17c.58.45.95 1.13 1 1.88v.25a.7.7 0 0 0 .7.7h4a.7.7 0 0 0 .7-.7v-.25c.05-.75.42-1.43 1-1.88A6.2 6.2 0 0 0 12 3.2Z" />
    </BaseIcon>
  );
}

export function IconDocument(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M13.6 3.5H7.5A2.5 2.5 0 0 0 5 6v12a2.5 2.5 0 0 0 2.5 2.5h9A2.5 2.5 0 0 0 19 18V8.9a2.5 2.5 0 0 0-.73-1.77l-2.9-2.9a2.5 2.5 0 0 0-1.77-.73Z" />
      <path d="M13.8 3.8v3.4A1.8 1.8 0 0 0 15.6 9h3.1" />
      <path d="M9 13.5h6M9 16.8h4" />
    </BaseIcon>
  );
}

export function IconTag(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h4.1a2.5 2.5 0 0 1 1.77.73l6.9 6.9a2.5 2.5 0 0 1 0 3.54l-4.1 4.1a2.5 2.5 0 0 1-3.54 0l-6.9-6.9A2.5 2.5 0 0 1 4 10.6V6.5Z" />
      <circle cx="8.6" cy="8.6" r="1.2" fill="currentColor" stroke="none" />
    </BaseIcon>
  );
}

export function IconAlignLeft(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M4.5 6.8h15M4.5 12h15M4.5 17.2h9.5" />
    </BaseIcon>
  );
}

export function IconInfo(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <circle cx="12" cy="12" r="8.8" />
      <path d="M12 11.4v4.4" />
      <circle cx="12" cy="8.2" r="1" fill="currentColor" stroke="none" />
    </BaseIcon>
  );
}

export function IconAlertTriangle(props: IconProps) {
  return (
    <BaseIcon {...props}>
      <path d="M10.1 4.6a2.2 2.2 0 0 1 3.8 0l6.6 11.6A2.2 2.2 0 0 1 18.6 19.5H5.4a2.2 2.2 0 0 1-1.9-3.3L10.1 4.6Z" />
      <path d="M12 9.2v4.3" />
      <circle cx="12" cy="16.4" r="1" fill="currentColor" stroke="none" />
    </BaseIcon>
  );
}
