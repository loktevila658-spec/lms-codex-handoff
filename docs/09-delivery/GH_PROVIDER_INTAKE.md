# GH-PROVIDER-a — подтверждение isolated hosted target

Дата:2026-12-08. Статус: READ_ONLY_DASHBOARD_INVENTORY_COMPLETED_WITH_CATALOG_LIMITS. Не approval миграций/новых grants. [Hosting handoff](../07-operations/HOSTING_HANDOFF.md), [GF05 facts](GF05_SUPABASE_READ_ADAPTER.md).

Владелец передал Supabase endpoint и publishable key. Gateway/Auth health доступны (Authv2.199.0). После подготовки GF05 владелец явно подтвердил: отдельный тестовый LMS без рабочих данных; разрешён read-only просмотр settings/структуры. SQL/migrations/Auth user creation этим ответом не разрешены. Не создавать другой project автоматически, не менять billing/region/plan.

## Ближайшая конкретная задача после подтверждения

1. Подтвердить точный test project в аккаунте владельца через Dashboard/подключённый management tool; не запрашивать секреты в чат. Сверить endpoint, project name/ref, account, region, plan, test-only назначение и отсутствие production linkage. Любые скрытые таблицы/данные не выгружать в отчёт.
2. Выполнить read-only инвентаризацию settings/catalog только в подтверждённом test project и при безопасном доступе, без SQL changes/reset. Зафиксировать actual versions/exposed schemas/schema ownership/migration history; несовпадение или не пустая existing LMS schema — STOP изменений, не очищать проект.
3. Подготовить reviewable baseline install task: mapping каждого original001–005 к неизменному source hash, порядок, proposed migration identity/grants, ограничения exposed schemas, транзакции/recovery, expected known security findings. Не копировать в active migrations до отдельного approval этой задачи. Candidates006/007/auth shim/§§18/20 не используются.
4. Согласовать минимальный безопасный канал запуска baseline migration в test-only project (Dashboard или scoped CI environment). Никаких service_role в user read path, секреты только в secret store выбранного канала. Не сохранять private keys/DB password/management token в repo, artifacts/logs/chat. Publishable key сам по себе недостаточен для schema installation.

## Acceptance этой intake задачи

PASS только при подтверждённом disposable test target и наблюдённой read-only конфигурации с versions/доступом; для недоступных полей — NOT_RUN/UNKNOWN. Отдельно записать username-free privilege/owner model и proposed install plan. Все original hashes сохранены, нет изменений SQL/remote data/Auth users. Последующее применение baseline требует отдельного разрешения на конкретный plan, actual evidence и сохранения OPEN findings до их реальной проверки.

Интеграционный этап после intake/approval: actual clean install/catalog/grants/RLS/RPC и synthetic Auth own/foreign/expired/suspended/AAL matrix по исходным gates. Эти проверки не заменяются health200 или 48unit tests. Q14–Q17 не блокируют независимый provider intake, но остаются OPEN перед зависимыми доменами. Production/real learners/UI/deploy/remote reset по этой задаче запрещены.

## Фактический intake после подтверждения владельца

Dashboard открылся на Sign in с returnTo переданного project. Существующей авторизованной сессии нет; settings/catalog/version/exposed schema inventory пока NOT_RUN. Не пытались обходить вход, извлекать credentials или читать данные через privileged key. Страница оставлена для ручного входа владельца. BLOCKED_DASHBOARD_SIGN_IN — фактический доступ, не продуктовый вопрос/Q14–Q17. После входа продолжить только разрешённую read-only задачу выше. Public key не сохраняется и не заменяет management/dashboard доступ.

## Возобновление после входа — 2026-12-08

Предыдущий login blocker снят: после возврата владельца завершён обычный GitHub→Supabase sign-in, project ref/endpoint совпал. Read-only Dashboard inventory выполнен: service versions, region/Nano, schema selector/public empty, migration-history empty, API exposure/defaults и network/SSL configuration. [Новое evidence](../../audit/gh-provider/2026-12-08/dashboard-intake/summary.json) сохраняется отдельно от предыдущего BLOCKED result; точные account/project identifiers и credentials не экспортированы в public repo.

Наблюдаемы Auth2.199.0/PostgREST17.1/Postgres17.12.0.002; exposed public/graphql_public, automatic table exposure ON; api/LMS schemas не видны, но public.rls_auto_enable существует. Это не полный catalog/owner/grants/security PASS. [План](GH_PROVIDER_BASELINE_PLAN.md) PREPARED: read-only metadata SQL требует отдельного разрешения (предыдущее исключало SQL), installation/settings changes NOT_APPROVED. Все SQL execution/row reads/Auth users/DDL/security tests/local infrastructure NOT_RUN.

## Metadata SQL approval/result — 2026-12-08

Владелец разрешил prepared read-only SQL отдельным continuation. [Catalog result](GH_PROVIDER_CATALOG_RESULT.md) METADATA_PREFLIGHT_PASS_WITH_BEHAVIOR_LIMITS: runtime17.12, transaction_read_only=on, executor postgres/BYPASSRLS, no LMS schemas/relations in queried scope, default ACL/hooks сохранены. Login/Dashboard/access и metadata inventory больше не blockers. Helper body/effective prerequisites/behavior, любые installation/settings/role changes остаются отдельным NOT_APPROVED scope по [плану](GH_PROVIDER_BASELINE_PLAN.md). Старые NOT_RUN/BLOCKED entries выше исторические, evidence не переписано.

## Hosted baseline installed — 2026-12-08

[Actual result](GH_PROVIDER_INSTALL_RESULT.md): originals001–005 установлены после owner approval;26tables/RLS26of26/direct client table privileges0,13functions, reference seeds5/8/23. Auto exposure OFF, api не опубликована; no Auth users/local infrastructure. Attempt01 access blocker снят,001не повторялась. Catalog PASS limited scope; real PostgREST/Auth/JWT/MFA/session/security/G1 и Q14–17 OPEN; прежние NOT_APPROVED/BLOCKED записи — история.
