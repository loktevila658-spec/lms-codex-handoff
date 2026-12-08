# GH-PROVIDER-a — подтверждение isolated hosted target

Дата:2026-12-08. Статус: PREPARED / AWAITING_TEST_TARGET_CONFIRMATION. Не approval миграций/новых grants. [Hosting handoff](../07-operations/HOSTING_HANDOFF.md), [GF05 facts](GF05_SUPABASE_READ_ADAPTER.md).

Владелец передал Supabase endpoint и publishable key. Gateway/Auth health доступны (Authv2.199.0). Подтверждение, что project отдельный тестовый LMS без рабочих данных, пока не получено. Не создавать другой project автоматически, не менять billing/region/plan.

## Ближайшая конкретная задача после подтверждения

1. Подтвердить точный test project в аккаунте владельца через Dashboard/подключённый management tool; не запрашивать секреты в чат. Сверить endpoint, project name/ref, account, region, plan, test-only назначение и отсутствие production linkage. Любые скрытые таблицы/данные не выгружать в отчёт.
2. Выполнить read-only инвентаризацию settings/catalog только в подтверждённом test project и при безопасном доступе, без SQL changes/reset. Зафиксировать actual versions/exposed schemas/schema ownership/migration history; несовпадение или не пустая existing LMS schema — STOP изменений, не очищать проект.
3. Подготовить reviewable baseline install task: mapping каждого original001–005 к неизменному source hash, порядок, proposed migration identity/grants, ограничения exposed schemas, транзакции/recovery, expected known security findings. Не копировать в active migrations до отдельного approval этой задачи. Candidates006/007/auth shim/§§18/20 не используются.
4. Согласовать минимальный безопасный канал запуска baseline migration в test-only project (Dashboard или scoped CI environment). Никаких service_role в user read path, секреты только в secret store выбранного канала. Не сохранять private keys/DB password/management token в repo, artifacts/logs/chat. Publishable key сам по себе недостаточен для schema installation.

## Acceptance этой intake задачи

PASS только при подтверждённом disposable test target и наблюдённой read-only конфигурации с versions/доступом; для недоступных полей — NOT_RUN/UNKNOWN. Отдельно записать username-free privilege/owner model и proposed install plan. Все original hashes сохранены, нет изменений SQL/remote data/Auth users. Последующее применение baseline требует отдельного разрешения на конкретный plan, actual evidence и сохранения OPEN findings до их реальной проверки.

Интеграционный этап после intake/approval: actual clean install/catalog/grants/RLS/RPC и synthetic Auth own/foreign/expired/suspended/AAL matrix по исходным gates. Эти проверки не заменяются health200 или 48unit tests. Q14–Q17 не блокируют независимый provider intake, но остаются OPEN перед зависимыми доменами. Production/real learners/UI/deploy/remote reset по этой задаче запрещены.
