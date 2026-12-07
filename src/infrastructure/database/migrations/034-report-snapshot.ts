import type { Migration } from "./migration";

/**
 * 汇报版本快照标识：
 * - version_number：每次新建/替换汇报文件单调递增（v1, v2, ...）；仅改元信息不变
 * - snapshot_id：全局唯一短十六进制 ID（类似 Git 短提交哈希），用于识别本次上传快照
 * - content_sha256：规范化文件树 SHA-256 摘要，校验离线包完整性
 * - published_at：当前快照发布时间
 */
export const REPORT_SNAPSHOT: Migration = {
  version: 34,
  name: "report-snapshot",
  statements: [
    `ALTER TABLE reports
       ADD COLUMN version_number INTEGER NOT NULL DEFAULT 1
         CHECK (version_number >= 1),
       ADD COLUMN snapshot_id TEXT NOT NULL
         DEFAULT substring(md5(gen_random_uuid()::text), 1, 8)
         CHECK (snapshot_id ~ '^[0-9a-f]{8,16}$'),
       ADD COLUMN content_sha256 TEXT
         CHECK (content_sha256 IS NULL OR content_sha256 ~ '^[0-9a-f]{64}$'),
       ADD COLUMN published_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`,
    `UPDATE reports SET published_at = created_at`,
    `CREATE UNIQUE INDEX reports_snapshot_id_uidx ON reports (snapshot_id)`,
  ],
};
