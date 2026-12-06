import type { Migration } from "./migration";

/**
 * 用户自定义头像表：客户端裁切为统一 JPEG 后写入 PostgreSQL，
 * 随 "user" 行 ON DELETE CASCADE 自动清理，避免与磁盘目录产生孤儿文件。
 */
export const USER_AVATAR: Migration = {
  version: 33,
  name: "user-avatar",
  statements: [
    `CREATE TABLE user_avatar (
      user_id      TEXT PRIMARY KEY REFERENCES "user"(id) ON DELETE CASCADE,
      content_type TEXT NOT NULL,
      data         BYTEA NOT NULL,
      updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
  ],
};
