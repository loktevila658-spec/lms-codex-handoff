# Зафиксированное окружение аудита

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Первый раздел ниже — исторический **rc1 SQL audit environment**; текущая попытка provider R02-a описана отдельно. Production/app toolchain не выбран.

| Компонент | Фактическое значение |
|---|---|
| Host | macOS arm64 |
| Python | 3.13.5, standard library only |
| Node | v24.15.0, не использовался для приложения |
| Docker Engine/client | 29.8.0 |
| Docker Desktop | 4.92.0 (240144) |
| Image | postgres:17-alpine, pulled 2026-12-05 |
| Immutable image | postgres@sha256:f9cf3e1f0066f0eb0c48707d864f0ac5941e9ff454a072077d97a4d278d07d73 |
| Runtime PostgreSQL | 17.12 aarch64 linux-musl |
| Network / host ports | none / none |
| Limits | memory512MiB, 1 CPU, data tmpfs384MiB |
| Provider auth | НЕ установлен; только audit/auth-shim.sql |
| Supabase CLI | Не установлен/не запускался |
| Next.js/React/TypeScript SDK | В этом этапе не выбирались и не устанавливались |

Source hash pin — legacy-manifest.json; test environment results — summary.json. Major PostgreSQL будущего Supabase проекта может отличаться: повторить suite на конкретных версиях, не переносить результат автоматически. Ни Docker networking, ни чужие контейнеры не изменялись. Собственный audit container удаляется после сбора evidence, Docker daemon оставлен без изменения пользовательских настроек.

## R02-a actual acquisition lock — 2026-12-06

**BLOCKED; provider runtime NOT_RUN.** CLI3.5.0 verified standalone installed task-local; archive SHA256 `cb2a3640d496c20ad376b4a7bae709c228ef22d95bd6860c9c250f0dd35ba282`, binary SHA256 `124d96159873a5f64d060cee3bb0bce054af513e0ef568a37fe717b1a6ec7232`. macOS27.0.1 arm64/16GiB/10CPU; existing Docker Desktop4.92.0(240144), Engine/client29.8.0; VM10CPU/8319504384bytes RAM. [Config](../../supabase/config.toml) validated --resolve-env, migrations/seed disabled.

Artifacts: Auth2.199.0/PostgREST16.6/Kong2.8.1 official images verified/cached. PostgreSQL17.12.0.006 imported2.475GB; official compressed hashes/diff_ids matched, post-load descriptor assertion failed; runtime lock not promoted. [Exact image facts](../../audit/r02a-results/2026-12-06/installed-images-after.json), [registry digests](../../audit/r02a-results/2026-12-06/image-registry-lock.json).

Peak free disk120MiB, after task-only scratch cleanup 557056000bytes. Docker image/network deletion reported read-only metadata; imported PG image remains, durable network cleanup unconfirmed despite clean current inventory. No provider containers ran. [Execution report](../09-delivery/R02_A_EXECUTION_REPORT.md); full Supabase/Auth/JWT/MFA/session/G1 remain unverified. R02-b NOT_READY. Native historical PASS не повышен.

## Текущий режим — GitHub-first,2026-12-06

Локальные Supabase CLI и runtime keys/cache удалены; подтверждённые четыре images R02-a удалены после разрешённого restart. Детали [cleanup report](../09-delivery/R02_A_CLEANUP.md), старый R02-a lock выше — сохранённая история. Для GF01 существующий Node24.15.0 исполняет unit tests без сервера. TypeScript5.9.3 locked dev dependency устанавливается CI runner; локально package-lock создан metadata-only. [ADR-012](../02-architecture/adr/ADR-012.md) запрещает дальнейший local provider stack.

## Hosted test Dashboard observation — 2026-12-08

[Evidence](../../audit/gh-provider/2026-12-08/dashboard-intake/summary.json): Auth2.199.0, PostgREST17.1, Postgres17.12.0.002; Ireland/eu-west-1, Nano. Это UI provisioned-version observation, не runtime SQL lock, не утверждённые SDK/app versions. Gateway version/container digests UNKNOWN; старый R02-a local lock не переносится. Data API enabled, max rows1000, exposed public/graphql_public; api отсутствует. DB direct SSL enforcement OFF, IP restrictions absent — наблюдения OPEN, без изменений. GF05 real RPC compatibility NOT_RUN, reference docs16 не выдаются за target17.1 verification.

## Hosted runtime metadata observation — 2026-12-08

Разрешённый [SQL preflight](../09-delivery/GH_PROVIDER_CATALOG_RESULT.md) подтвердил server_version17.12, session/executor postgres, transaction_read_only=on. UI17.12.0.002 — provisioned build label, не mismatch. Extensions: pg_stat_statements1.11,pgcrypto1.3,plpgsql1.0,supabase_vault0.3.2,uuid-ossp1.1. Это metadata lock observation; migrations/Auth/JWT/MFA/session/RLS/security/G1 не проверены. PostgREST17.1/Auth2.199.0 остаются UI/health observations, image digests/gateway version UNKNOWN.

## Security CI2026-12-24
CLI3.5.0 Linux amd64 archive SHA256 bde26c74b368a8f564e931fd2094c1549405ed62e047e42238eb8e38a9fa869c checked in GitHub; never installed on Mac. Supabase PG image17.12.0.006 ID sha256:cf266688908652a830fdfa3937d7a42777a34643f0432525976ff5ea2b1c20c1. Auth/rest image digests NOT_RECORDED. [Evidence](../../audit/identity-security/2026-12-24/summary.json).
