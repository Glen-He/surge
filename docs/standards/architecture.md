# 平台源码架构与重构规范

适用范围：`src/**`、服务端路由、领域逻辑、基础设施与共享模块。

---

## 一、目录归属与分层依赖

- **[MUST] 所有权优先于目录对称**：改动或拆分前先读完整文件、主要 callers、dependencies 与测试，再决定 keep / rename / move / split / merge；禁止按行数或模板机械拆文件，禁止把生命周期完全一致的代码拆碎增加跳转。
- **[MUST] 依赖方向是硬约束**：
  - 允许：`app → features → infrastructure`、`app / features → shared`。
  - 禁止：`infrastructure` / `shared` 反向依赖 `features` 或 `app`；`features` 依赖 `app`；Feature 之间形成双向依赖或循环依赖。
  - 出现跨 feature 耦合时，修正 owner 或抽取真正的编排 feature / 稳定接口，禁止把业务对象塞进 `src/shared/` 掩盖边界问题。
- **[MUST] `src/app/` 只做交付适配**：
  - `page.tsx` 只负责路由入口与 Server Component 组合。
  - `route.ts` 只负责解析 HTTP 输入、获取会话、调用 feature use case、将结构化结果映射为 HTTP 响应；业务事务、配额、授权、邮件场景与 SQL 一律归属对应 feature。
  - 客户端提交（表单装配、`fetch("/api/…")`、错误映射）归属对应 feature 的客户端模块，`src/app/**` 只渲染 feature 提供的客户端容器并处理跳转；禁止在 `src/app/**` 内新增 `*-client.tsx` 之类的提交逻辑组件。
  - 仅 health 与经能力校验的文件流等 framework / infrastructure 端点可直连底层设施，并须在架构检查白名单中最小化逐项登记。
- **[MUST] 业务按 feature 内聚存放**：
  - 领域规则、use case、数据访问、UI、CSS 与单元测试就近放在 `src/features/<feature>/`。
  - 纯技术能力（数据库连接池、迁移执行器、日志、SMTP transport、邮件基础渲染器）放在 `src/infrastructure/`，不得包含具体业务文案或业务场景表。
  - 仅已被多个独立 feature 证明复用且完全不感知 SURGE 业务语义的代码进入 `src/shared/`。禁止创建 `lib/`、中央 `components/`、全局 `actions/`、`utils.ts`、`helpers.ts`、`common.ts` 垃圾桶。
- **[SHOULD] 命名准确描述职责**：真正维护状态才用 `store`；加密、哈希、凭证序列化用 `credentials` 等具体词；仅当文件存在多个独立变化原因或跨架构边界时才拆分。

- **[MUST] Feature 职责边界固定**：新增或移动代码前先对照下表确认归属，禁止把同一职责的组件散落在两个 feature。

| Feature | 职责 | 允许依赖 |
|---|---|---|
| `reports` | 汇报域能力：上传与元数据校验、存储与快照、阅读与下载服务、汇报卡片链接等域内展示组件 | `infrastructure`、`shared` |
| `report-management` | 汇报管理页面组装：看板容器、拖拽排序列表、空态、触摸传感器、汇报中心 | `reports`、`sharing`、`infrastructure`、`shared` |
| `sharing` | 分享链接与分享面板：分享弹窗、公开看板与阅读页、分享 URL 规则 | `reports`、`infrastructure`、`shared` |
| `account` | 账号设置、头像、存储空间、邀请、安全记录 | `auth`、`session`、`infrastructure`、`shared` |
| `auth` | 注册登录、验证码、密码策略、邀请码凭证 | `session`、`infrastructure`、`shared` |
| `session` | 会话与访客会话 | `infrastructure`、`shared` |
| `administration` | 管理后台与注册策略 | `infrastructure`、`shared` |
| `security-audit` | 安全审计与日志查询 | `infrastructure`、`shared` |
| `guest` | 访客模式能力 | `infrastructure`、`shared` |
| `maintenance` | 维护模式开关与内部端点 | `infrastructure`、`shared` |

- **[MUST] 跨 feature 复用走域内组件而非反向依赖**：多个 feature 都要用的展示组件（如汇报卡片链接）归其领域 feature（`reports`），由使用方单向依赖；禁止为了「就近」把组件放进会形成双向依赖的 feature。

---

## 二、零过时兼容与最小实现

- **[MUST] 清理过时实现，不留死分支**：以当前生产运行时、受支持浏览器、数据库与依赖版本为准。无真实调用方、无受支持环境需求或已被新能力替代的旧 props、兼容分支、废弃样式、无用导出、依赖与测试一律直接删除，不保留“以后也许会用”的代码。
- **[MUST] 保留兼容分支须写明条件**：若确有现实兼容性需求必须保留，须在代码注释中写明兼容对象、原因、测试依据与可删除条件。
- **[MUST] 重构保持外部契约**：纯结构重构不得顺手改动 API 契约、数据库语义、安全边界、用户文案或页面视觉；确需变更行为时应单独说明并补齐针对性测试。

---

## 三、变更后必跑验证

- **[MUST]** 结构或依赖变更后运行 `pnpm check:imports` 与 `pnpm check:architecture`（基于真实 TypeScript import graph，严禁用扩大忽略范围绕过检查）。
- **[MUST]** 根据改动风险运行对应验证：`pnpm lint`、`pnpm typecheck`、`pnpm test:unit`、`pnpm build`（macOS iCloud 若在 `.next/types/` 生成重复副本文件导致 `tsc` 误报，可先清理 `.next` 后重试）。
