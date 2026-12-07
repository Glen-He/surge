# 云服务器部署

SURGE 使用 Node.js 24+、pnpm 12.26.0 和 PostgreSQL 18。生产运行在云服务器，应用进程由服务管理器维护；数据库和报告目录使用持久化存储。基础安装步骤见 [README](../README.md)，完整变量见 [`.env.example`](../.env.example)。

## 项目代码分发

- **[MUST] Mac 与 zjpt**。Mac 的代码提交成功推送到 GitHub 后，由 Mac 通过 SSH 发起 zjpt 更新。zjpt 从 GitHub 拉取对应分支，核对当前提交 SHA 与本次已推送的目标 SHA 一致。zjpt 代码检出目录下的 `workshop/` 即汇报工作区。
- **[MUST] Orion**。生产部署时在 Orion 直接从 GitHub 拉取目标提交，核对 SHA 后再构建和部署。GitHub 推送后的 zjpt 更新与 Orion 部署是独立操作。

汇报工作区同步和线上 API 发布按[汇报发布规范](./standards/report-publishing.md)执行。

## 网络入口和域名

配置两个 HTTPS origin，例如主站 `https://surge.example.com` 和内容域 `https://reports.example.net`，分别填写 `BETTER_AUTH_URL` 与 `REPORTS_ORIGIN`。内容域不得设置主站会话 Cookie；不要给认证 Cookie 设置覆盖两者的父域。两域均代理到同一应用，应用自身负责内容域隔离与 capability 校验。不要通过静态文件服务直接公开 `REPORTS_DATA_DIR`。

应用端口只监听 loopback（例如 `pnpm start --hostname 127.0.0.1 --port 3000`），或在容器私有网络中仅向反向代理开放。数据库端口同样不向公网开放。`TRUSTED_PROXIES` 只控制转发地址链的解析，不能替代防火墙或连接来源限制。报告内容域隔离使用请求的 `Host` 判定，必须保证应用端口只能经反向代理访问；若端口可被公网直连，攻击者可伪造 `Host` 削弱这层边界。

单层 Nginx / OpenResty 部署，在两个域名各自的 HTTPS `server` 中使用以下代理配置，并为其他 Host 配置拒绝请求的默认站点：

```nginx
location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-Host $host;
    proxy_set_header X-Forwarded-Proto $scheme;
    proxy_set_header X-Forwarded-For $remote_addr;
    proxy_set_header X-Real-IP $remote_addr;
    client_max_body_size 51m;
}
```

这里覆盖客户端传入的转发头，不能直接透传伪造值。应用和 Better Auth 共用 XFF 解析规则：从右向左跳过 `TRUSTED_PROXIES` 中的可信代理，使用第一个非代理地址；无有效地址时进入共享限流桶。IPv4 映射地址统一为 IPv4，IPv6 按 /64 子网归一化。

如果前面还有 CDN / 负载均衡，必须限制源站只接受这些可信入口，并按照该服务的真实来源机制配置代理：最外层清除伪造地址，后续可信节点追加其连接来源。`TRUSTED_PROXIES` 只填写实际代理 IP / CIDR，不得填写整个互联网地址范围。配置后通过实际请求确认限流识别的是客户端，不能机械套用单层示例覆盖为 CDN 的地址。

## 日志和维护

分享 token、报告 capability、提取码以及密码重置参数均可能出现在 URL 中。应用日志脱敏不会替代理服务器脱敏；Nginx/CDN/APM 不应记录原始 URL、查询参数、Cookie、Authorization、请求体或内部认证 proof。可在 Nginx `http` 块定义仅记录方法、状态和耗时的日志格式：

```nginx
log_format surge_safe '$request_method $status $body_bytes_sent $request_time';
access_log /var/log/nginx/surge-access.log surge_safe;
```

同时检查错误日志和上游观测平台的采集配置，避免原始请求被另一路日志收集。数据库中的安全审计记录按 `SECURITY_LOG_RETENTION_DAYS` 清理，需限制访问并保护备份。

应用启动后会自动运行维护调度器。需要从服务器定时任务主动触发时，可向 `POST /api/internal/maintenance` 发送请求，在 `Authorization: Bearer` 中提供 `MAINTENANCE_SECRET`。凭证由受限配置文件或服务管理器注入，不能写进 URL 或公开日志。该任务清理过期安全数据、过期账号和存储遗留内容；游客沙箱由进程内每 60 秒的独立调度器清理，不由外部维护接口触发。多实例共用数据库锁协调执行；本轮租约已被其他实例持有时接口返回 `{ok:true,skipped:true}`，不视为失败。不使用 GitHub Actions。

`GET /api/health` 可用于健康探测，公开整体状态、最近维护成功时间和存储可用性。维护失败、失联超过两个调度周期，或报告目录不可读写、剩余空间低于 `STORAGE_MIN_FREE_BYTES` 时返回 503；新实例在启动后 45 分钟内允许尚无首次成功记录。失败原因会写入服务端日志，响应体不暴露细节。

## 升级与验证

升级前备份 PostgreSQL、报告数据和加密密钥。分享与邀请码密文依赖对应密钥，不能只恢复数据库而丢弃密钥。迁移由应用的数据库初始化流程执行，部署新版本时检查迁移和健康日志。若旧实例使用 Better Auth 1.7.0–1.7.2，请在升级时先停止旧实例的认证写入，再启动新实例，避免旧进程在账号表迁移期间继续写入。

本地验证使用独立临时数据库、临时报告目录和测试密钥，不连接生产数据，也不把 `workshop/` 当作运行目录。按改动运行 lint、`pnpm typecheck`、单元测试；结构变化还需运行 `pnpm check:imports` 与 `pnpm check:architecture`。数据库变更运行集成测试，最终验证生产构建；浏览器测试需要显式提供 `E2E_DATABASE_URL` 指向隔离库（命令会先执行构建），结束后关闭临时服务并清理数据。
