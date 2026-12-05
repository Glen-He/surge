import { db } from "@/infrastructure/database/client";

/** 在认证库校验表结构前移除 Better Auth 1.7.0–1.7.2 的旧账号列。 */
export async function ensureBetterAuthSchemaCompatible(): Promise<void> {
  // 启动调用方已持有 schema 初始化锁。旧环境的联合索引随列一并移除，
  // 账号仍通过 providerId 和 accountId 识别，冲突时保留原结构供人工核对。
  await db.query(`
    DO $$
    BEGIN
      IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'account'
          AND column_name = 'issuer'
      ) THEN
        LOCK TABLE account IN ACCESS EXCLUSIVE MODE;
        IF EXISTS (
          SELECT 1 FROM account
          GROUP BY "providerId", "accountId"
          HAVING count(*) > 1
        ) THEN
          RAISE EXCEPTION 'Better Auth account migration found duplicate provider account identifiers';
        END IF;
        ALTER TABLE account DROP COLUMN issuer;
      END IF;
    END
    $$;
  `);
}
